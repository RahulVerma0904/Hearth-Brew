import { describe, it, expect, beforeEach } from 'vitest';
import { signQrToken, verifyQrToken, buildTableQrUrl } from '../qr';
import { calculateCartPricing, computeEqualSplit, computeSplitByGuest, formatCurrency } from '../pricing';
import { createInitialSeedData } from '@/db/seed-data';
import { resetDb, getOrCreateTableSession, getOrCreateGuest, placeOrder, recordPaymentSuccess, getSessionFinancials } from '@/db/store';
import type { CartItemInput } from '@/types/domain';

describe('QR Signing & Verification', () => {
  it('signs and verifies a valid table QR token', () => {
    const token = signQrToken({ r: 'hearth-and-brew', t: 'T5', v: 1 });
    const check = verifyQrToken('hearth-and-brew', 'T5', token, 1);
    expect(check.valid).toBe(true);
  });

  it('rejects expired token version or tampered signature', () => {
    const token = signQrToken({ r: 'hearth-and-brew', t: 'T5', v: 1 });
    expect(verifyQrToken('hearth-and-brew', 'T5', token, 2).valid).toBe(false);
    expect(verifyQrToken('hearth-and-brew', 'T6', token, 1).valid).toBe(false);
    expect(verifyQrToken('hearth-and-brew', 'T5', '1.tampered00000000', 1).valid).toBe(false);
  });

  it('builds a signed table URL', () => {
    const url = buildTableQrUrl('http://localhost:3000', 'hearth-and-brew', 'T5', 1);
    expect(url).toContain('/r/hearth-and-brew/t/T5?t=1.');
  });
});

