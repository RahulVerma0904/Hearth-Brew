import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import {
  findRestaurantBySlug,
  getDb,
  getOrCreateGuest,
  getOrCreateTableSession,
  persistDb,
  placeOrder,
  recomputeTableState,
} from '@/db/store';
import { publishRealtimeEvent } from '@/lib/realtime';

const staffOrderSchema = z.object({
  restaurantSlug: z.string(),
  tableCode: z.string(),
  staffId: z.string(),
  items: z
    .array(
      z.object({
        cart_item_id: z.string(),
        menu_item_id: z.string(),
        name: z.string(),
        variant_name: z.string().optional(),
        spice_level: z.enum(['Mild', 'Medium', 'Hot']).optional(),
        modifier_names: z.array(z.string()).default([]),
        unit_price_paise: z.number().int().nonnegative(),
        quantity: z.number().int().min(1),
        notes: z.string().optional(),
        guest_id: z.string().optional(),
        guest_chip: z.string().optional(),
      })
    )
    .min(1),
  idempotencyKey: z.string(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = staffOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid staff order' }, { status: 400 });
    }
    const found = findRestaurantBySlug(parsed.data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const db = getDb();
    const table = db.tables.find(
      (t) => t.restaurant_id === found.restaurant.id && t.code === parsed.data.tableCode
    );
    if (!table) return NextResponse.json({ error: 'Table not found' }, { status: 404 });

    const { session } = getOrCreateTableSession(found.restaurant.id, table.id);
    const guest = getOrCreateGuest(found.restaurant.id, session.id, `staff_proxy_${session.id}`, 'Table Guest');

    const items = parsed.data.items.map((i) => ({
      ...i,
      guest_id: i.guest_id || guest.id,
      guest_chip: i.guest_chip || guest.chip_label,
    }));

    const result = placeOrder({
      restaurantSlug: parsed.data.restaurantSlug,
      tableCode: parsed.data.tableCode,
      sessionId: session.id,
      guestId: guest.id,
      staffId: parsed.data.staffId,
      items,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }
    return NextResponse.json({ ok: true, order: result.order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create staff order' },
      { status: 500 }
    );
  }
}

const patchOrderSchema = z.object({
  restaurantSlug: z.string(),
  orderId: z.string(),
  action: z.enum(['mark_served', 'void_order', 'apply_discount']),
  staffId: z.string(),
  staffName: z.string(),
  reason: z.string().optional(),
  managerPin: z.string().optional(),
  discountPaise: z.number().int().nonnegative().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid order update' }, { status: 400 });
    }
    const db = getDb();
    const found = findRestaurantBySlug(parsed.data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const order = db.orders.find((o) => o.id === parsed.data.orderId);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    if (parsed.data.action === 'mark_served') {
      order.status = 'served';
      order.items.forEach((i) => {
        if (i.status !== 'rejected') i.status = 'served';
      });
    } else if (parsed.data.action === 'void_order') {
      const mgr = db.staff.find(
        (s) =>
          s.restaurant_id === found.restaurant.id &&
          (s.role === 'owner' || s.role === 'manager') &&
          s.pin === parsed.data.managerPin
      );
      if (!mgr) {
        return NextResponse.json({ error: 'Manager PIN required to void post-send order' }, { status: 403 });
      }
      order.status = 'cancelled';
      db.tickets.forEach((t) => {
        if (t.order_id === order.id) t.status = 'bumped';
      });
    } else if (parsed.data.action === 'apply_discount') {
      const disc = parsed.data.discountPaise ?? 0;
      order.discount_paise += disc;
      order.total_paise = Math.max(0, order.total_paise - disc);
    }

    db.auditLogs.unshift({
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      restaurant_id: found.restaurant.id,
      actor_id: parsed.data.staffId,
      actor_name: parsed.data.staffName,
      action: `order.${parsed.data.action}`,
      entity_type: 'order',
      entity_id: order.id,
      reason: parsed.data.reason,
      created_at: new Date().toISOString(),
    });
    const newState = recomputeTableState(found.restaurant.id, order.table_id);
    persistDb(db);

    publishRealtimeEvent({
      type: 'order.item.status_changed',
      restaurant_slug: found.restaurant.slug,
      table_code: order.table_code,
      payload: { order, tableState: newState },
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Order update failed' },
      { status: 500 }
    );
  }
}
