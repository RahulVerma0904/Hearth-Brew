'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRestaurantRealtime } from '@/hooks/use-restaurant-realtime';
import type { RealtimeEvent } from '@/types/domain';
import { TopBar } from '@/components/staff/TopBar';
import { FloorMap } from '@/components/staff/FloorMap';
import { NotificationCentre } from '@/components/staff/NotificationCentre';
import { TableSidePanel } from '@/components/staff/TableSidePanel';
import { PosOrderModal } from '@/components/staff/PosOrderModal';
import {
  playNotificationChime,
  type StaffSession,
  type StaffStateResponse,
} from '@/components/staff/types';

function readStaffSession(): StaffSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('staff_session');
    if (raw) {
      const parsed = JSON.parse(raw) as StaffSession;
      if (parsed && parsed.id && parsed.name) return parsed;
    }
    const cookieMatch = document.cookie
      .split('; ')
      .find((row) => row.startsWith('staff_session='));
    if (cookieMatch) {
      const decoded = decodeURIComponent(cookieMatch.split('=')[1] ?? '');
      const parsed = JSON.parse(decoded) as Partial<StaffSession>;
      if (parsed.id && parsed.name && parsed.role) {
        return {
          id: parsed.id,
          name: parsed.name,
          role: parsed.role,
          restaurant_id: parsed.restaurant_id ?? '',
          restaurantSlug: parsed.restaurantSlug ?? 'hearth-and-brew',
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function StaffDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [staff, setStaff] = useState<StaffSession | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [restaurantSlug, setRestaurantSlug] = useState<string>('hearth-and-brew');
  const [state, setState] = useState<StaffStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [posModalOpen, setPosModalOpen] = useState<boolean>(false);
  const [mobileNotifOpen, setMobileNotifOpen] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [panelBusy, setPanelBusy] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // 1-second timer for live waiter-call elapsed timers
  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Auth check
  useEffect(() => {
    const session = readStaffSession();
    if (!session) {
      router.replace('/staff/login');
      return;
    }
    setStaff(session);
    const paramRest = searchParams.get('restaurant');
    setRestaurantSlug(paramRest || session.restaurantSlug || 'hearth-and-brew');
    setAuthChecked(true);
  }, [router, searchParams]);

  const fetchState = useCallback(async (slug: string) => {
    try {
      const res = await fetch(`/api/staff/state?restaurant=${encodeURIComponent(slug)}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Failed to load staff state');
      const data = (await res.json()) as StaffStateResponse;
      setState(data);
    } catch {
      showToast('Failed to refresh POS state', true);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!authChecked) return;
    setLoading(true);
    void fetchState(restaurantSlug);
  }, [authChecked, restaurantSlug, fetchState]);

  const handleRealtimeEvent = useCallback(
    (event: RealtimeEvent) => {
      if (event.type === 'waiter_call.created' && soundEnabled) {
        playNotificationChime('call');
      } else if (
        (event.type === 'ticket.updated' || event.type === 'order.item.status_changed') &&
        soundEnabled
      ) {
        playNotificationChime('ready');
      }
      void fetchState(restaurantSlug);
    },
    [fetchState, restaurantSlug, soundEnabled]
  );

  const { connected } = useRestaurantRealtime(
    authChecked ? restaurantSlug : '',
    handleRealtimeEvent
  );

  const handleSwitchRestaurant = (nextSlug: string) => {
    if (nextSlug === restaurantSlug) return;
    setSelectedTableId(null);
    setPosModalOpen(false);
    setRestaurantSlug(nextSlug);
    router.replace(`/staff?restaurant=${encodeURIComponent(nextSlug)}`);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('staff_session');
      document.cookie = 'staff_session=; path=/; max-age=0';
    }
    router.push('/staff/login');
  };

  const handleCallAction = async (callId: string, action: 'acknowledge' | 'resolve') => {
    if (!staff) return;
    setBusyId(callId);
    try {
      const res = await fetch('/api/staff/calls', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantSlug,
          callId,
          action,
          staffId: staff.id,
          staffName: staff.name,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Failed to update waiter call', true);
        return;
      }
      showToast(action === 'acknowledge' ? 'Call acknowledged' : 'Call resolved');
      await fetchState(restaurantSlug);
    } catch {
      showToast('Network error updating call', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleOrderPatch = async (payload: {
    orderId: string;
    action: 'mark_served' | 'void_order' | 'apply_discount';
    reason?: string;
    managerPin?: string;
    discountPaise?: number;
  }): Promise<boolean> => {
    if (!staff) return false;
    setBusyId(payload.orderId);
    setPanelBusy(true);
    try {
      const res = await fetch('/api/staff/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantSlug,
          staffId: staff.id,
          staffName: staff.name,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Failed to update order', true);
        return false;
      }
      const label =
        payload.action === 'mark_served'
          ? 'Order marked as served'
          : payload.action === 'void_order'
          ? 'Order voided'
          : 'Discount applied';
      showToast(label);
      await fetchState(restaurantSlug);
      return true;
    } catch {
      showToast('Network error updating order', true);
      return false;
    } finally {
      setBusyId(null);
      setPanelBusy(false);
    }
  };

  const handleTableAction = async (payload: {
    action: 'close_cash' | 'transfer' | 'reset';
    toTableId?: string;
  }): Promise<boolean> => {
    if (!staff || !selectedTableId) return false;
    setPanelBusy(true);
    try {
      const body =
        payload.action === 'transfer'
          ? {
              action: 'transfer',
              restaurantSlug,
              fromTableId: selectedTableId,
              toTableId: payload.toTableId,
              staffId: staff.id,
              staffName: staff.name,
            }
          : payload.action === 'close_cash'
          ? {
              action: 'close_cash',
              restaurantSlug,
              tableId: selectedTableId,
              staffId: staff.id,
              staffName: staff.name,
            }
          : {
              action: 'reset',
              restaurantSlug,
              tableId: selectedTableId,
            };

      const res = await fetch('/api/staff/tables', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Table action failed', true);
        return false;
      }

      if (payload.action === 'transfer' && payload.toTableId) {
        setSelectedTableId(payload.toTableId);
        showToast('Table transferred');
      } else if (payload.action === 'close_cash') {
        showToast('Table closed & cash payment recorded');
      } else {
        showToast('Table reset to free');
      }
      await fetchState(restaurantSlug);
      return true;
    } catch {
      showToast('Network error performing table action', true);
      return false;
    } finally {
      setPanelBusy(false);
    }
  };

  const readyOrders = useMemo(() => {
    if (!state) return [];
    return state.orders.filter(
      (o) =>
        o.status === 'ready' ||
        (o.status !== 'served' &&
          o.status !== 'cancelled' &&
          o.items.some((i) => i.status === 'ready'))
    );
  }, [state]);

  const selectedTable = useMemo(() => {
    if (!state || !selectedTableId) return null;
    return state.tables.find((t) => t.id === selectedTableId) ?? null;
  }, [state, selectedTableId]);

  const selectedSession = useMemo(() => {
    if (!state || !selectedTable) return undefined;
    return state.sessions.find((s) => s.table_id === selectedTable.id && s.status === 'active');
  }, [state, selectedTable]);

  const selectedGuests = useMemo(() => {
    if (!state || !selectedSession) return [];
    return state.guests.filter((g) => g.session_id === selectedSession.id);
  }, [state, selectedSession]);

  const selectedOrders = useMemo(() => {
    if (!state || !selectedSession) return [];
    return state.orders.filter((o) => o.session_id === selectedSession.id);
  }, [state, selectedSession]);

  if (!authChecked || !staff) {
    return (
      <div className="min-h-screen dark-radial-glow flex items-center justify-center text-zinc-400 text-sm">
        Checking staff session...
      </div>
    );
  }

  const alertCount =
    (state?.waiterCalls.filter((c) => c.status !== 'resolved').length ?? 0) + readyOrders.length;

  return (
    <div className="min-h-screen dark-radial-glow text-zinc-100 flex flex-col">
      <TopBar
        restaurantSlug={restaurantSlug}
        onSwitchRestaurant={handleSwitchRestaurant}
        connected={connected}
        staff={staff}
        onLogout={handleLogout}
        alertCount={alertCount}
        onToggleNotificationsMobile={() => setMobileNotifOpen((v) => !v)}
      />

      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[60] px-4 py-2.5 rounded-xl border text-xs font-medium shadow-xl ${
            toast.isError
              ? 'bg-red-950/90 border-red-500/50 text-red-200'
              : 'bg-[#131316]/95 border-[#FF5A2B]/50 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5 flex gap-5">
        {loading && !state ? (
          <div className="flex-1 flex items-center justify-center text-sm text-zinc-400">
            Loading live floor map...
          </div>
        ) : state ? (
          <>
            <FloorMap
              tables={state.tables}
              zones={state.zones}
              sessions={state.sessions}
              guests={state.guests}
              orders={state.orders}
              waiterCalls={state.waiterCalls}
              financialsBySession={state.financialsBySession}
              currencySymbol={state.restaurant.currency_symbol}
              selectedTableId={selectedTableId}
              onSelectTable={(id) => setSelectedTableId(id)}
              nowMs={nowMs}
            />

            <NotificationCentre
              waiterCalls={state.waiterCalls}
              readyOrders={readyOrders}
              soundEnabled={soundEnabled}
              onToggleSound={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNotificationChime('call');
              }}
              onCallAction={handleCallAction}
              onMarkOrderServed={async (orderId) => {
                await handleOrderPatch({ orderId, action: 'mark_served' });
              }}
              onSelectTableById={(tableId) => {
                setSelectedTableId(tableId);
                setMobileNotifOpen(false);
              }}
              busyId={busyId}
              nowMs={nowMs}
              mobileOpen={mobileNotifOpen}
              onCloseMobile={() => setMobileNotifOpen(false)}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-red-400">
            Unable to load restaurant state.
          </div>
        )}
      </main>

      {/* Table Side Panel */}
      {state && selectedTable && (
        <TableSidePanel
          table={selectedTable}
          allTables={state.tables}
          zones={state.zones}
          session={selectedSession}
          guests={selectedGuests}
          orders={selectedOrders}
          financials={selectedSession ? state.financialsBySession[selectedSession.id] : undefined}
          currencySymbol={state.restaurant.currency_symbol}
          onClose={() => setSelectedTableId(null)}
          onOpenPosModal={() => setPosModalOpen(true)}
          onOrderPatch={handleOrderPatch}
          onTableAction={handleTableAction}
          busy={panelBusy}
        />
      )}

      {/* Full POS Order Modal */}
      {state && selectedTable && (
        <PosOrderModal
          open={posModalOpen}
          onClose={() => setPosModalOpen(false)}
          table={selectedTable}
          categories={state.categories}
          menuItems={state.menuItems}
          settings={state.settings}
          currencySymbol={state.restaurant.currency_symbol}
          restaurantSlug={restaurantSlug}
          staffId={staff.id}
          onOrderCreated={() => fetchState(restaurantSlug)}
          onToast={showToast}
        />
      )}
    </div>
  );
}

export default function StaffPosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen dark-radial-glow flex items-center justify-center text-zinc-400 text-sm">
          Loading Staff POS...
        </div>
      }
    >
      <StaffDashboardContent />
    </Suspense>
  );
}
