import type {
  Guest,
  MenuCategory,
  MenuItem,
  Order,
  Restaurant,
  RestaurantSettings,
  RestaurantTable,
  StaffProfile,
  TableSession,
  TableState,
  WaiterCall,
  Zone,
} from '@/types/domain';

export interface SessionFinancials {
  subtotal_paise: number;
  discount_paise: number;
  tax_paise: number;
  service_charge_paise: number;
  tip_paise: number;
  total_paise: number;
  paid_paise: number;
  balance_due_paise: number;
}

export interface StaffStateResponse {
  restaurant: Restaurant;
  settings: RestaurantSettings;
  zones: Zone[];
  tables: RestaurantTable[];
  sessions: TableSession[];
  guests: Guest[];
  orders: Order[];
  waiterCalls: WaiterCall[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  staff: StaffProfile[];
  financialsBySession: Record<string, SessionFinancials>;
}

export interface StaffSession {
  id: string;
  name: string;
  role: StaffProfile['role'];
  restaurant_id: string;
  restaurantSlug: string;
}

export const TABLE_STATE_META: Record<
  TableState,
  { label: string; badgeClass: string; borderClass: string }
> = {
  free: {
    label: 'Free',
    badgeClass: 'bg-zinc-800/90 text-zinc-300 border-zinc-700',
    borderClass: 'border-white/[0.09] hover:border-white/20',
  },
  seated: {
    label: 'Seated',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    borderClass: 'border-sky-500/30 hover:border-sky-400/50',
  },
  ordering: {
    label: 'Ordering',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    borderClass: 'border-indigo-500/30 hover:border-indigo-400/50',
  },
  cooking: {
    label: 'Cooking',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    borderClass: 'border-amber-500/35 hover:border-amber-400/55',
  },
  ready: {
    label: 'Ready',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    borderClass: 'border-emerald-500/45 hover:border-emerald-400/70',
  },
  needs_help: {
    label: 'Needs Help',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/50',
    borderClass: 'border-red-500/70 animate-pulse-ring',
  },
  bill_requested: {
    label: 'Bill Req',
    badgeClass: 'bg-[#FF5A2B]/20 text-[#FF8A65] border-[#FF5A2B]/45',
    borderClass: 'border-[#FF5A2B]/50 hover:border-[#FF5A2B]/80',
  },
  paid: {
    label: 'Paid',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
    borderClass: 'border-teal-500/40 hover:border-teal-400/60',
  },
};

export function formatElapsedSeconds(fromIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(fromIso).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatResponseDiff(createdIso: string, ackIso: string | null): string | null {
  if (!ackIso) return null;
  const diffSec = Math.max(0, Math.round((new Date(ackIso).getTime() - new Date(createdIso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${secs}s`;
}

export function playNotificationChime(kind: 'call' | 'ready' = 'call'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const freqs = kind === 'call' ? [587.33, 880] : [523.25, 659.25, 783.99];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.28);
    });
  } catch {
    // Ignore audio autoplay restrictions
  }
}
