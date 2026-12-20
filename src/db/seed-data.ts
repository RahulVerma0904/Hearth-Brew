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
      tax_rate_pct: 0,
      service_charge_pct: 3,
      wifi_ssid: 'HearthAndBrew_5G',
      wifi_password: 'freshlybrewed',
      languages: ['en'],
      auto_accept_orders: true,
      sound_enabled: true,
      google_review_url: 'https://g.page/r/hearth-and-brew/review',
      sla_default_minutes: 10,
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
    { id: 'cat_hb_starters', restaurant_id: hearthId, name: 'Snacks', name_hi: '', sort_order: 1, sla_minutes: 12, is_available: true },
    { id: 'cat_hb_mains', restaurant_id: hearthId, name: 'Main Course', name_hi: '', sort_order: 2, sla_minutes: 15, is_available: true },
    { id: 'cat_hb_buns', restaurant_id: hearthId, name: 'Desserts', name_hi: '', sort_order: 3, sla_minutes: 10, is_available: true },
    { id: 'cat_hb_drinks', restaurant_id: hearthId, name: 'Coffee & Drinks', name_hi: '', sort_order: 4, sla_minutes: 6, is_available: true },
  ];

  const menuItems: MenuItem[] = [
    // Snacks (3)
    {
      id: 'item_hb_crispy_corn',
      restaurant_id: hearthId,
      category_id: 'cat_hb_starters',
      station_id: 'st_hb_kitchen',
      name: 'Crispy Corn Pepper',
      name_hi: '',
      description: 'Golden sweet corn kernels tossed with cracked black pepper, scallions & lime.',
      description_hi: '',
      price_paise: 18000,
      image_url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller'],
      allergens: [],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [{ id: 'v_cc_reg', restaurant_id: hearthId, item_id: 'item_hb_crispy_corn', name: 'Regular', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_truffle_fries',
      restaurant_id: hearthId,
      category_id: 'cat_hb_starters',
      station_id: 'st_hb_kitchen',
      name: 'Peri-Peri Truffle Fries',
      name_hi: '',
      description: 'Hand-cut crispy fries dusted with house peri-peri spice & parmesan.',
      description_hi: '',
      price_paise: 22000,
      image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: [],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [
        { id: 'v_tf_reg', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Regular', price_delta_paise: 0, is_default: true },
        { id: 'v_tf_lg', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Large', price_delta_paise: 9000, is_default: false },
      ],
      modifiers: [{ id: 'm_tf_dip', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Garlic Aioli Dip', price_paise: 3000, is_combo: false }],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_paneer_tikka',
      restaurant_id: hearthId,
      category_id: 'cat_hb_starters',
      station_id: 'st_hb_oven',
      name: 'Tandoori Paneer Tikka',
      name_hi: '',
      description: 'Fire-roasted cottage cheese cubes marinated in hung curd, Kashmiri chilli & mint.',
      description_hi: '',
      price_paise: 26000,
      image_url: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['chefs_pick'],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [{ id: 'v_pt_reg', restaurant_id: hearthId, item_id: 'item_hb_paneer_tikka', name: '6 Pcs', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 3,
    },
    // Main Course (3)
    {
      id: 'item_hb_paneer_butter_masala',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_kitchen',
      name: 'Paneer Butter Masala',
      name_hi: '',
      description: 'Rich tomato-cashew makhani gravy simmered with soft paneer & cultured butter.',
      description_hi: '',
      price_paise: 32000,
      image_url: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller'],
      allergens: ['Dairy', 'Nuts'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [
        { id: 'v_pbm_half', restaurant_id: hearthId, item_id: 'item_hb_paneer_butter_masala', name: 'Half', price_delta_paise: 0, is_default: true },
        { id: 'v_pbm_full', restaurant_id: hearthId, item_id: 'item_hb_paneer_butter_masala', name: 'Full', price_delta_paise: 15000, is_default: false },
      ],
      modifiers: [{ id: 'm_pbm_naan', restaurant_id: hearthId, item_id: 'item_hb_paneer_butter_masala', name: 'Add 2 Butter Naan', price_paise: 9000, is_combo: true }],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_woodfired_pizza',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_oven',
      name: 'Smoked Burrata Margherita',
      name_hi: '',
      description: '48-hour fermented sourdough crust, San Marzano tomatoes, fresh mozzarella & basil.',
      description_hi: '',
      price_paise: 45000,
      image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['chefs_pick'],
      allergens: ['Gluten', 'Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [
        { id: 'v_wp_9', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: '9" Personal', price_delta_paise: 0, is_default: true },
        { id: 'v_wp_12', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: '12" Large', price_delta_paise: 18000, is_default: false },
      ],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_herb_chicken',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_oven',
      name: 'Chargrilled Herb Chicken',
      name_hi: '',
      description: 'Hearth-roasted free-range chicken breast with roasted garlic mash & pepper jus.',
      description_hi: '',
      price_paise: 48000,
      image_url: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'non_veg',
      tags: [],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [{ id: 'v_hc_reg', restaurant_id: hearthId, item_id: 'item_hb_herb_chicken', name: 'Regular', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 3,
    },
    // Desserts (3)
    {
      id: 'item_hb_brownie',
      restaurant_id: hearthId,
      category_id: 'cat_hb_buns',
      station_id: 'st_hb_oven',
      name: 'Warm Chocolate Brownie',
      name_hi: '',
      description: '70% dark chocolate fudge brownie served warm with vanilla bean gelato.',
      description_hi: '',
      price_paise: 19000,
      image_url: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller'],
      allergens: ['Gluten', 'Dairy'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_br_1', restaurant_id: hearthId, item_id: 'item_hb_brownie', name: 'Single', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_tiramisu',
      restaurant_id: hearthId,
      category_id: 'cat_hb_buns',
      station_id: 'st_hb_kitchen',
      name: 'Espresso Tiramisu',
      name_hi: '',
      description: 'House-baked savoiardi soaked in fresh espresso, layered with mascarpone cream.',
      description_hi: '',
      price_paise: 26000,
      image_url: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['chefs_pick'],
      allergens: ['Dairy', 'Gluten'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_tm_1', restaurant_id: hearthId, item_id: 'item_hb_tiramisu', name: 'Single Jar', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_gulab_jamun',
      restaurant_id: hearthId,
      category_id: 'cat_hb_buns',
      station_id: 'st_hb_kitchen',
      name: 'Classic Gulab Jamun',
      name_hi: '',
      description: 'Warm khoya dumplings steeped in saffron-cardamom syrup & crushed pistachios.',
      description_hi: '',
      price_paise: 12000,
      image_url: 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: [],
      allergens: ['Dairy', 'Nuts', 'Gluten'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_gj_2', restaurant_id: hearthId, item_id: 'item_hb_gulab_jamun', name: '2 Pcs', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 3,
    },
    // Coffee & Drinks (3)
    {
      id: 'item_hb_flat_white',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Single-Origin Flat White',
      name_hi: '',
      description: 'Chikmagalur arabica double ristretto with silky steamed microfoam.',
      description_hi: '',
      price_paise: 21000,
      image_url: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: ['bestseller'],
      allergens: ['Dairy'],
      spice_levels: ['Mild'],
      variants: [
        { id: 'v_fw_reg', restaurant_id: hearthId, item_id: 'item_hb_flat_white', name: 'Regular', price_delta_paise: 0, is_default: true },
        { id: 'v_fw_lg', restaurant_id: hearthId, item_id: 'item_hb_flat_white', name: 'Large', price_delta_paise: 5000, is_default: false },
      ],
      modifiers: [{ id: 'm_fw_oat', restaurant_id: hearthId, item_id: 'item_hb_flat_white', name: 'Oat Milk', price_paise: 5000, is_combo: false }],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_caramel_latte',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Iced Caramel Latte',
      name_hi: '',
      description: 'Double espresso shaken over ice with salted caramel & cold milk.',
      description_hi: '',
      price_paise: 23000,
      image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: [],
      allergens: ['Dairy'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_cl_tall', restaurant_id: hearthId, item_id: 'item_hb_caramel_latte', name: 'Tall Glass', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_mint_mojito',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Mint Virgin Mojito',
      name_hi: '',
      description: 'Fresh muddled mint leaves, Gondhoraj lime & sparkling soda over crushed ice.',
      description_hi: '',
      price_paise: 16000,
      image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: ['chefs_pick'],
      allergens: [],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_mm_tall', restaurant_id: hearthId, item_id: 'item_hb_mint_mojito', name: 'Tall Glass', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 3,
    },
  ];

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
