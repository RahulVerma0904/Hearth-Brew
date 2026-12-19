-- =============================================================================
-- Multi-Tenant Restaurant Dine-In Platform: Postgres Schema + RLS
-- Scoped by restaurant_id on every tenant table
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE table_state AS ENUM ('free','seated','ordering','cooking','ready','needs_help','bill_requested','paid');
CREATE TYPE order_status AS ENUM ('received','accepted','cooking','ready','served','cancelled');
CREATE TYPE order_item_status AS ENUM ('pending','cooking','ready','served','rejected');
CREATE TYPE kitchen_ticket_status AS ENUM ('queued','cooking','ready','bumped','recalled');
CREATE TYPE waiter_call_reason AS ENUM ('water','cutlery','bill','help','other');
CREATE TYPE waiter_call_status AS ENUM ('open','acknowledged','resolved');
CREATE TYPE payment_provider_type AS ENUM ('razorpay','stripe','cash');
CREATE TYPE payment_status AS ENUM ('pending','succeeded','failed','refunded');
CREATE TYPE split_mode AS ENUM ('all','by_guest','equal','partial');
CREATE TYPE staff_role AS ENUM ('owner','manager','waiter','kitchen','cashier');
CREATE TYPE dietary_type AS ENUM ('veg','non_veg','jain');

-- 1. Restaurants & Settings
CREATE TABLE restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#FF5A2B',
  currency TEXT NOT NULL DEFAULT 'INR',
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE restaurant_settings (
  restaurant_id UUID PRIMARY KEY REFERENCES restaurants(id) ON DELETE CASCADE,
  address TEXT DEFAULT '',
  gst_number TEXT DEFAULT '',
  tax_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  service_charge_pct NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  wifi_ssid TEXT DEFAULT '',
  wifi_password TEXT DEFAULT '',
  languages JSONB NOT NULL DEFAULT '["en","hi"]'::jsonb,
  auto_accept_orders BOOLEAN NOT NULL DEFAULT true,
  sound_enabled BOOLEAN NOT NULL DEFAULT true,
  google_review_url TEXT DEFAULT '',
  sla_default_minutes INTEGER NOT NULL DEFAULT 15,
  sla_amber_minutes INTEGER NOT NULL DEFAULT 10,
  sla_red_minutes INTEGER NOT NULL DEFAULT 15,
  geofence_enabled BOOLEAN NOT NULL DEFAULT false,
  geofence_radius_m INTEGER NOT NULL DEFAULT 150
);

-- 2. Zones & Tables
CREATE TABLE zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  zone_id UUID REFERENCES zones(id) ON DELETE SET NULL,
  code TEXT NOT NULL,
  label TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 4,
  pos_x INTEGER NOT NULL DEFAULT 0,
  pos_y INTEGER NOT NULL DEFAULT 0,
  qr_token_version INTEGER NOT NULL DEFAULT 1,
  state table_state NOT NULL DEFAULT 'free',
  UNIQUE (restaurant_id, code)
);

CREATE TABLE table_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','closed')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  merged_into_session_id UUID REFERENCES table_sessions(id),
  notes TEXT DEFAULT ''
);

CREATE TABLE guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  chip_label TEXT NOT NULL,
  display_name TEXT NOT NULL,
  device_token TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Menu & Kitchen Stations
CREATE TABLE kitchen_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_hi TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  sla_minutes INTEGER NOT NULL DEFAULT 15,
  is_available BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  station_id UUID NOT NULL REFERENCES kitchen_stations(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  name_hi TEXT DEFAULT '',
  description TEXT DEFAULT '',
  description_hi TEXT DEFAULT '',
  price_paise INTEGER NOT NULL,
  image_url TEXT DEFAULT '',
  dietary_type dietary_type NOT NULL DEFAULT 'veg',
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  spice_levels_json JSONB NOT NULL DEFAULT '["Mild","Medium","Hot"]'::jsonb,
  stock_count INTEGER,
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE item_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_delta_paise INTEGER NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE item_modifiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_paise INTEGER NOT NULL DEFAULT 0,
  is_combo BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE allergens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL
);

-- 4. Deals, Coupons, Carts
CREATE TABLE deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  type TEXT NOT NULL CHECK (type IN ('combo','happy_hour','percent','flat','bogo')),
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent','flat')),
  value INTEGER NOT NULL,
  min_order_paise INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 100,
  used_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (restaurant_id, code)
);