describe('Pricing, Deals, Coupons & Splits', () => {
  const seed = createInitialSeedData();
  const settings = seed.settings[0];
  const menu: import('@/types/domain').MenuItem[] = [
    {
      id: 'item_hb_woodfired_pizza',
      restaurant_id: 'rest_hearth_and_brew',
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_oven',
      name: 'Smoked Burrata Margherita',
      name_hi: '',
      description: 'Wood-fired pizza',
      description_hi: '',
      price_paise: 48000,
      image_url: '',
      dietary_type: 'veg',
      tags: [],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_flat_white',
      restaurant_id: 'rest_hearth_and_brew',
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Single-Origin Flat White',
      name_hi: '',
      description: 'Espresso',
      description_hi: '',
      price_paise: 21000,
      image_url: '',
      dietary_type: 'veg',
      tags: [],
      allergens: ['Dairy'],
      spice_levels: ['Mild'],
      variants: [],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
  ];
  const deals = seed.deals;
  const coupon = seed.coupons[0];

  it('formats INR currency cleanly', () => {
    expect(formatCurrency(48000, '₹')).toBe('₹480');
    expect(formatCurrency(9050, '₹')).toBe('₹90.50');
  });

  it('applies Coffee Hour deal on drinks and calculates GST + service charge', () => {
    const items: CartItemInput[] = [
      {
        cart_item_id: 'c1',
        menu_item_id: 'item_hb_woodfired_pizza',
        name: 'Smoked Burrata Margherita',
        variant_name: '9" Personal',
        spice_level: 'Medium',
        modifier_names: [],
        unit_price_paise: 48000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
      {
        cart_item_id: 'c2',
        menu_item_id: 'item_hb_flat_white',
        name: 'Single-Origin Flat White',
        modifier_names: [],
        unit_price_paise: 21000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
    ];

    const res = calculateCartPricing({
      items,
      menuItems: menu,
      deals,
      settings,
      currentHour: 14,
    });

    expect(res.subtotal_paise).toBe(69000);
    // 15% off Flat White (21000 * 0.15 = 3150)
    expect(res.deal_discount_paise).toBe(3150);
    expect(res.applied_deals).toContain('Coffee Hour · 15% Off Drinks');
    expect(res.tax_paise).toBe(0);
    expect(res.service_charge_paise).toBe(Math.round((69000 - 3150) * 0.03));
    expect(res.total_paise).toBe(69000 - 3150 + res.tax_paise + res.service_charge_paise);
  });

  it('applies HEARTH10 coupon on top of deals', () => {
    const items: CartItemInput[] = [
      {
        cart_item_id: 'c1',
        menu_item_id: 'item_hb_woodfired_pizza',
        name: 'Smoked Burrata Margherita',
        modifier_names: [],
        unit_price_paise: 48000,
        quantity: 1,
        guest_id: 'g1',
        guest_chip: 'A',
      },
    ];
    const res = calculateCartPricing({
      items,
      menuItems: menu,
      deals,
      coupon,
      couponCode: 'HEARTH10',
      settings,
    });
    expect(res.coupon_discount_paise).toBe(4800);
    expect(res.coupon_error).toBeUndefined();
  });

  it('computes equal splits without losing paise', () => {
    expect(computeEqualSplit(1000, 3)).toEqual([334, 333, 333]);
  });
});

describe('Order Idempotency, Multi-Guest Split & Table Reset', () => {
  beforeEach(() => {
    const db = resetDb();
    db.menuItems.push(
      {
        id: 'item_hb_woodfired_pizza',
        restaurant_id: 'rest_hearth_and_brew',
        category_id: 'cat_hb_mains',
        station_id: 'st_hb_oven',
        name: 'Smoked Burrata Margherita',
        name_hi: '',
        description: 'Wood-fired pizza',
        description_hi: '',
        price_paise: 48000,
        image_url: '',
        dietary_type: 'veg',
        tags: [],
        allergens: ['Dairy'],
        spice_levels: ['Mild', 'Medium', 'Hot'],
        variants: [],
        modifiers: [],
        stock_count: null,
        is_available: true,
        sort_order: 1,
      },
      {
        id: 'item_hb_flat_white',
        restaurant_id: 'rest_hearth_and_brew',
        category_id: 'cat_hb_drinks',
        station_id: 'st_hb_bar',
        name: 'Single-Origin Flat White',
        name_hi: '',
        description: 'Espresso',
        description_hi: '',
        price_paise: 21000,
        image_url: '',
        dietary_type: 'veg',
        tags: [],
        allergens: ['Dairy'],
        spice_levels: ['Mild'],
        variants: [],
        modifiers: [],
        stock_count: null,
        is_available: true,
        sort_order: 2,
      }
    );
  });

  it('prevents duplicate orders with the same idempotencyKey and resets table after full split payment', () => {
    const { session } = getOrCreateTableSession('rest_hearth_and_brew', 'tbl_hb_5');
    const guestA = getOrCreateGuest('rest_hearth_and_brew', session.id, 'dev_A');
    const guestR = getOrCreateGuest('rest_hearth_and_brew', session.id, 'dev_R');
    expect(guestA.chip_label).toBe('A');
    expect(guestR.chip_label).toBe('R');

    const res1 = placeOrder({
      restaurantSlug: 'hearth-and-brew',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestA.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci1',
          menu_item_id: 'item_hb_woodfired_pizza',
          name: 'Smoked Burrata Margherita',
          variant_name: '9" Personal',
          spice_level: 'Medium',
          modifier_names: [],
          unit_price_paise: 48000,
          quantity: 1,
          guest_id: guestA.id,
          guest_chip: 'A',
        },
      ],
      idempotencyKey: 'idem_test_1',
    });

    const res1Dup = placeOrder({
      restaurantSlug: 'hearth-and-brew',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestA.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci1',
          menu_item_id: 'item_hb_woodfired_pizza',
          name: 'Smoked Burrata Margherita',
          modifier_names: [],
          unit_price_paise: 48000,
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
      restaurantSlug: 'hearth-and-brew',
      tableCode: 'T5',
      sessionId: session.id,
      guestId: guestR.id,
      staffId: null,
      items: [
        {
          cart_item_id: 'ci2',
          menu_item_id: 'item_hb_flat_white',
          name: 'Single-Origin Flat White',
          modifier_names: [],
          unit_price_paise: 21000,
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

    const payA = recordPaymentSuccess({
      restaurantSlug: 'hearth-and-brew',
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

    const remaining = getSessionFinancials(session.id).balance_due_paise;
    const payR = recordPaymentSuccess({
      restaurantSlug: 'hearth-and-brew',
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
