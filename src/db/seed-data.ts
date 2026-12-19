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
      tagline: 'Artisan Wood-Fired Kitchen & Specialty Coffee',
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

  const menuItems: MenuItem[] = [
    {
      id: 'item_hb_burrata_salad',
      restaurant_id: hearthId,
      category_id: 'cat_hb_starters',
      station_id: 'st_hb_kitchen',
      name: 'Heirloom Burrata Salad',
      name_hi: 'हेरलूम बुर्राटा सलाद',
      description: 'Creamy burrata, charred cherry tomatoes, basil oil & toasted sourdough crisps.',
      description_hi: 'क्रीमी बुर्राटा, चेरी टमाटर, बेसिल ऑयल और टोस्टेड ब्रेड।',
      price_paise: 29000,
      image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: ['chefs_pick'],
      allergens: ['Dairy', 'Gluten'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_bs_reg', restaurant_id: hearthId, item_id: 'item_hb_burrata_salad', name: 'Regular', price_delta_paise: 0, is_default: true }],
      modifiers: [{ id: 'm_bs_avo', restaurant_id: hearthId, item_id: 'item_hb_burrata_salad', name: 'Add Avocado', price_paise: 8000, is_combo: false }],
      stock_count: null,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_truffle_fries',
      restaurant_id: hearthId,
      category_id: 'cat_hb_starters',
      station_id: 'st_hb_kitchen',
      name: 'Parmesan Truffle Fries',
      name_hi: 'ट्रफल फ्राइज़',
      description: 'Hand-cut crispy potatoes tossed in white truffle oil, aged parmesan & rosemary.',
      description_hi: 'ट्रफल ऑयल, पार्मेज़ान चीज़ और रोज़मेरी के साथ क्रिस्पी फ्राइज़।',
      price_paise: 22000,
      image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller'],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium'],
      variants: [
        { id: 'v_tf_reg', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Regular', price_delta_paise: 0, is_default: true },
        { id: 'v_tf_share', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Shareable', price_delta_paise: 11000, is_default: false },
      ],
      modifiers: [{ id: 'm_tf_aioli', restaurant_id: hearthId, item_id: 'item_hb_truffle_fries', name: 'Garlic Aioli Dip', price_paise: 3000, is_combo: false }],
      stock_count: 30,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_woodfired_pizza',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_oven',
      name: 'Smoked Burrata Margherita',
      name_hi: 'वुड-फायर्ड मार्गेरिटा',
      description: '48-hour fermented sourdough crust, San Marzano tomatoes, fresh mozzarella & basil.',
      description_hi: 'वुड-फायर्ड सावरडो पिज़्ज़ा, ताज़ा मोज़ेरेला और बेसिल।',
      price_paise: 48000,
      image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller', 'chefs_pick'],
      allergens: ['Gluten', 'Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [
        { id: 'v_wp_9', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: '9" Personal', price_delta_paise: 0, is_default: true },
        { id: 'v_wp_12', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: '12" Large', price_delta_paise: 18000, is_default: false },
      ],
      modifiers: [
        { id: 'm_wp_chilli', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: 'Hot Honey Drizzle', price_paise: 4000, is_combo: false },
        { id: 'm_wp_coldbrew', restaurant_id: hearthId, item_id: 'item_hb_woodfired_pizza', name: 'Combo: Add Iced Cold Brew', price_paise: 14000, is_combo: true },
      ],
      stock_count: 25,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_peri_chicken',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_oven',
      name: 'Chargrilled Herb Chicken',
      name_hi: 'चार्ग्रिल्ड हर्ब चिकन',
      description: 'Hearth-roasted free-range chicken breast, charred broccolini & lemon jus.',
      description_hi: 'हर्ब्स और नींबू के साथ ग्रिल्ड चिकन।',
      price_paise: 52000,
      image_url: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'non_veg',
      tags: ['chefs_pick'],
      allergens: ['Dairy'],
      spice_levels: ['Mild', 'Medium', 'Hot'],
      variants: [
        { id: 'v_pc_half', restaurant_id: hearthId, item_id: 'item_hb_peri_chicken', name: 'Half', price_delta_paise: 0, is_default: true },
        { id: 'v_pc_full', restaurant_id: hearthId, item_id: 'item_hb_peri_chicken', name: 'Full', price_delta_paise: 24000, is_default: false },
      ],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_pesto_pasta',
      restaurant_id: hearthId,
      category_id: 'cat_hb_mains',
      station_id: 'st_hb_kitchen',
      name: 'Pesto Tagliatelle',
      name_hi: 'पेस्टो टैग्लियाटेले',
      description: 'Fresh ribbon pasta tossed in basil-pine nut pesto, aged parmesan & toasted garlic.',
      description_hi: 'बेसिल पेस्टो और पार्मेज़ान चीज़ के साथ फ्रेश पास्ता।',
      price_paise: 39000,
      image_url: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: [],
      allergens: ['Gluten', 'Dairy', 'Nuts'],
      spice_levels: ['Mild', 'Medium'],
      variants: [{ id: 'v_pp_reg', restaurant_id: hearthId, item_id: 'item_hb_pesto_pasta', name: 'Regular', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 3,
    },
    {
      id: 'item_hb_brioche_bun',
      restaurant_id: hearthId,
      category_id: 'cat_hb_buns',
      station_id: 'st_hb_oven',
      name: 'Truffle Egg Brioche Bun',
      name_hi: 'ट्रफल एग ब्रियोश बन',
      description: 'Soft folded eggs, aged cheddar & black truffle mayo on toasted house brioche.',
      description_hi: 'टोस्टेड ब्रियोश पर सॉफ्ट एग और चेडर चीज़।',
      price_paise: 32000,
      image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'non_veg',
      tags: ['bestseller'],
      allergens: ['Gluten', 'Dairy'],
      spice_levels: ['Mild', 'Medium'],
      variants: [{ id: 'v_bb_single', restaurant_id: hearthId, item_id: 'item_hb_brioche_bun', name: 'Single', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: 20,
      is_available: true,
      sort_order: 1,
    },
    {
      id: 'item_hb_garlic_sourdough',
      restaurant_id: hearthId,
      category_id: 'cat_hb_buns',
      station_id: 'st_hb_oven',
      name: 'Confit Garlic Sourdough',
      name_hi: 'गार्लिक सावरडो ब्रेड',
      description: 'Warm hearth-baked sourdough slices brushed with slow-roasted garlic butter.',
      description_hi: 'भुने लहसुन और मक्खन के साथ सावरडो ब्रेड।',
      price_paise: 16000,
      image_url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: [],
      allergens: ['Gluten', 'Dairy'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_gs_4', restaurant_id: hearthId, item_id: 'item_hb_garlic_sourdough', name: '4 Slices', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_flat_white',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Single-Origin Flat White',
      name_hi: 'फ्लैट व्हाइट कॉफ़ी',
      description: 'Chikmagalur arabica double ristretto with velvety microfoam.',
      description_hi: 'चिकमगलूर अरेबिका डबल एस्प्रेसो और माइक्रोफोम।',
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
      id: 'item_hb_cold_brew',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_bar',
      name: 'Orange Tonic Cold Brew',
      name_hi: 'ऑरेंज टॉनिक कोल्ड ब्रू',
      description: '18-hour cold-steeped estate coffee over ice with craft tonic & blood orange.',
      description_hi: '18 घंटे कोल्ड-ब्रू कॉफ़ी, टॉनिक और ऑरेंज के साथ।',
      price_paise: 24000,
      image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'jain',
      tags: ['chefs_pick'],
      allergens: [],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_cb_tall', restaurant_id: hearthId, item_id: 'item_hb_cold_brew', name: 'Tall Glass', price_delta_paise: 0, is_default: true }],
      modifiers: [],
      stock_count: null,
      is_available: true,
      sort_order: 2,
    },
    {
      id: 'item_hb_tiramisu',
      restaurant_id: hearthId,
      category_id: 'cat_hb_drinks',
      station_id: 'st_hb_kitchen',
      name: 'Espresso Tiramisu',
      name_hi: 'एस्प्रेसो तिरामिसू',
      description: 'House-baked savoiardi soaked in fresh espresso, layered with mascarpone cream.',
      description_hi: 'ताज़ा एस्प्रेसो और मस्करपोन क्रीम के साथ तिरामिसू।',
      price_paise: 28000,
      image_url: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=600&q=80',
      dietary_type: 'veg',
      tags: ['bestseller'],
      allergens: ['Dairy', 'Gluten'],
      spice_levels: ['Mild'],
      variants: [{ id: 'v_tm_1', restaurant_id: hearthId, item_id: 'item_hb_tiramisu', name: 'Single Jar', price_delta_paise: 0, is_default: true }],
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
