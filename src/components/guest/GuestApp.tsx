'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CreditCard,
  Loader2,
  QrCode,
  RefreshCw,
  ShoppingBag,
  WifiOff,
} from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import { useRestaurantRealtime } from '@/hooks/use-restaurant-realtime';
import { formatCurrency } from '@/lib/pricing';
import {
  buildCartScopeKey,
  useGuestCartStore,
  useScopedCartBucket,
  type QueuedOfflineAction,
} from '@/stores/guest-cart-store';
import type {
  Guest,
  MenuItem,
  RealtimeEvent,
  WaiterCallReason,
} from '@/types/domain';
import type { BootstrapResponse } from './types';
import { GuestHeader } from './GuestHeader';
import { MenuSection } from './MenuSection';
import { DishDetailSheet } from './DishDetailSheet';
import { CartDrawer } from './CartDrawer';
import { OrderTrackingPanel } from './OrderTrackingPanel';
import { ActiveWaiterCallBanner, WaiterCallModal } from './WaiterCallModal';
import { PayAtTableModal } from './PayAtTableModal';

interface GuestAppProps {
  restaurantSlug: string;
  tableCode: string;
  qrToken?: string;
  initialAs?: string;
}

function getDeviceStorageKey(restaurantSlug: string, tableCode: string): string {
  return `zaika_device_${restaurantSlug.toLowerCase()}_${tableCode.toUpperCase()}`;
}

function resolveDeviceToken(
  restaurantSlug: string,
  tableCode: string,
  asLabel?: string
): string {
  if (typeof window === 'undefined') return `dev_ssr`;
  const key = getDeviceStorageKey(restaurantSlug, tableCode);
  if (asLabel) {
    const clean = asLabel.trim().toUpperCase();
    const demoToken = `demo_${restaurantSlug.toLowerCase()}_${tableCode.toUpperCase()}_${clean}`;
    localStorage.setItem(key, demoToken);
    return demoToken;
  }
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const fresh = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(key, fresh);
  return fresh;
}