CREATE TABLE carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  coupon_code TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Orders & Kitchen Tickets
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  order_number INTEGER NOT NULL,
  round_number INTEGER NOT NULL DEFAULT 1,
  placed_by_guest_id UUID REFERENCES guests(id),
  placed_by_staff_id UUID,
  status order_status NOT NULL DEFAULT 'received',
  subtotal_paise INTEGER NOT NULL,
  discount_paise INTEGER NOT NULL DEFAULT 0,
  tax_paise INTEGER NOT NULL DEFAULT 0,
  service_charge_paise INTEGER NOT NULL DEFAULT 0,
  tip_paise INTEGER NOT NULL DEFAULT 0,
  total_paise INTEGER NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  estimated_ready_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES guests(id),
  menu_item_id UUID NOT NULL REFERENCES menu_items(id),
  station_id UUID NOT NULL REFERENCES kitchen_stations(id),
  name TEXT NOT NULL,
  variant_name TEXT,
  spice_level TEXT,
  modifiers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price_paise INTEGER NOT NULL,
  total_paise INTEGER NOT NULL,
  status order_item_status NOT NULL DEFAULT 'pending'
);

CREATE TABLE kitchen_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  station_id UUID NOT NULL REFERENCES kitchen_stations(id),
  table_code TEXT NOT NULL,
  order_number INTEGER NOT NULL,
  status kitchen_ticket_status NOT NULL DEFAULT 'queued',
  eta_minutes INTEGER NOT NULL DEFAULT 15,
  started_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  bumped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Waiter Calls, Payments, Receipts, Reviews
CREATE TABLE waiter_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES guests(id),
  reason waiter_call_reason NOT NULL,
  note TEXT,
  status waiter_call_status NOT NULL DEFAULT 'open',
  assigned_staff_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  provider payment_provider_type NOT NULL,
  provider_order_id TEXT NOT NULL,
  provider_payment_id TEXT,
  amount_paise INTEGER NOT NULL,
  tip_paise INTEGER NOT NULL DEFAULT 0,
  status payment_status NOT NULL DEFAULT 'pending',
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE payment_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES guests(id),
  split_mode split_mode NOT NULL,
  amount_paise INTEGER NOT NULL,
  status payment_status NOT NULL DEFAULT 'pending'
);

CREATE TABLE receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL,
  recipient_email TEXT,
  payload_json JSONB NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES table_sessions(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES guests(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  comment TEXT DEFAULT '',
  manager_reply TEXT,
  is_flagged BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Staff, Roles, Audit, Analytics, Leads
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  name staff_role NOT NULL,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE (restaurant_id, name)
);

CREATE TABLE staff_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  auth_user_id UUID,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role staff_role NOT NULL,
  pin_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  reason TEXT,
  diff_json JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE demo_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  restaurant_name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  tables_count INTEGER DEFAULT 10,
  message TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_tables_restaurant ON tables(restaurant_id);
CREATE INDEX idx_orders_restaurant_session ON orders(restaurant_id, session_id);
CREATE INDEX idx_tickets_restaurant_station ON kitchen_tickets(restaurant_id, station_id, status);
CREATE INDEX idx_calls_restaurant_status ON waiter_calls(restaurant_id, status);
CREATE INDEX idx_menu_items_restaurant_cat ON menu_items(restaurant_id, category_id);
CREATE INDEX idx_analytics_restaurant_type ON analytics_events(restaurant_id, event_type, created_at);

-- Enable RLS on all tenant-scoped tables
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE kitchen_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE allergens ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE kitchen_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE waiter_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- Example RLS policy pattern (staff scoped by JWT restaurant_id claim; public read for menu/restaurant)
CREATE POLICY "Public read restaurants" ON restaurants FOR SELECT USING (true);
CREATE POLICY "Public read menu_categories" ON menu_categories FOR SELECT USING (true);
CREATE POLICY "Public read menu_items" ON menu_items FOR SELECT USING (true);

CREATE POLICY "Staff tenant isolation orders" ON orders
  FOR ALL USING (
    restaurant_id = (auth.jwt() ->> 'restaurant_id')::uuid
  );
CREATE POLICY "Staff tenant isolation tickets" ON kitchen_tickets
  FOR ALL USING (
    restaurant_id = (auth.jwt() ->> 'restaurant_id')::uuid
  );
CREATE POLICY "Staff tenant isolation staff" ON staff_profiles
  FOR ALL USING (
    restaurant_id = (auth.jwt() ->> 'restaurant_id')::uuid
  );
