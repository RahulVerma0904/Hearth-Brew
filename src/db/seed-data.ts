import type {
  AuditLog,
  Coupon,
  Deal,
  DemoLead,
  KitchenStation,
  KitchenTicket,
  MenuCategory,
  MenuItem,
  Order,
  Payment,
  Receipt,
  Restaurant,
  RestaurantSettings,
  RestaurantTable,
  Review,
  StaffProfile,
  TableSession,
  WaiterCall,
  Zone,
  Guest,
} from '@/types/domain';

export interface SandboxDatabase {
  restaurants: Restaurant[];
  settings: RestaurantSettings[];
  zones: Zone[];
  tables: RestaurantTable[];
  sessions: TableSession[];
  guests: Guest[];
  stations: KitchenStation[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  deals: Deal[];
  coupons: Coupon[];
  orders: Order[];
  tickets: KitchenTicket[];
  waiterCalls: WaiterCall[];
  payments: Payment[];
  receipts: Receipt[];
  reviews: Review[];
  staff: StaffProfile[];
  auditLogs: AuditLog[];
  demoLeads: DemoLead[];
  orderCounterByRestaurant: Record<string, number>;
}

export const DEFAULT_RESTAURANT_SLUG = 'hearth-and-brew';

export function createInitialSeedData(): SandboxDatabase {
  const now = new Date().toISOString();
  const hearthId = 'rest_hearth_and_brew';

  const restaurants: Restaurant[] = [
    {
      id: hearthId,
      slug: DEFAULT_RESTAURANT_SLUG,
      name: 'Hearth & Brew',
      tagline: 'Fiery & Specialty Coffee',
      logo_url: '',
      accent_color: '#FF5A2B',
      currency: 'INR',
      currency_symbol: '₹',
      timezone: 'Asia/Kolkata',
      created_at: now,
    },
  ];

  const settings: RestaurantSettings[] = [
    {
      restaurant_id: hearthId,
      address: 'Civil Lines, Gorakhpur, Uttar Pradesh 273001',
      gst_number: '09AAACH1234F1Z5',
      tax_rate_pct: 5,
      service_charge_pct: 5,
      wifi_ssid: 'HearthAndBrew_5G',
      wifi_password: 'freshlybrewed',
      languages: ['en', 'hi'],
      auto_accept_orders: true,
      sound_enabled: true,
      google_review_url: 'https://g.page/r/hearth-and-brew/review',
      sla_default_minutes: 15,
      sla_amber_minutes: 10,
      sla_red_minutes: 15,
      geofence_enabled: false,
      geofence_radius_m: 150,
    },
  ];

  const zones: Zone[] = [
    { id: 'zone_hb_main', restaurant_id: hearthId, name: 'Main Dining', sort_order: 1 },
    { id: 'zone_hb_patio', restaurant_id: hearthId, name: 'Garden Patio', sort_order: 2 },
  ];

  const tables: RestaurantTable[] = [
    { id: 'tbl_hb_1', restaurant_id: hearthId, zone_id: 'zone_hb_main', code: 'T1', label: 'Table 01', capacity: 2, pos_x: 40, pos_y: 40, qr_token_version: 1, state: 'free' },
    { id: 'tbl_hb_2', restaurant_id: hearthId, zone_id: 'zone_hb_main', code: 'T2', label: 'Table 02', capacity: 4, pos_x: 220, pos_y: 40, qr_token_version: 1, state: 'free' },
    { id: 'tbl_hb_3', restaurant_id: hearthId, zone_id: 'zone_hb_main', code: 'T3', label: 'Table 03', capacity: 4, pos_x: 400, pos_y: 40, qr_token_version: 1, state: 'free' },
    { id: 'tbl_hb_4', restaurant_id: hearthId, zone_id: 'zone_hb_patio', code: 'T4', label: 'Table 04', capacity: 6, pos_x: 40, pos_y: 200, qr_token_version: 1, state: 'free' },
    { id: 'tbl_hb_5', restaurant_id: hearthId, zone_id: 'zone_hb_patio', code: 'T5', label: 'Table 05', capacity: 4, pos_x: 220, pos_y: 200, qr_token_version: 1, state: 'free' },
    { id: 'tbl_hb_6', restaurant_id: hearthId, zone_id: 'zone_hb_patio', code: 'T6', label: 'Table 06', capacity: 2, pos_x: 400, pos_y: 200, qr_token_version: 1, state: 'free' },
  ];

  const stations: KitchenStation[] = [
    { id: 'st_hb_oven', restaurant_id: hearthId, name: 'Grill & Oven', slug: 'oven', sort_order: 1 },
    { id: 'st_hb_kitchen', restaurant_id: hearthId, name: 'Kitchen', slug: 'kitchen', sort_order: 2 },
    { id: 'st_hb_bar', restaurant_id: hearthId, name: 'Espresso & Bar', slug: 'bar', sort_order: 3 },
  ];

  const categories: MenuCategory[] = [
    { id: 'cat_hb_starters', restaurant_id: hearthId, name: 'Small Plates', name_hi: 'स्मॉल प्लेट्स', sort_order: 1, sla_minutes: 12, is_available: true },
    { id: 'cat_hb_mains', restaurant_id: hearthId, name: 'Wood-Fired & Mains', name_hi: 'मुख्य व्यंजन', sort_order: 2, sla_minutes: 15, is_available: true },
    { id: 'cat_hb_buns', restaurant_id: hearthId, name: 'Buns & Sourdough', name_hi: 'बन्स और ब्रेड', sort_order: 3, sla_minutes: 10, is_available: true },
    { id: 'cat_hb_drinks', restaurant_id: hearthId, name: 'Coffee & Drinks', name_hi: 'कॉफ़ी और पेय', sort_order: 4, sla_minutes: 6, is_available: true },
  ];

  const menuItems: MenuItem[] = [];

  const deals: Deal[] = [
    {
      id: 'deal_hb_coffee_hour',
      restaurant_id: hearthId,
      title: 'Coffee Hour · 15% Off Drinks',
      description: '15% off Flat White, Cold Brew & Coffee Drinks',
      type: 'happy_hour',
      discount_pct: 15,
      category_ids: ['cat_hb_drinks'],
      start_hour: 0,
      end_hour: 24,
      is_active: true,
    },
    {
      id: 'deal_hb_feast',
      restaurant_id: hearthId,
      title: 'Table Feast · ₹75 Off above ₹900',
      description: 'Automatic ₹75 off when your order subtotal crosses ₹900',
      type: 'flat',
      discount_paise: 7500,
      min_order_paise: 90000,
      is_active: true,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: 'coup_hb_welcome',
      restaurant_id: hearthId,
      code: 'HEARTH10',
      discount_type: 'percent',
      value: 10,
      min_order_paise: 25000,
      max_uses: 500,
      used_count: 8,
      expires_at: null,
      is_active: true,
    },
  ];

  const staff: StaffProfile[] = [
    { id: 'staff_hb_owner', restaurant_id: hearthId, name: 'Rahul Verma', email: 'owner@hearthandbrew.in', role: 'owner', pin: '1111', is_active: true },
    { id: 'staff_hb_mgr', restaurant_id: hearthId, name: 'Priya Nair', email: 'manager@hearthandbrew.in', role: 'manager', pin: '2222', is_active: true },
    { id: 'staff_hb_waiter', restaurant_id: hearthId, name: 'Vikram Singh', email: 'waiter@hearthandbrew.in', role: 'waiter', pin: '3333', is_active: true },
    { id: 'staff_hb_chef', restaurant_id: hearthId, name: 'Chef Kabir', email: 'kitchen@hearthandbrew.in', role: 'kitchen', pin: '4444', is_active: true },
  ];

  const reviews: Review[] = [
    {
      id: 'rev_hb_1',
      restaurant_id: hearthId,
      session_id: 'seed_sess_1',
      guest_id: null,
      rating: 5,
      tags: ['Food', 'Service'],
      comment: 'Smoked Burrata Margherita and Flat White arrived in 11 minutes — best sourdough in town!',
      manager_reply: 'Thank you! So glad you enjoyed the wood-fired pizza and coffee.',
      is_flagged: false,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'rev_hb_2',
      restaurant_id: hearthId,
      session_id: 'seed_sess_2',
      guest_id: null,
      rating: 4,
      tags: ['Ambience', 'Food'],
      comment: 'Ordered right from our table and split the bill in seconds.',
      manager_reply: null,
      is_flagged: false,
      created_at: new Date(Date.now() - 43200000).toISOString(),
    },
  ];

  return {
    restaurants,
    settings,
    zones,
    tables,
    sessions: [],
    guests: [],
    stations,
    categories,
    menuItems,
    deals,
    coupons,
    orders: [],
    tickets: [],
    waiterCalls: [],
    payments: [],
    receipts: [],
    reviews,
    staff,
    auditLogs: [],
    demoLeads: [],
    orderCounterByRestaurant: {
      [hearthId]: 14,
    },
  };
}