export function GuestApp({
  restaurantSlug,
  tableCode,
  qrToken,
  initialAs,
}: GuestAppProps) {
  const [locale, setLocale] = useState<GuestLocale>('en');
  const [deviceToken, setDeviceToken] = useState<string>(() =>
    resolveDeviceToken(restaurantSlug, tableCode, initialAs)
  );
  const [bootstrap, setBootstrap] = useState<BootstrapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrError, setQrError] = useState<{
    message: string;
    reason?: string;
  } | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [waiterModalOpen, setWaiterModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [toast, setToast] = useState<string | null>(null);

  const menuTopRef = useRef<HTMLDivElement | null>(null);

  const {
    setScope,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    setCouponCode,
    setTipPaise,
    enqueueOfflineAction,
    removeOfflineAction,
    markOfflineActionError,
  } = useGuestCartStore();

  const bucket = useScopedCartBucket();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const fetchBootstrap = useCallback(
    async (tokenOverride?: string) => {
      const activeToken = tokenOverride ?? deviceToken;
      try {
        setFatalError(null);
        setQrError(null);
        const params = new URLSearchParams({
          table: tableCode,
          device: activeToken,
        });
        if (qrToken) params.set('t', qrToken);

        const res = await fetch(
          `/api/r/${encodeURIComponent(restaurantSlug)}/bootstrap?${params.toString()}`,
          { cache: 'no-store' }
        );

        const data = await res.json();
        if (res.status === 403) {
          setQrError({
            message: data.error || 'Invalid or expired table QR code',
            reason: data.reason,
          });
          setLoading(false);
          return;
        }
        if (!res.ok) {
          setFatalError(data.error || 'Failed to load restaurant table');
          setLoading(false);
          return;
        }

        const typed = data as BootstrapResponse;
        setBootstrap(typed);
        setScope(
          buildCartScopeKey(
            restaurantSlug,
            tableCode,
            typed.currentGuest.id
          )
        );
      } catch {
        setFatalError('Unable to reach server. Please check your connection.');
      } finally {
        setLoading(false);
      }
    },
    [deviceToken, qrToken, restaurantSlug, setScope, tableCode]
  );

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  // Online / Offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Flush offline queue when back online
  const flushQueue = useCallback(async () => {
    if (!navigator.onLine || bucket.offlineQueue.length === 0) return;

    for (const action of bucket.offlineQueue) {
      try {
        if (action.type === 'place_order') {
          const res = await fetch(
            `/api/r/${encodeURIComponent(action.payload.restaurantSlug)}/orders`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                tableCode: action.payload.tableCode,
                sessionId: action.payload.sessionId,
                guestId: action.payload.guestId,
                items: action.payload.items,
                couponCode: action.payload.couponCode,
                tipPaise: action.payload.tipPaise,
                idempotencyKey: action.payload.idempotencyKey,
              }),
            }
          );
          if (res.ok) {
            removeOfflineAction(action.id);
            showToast('Queued order synced to kitchen!');
            fetchBootstrap();
          } else {
            const errData = await res.json().catch(() => ({}));
            markOfflineActionError(action.id, errData.error || 'Sync failed');
          }
        } else if (action.type === 'call_waiter') {
          const res = await fetch(
            `/api/r/${encodeURIComponent(action.payload.restaurantSlug)}/calls`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                tableCode: action.payload.tableCode,
                sessionId: action.payload.sessionId,
                guestId: action.payload.guestId,
                reason: action.payload.reason,
                note: action.payload.note,
              }),
            }
          );
          if (res.ok) {
            removeOfflineAction(action.id);
            showToast('Queued waiter call sent!');
            fetchBootstrap();
          } else {
            const errData = await res.json().catch(() => ({}));
            markOfflineActionError(action.id, errData.error || 'Sync failed');
          }
        }
      } catch {
        markOfflineActionError(action.id, 'Still offline');
      }
    }
  }, [
    bucket.offlineQueue,
    fetchBootstrap,
    markOfflineActionError,
    removeOfflineAction,
    showToast,
  ]);

  useEffect(() => {
    if (isOnline && bucket.offlineQueue.length > 0) {
      flushQueue();
    }
  }, [isOnline, bucket.offlineQueue.length, flushQueue]);

  // Realtime SSE updates
  const handleRealtimeEvent = useCallback(
    (event: RealtimeEvent) => {
      if (
        event.table_code &&
        event.table_code.toUpperCase() !== tableCode.toUpperCase()
      ) {
        return;
      }
      if (
        event.type === 'order.created' ||
        event.type === 'order.item.status_changed' ||
        event.type === 'ticket.updated' ||
        event.type === 'waiter_call.created' ||
        event.type === 'waiter_call.acknowledged' ||
        event.type === 'waiter_call.resolved' ||
        event.type === 'payment.succeeded' ||
        event.type === 'menu.availability_changed' ||
        event.type === 'table.state_changed'
      ) {
        fetchBootstrap();
      }
    },
    [fetchBootstrap, tableCode]
  );

  const { connected: realtimeConnected } = useRestaurantRealtime(
    restaurantSlug,
    handleRealtimeEvent
  );

  const handleSwitchGuest = (guest: Guest) => {
    const key = getDeviceStorageKey(restaurantSlug, tableCode);
    localStorage.setItem(key, guest.device_token);
    setDeviceToken(guest.device_token);
    fetchBootstrap(guest.device_token);
    showToast(`Switched to ${guest.display_name} (${guest.chip_label})`);
  };

  const handleAddDemoGuest = () => {
    const freshToken = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const key = getDeviceStorageKey(restaurantSlug, tableCode);
    localStorage.setItem(key, freshToken);
    setDeviceToken(freshToken);
    fetchBootstrap(freshToken);
    showToast('Added new guest identity at table');
  };

  const handleQuickAdd = (item: MenuItem) => {
    if (!bootstrap) return;
    const defaultVariant =
      item.variants.find((v) => v.is_default) ?? item.variants[0];
    const unitPrice = Math.max(
      0,
      item.price_paise + (defaultVariant?.price_delta_paise ?? 0)
    );
    addItem({
      cart_item_id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      menu_item_id: item.id,
      name: item.name,
      variant_name: defaultVariant?.name,
      spice_level: item.spice_levels[0],
      modifier_names: [],
      unit_price_paise: unitPrice,
      quantity: 1,
      guest_id: bootstrap.currentGuest.id,
      guest_chip: bootstrap.currentGuest.chip_label,
    });
    showToast(`Added ${item.name} to cart`);
  };

  const handleSendOrder = async (): Promise<{
    ok: boolean;
    error?: string;
    queued?: boolean;
  }> => {
    if (!bootstrap || bucket.items.length === 0) {
      return { ok: false, error: 'Cart is empty' };
    }

    const idempotencyKey = `ord_${bootstrap.session.id}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;

    const payload = {
      tableCode: bootstrap.table.code,
      sessionId: bootstrap.session.id,
      guestId: bootstrap.currentGuest.id,
      items: bucket.items,
      couponCode: bucket.couponCode || undefined,
      tipPaise: bucket.tipPaise,
      idempotencyKey,
    };

    if (!navigator.onLine) {
      const queuedAction: QueuedOfflineAction = {
        id: `q_${Date.now()}`,
        type: 'place_order',
        payload: { restaurantSlug, ...payload },
        createdAt: new Date().toISOString(),
        retries: 0,
      };
      enqueueOfflineAction(queuedAction);
      clearCart();
      showToast('Offline: order queued & will sync automatically');
      return { ok: true, queued: true };
    }

    try {
      const res = await fetch(
        `/api/r/${encodeURIComponent(restaurantSlug)}/orders`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to place order' };
      }

      clearCart();
      showToast(`Order #${data.order?.order_number ?? ''} sent to kitchen!`);
      await fetchBootstrap();
      return { ok: true };
    } catch {
      const queuedAction: QueuedOfflineAction = {
        id: `q_${Date.now()}`,
        type: 'place_order',
        payload: { restaurantSlug, ...payload },
        createdAt: new Date().toISOString(),
        retries: 0,
      };
      enqueueOfflineAction(queuedAction);
      clearCart();
      showToast('Connection lost: order queued for retry');
      return { ok: true, queued: true };
    }
  };

  const handleCallWaiter = async (
    reason: WaiterCallReason,
    note?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!bootstrap) return { ok: false, error: 'Session not ready' };

    const payload = {
      tableCode: bootstrap.table.code,
      sessionId: bootstrap.session.id,
      guestId: bootstrap.currentGuest.id,
      reason,
      note,
    };

    if (!navigator.onLine) {
      enqueueOfflineAction({
        id: `q_${Date.now()}`,
        type: 'call_waiter',
        payload: { restaurantSlug, ...payload },
        createdAt: new Date().toISOString(),
        retries: 0,
      });
      showToast('Offline: waiter call queued');
      return { ok: true };
    }

    try {
      const res = await fetch(
        `/api/r/${encodeURIComponent(restaurantSlug)}/calls`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Failed to call waiter' };
      }
      showToast('Waiter notified!');
      await fetchBootstrap();
      return { ok: true };
    } catch {
      enqueueOfflineAction({
        id: `q_${Date.now()}`,
        type: 'call_waiter',
        payload: { restaurantSlug, ...payload },
        createdAt: new Date().toISOString(),
        retries: 0,
      });
      showToast('Connection lost: waiter call queued');
      return { ok: true };
    }
  };

  const cartItemCount = useMemo(
    () => bucket.items.reduce((s, i) => s + i.quantity, 0),
    [bucket.items]
  );

  const cartSubtotalPaise = useMemo(
    () =>
      bucket.items.reduce(
        (s, i) => s + i.unit_price_paise * i.quantity,
        0
      ),
    [bucket.items]
  );

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] text-[#181615] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 animate-spin text-[#FF5A2B] mb-3" />
        <p className="text-sm font-semibold">Setting up your table...</p>
      </div>
    );
  }

  // QR 403 error state
  if (qrError) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] text-[#181615] flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white rounded-3xl p-6 border border-[#181615]/10 shadow-sm text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <QrCode className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-lg font-bold">{qrError.message}</h1>
            <p className="text-xs text-[#6B6560] mt-1.5 leading-relaxed">
              This table QR code may have expired or been rotated by the restaurant.
              {qrError.reason ? ` (${qrError.reason})` : ''} Please ask a staff member for a fresh QR code or retry below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchBootstrap();
            }}
            className="w-full min-h-[48px] rounded-2xl bg-[#181615] text-[#F6F1E7] text-sm font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Scan</span>
          </button>
        </div>
      </div>
    );
  }

  // Fatal / 404 error state
  if (fatalError || !bootstrap) {
    return (
      <div className="min-h-screen bg-[#F6F1E7] text-[#181615] flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white rounded-3xl p-6 border border-[#181615]/10 shadow-sm text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <div>
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="text-xs text-[#6B6560] mt-1">{fatalError}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchBootstrap();
            }}
            className="w-full min-h-[48px] rounded-2xl bg-[#181615] text-[#F6F1E7] text-sm font-bold"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const t = guestMessages[locale];
  const sym = bootstrap.restaurant.currency_symbol;
  const brandStyle = {
    '--brand-accent': bootstrap.restaurant.accent_color || '#FF5A2B',
  } as React.CSSProperties;

  return (
    <div
      style={brandStyle}
      className="min-h-screen bg-[#F6F1E7] text-[#181615] pb-28 max-w-xl mx-auto shadow-x"
    >
      {/* Offline / Queue Banner */}
      {(!isOnline || bucket.offlineQueue.length > 0) && (
        <div className="bg-amber-900 text-amber-50 px-4 py-2.5 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {!isOnline
                ? t.offlineNotice
                : `${bucket.offlineQueue.length} queued action(s) pending sync`}
            </span>
          </div>
          {isOnline && (
            <button
              type="button"
              onClick={flushQueue}
              className="px-3 py-1 rounded-lg bg-amber-50 text-amber-900 font-bold text-[11px] shrink-0"
            >
              Retry Now
            </button>
          )}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#181615] text-[#F6F1E7] text-xs font-bold shadow-lg max-w-[90vw] text-center">
          {toast}
        </div>
      )}

      {/* Header */}
      <GuestHeader
        restaurant={bootstrap.restaurant}
        settings={bootstrap.settings}
        table={bootstrap.table}
        sandbox={bootstrap.sandbox}
        locale={locale}
        onToggleLocale={setLocale}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currentGuest={bootstrap.currentGuest}
        sessionGuests={bootstrap.sessionGuests}
        onSwitchGuest={handleSwitchGuest}
        onAddDemoGuest={handleAddDemoGuest}
        realtimeConnected={realtimeConnected}
      />

      {/* Active Waiter Call Banner */}
      <ActiveWaiterCallBanner calls={bootstrap.waiterCalls} locale={locale} />

      {/* Live Order Tracking Panel */}
      <OrderTrackingPanel
        orders={bootstrap.orders}
        locale={locale}
        currencySymbol={sym}
        onAddMoreItems={() => {
          menuTopRef.current?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Menu Section */}
      <div ref={menuTopRef}>
        <MenuSection
          categories={bootstrap.categories}
          menuItems={bootstrap.menuItems}
          deals={bootstrap.deals}
          locale={locale}
          currencySymbol={sym}
          searchQuery={searchQuery}
          onSelectItem={setSelectedItem}
          onQuickAdd={handleQuickAdd}
        />
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#F6F1E7]/95 backdrop-blur-md border-t border-[#181615]/12 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center gap-2.5">
          {/* Big Call Waiter Button */}
          <button
            type="button"
            onClick={() => setWaiterModalOpen(true)}
            className="min-h-[48px] px-3.5 rounded-2xl bg-white border border-[#181615]/15 text-[#181615] text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition shrink-0"
          >
            <BellRing
              className="w-4 h-4"
              style={{ color: 'var(--brand-accent, #FF5A2B)' }}
            />
            <span>{t.callWaiter}</span>
          </button>

          {/* View Cart Button */}
          {cartItemCount > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex-1 min-h-[48px] px-4 rounded-2xl text-white text-xs font-bold flex items-center justify-between gap-2 shadow-md active:scale-[0.98] transition"
              style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
            >
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {t.viewCart} ({cartItemCount})
                </span>
              </span>
              <span>{formatCurrency(cartSubtotalPaise, sym)}</span>
            </button>
          )}

          {/* Pay at Table Button */}
          {bootstrap.financials.balance_due_paise > 0 && (
            <button
              type="button"
              onClick={() => setPayModalOpen(true)}
              className={`${
                cartItemCount > 0 ? 'shrink-0 px-3.5' : 'flex-1 px-4'
              } min-h-[48px] rounded-2xl bg-[#181615] text-[#F6F1E7] text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition`}
            >
              <CreditCard className="w-4 h-4" />
              <span>
                {cartItemCount > 0
                  ? formatCurrency(bootstrap.financials.balance_due_paise, sym)
                  : `${t.payAtTable} · ${formatCurrency(
                      bootstrap.financials.balance_due_paise,
                      sym
                    )}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Dish Detail Bottom Sheet */}
      <DishDetailSheet
        item={selectedItem}
        locale={locale}
        currencySymbol={sym}
        currentGuest={bootstrap.currentGuest}
        onClose={() => setSelectedItem(null)}
        onAddToCart={(ci) => {
          addItem(ci);
          showToast(`Added ${ci.name} to cart`);
        }}
      />

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        locale={locale}
        currencySymbol={sym}
        items={bucket.items}
        menuItems={bootstrap.menuItems}
        deals={bootstrap.deals}
        settings={bootstrap.settings}
        couponCode={bucket.couponCode}
        tipPaise={bucket.tipPaise}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onSetCouponCode={setCouponCode}
        onSetTipPaise={setTipPaise}
        onSendOrder={handleSendOrder}
      />

      {/* Waiter Call Modal */}
      <WaiterCallModal
        open={waiterModalOpen}
        onClose={() => setWaiterModalOpen(false)}
        locale={locale}
        onSubmitCall={handleCallWaiter}
      />

      {/* Pay at Table Modal */}
      <PayAtTableModal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        locale={locale}
        restaurant={bootstrap.restaurant}
        settings={bootstrap.settings}
        tableCode={bootstrap.table.code}
        sessionId={bootstrap.session.id}
        currentGuest={bootstrap.currentGuest}
        orders={bootstrap.orders}
        financials={bootstrap.financials}
        onPaymentSuccess={() => {
          fetchBootstrap();
        }}
      />
    </div>
  );
}
