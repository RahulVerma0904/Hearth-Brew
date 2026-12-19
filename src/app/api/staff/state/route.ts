import { NextRequest, NextResponse } from 'next/server';
import { findRestaurantBySlug, getDb, getSessionFinancials } from '@/db/store';

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('restaurant') || 'hearth-and-brew';
  const found = findRestaurantBySlug(slug);
  if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

  const db = getDb();
  const rid = found.restaurant.id;
  const tables = db.tables.filter((t) => t.restaurant_id === rid);
  const zones = db.zones.filter((z) => z.restaurant_id === rid).sort((a, b) => a.sort_order - b.sort_order);
  const sessions = db.sessions.filter((s) => s.restaurant_id === rid && s.status === 'active');
  const sessionIds = new Set(sessions.map((s) => s.id));
  const guests = db.guests.filter((g) => sessionIds.has(g.session_id));
  const orders = db.orders.filter((o) => sessionIds.has(o.session_id) && o.status !== 'cancelled');
  const waiterCalls = db.waiterCalls.filter((c) => c.restaurant_id === rid && c.status !== 'resolved');
  const categories = db.categories.filter((c) => c.restaurant_id === rid);
  const menuItems = db.menuItems.filter((m) => m.restaurant_id === rid);
  const staff = db.staff.filter((s) => s.restaurant_id === rid);

  const financialsBySession: Record<string, ReturnType<typeof getSessionFinancials>> = {};
  for (const s of sessions) {
    financialsBySession[s.id] = getSessionFinancials(s.id);
  }

  return NextResponse.json({
    restaurant: found.restaurant,
    settings: found.settings,
    zones,
    tables,
    sessions,
    guests,
    orders,
    waiterCalls,
    categories,
    menuItems,
    staff,
    financialsBySession,
  });
}
