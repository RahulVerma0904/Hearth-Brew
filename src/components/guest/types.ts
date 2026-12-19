import type {
  Deal,
  Guest,
  KitchenStation,
  MenuCategory,
  MenuItem,
  Order,
  Receipt,
  Restaurant,
  RestaurantSettings,
  RestaurantTable,
  TableSession,
  WaiterCall,
} from '@/types/domain';
import type { GuestBillShare } from '@/lib/pricing';

export interface SessionFinancials {
  total_bill_paise: number;
  total_paid_paise: number;
  balance_due_paise: number;
}

export interface BootstrapResponse {
  sandbox: boolean;
  restaurant: Restaurant;
  settings: RestaurantSettings;
  table: RestaurantTable;
  session: TableSession;
  currentGuest: Guest;
  sessionGuests: Guest[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  stations: KitchenStation[];
  deals: Deal[];
  orders: Order[];
  waiterCalls: WaiterCall[];
  financials: SessionFinancials;
  guestShares: GuestBillShare[];
  receipts: Receipt[];
}

export interface BootstrapErrorResponse {
  error: string;
  reason?: string;
  restaurant?: Restaurant;
  table?: RestaurantTable;
}
