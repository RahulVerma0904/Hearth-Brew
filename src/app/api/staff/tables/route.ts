import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import {
  findRestaurantBySlug,
  getDb,
  persistDb,
  recomputeTableState,
  recordPaymentSuccess,
  getSessionFinancials,
} from '@/db/store';
import { publishRealtimeEvent } from '@/lib/realtime';

const tableActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('close_cash'),
    restaurantSlug: z.string(),
    tableId: z.string(),
    staffId: z.string(),
    staffName: z.string(),
  }),
  z.object({
    action: z.literal('transfer'),
    restaurantSlug: z.string(),
    fromTableId: z.string(),
    toTableId: z.string(),
    staffId: z.string(),
    staffName: z.string(),
  }),
  z.object({
    action: z.literal('update_position'),
    restaurantSlug: z.string(),
    tableId: z.string(),
    pos_x: z.number().int(),
    pos_y: z.number().int(),
  }),
  z.object({
    action: z.literal('reset'),
    restaurantSlug: z.string(),
    tableId: z.string(),
  }),
]);

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = tableActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid table action' }, { status: 400 });
    }

    const db = getDb();
    const data = parsed.data;
    const found = findRestaurantBySlug(data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    if (data.action === 'close_cash') {
      const session = db.sessions.find(
        (s) => s.table_id === data.tableId && s.status === 'active'
      );
      if (!session) {
        return NextResponse.json({ error: 'No active session for table' }, { status: 404 });
      }
      const fin = getSessionFinancials(session.id);
      if (fin.balance_due_paise > 0) {
        recordPaymentSuccess({
          restaurantSlug: data.restaurantSlug,
          sessionId: session.id,
          provider: 'cash',
          providerOrderId: `cash_pos_${Date.now()}`,
          providerPaymentId: `cash_pos_pay_${Date.now()}`,
          amountPaise: fin.balance_due_paise,
          tipPaise: 0,
          splitMode: 'all',
          guestIds: [],
          idempotencyKey: `cash_close_${session.id}_${Date.now()}`,
        });
      } else {
        session.status = 'closed';
        session.closed_at = new Date().toISOString();
        const tbl = db.tables.find((t) => t.id === data.tableId);
        if (tbl) tbl.state = 'free';
        persistDb(db);
      }

      db.auditLogs.unshift({
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: found.restaurant.id,
        actor_id: data.staffId,
        actor_name: data.staffName,
        action: 'table.close_cash',
        entity_type: 'table',
        entity_id: data.tableId,
        created_at: new Date().toISOString(),
      });
      persistDb(db);
      return NextResponse.json({ ok: true });
    }

    if (data.action === 'transfer') {
      const fromSession = db.sessions.find(
        (s) => s.table_id === data.fromTableId && s.status === 'active'
      );
      const toTable = db.tables.find((t) => t.id === data.toTableId);
      const fromTable = db.tables.find((t) => t.id === data.fromTableId);
      if (!fromSession || !toTable || !fromTable) {
        return NextResponse.json({ error: 'Invalid source or target table' }, { status: 404 });
      }
      fromSession.table_id = toTable.id;
      db.orders.forEach((o) => {
        if (o.session_id === fromSession.id) {
          o.table_id = toTable.id;
          o.table_code = toTable.code;
        }
      });
      db.tickets.forEach((t) => {
        if (db.orders.some((o) => o.id === t.order_id && o.session_id === fromSession.id)) {
          t.table_code = toTable.code;
        }
      });
      db.waiterCalls.forEach((c) => {
        if (c.session_id === fromSession.id) {
          c.table_id = toTable.id;
          c.table_code = toTable.code;
        }
      });
      fromTable.state = 'free';
      recomputeTableState(found.restaurant.id, toTable.id);
      db.auditLogs.unshift({
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: found.restaurant.id,
        actor_id: data.staffId,
        actor_name: data.staffName,
        action: 'table.transfer',
        entity_type: 'session',
        entity_id: fromSession.id,
        reason: `Transferred ${fromTable.code} -> ${toTable.code}`,
        created_at: new Date().toISOString(),
      });
      persistDb(db);
      publishRealtimeEvent({
        type: 'table.state_changed',
        restaurant_slug: found.restaurant.slug,
        payload: { fromTableId: fromTable.id, toTableId: toTable.id },
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true });
    }

    if (data.action === 'update_position') {
      const tbl = db.tables.find((t) => t.id === data.tableId);
      if (!tbl) return NextResponse.json({ error: 'Table not found' }, { status: 404 });
      tbl.pos_x = data.pos_x;
      tbl.pos_y = data.pos_y;
      persistDb(db);
      return NextResponse.json({ ok: true, table: tbl });
    }

    if (data.action === 'reset') {
      const tbl = db.tables.find((t) => t.id === data.tableId);
      if (tbl) {
        db.sessions.forEach((s) => {
          if (s.table_id === tbl.id && s.status === 'active') {
            s.status = 'closed';
            s.closed_at = new Date().toISOString();
          }
        });
        tbl.state = 'free';
        persistDb(db);
        publishRealtimeEvent({
          type: 'table.state_changed',
          restaurant_slug: found.restaurant.slug,
          table_code: tbl.code,
          payload: { table_id: tbl.id, table_code: tbl.code, state: 'free' },
          timestamp: new Date().toISOString(),
        });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed table action' },
      { status: 500 }
    );
  }
}
