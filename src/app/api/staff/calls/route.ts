import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findRestaurantBySlug, getDb, persistDb, recomputeTableState } from '@/db/store';
import { publishRealtimeEvent } from '@/lib/realtime';

const callPatchSchema = z.object({
  restaurantSlug: z.string(),
  callId: z.string(),
  action: z.enum(['acknowledge', 'resolve']),
  staffId: z.string(),
  staffName: z.string(),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = callPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid call update' }, { status: 400 });
    }
    const db = getDb();
    const found = findRestaurantBySlug(parsed.data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const call = db.waiterCalls.find((c) => c.id === parsed.data.callId);
    if (!call) return NextResponse.json({ error: 'Waiter call not found' }, { status: 404 });

    if (parsed.data.action === 'acknowledge') {
      call.status = 'acknowledged';
      call.assigned_staff_id = parsed.data.staffId;
      call.assigned_staff_name = parsed.data.staffName;
      call.acknowledged_at = new Date().toISOString();
    } else {
      call.status = 'resolved';
      call.resolved_at = new Date().toISOString();
    }

    const newState = recomputeTableState(found.restaurant.id, call.table_id);
    persistDb(db);

    publishRealtimeEvent({
      type: parsed.data.action === 'acknowledge' ? 'waiter_call.acknowledged' : 'waiter_call.resolved',
      restaurant_slug: found.restaurant.slug,
      table_code: call.table_code,
      payload: { call },
      timestamp: new Date().toISOString(),
    });
    publishRealtimeEvent({
      type: 'table.state_changed',
      restaurant_slug: found.restaurant.slug,
      table_code: call.table_code,
      payload: { table_id: call.table_id, table_code: call.table_code, state: newState },
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, call });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update call' },
      { status: 500 }
    );
  }
}
