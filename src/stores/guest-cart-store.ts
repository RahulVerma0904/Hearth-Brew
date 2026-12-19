'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItemInput, WaiterCallReason } from '@/types/domain';

export interface QueuedOrderPayload {
  restaurantSlug: string;
  tableCode: string;
  sessionId: string;
  guestId: string | null;
  items: CartItemInput[];
  couponCode?: string;
  tipPaise: number;
  idempotencyKey: string;
}

export interface QueuedCallPayload {
  restaurantSlug: string;
  tableCode: string;
  sessionId: string;
  guestId: string | null;
  reason: WaiterCallReason;
  note?: string;
}

export type QueuedOfflineAction =
  | {
      id: string;
      type: 'place_order';
      payload: QueuedOrderPayload;
      createdAt: string;
      retries: number;
      lastError?: string;
    }
  | {
      id: string;
      type: 'call_waiter';
      payload: QueuedCallPayload;
      createdAt: string;
      retries: number;
      lastError?: string;
    };

export interface ScopedCartData {
  items: CartItemInput[];
  couponCode: string;
  tipPaise: number;
  offlineQueue: QueuedOfflineAction[];
}

const EMPTY_BUCKET: ScopedCartData = {
  items: [],
  couponCode: '',
  tipPaise: 0,
  offlineQueue: [],
};

interface GuestCartState {
  activeScope: string;
  buckets: Record<string, ScopedCartData>;
  setScope: (scopeKey: string) => void;
  addItem: (item: CartItemInput) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
  setCouponCode: (code: string) => void;
  setTipPaise: (tipPaise: number) => void;
  enqueueOfflineAction: (action: QueuedOfflineAction) => void;
  removeOfflineAction: (actionId: string) => void;
  markOfflineActionError: (actionId: string, error: string) => void;
}

export function buildCartScopeKey(
  restaurantSlug: string,
  tableCode: string,
  guestKey: string
): string {
  return `${restaurantSlug.toLowerCase()}::${tableCode.toUpperCase()}::${guestKey}`;
}

export const useGuestCartStore = create<GuestCartState>()(
  persist(
    (set, get) => ({
      activeScope: 'default',
      buckets: {},

      setScope: (scopeKey) => {
        set((state) => ({
          activeScope: scopeKey,
          buckets: state.buckets[scopeKey]
            ? state.buckets
            : { ...state.buckets, [scopeKey]: { ...EMPTY_BUCKET } },
        }));
      },

      addItem: (item) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          const existingIdx = bucket.items.findIndex(
            (i) =>
              i.menu_item_id === item.menu_item_id &&
              i.variant_name === item.variant_name &&
              i.spice_level === item.spice_level &&
              i.guest_id === item.guest_id &&
              (i.notes ?? '') === (item.notes ?? '') &&
              i.modifier_names.slice().sort().join('|') ===
                item.modifier_names.slice().sort().join('|')
          );

          const nextItems = [...bucket.items];
          if (existingIdx >= 0) {
            const existing = nextItems[existingIdx];
            nextItems[existingIdx] = {
              ...existing,
              quantity: Math.min(50, existing.quantity + item.quantity),
            };
          } else {
            nextItems.push(item);
          }

          return {
            buckets: {
              ...state.buckets,
              [scope]: { ...bucket, items: nextItems },
            },
          };
        });
      },

      updateQuantity: (cartItemId, delta) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          const nextItems = bucket.items
            .map((item) =>
              item.cart_item_id === cartItemId
                ? { ...item, quantity: Math.min(50, item.quantity + delta) }
                : item
            )
            .filter((item) => item.quantity > 0);

          return {
            buckets: {
              ...state.buckets,
              [scope]: { ...bucket, items: nextItems },
            },
          };
        });
      },

      removeItem: (cartItemId) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: {
                ...bucket,
                items: bucket.items.filter((i) => i.cart_item_id !== cartItemId),
              },
            },
          };
        });
      },

      clearCart: () => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: {
                ...bucket,
                items: [],
                couponCode: '',
                tipPaise: 0,
              },
            },
          };
        });
      },

      setCouponCode: (code) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: { ...bucket, couponCode: code },
            },
          };
        });
      },

      setTipPaise: (tipPaise) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: { ...bucket, tipPaise: Math.max(0, tipPaise) },
            },
          };
        });
      },

      enqueueOfflineAction: (action) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: {
                ...bucket,
                offlineQueue: [...bucket.offlineQueue, action],
              },
            },
          };
        });
      },

      removeOfflineAction: (actionId) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: {
                ...bucket,
                offlineQueue: bucket.offlineQueue.filter((a) => a.id !== actionId),
              },
            },
          };
        });
      },

      markOfflineActionError: (actionId, error) => {
        const scope = get().activeScope;
        set((state) => {
          const bucket = state.buckets[scope] ?? { ...EMPTY_BUCKET };
          return {
            buckets: {
              ...state.buckets,
              [scope]: {
                ...bucket,
                offlineQueue: bucket.offlineQueue.map((a) =>
                  a.id === actionId
                    ? { ...a, retries: a.retries + 1, lastError: error }
                    : a
                ),
              },
            },
          };
        });
      },
    }),
    {
      name: 'zaika-guest-cart-v1',
    }
  )
);

export function useScopedCartBucket(): ScopedCartData {
  return useGuestCartStore(
    (s) => s.buckets[s.activeScope] ?? EMPTY_BUCKET
  );
}
