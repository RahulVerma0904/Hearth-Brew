import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createInitialSeedData, type SandboxDatabase } from './seed-data';
import { calculateCartPricing } from '@/lib/pricing';
import { publishRealtimeEvent } from '@/lib/realtime';
import type {
  CartItemInput,
  Guest,
  KitchenTicket,
  MenuItem,
  Order,
  OrderItem,
  Payment,
  PaymentProviderType,
  Receipt,
  Restaurant,
  RestaurantSettings,
  RestaurantTable,
  Review,
  SplitMode,
  StaffProfile,
  TableSession,
  TableState,
  WaiterCall,
  WaiterCallReason,
} from '@/types/domain';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sandbox-db.json');

const globalForDb = globalThis as unknown as {
  __zaikaDb?: SandboxDatabase;
};

function loadDb(): SandboxDatabase {
  if (globalForDb.__zaikaDb) {
    return globalForDb.__zaikaDb;
  }
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as SandboxDatabase;
      globalForDb.__zaikaDb = parsed;
      return parsed;
    }
  } catch {
    // Fall back to fresh seed
  }
  const seeded = createInitialSeedData();
  globalForDb.__zaikaDb = seeded;
  persistDb(seeded);
  return seeded;
}

export function persistDb(db: SandboxDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Safe fallback if read-only fs
  }
}

export function getDb(): SandboxDatabase {
  return loadDb();
}

export function resetDb(): SandboxDatabase {
  const fresh = createInitialSeedData();
  globalForDb.__zaikaDb = fresh;
  persistDb(fresh);
  return fresh;
}

export function findRestaurantBySlug(slug: string): {
  restaurant: Restaurant;
  settings: RestaurantSettings;
} | null {
  const db = getDb();
  const restaurant = db.restaurants.find((r) => r.slug === slug);
  if (!restaurant) return null;
  const settings = db.settings.find((s) => s.restaurant_id === restaurant.id);
  if (!settings) return null;
  return { restaurant, settings };
}

export function getOrCreateTableSession(
  restaurantId: string,
  tableId: string
): { session: TableSession; created: boolean } {
  const db = getDb();
  const existing = db.sessions.find(
    (s) => s.restaurant_id === restaurantId && s.table_id === tableId && s.status === 'active'
  );
  if (existing) {
    return { session: existing, created: false };
  }
  const session: TableSession = {
    id: `sess_${crypto.randomBytes(6).toString('hex')}`,
    restaurant_id: restaurantId,
    table_id: tableId,
    status: 'active',
    opened_at: new Date().toISOString(),
    closed_at: null,
    merged_into_session_id: null,
  };
  db.sessions.push(session);
  const table = db.tables.find((t) => t.id === tableId);
  if (table && table.state === 'free') {
    table.state = 'seated';
  }
  persistDb(db);
  return { session, created: true };
}

export function getOrCreateGuest(
  restaurantId: string,
  sessionId: string,
  deviceToken: string,
  preferredName?: string
): Guest {
  const db = getDb();
  const existing = db.guests.find(
    (g) => g.session_id === sessionId && g.device_token === deviceToken
  );
  if (existing) return existing;

  const sessionGuests = db.guests.filter((g) => g.session_id === sessionId);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const defaultChips = ['A', 'R', 'S', 'K', 'M', 'P', 'V', 'N'];
  const chip =
    sessionGuests.length < defaultChips.length
      ? defaultChips[sessionGuests.length]
      : alphabet[sessionGuests.length % alphabet.length];

  const guest: Guest = {
    id: `guest_${crypto.randomBytes(6).toString('hex')}`,
    restaurant_id: restaurantId,
    session_id: sessionId,
    chip_label: chip,
    display_name: preferredName?.trim() || `Guest ${chip}`,
    device_token: deviceToken,
    marketing_opt_in: false,
    created_at: new Date().toISOString(),
  };
  db.guests.push(guest);
  persistDb(db);
  return guest;
}

export function recomputeTableState(restaurantId: string, tableId: string): TableState {
  const db = getDb();
  const table = db.tables.find((t) => t.id === tableId && t.restaurant_id === restaurantId);
  if (!table) return 'free';

  const activeSession = db.sessions.find(
    (s) => s.table_id === tableId && s.status === 'active'
  );
  if (!activeSession) {
    table.state = 'free';
    return 'free';
  }

  const openCalls = db.waiterCalls.filter(
    (c) => c.session_id === activeSession.id && c.status !== 'resolved'
  );
  if (openCalls.some((c) => c.reason === 'bill')) {
    table.state = 'bill_requested';
    return table.state;
  }
  if (openCalls.length > 0) {
    table.state = 'needs_help';
    return table.state;
  }

  const orders = db.orders.filter(
    (o) => o.session_id === activeSession.id && o.status !== 'cancelled'
  );
  if (orders.some((o) => o.status === 'ready')) {
    table.state = 'ready';
  } else if (orders.some((o) => o.status === 'cooking' || o.status === 'received' || o.status === 'accepted')) {
    table.state = 'cooking';
  } else if (orders.length > 0) {
    table.state = 'ordering';
  } else {
    table.state = 'seated';
  }
  return table.state;
}

