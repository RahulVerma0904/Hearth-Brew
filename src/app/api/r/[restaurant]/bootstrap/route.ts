import { NextRequest, NextResponse } from 'next/server';
import {
  findRestaurantBySlug,
  getDb,
  getOrCreateGuest,
  getOrCreateTableSession,
  getSessionFinancials,
} from '@/db/store';
import { verifyQrToken } from '@/lib/qr';
import { isSandboxMode } from '@/lib/env';
import { computeSplitByGuest } from '@/lib/pricing';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  const { restaurant: slug } = await context.params;
  const tableCode = req.nextUrl.searchParams.get('table') || 'T5';
  const token = req.nextUrl.searchParams.get('t');
  const deviceToken = req.nextUrl.searchParams.get('device') || `dev_${Date.now()}`;
  const guestName = req.nextUrl.searchParams.get('name') || undefined;

  const found = findRestaurantBySlug(slug);
  if (!found) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
  }

  const db = getDb();
  const table = db.tables.find(
    (t) => t.restaurant_id === found.restaurant.id && t.code.toUpperCase() === tableCode.toUpperCase()
  );
  if (!table) {
    return NextResponse.json({ error: 'Table not found' }, { status: 404 });
  }

  // Verify signed QR token if provided (if omitted in demo mode, allow with warning flag; if provided and invalid, reject)
  let tokenValid = true;
  let tokenError: string | undefined;
  if (token) {
    const check = verifyQrToken(found.restaurant.slug, table.code, token, table.qr_token_version);
    tokenValid = check.valid;
    tokenError = check.reason;
  }

  if (!tokenValid) {
    return NextResponse.json(
      {
        error: 'Invalid or expired table QR code',
        reason: tokenError,
        restaurant: found.restaurant,
        table,
      },
      { status: 403 }
    );
  }

  const { session } = getOrCreateTableSession(found.restaurant.id, table.id);
  const currentGuest = getOrCreateGuest(found.restaurant.id, session.id, deviceToken, guestName);

  const sessionGuests = db.guests.filter((g) => g.session_id === session.id);
  const categories = db.categories
    .filter((c) => c.restaurant_id === found.restaurant.id && c.is_available)
    .sort((a, b) => a.sort_order - b.sort_order);
  const menuItems = db.menuItems
    .filter((m) => m.restaurant_id === found.restaurant.id)
    .sort((a, b) => a.sort_order - b.sort_order);
  const stations = db.stations.filter((s) => s.restaurant_id === found.restaurant.id);
  const deals = db.deals.filter((d) => d.restaurant_id === found.restaurant.id && d.is_active);
  const orders = db.orders.filter(
    (o) => o.session_id === session.id && o.status !== 'cancelled'
  );
  const waiterCalls = db.waiterCalls.filter(
    (c) => c.session_id === session.id && c.status !== 'resolved'
  );
  const financials = getSessionFinancials(session.id);
  const guestShares = computeSplitByGuest(orders);
  const receipts = db.receipts.filter((r) => r.session_id === session.id);

  return NextResponse.json({
    sandbox: isSandboxMode(),
    restaurant: found.restaurant,
    settings: found.settings,
    table,
    session,
    currentGuest,
    sessionGuests,
    categories,
    menuItems,
    stations,
    deals,
    orders,
    waiterCalls,
    financials,
    guestShares,
    receipts,
  });
}
