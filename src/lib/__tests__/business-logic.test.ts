import { describe, it, expect, beforeEach } from 'vitest';
import { signQrToken, verifyQrToken, buildTableQrUrl } from '../qr';
import { calculateCartPricing, computeEqualSplit, computeSplitByGuest, formatCurrency } from '../pricing';
import { createInitialSeedData } from '@/db/seed-data';
import { resetDb, getOrCreateTableSession, getOrCreateGuest, placeOrder, recordPaymentSuccess, getSessionFinancials } from '@/db/store';
import type { CartItemInput } from '@/types/domain';

describe('QR Signing & Verification', () => {
  it('signs and verifies a valid table QR token', () => {
    const token = signQrToken({ r: 'zaika', t: 'T5', v: 1 });
    const check = verifyQrToken('zaika', 'T5', token, 1);
    expect(check.valid).toBe(true);
  });

  it('rejects expired token version or tampered signature', () => {
    const token = signQrToken({ r: 'zaika', t: 'T5', v: 1 });
    expect(verifyQrToken('zaika', 'T5', token, 2).valid).toBe(false);
    expect(verifyQrToken('zaika', 'T6', token, 1).valid).toBe(false);
    expect(verifyQrToken('zaika', 'T5', '1.tampered00000000', 1).valid).toBe(false);
  });

  it('builds a signed table URL', () => {
    const url = buildTableQrUrl('http://localhost:3000', 'zaika', 'T5', 1);
    expect(url).toContain('/r/zaika/t/T5?t=1.');
  });
});

describe('Pricing, Deals, Coupons & Splits', () => {
  const seed = createInitialSeedData();
  const zaikaSettings = seed.settings[0];
  const zaikaMenu = seed.menuItems.filter((m) => m.restaurant_id === 'rest_zaika');
  const zaikaDeals = seed.deals.filter((d) => d.restaurant_id === 'rest_zaika');
  const zaikaCoupon = seed.coupons[0];

  it('formats INR currency cleanly', () => {
    expect(formatCurrency(32000, '₹')).toBe('₹320');
    expect(formatCurrency(9050, '₹')).toBe('₹90.50');
  });

  it('applies happy hour deal on drinks and calculates GST + service charge', () => {
    const items: CartItemInput[] = [
      {
        cart_item_id: 'c1',
        menu_item_id: 'item_z_paneer_makhani',
        name: 'Paneer Makhani',
        variant_name: 'Half',
        spice_level: 'Medium',
        modifier_names: [],
        unit_price_paise: 32000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
      {
        cart_item_id: 'c2',
        menu_item_id: 'item_z_mango_lassi',
        name: 'Mango Lassi',
        modifier_names: [],
        unit_price_paise: 9000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
    ];

    const res = calculateCartPricing({
      items,
      menuItems: zaikaMenu,
      deals: zaikaDeals,
      settings: zaikaSettings,
      currentHour: 14,
    });

    expect(res.subtotal_paise).toBe(41000);
    // 15% off Mango Lassi (9000 * 0.15 = 1350)
    expect(res.deal_discount_paise).toBe(1350);
    expect(res.applied_deals).toContain('Drinks Happy Hour · 15% Off');
    expect(res.tax_paise).toBe(Math.round((41000 - 1350) * 0.05));
    expect(res.total_paise).toBe(41000 - 1350 + res.tax_paise + res.service_charge_paise);
  });

  it('applies ZAIKA10 coupon on top of deals', () => {
    const items: CartItemInput[] = [
      {
        cart_item_id: 'c1',
        menu_item_id: 'item_z_paneer_makhani',
        name: 'Paneer Makhani',
        modifier_names: [],
        unit_price_paise: 32000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
    ];
    const res = calculateCartPricing({
      items,
      menuItems: zaikaMenu,
      deals: zaikaDeals,
      coupon: zaikaCoupon,
      couponCode: 'ZAIKA10',
      settings: zaikaSettings,
    });
    expect(res.coupon_discount_paise).toBe(3200);
    expect(res.coupon_error).toBeUndefined();
  });

  it('computes equal splits without losing paise', () => {
    expect(computeEqualSplit(1000, 3)).toEqual([334, 333, 333]);
  });
});

describe('Order Idempotency, Multi-Guest Split & Table Reset', () => {
  beforeEach(() => {
    resetDb();
  });

  it('prevents duplicate orders with the same idempotencyKey and resets table after full split payment', () => {
    const { session } = getOrCreateTableSession('rest_zaika', 'tbl_z_5');
    const guestA = getOrCreateGuest('rest_zaika', session.id, 'dev_A');
    const guestR = getOrCreateGuest('rest_zaika', session.id, 'dev_R');
    expect(guestA.chip_label).toBe('A');
    expect(guestR.chip_label).toBe('R');

    const res1 = placeOrder({
      restaurantSlug: 'zaika',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestA.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci1',
          menu_item_id: 'item_z_paneer_makhani',
          name: 'Paneer Makhani',
          variant_name: 'Half',
          spice_level: 'Medium',
          modifier_names: [],
          unit_price_paise: 32000,
          quantity: 1,
          guest_id: guestA.id,
          guest_chip: 'A',
        },
      ],
      idempotencyKey: 'idem_test_1',
    });

    const res1Dup = placeOrder({
      restaurantSlug: 'zaika',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestA.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci1',
          menu_item_id: 'item_z_paneer_makhani',
          name: 'Paneer Makhani',
          modifier_names: [],
          unit_price_paise: 32000,
          quantity: 1,
          guest_id: guestA.id,
          guest_chip: 'A',
        },
      ],
      idempotencyKey: 'idem_test_1',
    });

    expect(res1.order.id).toBe(res1Dup.order.id);
    expect(res1.tickets.length).toBe(1);

    const res2 = placeOrder({
      restaurantSlug: 'zaika',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestR.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci2',
          menu_item_id: 'item_z_mango_lassi',
          name: 'Mango Lassi',
          modifier_names: [],
          unit_price_paise: 9000,
          quantity: 1,
          guest_id: guestR.id,
          guest_chip: 'R',
        },
      ],
      idempotencyKey: 'idem_test_2',
    });

    const shares = computeSplitByGuest([res1.order, res2.order]);
    expect(shares.length).toBe(2);

    const finBefore = getSessionFinancials(session.id);
    expect(finBefore.balance_due_paise).toBe(res1.order.total_paise + res2.order.total_paise);

    // Guest A pays first (partial)
    const payA = recordPaymentSuccess({
      restaurantSlug: 'zaika',
      sessionId: session.id,
      provider: 'razorpay',
      providerOrderId: 'rzp_1',
      providerPaymentId: 'pay_1',
      amountPaise: shares[0].total_paise,
      tipPaise: 0,
      splitMode: 'by_guest',
      guestIds: [guestA.id],
      idempotencyKey: 'pay_idem_A',
    });
    expect(payA.sessionClosed).toBe(false);

    // Remaining balance paid by Guest R -> closes session & resets table
    const remaining = getSessionFinancials(session.id).balance_due_paise;
    const payR = recordPaymentSuccess({
      restaurantSlug: 'zaika',
      sessionId: session.id,
      provider: 'razorpay',
      providerOrderId: 'rzp_2',
      providerPaymentId: 'pay_2',
      amountPaise: remaining,
      tipPaise: 0,
      splitMode: 'by_guest',
      guestIds: [guestR.id],
      idempotencyKey: 'pay_idem_R',
    });
    expect(payR.sessionClosed).toBe(true);
  });
});