export function placeOrder(params: {
  restaurantSlug: string;
  tableCode: string;
  sessionId: string;
  guestId: string | null;
  staffId: string | null;
  items: CartItemInput[];
  couponCode?: string;
  tipPaise?: number;
  idempotencyKey: string;
}): { order: Order; tickets: KitchenTicket[]; error?: string } {
  const db = getDb();
  const found = findRestaurantBySlug(params.restaurantSlug);
  if (!found) throw new Error('Restaurant not found');
  const { restaurant, settings } = found;

  // Idempotency check
  const existingOrder = db.orders.find((o) => o.idempotency_key === params.idempotencyKey);
  if (existingOrder) {
    const existingTickets = db.tickets.filter((t) => t.order_id === existingOrder.id);
    return { order: existingOrder, tickets: existingTickets };
  }

  const table = db.tables.find(
    (t) => t.restaurant_id === restaurant.id && t.code === params.tableCode
  );
  if (!table) throw new Error('Table not found');

  const restaurantMenu = db.menuItems.filter((m) => m.restaurant_id === restaurant.id);
  const menuMap = new Map<string, MenuItem>(restaurantMenu.map((m) => [m.id, m]));

  // Validate stock & availability atomically
  for (const cartItem of params.items) {
    const mi = menuMap.get(cartItem.menu_item_id);
    if (!mi || !mi.is_available) {
      return {
        order: null as unknown as Order,
        tickets: [],
        error: `${cartItem.name} is currently sold out`,
      };
    }
    if (mi.stock_count !== null && mi.stock_count < cartItem.quantity) {
      return {
        order: null as unknown as Order,
        tickets: [],
        error: `Only ${mi.stock_count} left of ${mi.name}`,
      };
    }
  }

  // Decrement stock
  for (const cartItem of params.items) {
    const mi = menuMap.get(cartItem.menu_item_id)!;
    if (mi.stock_count !== null) {
      mi.stock_count -= cartItem.quantity;
      if (mi.stock_count <= 0) {
        mi.stock_count = 0;
        mi.is_available = false;
        publishRealtimeEvent({
          type: 'menu.availability_changed',
          restaurant_slug: restaurant.slug,
          payload: { menu_item_id: mi.id, is_available: false, stock_count: 0 },
          timestamp: new Date().toISOString(),
        });
      }
    }
  }

  const deals = db.deals.filter((d) => d.restaurant_id === restaurant.id);
  const coupon = params.couponCode
    ? db.coupons.find(
        (c) =>
          c.restaurant_id === restaurant.id &&
          c.code.toUpperCase() === params.couponCode!.trim().toUpperCase()
      ) ?? null
    : null;

  const pricing = calculateCartPricing({
    items: params.items,
    menuItems: restaurantMenu,
    deals,
    coupon,
    couponCode: params.couponCode,
    settings,
    tipPaise: params.tipPaise ?? 0,
  });

  if (coupon && pricing.coupon_discount_paise > 0) {
    coupon.used_count += 1;
  }

  const nextNum = (db.orderCounterByRestaurant[restaurant.id] ?? 10) + 1;
  db.orderCounterByRestaurant[restaurant.id] = nextNum;

  const existingSessionOrders = db.orders.filter(
    (o) => o.session_id === params.sessionId && o.status !== 'cancelled'
  );
  const roundNumber = existingSessionOrders.length + 1;

  const orderId = `ord_${crypto.randomBytes(6).toString('hex')}`;
  const orderItems: OrderItem[] = params.items.map((ci) => {
    const mi = menuMap.get(ci.menu_item_id)!;
    return {
      id: `oi_${crypto.randomBytes(5).toString('hex')}`,
      restaurant_id: restaurant.id,
      order_id: orderId,
      guest_id: ci.guest_id,
      guest_chip: ci.guest_chip,
      menu_item_id: ci.menu_item_id,
      station_id: mi.station_id,
      name: mi.name,
      variant_name: ci.variant_name,
      spice_level: ci.spice_level,
      modifiers: ci.modifier_names,
      allergens: mi.allergens,
      notes: ci.notes,
      quantity: ci.quantity,
      unit_price_paise: ci.unit_price_paise,
      total_paise: ci.unit_price_paise * ci.quantity,
      status: settings.auto_accept_orders ? 'cooking' : 'pending',
    };
  });

  const etaMinutes = settings.sla_default_minutes || 15;
  const estimatedReadyAt = new Date(Date.now() + etaMinutes * 60 * 1000).toISOString();

  const order: Order = {
    id: orderId,
    restaurant_id: restaurant.id,
    session_id: params.sessionId,
    table_id: table.id,
    table_code: table.code,
    order_number: nextNum,
    round_number: roundNumber,
    placed_by_guest_id: params.guestId,
    placed_by_staff_id: params.staffId,
    status: settings.auto_accept_orders ? 'cooking' : 'received',
    items: orderItems,
    subtotal_paise: pricing.subtotal_paise,
    discount_paise: pricing.discount_paise,
    tax_paise: pricing.tax_paise,
    service_charge_paise: pricing.service_charge_paise,
    tip_paise: pricing.tip_paise,
    total_paise: pricing.total_paise,
    applied_deals: pricing.applied_deals,
    coupon_code: params.couponCode,
    estimated_ready_at: estimatedReadyAt,
    idempotency_key: params.idempotencyKey,
    created_at: new Date().toISOString(),
  };

  db.orders.push(order);

  // Group items by kitchen station and create one ticket per station
  const stationIds = Array.from(new Set(orderItems.map((i) => i.station_id)));
  const tickets: KitchenTicket[] = stationIds.map((stationId) => ({
    id: `tkt_${crypto.randomBytes(5).toString('hex')}`,
    restaurant_id: restaurant.id,
    order_id: order.id,
    station_id: stationId,
    table_code: table.code,
    order_number: order.order_number,
    round_number: roundNumber,
    status: settings.auto_accept_orders ? 'cooking' : 'queued',
    eta_minutes: etaMinutes,
    started_at: settings.auto_accept_orders ? new Date().toISOString() : null,
    ready_at: null,
    bumped_at: null,
    created_at: new Date().toISOString(),
  }));

  db.tickets.push(...tickets);
  const newState = recomputeTableState(restaurant.id, table.id);
  persistDb(db);

  publishRealtimeEvent({
    type: 'order.created',
    restaurant_slug: restaurant.slug,
    table_code: table.code,
    payload: { order, tickets },
    timestamp: new Date().toISOString(),
  });
  publishRealtimeEvent({
    type: 'table.state_changed',
    restaurant_slug: restaurant.slug,
    table_code: table.code,
    payload: { table_id: table.id, table_code: table.code, state: newState },
    timestamp: new Date().toISOString(),
  });

  return { order, tickets };
}

