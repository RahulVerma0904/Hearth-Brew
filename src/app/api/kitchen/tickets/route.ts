import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findRestaurantBySlug, getDb, persistDb, recomputeTableState } from '@/db/store';
import { publishRealtimeEvent } from '@/lib/realtime';

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('restaurant') || 'hearth-and-brew';
  const found = findRestaurantBySlug(slug);
  if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

  const db = getDb();
  const rid = found.restaurant.id;
  const stations = db.stations.filter((s) => s.restaurant_id === rid).sort((a, b) => a.sort_order - b.sort_order);
  const tickets = db.tickets.filter((t) => t.restaurant_id === rid);
  const orders = db.orders.filter((o) => o.restaurant_id === rid && o.status !== 'cancelled');

  return NextResponse.json({
    restaurant: found.restaurant,
    settings: found.settings,
    stations,
    tickets,
    orders,
  });
}

const ticketPatchSchema = z.object({
  restaurantSlug: z.string(),
  ticketId: z.string(),
  action: z.enum(['start', 'ready', 'bump', 'recall', 'set_eta', 'reject_item']),
  etaMinutes: z.number().int().min(1).max(90).optional(),
  orderItemId: z.string().optional(),
  reason: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ticketPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid ticket action' }, { status: 400 });
    }

    const db = getDb();
    const found = findRestaurantBySlug(parsed.data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const ticket = db.tickets.find((t) => t.id === parsed.data.ticketId);
    if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

    const order = db.orders.find((o) => o.id === ticket.order_id);
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    const now = new Date().toISOString();

    if (parsed.data.action === 'start') {
      ticket.status = 'cooking';
      ticket.started_at = ticket.started_at || now;
      order.status = 'cooking';
      order.items.forEach((i) => {
        if (i.station_id === ticket.station_id && i.status === 'pending') i.status = 'cooking';
      });
    } else if (parsed.data.action === 'ready') {
      ticket.status = 'ready';
      ticket.ready_at = now;
      order.items.forEach((i) => {
        if (i.station_id === ticket.station_id && i.status !== 'rejected') {
          i.status = 'ready';
        }
      });
      // If all non-rejected items across all stations are ready, mark order ready
      const allReady = order.items.every((i) => i.status === 'ready' || i.status === 'served' || i.status === 'rejected');
      if (allReady) {
        order.status = 'ready';
      }
    } else if (parsed.data.action === 'bump') {
      ticket.status = 'bumped';
      ticket.bumped_at = now;
    } else if (parsed.data.action === 'recall') {
      ticket.status = 'recalled';
      order.status = 'cooking';
    } else if (parsed.data.action === 'set_eta' && parsed.data.etaMinutes) {
      ticket.eta_minutes = parsed.data.etaMinutes;
      order.estimated_ready_at = new Date(Date.now() + parsed.data.etaMinutes * 60 * 1000).toISOString();
    } else if (parsed.data.action === 'reject_item' && parsed.data.orderItemId) {
      const item = order.items.find((i) => i.id === parsed.data.orderItemId);
      if (item) {
        item.status = 'rejected';
        item.rejection_reason = parsed.data.reason || 'Out of stock';
        // Recalculate order total excluding rejected item
        const activeItemsTotal = order.items
          .filter((i) => i.status !== 'rejected')
          .reduce((s, i) => s + i.total_paise, 0);
        order.subtotal_paise = activeItemsTotal;
        const taxable = Math.max(0, activeItemsTotal - order.discount_paise);
        order.tax_paise = Math.round((taxable * found.settings.tax_rate_pct) / 100);
        order.service_charge_paise = Math.round((taxable * found.settings.service_charge_pct) / 100);
        order.total_paise = taxable + order.tax_paise + order.service_charge_paise + order.tip_paise;
      }
    }

    const newState = recomputeTableState(found.restaurant.id, order.table_id);
    persistDb(db);

    publishRealtimeEvent({
      type: 'ticket.updated',
      restaurant_slug: found.restaurant.slug,
      table_code: order.table_code,
      payload: { ticket, order },
      timestamp: now,
    });
    publishRealtimeEvent({
      type: 'order.item.status_changed',
      restaurant_slug: found.restaurant.slug,
      table_code: order.table_code,
      payload: { order, tableState: newState },
      timestamp: now,
    });
    publishRealtimeEvent({
      type: 'table.state_changed',
      restaurant_slug: found.restaurant.slug,
      table_code: order.table_code,
      payload: { table_id: order.table_id, table_code: order.table_code, state: newState },
      timestamp: now,
    });

    return NextResponse.json({ ok: true, ticket, order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Ticket update failed' },
      { status: 500 }
    );
  }
}
