import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import QRCode from 'qrcode';
import { findRestaurantBySlug, getDb, persistDb } from '@/db/store';
import { buildTableQrUrl } from '@/lib/qr';
import { publishRealtimeEvent } from '@/lib/realtime';
import { env } from '@/lib/env';

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get('restaurant') || 'hearth-and-brew';
  const db = getDb();
  const found = findRestaurantBySlug(slug);
  if (!found) {
    return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
  }
  const rid = found.restaurant.id;
  const origin = req.nextUrl.origin || env.NEXT_PUBLIC_APP_URL;

  const tables = db.tables.filter((t) => t.restaurant_id === rid);
  const qrLinks = await Promise.all(
    tables.map(async (t) => {
      const url = buildTableQrUrl(origin, found.restaurant.slug, t.code, t.qr_token_version);
      const dataUrl = await QRCode.toDataURL(url, { width: 256, margin: 1 });
      const svg = await QRCode.toString(url, { type: 'svg', margin: 1 });
      return { tableId: t.id, code: t.code, label: t.label, url, dataUrl, svg };
    })
  );

  const orders = db.orders.filter((o) => o.restaurant_id === rid && o.status !== 'cancelled');
  const payments = db.payments.filter((p) => p.restaurant_id === rid && p.status === 'succeeded');
  const tickets = db.tickets.filter((t) => t.restaurant_id === rid);
  const calls = db.waiterCalls.filter((c) => c.restaurant_id === rid);
  const reviews = db.reviews.filter((r) => r.restaurant_id === rid);
  const menuItems = db.menuItems.filter((m) => m.restaurant_id === rid);
  const categories = db.categories.filter((c) => c.restaurant_id === rid);
  const stations = db.stations.filter((s) => s.restaurant_id === rid);
  const deals = db.deals.filter((d) => d.restaurant_id === rid);
  const coupons = db.coupons.filter((c) => c.restaurant_id === rid);
  const staff = db.staff.filter((s) => s.restaurant_id === rid);
  const zones = db.zones.filter((z) => z.restaurant_id === rid);
  const guests = db.guests.filter((g) => g.restaurant_id === rid && g.marketing_opt_in);

  const totalRevenuePaise = orders.reduce((s, o) => s + o.total_paise, 0);
  const avgTicketPaise = orders.length > 0 ? Math.round(totalRevenuePaise / orders.length) : 0;

  // Top dishes
  const dishCounts = new Map<string, { name: string; count: number; revenuePaise: number }>();
  for (const o of orders) {
    for (const item of o.items) {
      if (item.status === 'rejected') continue;
      const cur = dishCounts.get(item.menu_item_id) ?? { name: item.name, count: 0, revenuePaise: 0 };
      cur.count += item.quantity;
      cur.revenuePaise += item.total_paise;
      dishCounts.set(item.menu_item_id, cur);
    }
  }
  const topDishes = Array.from(dishCounts.values()).sort((a, b) => b.count - a.count);

  const resolvedCalls = calls.filter((c) => c.acknowledged_at);
  const avgWaiterResponseSec =
    resolvedCalls.length > 0
      ? Math.round(
          resolvedCalls.reduce(
            (s, c) =>
              s + (new Date(c.acknowledged_at!).getTime() - new Date(c.created_at).getTime()) / 1000,
            0
          ) / resolvedCalls.length
        )
      : 42;

  const readyTickets = tickets.filter((t) => t.ready_at && t.started_at);
  const avgPrepMinutes =
    readyTickets.length > 0
      ? Math.round(
          readyTickets.reduce(
            (s, t) => s + (new Date(t.ready_at!).getTime() - new Date(t.started_at!).getTime()) / 60000,
            0
          ) / readyTickets.length
        )
      : 11;

  return NextResponse.json({
    restaurants: db.restaurants,
    restaurant: found.restaurant,
    settings: found.settings,
    zones,
    tables,
    qrLinks,
    stations,
    categories,
    menuItems,
    deals,
    coupons,
    staff,
    reviews,
    optInCustomers: guests,
    analytics: {
      totalRevenuePaise,
      totalOrders: orders.length,
      avgTicketPaise,
      avgPrepMinutes,
      avgWaiterResponseSec,
      topDishes,
      paymentMix: {
        razorpay: payments.filter((p) => p.provider === 'razorpay').length,
        cash: payments.filter((p) => p.provider === 'cash').length,
        stripe: payments.filter((p) => p.provider === 'stripe').length,
      },
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = body.action as string;
    const db = getDb();

    if (action === 'create_restaurant') {
      const name = String(body.name || '').trim();
      const slug =
        String(body.slug || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '-') ||
        name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!name || db.restaurants.some((r) => r.slug === slug)) {
        return NextResponse.json({ error: 'Name required or slug already exists' }, { status: 400 });
      }
      const rid = `rest_${crypto.randomBytes(5).toString('hex')}`;
      const restaurant = {
        id: rid,
        slug,
        name,
        tagline: String(body.tagline || 'Dine-In Kitchen'),
        logo_url: String(body.logo_url || ''),
        accent_color: String(body.accent_color || '#FF5A2B'),
        currency: String(body.currency || 'INR'),
        currency_symbol: String(body.currency_symbol || '₹'),
        timezone: 'Asia/Kolkata',
        created_at: new Date().toISOString(),
      };
      db.restaurants.push(restaurant);
      db.settings.push({
        restaurant_id: rid,
        address: String(body.address || ''),
        gst_number: String(body.gst_number || ''),
        tax_rate_pct: Number(body.tax_rate_pct ?? 5),
        service_charge_pct: Number(body.service_charge_pct ?? 5),
        wifi_ssid: String(body.wifi_ssid || `${name.replace(/\s+/g, '')}_Guest`),
        wifi_password: String(body.wifi_password || 'welcome123'),
        languages: ['en', 'hi'],
        auto_accept_orders: true,
        sound_enabled: true,
        google_review_url: '',
        sla_default_minutes: 15,
        sla_amber_minutes: 10,
        sla_red_minutes: 15,
        geofence_enabled: false,
        geofence_radius_m: 150,
      });
      const zoneId = `zone_${crypto.randomBytes(4).toString('hex')}`;
      db.zones.push({ id: zoneId, restaurant_id: rid, name: 'Main Floor', sort_order: 1 });
      const tableCount = Math.min(20, Math.max(1, Number(body.tables_count ?? 4)));
      for (let i = 1; i <= tableCount; i++) {
        db.tables.push({
          id: `tbl_${crypto.randomBytes(4).toString('hex')}`,
          restaurant_id: rid,
          zone_id: zoneId,
          code: `T${i}`,
          label: `Table ${String(i).padStart(2, '0')}`,
          capacity: 4,
          pos_x: ((i - 1) % 3) * 180 + 40,
          pos_y: Math.floor((i - 1) / 3) * 140 + 40,
          qr_token_version: 1,
          state: 'free',
        });
      }
      const stId = `st_${crypto.randomBytes(4).toString('hex')}`;
      db.stations.push({ id: stId, restaurant_id: rid, name: 'Main Kitchen', slug: 'kitchen', sort_order: 1 });
      const catId = `cat_${crypto.randomBytes(4).toString('hex')}`;
      db.categories.push({ id: catId, restaurant_id: rid, name: 'Signatures', name_hi: 'विशेष व्यंजन', sort_order: 1, sla_minutes: 12, is_available: true });
      db.staff.push({
        id: `staff_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: rid,
        name: 'Owner',
        email: `owner@${slug}.in`,
        role: 'owner',
        pin: '1111',
        is_active: true,
      });
      db.orderCounterByRestaurant[rid] = 0;
      persistDb(db);
      return NextResponse.json({ ok: true, restaurant }, { status: 201 });
    }

    const slug = String(body.restaurantSlug || 'hearth-and-brew');
    const found = findRestaurantBySlug(slug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });
    const rid = found.restaurant.id;

    if (action === 'add_menu_item') {
      const catId = String(body.category_id || db.categories.find((c) => c.restaurant_id === rid)?.id || '');
      const stId = String(body.station_id || db.stations.find((s) => s.restaurant_id === rid)?.id || '');
      const itemId = `item_${crypto.randomBytes(4).toString('hex')}`;
      const pricePaise = Math.round(Number(body.price_rupees || 200) * 100);
      const item = {
        id: itemId,
        restaurant_id: rid,
        category_id: catId,
        station_id: stId,
        name: String(body.name || 'New Dish'),
        name_hi: String(body.name_hi || body.name || 'नया व्यंजन'),
        description: String(body.description || 'Chef special preparation.'),
        description_hi: String(body.description_hi || ''),
        price_paise: pricePaise,
        image_url: String(
          body.image_url ||
            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
        ),
        dietary_type: (body.dietary_type as 'veg' | 'non_veg' | 'jain') || 'veg',
        tags: [] as ('bestseller' | 'chefs_pick')[],
        allergens: Array.isArray(body.allergens) ? (body.allergens as string[]) : [],
        spice_levels: ['Mild', 'Medium', 'Hot'] as ('Mild' | 'Medium' | 'Hot')[],
        variants: [
          {
            id: `v_${crypto.randomBytes(3).toString('hex')}`,
            restaurant_id: rid,
            item_id: itemId,
            name: 'Regular',
            price_delta_paise: 0,
            is_default: true,
          },
        ],
        modifiers: [],
        stock_count: body.stock_count ? Number(body.stock_count) : null,
        is_available: true,
        sort_order: db.menuItems.filter((m) => m.restaurant_id === rid).length + 1,
      };
      db.menuItems.push(item);
      persistDb(db);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    if (action === 'edit_menu_item') {
      const item = db.menuItems.find((m) => m.id === body.itemId && m.restaurant_id === rid);
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      if (body.name !== undefined) item.name = String(body.name).trim() || item.name;
      if (body.name_hi !== undefined) item.name_hi = String(body.name_hi).trim();
      if (body.price_rupees !== undefined) {
        item.price_paise = Math.round(Number(body.price_rupees) * 100);
      }
      if (body.category_id !== undefined) item.category_id = String(body.category_id);
      if (body.station_id !== undefined) item.station_id = String(body.station_id);
      if (body.dietary_type !== undefined) {
        item.dietary_type = body.dietary_type as 'veg' | 'non_veg' | 'jain';
      }
      if (Array.isArray(body.allergens)) {
        item.allergens = body.allergens as string[];
      }
      if (body.stock_count !== undefined) {
        item.stock_count = body.stock_count === null || body.stock_count === '' ? null : Number(body.stock_count);
      }
      if (body.description !== undefined) item.description = String(body.description);
      persistDb(db);
      publishRealtimeEvent({
        type: 'menu.availability_changed',
        restaurant_slug: found.restaurant.slug,
        payload: { menu_item_id: item.id, updated: true },
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true, item });
    }

    if (action === 'delete_menu_item') {
      const idx = db.menuItems.findIndex((m) => m.id === body.itemId && m.restaurant_id === rid);
      if (idx === -1) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      const [removed] = db.menuItems.splice(idx, 1);
      persistDb(db);
      publishRealtimeEvent({
        type: 'menu.availability_changed',
        restaurant_slug: found.restaurant.slug,
        payload: { menu_item_id: removed.id, deleted: true },
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true, deletedId: removed.id });
    }

    if (action === 'add_category') {
      const catName = String(body.name || '').trim();
      if (!catName) return NextResponse.json({ error: 'Category name required' }, { status: 400 });
      const cat = {
        id: `cat_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: rid,
        name: catName,
        name_hi: String(body.name_hi || catName),
        sort_order: db.categories.filter((c) => c.restaurant_id === rid).length + 1,
        sla_minutes: Number(body.sla_minutes ?? 12),
        is_available: true,
      };
      db.categories.push(cat);
      persistDb(db);
      return NextResponse.json({ ok: true, category: cat }, { status: 201 });
    }

    if (action === 'delete_category') {
      const catIdx = db.categories.findIndex((c) => c.id === body.categoryId && c.restaurant_id === rid);
      if (catIdx === -1) return NextResponse.json({ error: 'Category not found' }, { status: 404 });
      const [removedCat] = db.categories.splice(catIdx, 1);
      db.menuItems = db.menuItems.filter(
        (m) => !(m.restaurant_id === rid && m.category_id === removedCat.id)
      );
      persistDb(db);
      return NextResponse.json({ ok: true, deletedCategoryId: removedCat.id });
    }

    if (action === 'toggle_availability') {
      const item = db.menuItems.find((m) => m.id === body.itemId && m.restaurant_id === rid);
      if (!item) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      item.is_available = Boolean(body.is_available);
      if (item.is_available && item.stock_count === 0) item.stock_count = 10;
      persistDb(db);
      publishRealtimeEvent({
        type: 'menu.availability_changed',
        restaurant_slug: found.restaurant.slug,
        payload: { menu_item_id: item.id, is_available: item.is_available },
        timestamp: new Date().toISOString(),
      });
      return NextResponse.json({ ok: true, item });
    }

    if (action === 'update_settings') {
      Object.assign(found.settings, body.settings || {});
      if (body.restaurant) {
        Object.assign(found.restaurant, body.restaurant);
      }
      persistDb(db);
      return NextResponse.json({ ok: true, restaurant: found.restaurant, settings: found.settings });
    }

    if (action === 'add_deal') {
      const deal = {
        id: `deal_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: rid,
        title: String(body.title || 'Special Offer'),
        description: String(body.description || ''),
        type: (body.type as 'percent' | 'flat' | 'happy_hour' | 'combo' | 'bogo') || 'percent',
        discount_pct: body.discount_pct ? Number(body.discount_pct) : undefined,
        discount_paise: body.discount_paise ? Number(body.discount_paise) : undefined,
        is_active: true,
      };
      db.deals.push(deal);
      persistDb(db);
      return NextResponse.json({ ok: true, deal }, { status: 201 });
    }

    if (action === 'regenerate_qr') {
      const tbl = db.tables.find((t) => t.id === body.tableId && t.restaurant_id === rid);
      if (!tbl) return NextResponse.json({ error: 'Table not found' }, { status: 404 });
      tbl.qr_token_version += 1;
      persistDb(db);
      return NextResponse.json({ ok: true, table: tbl });
    }

    if (action === 'add_staff') {
      const member = {
        id: `staff_${crypto.randomBytes(4).toString('hex')}`,
        restaurant_id: rid,
        name: String(body.name || 'Staff Member'),
        email: String(body.email || `staff_${Date.now()}@${slug}.in`),
        role: (body.role as 'owner' | 'manager' | 'waiter' | 'kitchen' | 'cashier') || 'waiter',
        pin: String(body.pin || '5555'),
        is_active: true,
      };
      db.staff.push(member);
      persistDb(db);
      return NextResponse.json({ ok: true, staff: member }, { status: 201 });
    }

    if (action === 'toggle_staff_access') {
      const member = db.staff.find((s) => s.id === body.staffId && s.restaurant_id === rid);
      if (!member) return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
      if (member.role === 'owner') {
        return NextResponse.json({ error: 'Owner access cannot be revoked' }, { status: 400 });
      }
      member.is_active = Boolean(body.is_active);
      persistDb(db);
      return NextResponse.json({ ok: true, staff: member });
    }

    if (action === 'reply_review') {
      const rev = db.reviews.find((r) => r.id === body.reviewId && r.restaurant_id === rid);
      if (!rev) return NextResponse.json({ error: 'Review not found' }, { status: 404 });
      rev.manager_reply = String(body.reply || '');
      persistDb(db);
      return NextResponse.json({ ok: true, review: rev });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin action failed' },
      { status: 500 }
    );
  }
}