export function createWaiterCall(params: {
  restaurantSlug: string;
  tableCode: string;
  sessionId: string;
  guestId: string | null;
  reason: WaiterCallReason;
  note?: string;
}): WaiterCall {
  const db = getDb();
  const found = findRestaurantBySlug(params.restaurantSlug);
  if (!found) throw new Error('Restaurant not found');
  const { restaurant } = found;
  const table = db.tables.find(
    (t) => t.restaurant_id === restaurant.id && t.code === params.tableCode
  );
  if (!table) throw new Error('Table not found');

  const call: WaiterCall = {
    id: `call_${crypto.randomBytes(5).toString('hex')}`,
    restaurant_id: restaurant.id,
    session_id: params.sessionId,
    table_id: table.id,
    table_code: table.code,
    guest_id: params.guestId,
    reason: params.reason,
    note: params.note,
    status: 'open',
    assigned_staff_id: null,
    assigned_staff_name: null,
    created_at: new Date().toISOString(),
    acknowledged_at: null,
    resolved_at: null,
  };
  db.waiterCalls.push(call);
  const newState = recomputeTableState(restaurant.id, table.id);
  persistDb(db);

  publishRealtimeEvent({
    type: 'waiter_call.created',
    restaurant_slug: restaurant.slug,
    table_code: table.code,
    payload: { call },
    timestamp: new Date().toISOString(),
  });
  publishRealtimeEvent({
    type: 'table.state_changed',
    restaurant_slug: restaurant.slug,
    table_code: table.code,
    payload: { table_id: table.id, table_code: table.code, state: newState },
    timestamp: new Date().toISOString(),
  });

  return call;
}

