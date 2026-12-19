export type TableState =
  | 'free'
  | 'seated'
  | 'ordering'
  | 'cooking'
  | 'ready'
  | 'needs_help'
  | 'bill_requested'
  | 'paid';

export type OrderStatus =
  | 'received'
  | 'accepted'
  | 'cooking'
  | 'ready'
  | 'served'
  | 'cancelled';

export type OrderItemStatus =
  | 'pending'
  | 'cooking'
  | 'ready'
  | 'served'
  | 'rejected';

export type KitchenTicketStatus =
  | 'queued'
  | 'cooking'
  | 'ready'
  | 'bumped'
  | 'recalled';

export type WaiterCallReason = 'water' | 'cutlery' | 'bill' | 'help' | 'other';
export type WaiterCallStatus = 'open' | 'acknowledged' | 'resolved';

export type PaymentProviderType = 'razorpay' | 'stripe' | 'cash';
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';
export type SplitMode = 'all' | 'by_guest' | 'equal' | 'partial';

export type StaffRole = 'owner' | 'manager' | 'waiter' | 'kitchen' | 'cashier';
export type DietaryType = 'veg' | 'non_veg' | 'jain';
export type SpiceLevel = 'Mild' | 'Medium' | 'Hot';

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  logo_url: string;
  accent_color: string;
  currency: string;
  currency_symbol: string;
  timezone: string;
  created_at: string;
}

export interface RestaurantSettings {
  restaurant_id: string;
  address: string;
  gst_number: string;
  tax_rate_pct: number;
  service_charge_pct: number;
  wifi_ssid: string;
  wifi_password: string;
  languages: ('en' | 'hi')[];
  auto_accept_orders: boolean;
  sound_enabled: boolean;
  google_review_url: string;
  sla_default_minutes: number;
  sla_amber_minutes: number;
  sla_red_minutes: number;
  geofence_enabled: boolean;
  geofence_radius_m: number;
}

export interface Zone {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order: number;
}

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  zone_id: string;
  code: string; // e.g. T1..T6
  label: string; // e.g. "Table 05"
  capacity: number;
  pos_x: number;
  pos_y: number;
  qr_token_version: number;
  state: TableState;
}

export interface TableSession {
  id: string;
  restaurant_id: string;
  table_id: string;
  status: 'active' | 'closed';
  opened_at: string;
  closed_at: string | null;
  merged_into_session_id: string | null;
  notes?: string;
}

export interface Guest {
  id: string;
  restaurant_id: string;
  session_id: string;
  chip_label: string; // A, R, S...
  display_name: string;
  device_token: string;
  email?: string;
  phone?: string;
  marketing_opt_in: boolean;
  created_at: string;
}

export interface KitchenStation {
  id: string;
  restaurant_id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  name_hi: string;
  sort_order: number;
  sla_minutes: number;
  is_available: boolean;
}

export interface ItemVariant {
  id: string;
  restaurant_id: string;
  item_id: string;
  name: string; // Half | Full | Regular | Large
  price_delta_paise: number;
  is_default: boolean;
}

export interface ItemModifier {
  id: string;
  restaurant_id: string;
  item_id: string;
  name: string;
  price_paise: number;
  is_combo: boolean;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  station_id: string;
  name: string;
  name_hi: string;
  description: string;
  description_hi: string;
  price_paise: number;
  image_url: string;
  dietary_type: DietaryType;
  tags: ('bestseller' | 'chefs_pick')[];
  allergens: string[];
  spice_levels: SpiceLevel[];
  variants: ItemVariant[];
  modifiers: ItemModifier[];
  stock_count: number | null; // null = unlimited
  is_available: boolean;
  sort_order: number;
}

export interface Deal {
  id: string;
  restaurant_id: string;
  title: string;
  description: string;
  type: 'combo' | 'happy_hour' | 'percent' | 'flat' | 'bogo';
  discount_pct?: number;
  discount_paise?: number;
  category_ids?: string[];
  item_ids?: string[];
  min_order_paise?: number;
  start_hour?: number; // 0..23
  end_hour?: number; // 0..23
  is_active: boolean;
}

