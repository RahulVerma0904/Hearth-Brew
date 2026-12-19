import type { CartItemInput, Coupon, Deal, MenuItem, Order, RestaurantSettings } from '@/types/domain';

export interface PricingBreakdown {
  subtotal_paise: number;
  deal_discount_paise: number;
  coupon_discount_paise: number;
  discount_paise: number;
  tax_paise: number;
  service_charge_paise: number;
  tip_paise: number;
  total_paise: number;
  applied_deals: string[];
  coupon_error?: string;
}

export function formatCurrency(paise: number, symbol = '₹'): string {
  const amount = Math.round(paise) / 100;
  const formatted = Number.isInteger(amount)
    ? amount.toLocaleString('en-IN')
    : amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

export function calculateCartPricing(params: {
  items: CartItemInput[];
  menuItems: MenuItem[];
  deals: Deal[];
  coupon?: Coupon | null;
  couponCode?: string;
  settings: Pick<RestaurantSettings, 'tax_rate_pct' | 'service_charge_pct'>;
  tipPaise?: number;
  currentHour?: number;
}): PricingBreakdown {
  const { items, menuItems, deals, coupon, couponCode, settings, tipPaise = 0 } = params;
  const hour = params.currentHour ?? new Date().getHours();

  const subtotal_paise = items.reduce((sum, item) => sum + item.unit_price_paise * item.quantity, 0);
  if (subtotal_paise === 0) {
    return {
      subtotal_paise: 0,
      deal_discount_paise: 0,
      coupon_discount_paise: 0,
      discount_paise: 0,
      tax_paise: 0,
      service_charge_paise: 0,
      tip_paise: 0,
      total_paise: 0,
      applied_deals: [],
    };
  }

  let deal_discount_paise = 0;
  const applied_deals: string[] = [];
  const menuMap = new Map(menuItems.map((m) => [m.id, m]));

  for (const deal of deals) {
    if (!deal.is_active) continue;
    if (deal.start_hour !== undefined && deal.end_hour !== undefined) {
      if (hour < deal.start_hour || hour >= deal.end_hour) continue;
    }

    if (deal.type === 'happy_hour' && deal.discount_pct) {
      const eligibleSubtotal = items.reduce((sum, item) => {
        const mi = menuMap.get(item.menu_item_id);
        if (!mi) return sum;
        const catMatch = !deal.category_ids?.length || deal.category_ids.includes(mi.category_id);
        const itemMatch = !deal.item_ids?.length || deal.item_ids.includes(mi.id);
        return catMatch && itemMatch ? sum + item.unit_price_paise * item.quantity : sum;
      }, 0);
      if (eligibleSubtotal > 0) {
        const disc = Math.round((eligibleSubtotal * deal.discount_pct) / 100);
        deal_discount_paise += disc;
        applied_deals.push(deal.title);
      }
    } else if (deal.type === 'percent' && deal.discount_pct) {
      if (!deal.min_order_paise || subtotal_paise >= deal.min_order_paise) {
        const disc = Math.round((subtotal_paise * deal.discount_pct) / 100);
        deal_discount_paise += disc;
        applied_deals.push(deal.title);
      }
    } else if (deal.type === 'flat' && deal.discount_paise) {
      if (!deal.min_order_paise || subtotal_paise >= deal.min_order_paise) {
        deal_discount_paise += deal.discount_paise;
        applied_deals.push(deal.title);
      }
    } else if (deal.type === 'bogo') {
      for (const item of items) {
        if (deal.item_ids?.includes(item.menu_item_id) && item.quantity >= 2) {
          const freeUnits = Math.floor(item.quantity / 2);
          deal_discount_paise += freeUnits * item.unit_price_paise;
          if (!applied_deals.includes(deal.title)) applied_deals.push(deal.title);
        }
      }
    }
  }

  // Cap deal discount at subtotal
  deal_discount_paise = Math.min(deal_discount_paise, subtotal_paise);

  let coupon_discount_paise = 0;
  let coupon_error: string | undefined;

  if (couponCode && couponCode.trim().length > 0) {
    if (!coupon || !coupon.is_active) {
      coupon_error = 'Invalid or inactive coupon code';
    } else if (coupon.used_count >= coupon.max_uses) {
      coupon_error = 'Coupon usage limit reached';
    } else if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
      coupon_error = 'Coupon has expired';
    } else if (subtotal_paise < coupon.min_order_paise) {
      coupon_error = `Minimum order of ₹${Math.round(coupon.min_order_paise / 100)} required`;
    } else {
      const remaining = subtotal_paise - deal_discount_paise;
      coupon_discount_paise =
        coupon.discount_type === 'percent'
          ? Math.round((remaining * coupon.value) / 100)
          : coupon.value;
      coupon_discount_paise = Math.min(coupon_discount_paise, remaining);
    }
  }

  const discount_paise = deal_discount_paise + coupon_discount_paise;
  const taxable_paise = Math.max(0, subtotal_paise - discount_paise);
  const tax_paise = Math.round((taxable_paise * settings.tax_rate_pct) / 100);
  const service_charge_paise = Math.round((taxable_paise * settings.service_charge_pct) / 100);
  const total_paise = taxable_paise + tax_paise + service_charge_paise + Math.max(0, tipPaise);

  return {
    subtotal_paise,
    deal_discount_paise,
    coupon_discount_paise,
    discount_paise,
    tax_paise,
    service_charge_paise,
    tip_paise: Math.max(0, tipPaise),
    total_paise,
    applied_deals,
    coupon_error,
  };
}

export interface GuestBillShare {
  guest_id: string;
  guest_chip: string;
  items_subtotal_paise: number;
  proportional_tax_and_service_paise: number;
  proportional_discount_paise: number;
  total_paise: number;
}

export function computeSplitByGuest(orders: Order[]): GuestBillShare[] {
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const guestMap = new Map<string, { chip: string; subtotal: number }>();

  let totalSubtotal = 0;
  let totalDiscount = 0;
  let totalTaxAndService = 0;

  for (const order of validOrders) {
    totalDiscount += order.discount_paise;
    totalTaxAndService += order.tax_paise + order.service_charge_paise;
    for (const item of order.items) {
      if (item.status === 'rejected') continue;
      totalSubtotal += item.total_paise;
      const existing = guestMap.get(item.guest_id) ?? { chip: item.guest_chip, subtotal: 0 };
      existing.subtotal += item.total_paise;
      guestMap.set(item.guest_id, existing);
    }
  }

  if (totalSubtotal === 0) return [];

  const entries = Array.from(guestMap.entries());
  return entries.map(([guest_id, info]) => {
    const ratio = info.subtotal / totalSubtotal;
    const proportional_discount_paise = Math.round(totalDiscount * ratio);
    const proportional_tax_and_service_paise = Math.round(totalTaxAndService * ratio);
    const total_paise = Math.max(
      0,
      info.subtotal - proportional_discount_paise + proportional_tax_and_service_paise
    );
    return {
      guest_id,
      guest_chip: info.chip,
      items_subtotal_paise: info.subtotal,
      proportional_tax_and_service_paise,
      proportional_discount_paise,
      total_paise,
    };
  });
}

export function computeEqualSplit(totalPaise: number, parts: number): number[] {
  if (parts <= 1) return [totalPaise];
  const base = Math.floor(totalPaise / parts);
  const remainder = totalPaise - base * parts;
  return Array.from({ length: parts }, (_, i) => (i === 0 ? base + remainder : base));
}