export function getSessionFinancials(sessionId: string): {
  total_bill_paise: number;
  total_paid_paise: number;
  balance_due_paise: number;
} {
  const db = getDb();
  const orders = db.orders.filter((o) => o.session_id === sessionId && o.status !== 'cancelled');
  const total_bill_paise = orders.reduce((s, o) => s + o.total_paise, 0);
  const succeededPayments = db.payments.filter(
    (p) => p.session_id === sessionId && p.status === 'succeeded'
  );
  const total_paid_paise = succeededPayments.reduce((s, p) => s + p.amount_paise, 0);
  const balance_due_paise = Math.max(0, total_bill_paise - total_paid_paise);
  return { total_bill_paise, total_paid_paise, balance_due_paise };
}

export function recordPaymentSuccess(params: {
  restaurantSlug: string;
  sessionId: string;
  provider: PaymentProviderType;
  providerOrderId: string;
  providerPaymentId: string;
  amountPaise: number;
  tipPaise: number;
  splitMode: SplitMode;
  guestIds: string[];
  recipientEmail?: string | null;
  idempotencyKey: string;
}): { payment: Payment; receipt: Receipt; sessionClosed: boolean } {
  const db = getDb();
  const found = findRestaurantBySlug(params.restaurantSlug);
  if (!found) throw new Error('Restaurant not found');
  const { restaurant } = found;

  const existing = db.payments.find((p) => p.idempotency_key === params.idempotencyKey);
  if (existing) {
    const existingReceipt = db.receipts.find((r) => r.payment_id === existing.id)!;
    const sess = db.sessions.find((s) => s.id === params.sessionId);
    return { payment: existing, receipt: existingReceipt, sessionClosed: sess?.status === 'closed' };
  }

  const payment: Payment = {
    id: `pay_${crypto.randomBytes(6).toString('hex')}`,
    restaurant_id: restaurant.id,
    session_id: params.sessionId,
    provider: params.provider,
    provider_order_id: params.providerOrderId,
    provider_payment_id: params.providerPaymentId,
    amount_paise: params.amountPaise,
    tip_paise: params.tipPaise,
    split_mode: params.splitMode,
    guest_ids: params.guestIds,
    status: 'succeeded',
    idempotency_key: params.idempotencyKey,
    created_at: new Date().toISOString(),
  };
  db.payments.push(payment);

  const receipt: Receipt = {
    id: `rcpt_${crypto.randomBytes(5).toString('hex')}`,
    restaurant_id: restaurant.id,
    session_id: params.sessionId,
    payment_id: payment.id,
    receipt_number: `Z-${Date.now().toString().slice(-6)}`,
    recipient_email: params.recipientEmail ?? null,
    total_paise: params.amountPaise + params.tipPaise,
    sent_at: new Date().toISOString(),
  };
  db.receipts.push(receipt);

  // Check if entire session bill is now settled
  const { balance_due_paise } = getSessionFinancials(params.sessionId);
  let sessionClosed = false;
  const session = db.sessions.find((s) => s.id === params.sessionId);
  if (session && balance_due_paise <= 0) {
    session.status = 'closed';
    session.closed_at = new Date().toISOString();
    sessionClosed = true;
    // Resolve any open bill/waiter calls
    db.waiterCalls.forEach((c) => {
      if (c.session_id === session.id && c.status !== 'resolved') {
        c.status = 'resolved';
        c.resolved_at = new Date().toISOString();
      }
    });
    const table = db.tables.find((t) => t.id === session.table_id);
    if (table) {
      table.state = 'free';
      publishRealtimeEvent({
        type: 'table.state_changed',
        restaurant_slug: restaurant.slug,
        table_code: table.code,
        payload: { table_id: table.id, table_code: table.code, state: 'free' },
        timestamp: new Date().toISOString(),
      });
    }
  }

  persistDb(db);

  publishRealtimeEvent({
    type: 'payment.succeeded',
    restaurant_slug: restaurant.slug,
    payload: { payment, receipt, sessionClosed, balance_due_paise },
    timestamp: new Date().toISOString(),
  });

  return { payment, receipt, sessionClosed };
}

export function addReview(params: {
  restaurantSlug: string;
  sessionId: string;
  guestId: string | null;
  rating: number;
  tags: string[];
  comment: string;
}): Review {
  const db = getDb();
  const found = findRestaurantBySlug(params.restaurantSlug);
  if (!found) throw new Error('Restaurant not found');
  const review: Review = {
    id: `rev_${crypto.randomBytes(5).toString('hex')}`,
    restaurant_id: found.restaurant.id,
    session_id: params.sessionId,
    guest_id: params.guestId,
    rating: params.rating,
    tags: params.tags,
    comment: params.comment,
    manager_reply: null,
    is_flagged: params.rating <= 2,
    created_at: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  persistDb(db);

  publishRealtimeEvent({
    type: 'review.created',
    restaurant_slug: found.restaurant.slug,
    payload: { review },
    timestamp: new Date().toISOString(),
  });
  return review;
}