export interface Coupon {
  id: string;
  restaurant_id: string;
  code: string;
  discount_type: 'percent' | 'flat';
  value: number; // pct or paise
  min_order_paise: number;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
}

export interface CartItemInput {
  cart_item_id: string;
  menu_item_id: string;
  name: string;
  variant_name?: string;
  spice_level?: SpiceLevel;
  modifier_names: string[];
  unit_price_paise: number;
  quantity: number;
  notes?: string;
  guest_id: string;
  guest_chip: string;
}

export interface OrderItem {
  id: string;
  restaurant_id: string;
  order_id: string;
  guest_id: string;
  guest_chip: string;
  menu_item_id: string;
  station_id: string;
  name: string;
  variant_name?: string;
  spice_level?: SpiceLevel;
  modifiers: string[];
  allergens: string[];
  notes?: string;
  quantity: number;
  unit_price_paise: number;
  total_paise: number;
  status: OrderItemStatus;
  rejection_reason?: string;
}

export interface Order {
  id: string;
  restaurant_id: string;
  session_id: string;
  table_id: string;
  table_code: string;
  order_number: number;
  round_number: number;
  placed_by_guest_id: string | null;
  placed_by_staff_id: string | null;
  status: OrderStatus;
  items: OrderItem[];
  subtotal_paise: number;
  discount_paise: number;
  tax_paise: number;
  service_charge_paise: number;
  tip_paise: number;
  total_paise: number;
  applied_deals: string[];
  coupon_code?: string;
  estimated_ready_at: string | null;
  idempotency_key: string;
  created_at: string;
}

export interface KitchenTicket {
  id: string;
  restaurant_id: string;
  order_id: string;
  station_id: string;
  table_code: string;
  order_number: number;
  round_number: number;
  status: KitchenTicketStatus;
  eta_minutes: number;
  started_at: string | null;
  ready_at: string | null;
  bumped_at: string | null;
  created_at: string;
}

export interface WaiterCall {
  id: string;
  restaurant_id: string;
  session_id: string;
  table_id: string;
  table_code: string;
  guest_id: string | null;
  reason: WaiterCallReason;
  note?: string;
  status: WaiterCallStatus;
  assigned_staff_id: string | null;
  assigned_staff_name: string | null;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
}

export interface Payment {
  id: string;
  restaurant_id: string;
  session_id: string;
  provider: PaymentProviderType;
  provider_order_id: string;
  provider_payment_id: string | null;
  amount_paise: number;
  tip_paise: number;
  split_mode: SplitMode;
  guest_ids: string[];
  status: PaymentStatus;
  idempotency_key: string;
  created_at: string;
}

export interface Receipt {
  id: string;
  restaurant_id: string;
  session_id: string;
  payment_id: string;
  receipt_number: string;
  recipient_email: string | null;
  total_paise: number;
  sent_at: string;
}

export interface Review {
  id: string;
  restaurant_id: string;
  session_id: string;
  guest_id: string | null;
  rating: number;
  tags: string[];
  comment: string;
  manager_reply: string | null;
  is_flagged: boolean;
  created_at: string;
}

export interface StaffProfile {
  id: string;
  restaurant_id: string;
  name: string;
  email: string;
  role: StaffRole;
  pin: string; // 4-digit PIN (hashed in production)
  is_active: boolean;
}

export interface AuditLog {
  id: string;
  restaurant_id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  reason?: string;
  created_at: string;
}

export interface DemoLead {
  id: string;
  name: string;
  email: string;
  restaurant_name: string;
  phone: string;
  tables_count: number;
  message: string;
  created_at: string;
}

export type RealtimeEventType =
  | 'order.created'
  | 'order.item.status_changed'
  | 'ticket.updated'
  | 'waiter_call.created'
  | 'waiter_call.acknowledged'
  | 'waiter_call.resolved'
  | 'table.state_changed'
  | 'payment.succeeded'
  | 'menu.availability_changed'
  | 'review.created';

export interface RealtimeEvent {
  type: RealtimeEventType;
  restaurant_slug: string;
  table_code?: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
