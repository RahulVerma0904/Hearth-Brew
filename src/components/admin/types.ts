import type {
  Coupon,
  Deal,
  Guest,
  KitchenStation,
  MenuCategory,
  MenuItem,
  Restaurant,
  RestaurantSettings,
  RestaurantTable,
  Review,
  StaffProfile,
  Zone,
} from '@/types/domain';

export interface QrLink {
  tableId: string;
  code: string;
  label: string;
  url: string;
  dataUrl: string;
  svg: string;
}

export interface AdminAnalytics {
  totalRevenuePaise: number;
  totalOrders: number;
  avgTicketPaise: number;
  avgPrepMinutes: number;
  avgWaiterResponseSec: number;
  topDishes: { name: string; count: number; revenuePaise: number }[];
  paymentMix: {
    razorpay: number;
    cash: number;
    stripe: number;
  };
}

export interface AdminDashboardData {
  restaurants: Restaurant[];
  restaurant: Restaurant;
  settings: RestaurantSettings;
  zones: Zone[];
  tables: RestaurantTable[];
  qrLinks: QrLink[];
  stations: KitchenStation[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  deals: Deal[];
  coupons: Coupon[];
  staff: StaffProfile[];
  reviews: Review[];
  optInCustomers: Guest[];
  analytics: AdminAnalytics;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
