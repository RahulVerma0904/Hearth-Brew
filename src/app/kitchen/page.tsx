'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChefHat,
  Columns3,
  LayoutGrid,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  KitchenStation,
  KitchenTicket,
  Order,
  RealtimeEvent,
  Restaurant,
  RestaurantSettings,
} from '@/types/domain';
import { useRestaurantRealtime } from '@/hooks/use-restaurant-realtime';
import { TicketCard, type TicketActionPayload } from '@/components/kitchen/TicketCard';
import { ExpoView } from '@/components/kitchen/ExpoView';
import { RecallDrawer } from '@/components/kitchen/RecallDrawer';
import { playNewOrderBeep, unlockKitchenAudio } from '@/components/kitchen/audio';
import { computeAllDayCounts } from '@/components/kitchen/utils';

type ViewMode = 'columns' | 'expo';

const RESTAURANTS = [
  { slug: 'zaika', label: 'Zaika' },
  { slug: 'brew-and-bun', label: 'Brew & Bun' },
] as const;

interface KitchenApiResponse {
  restaurant: Restaurant;
  settings: RestaurantSettings;
  stations: KitchenStation[];
  tickets: KitchenTicket[];
  orders: Order[];
}

export default function KitchenDisplayPage() {
  const [restaurantSlug, setRestaurantSlug] = useState<string>('zaika');
  const [viewMode, setViewMode] = useState<ViewMode>('columns');
  const [stationFilterId, setStationFilterId] = useState<string | 'all'>('all');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [recallOpen, setRecallOpen] = useState<boolean>(false);

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [stations, setStations] = useState<KitchenStation[]>([]);
  const [tickets, setTickets] = useState<KitchenTicket[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);
  const [newOrderFlash, setNewOrderFlash] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Sync optional ?restaurant= query param on mount
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('restaurant');
    if (param && RESTAURANTS.some((r) => r.slug === param)) {
      setRestaurantSlug(param);
    }
  }, []);

  // 1-second tick for live elapsed timers & ETA countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchKitchenData = useCallback(async (slug: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/kitchen/tickets?restaurant=${encodeURIComponent(slug)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Failed to load kitchen board (${res.status})`);
      }
      const data = (await res.json()) as KitchenApiResponse;
      setRestaurant(data.restaurant);
      setSettings(data.settings);
      setStations(data.stations);
      setTickets(data.tickets);
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load kitchen data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setStationFilterId('all');
    void fetchKitchenData(restaurantSlug);
  }, [restaurantSlug, fetchKitchenData]);

  // Realtime SSE subscription
  const handleRealtimeEvent = useCallback(
    (event: RealtimeEvent) => {
      if (event.restaurant_slug !== restaurantSlug) return;

      if (event.type === 'order.created') {
        const incomingOrder = event.payload.order as Order | undefined;
        const incomingTickets = event.payload.tickets as KitchenTicket[] | undefined;

        if (incomingOrder) {
          setOrders((prev) => {
            const exists = prev.some((o) => o.id === incomingOrder.id);
            return exists
              ? prev.map((o) => (o.id === incomingOrder.id ? incomingOrder : o))
              : [...prev, incomingOrder];
          });
        }

        if (Array.isArray(incomingTickets) && incomingTickets.length > 0) {
          setTickets((prev) => {
            const next = [...prev];
            for (const t of incomingTickets) {
              const idx = next.findIndex((existing) => existing.id === t.id);
              if (idx >= 0) {
                next[idx] = t;
              } else {
                next.push(t);
              }
            }
            return next;
          });
        } else {
          void fetchKitchenData(restaurantSlug);
        }

        if (soundEnabled) {
          playNewOrderBeep();
        }
        if (incomingOrder) {
          setNewOrderFlash(
            `New order #${String(incomingOrder.order_number).padStart(3, '0')} · ${incomingOrder.table_code}`
          );
          setTimeout(() => setNewOrderFlash(null), 4000);
        }
      } else if (
        event.type === 'ticket.updated' ||
        event.type === 'order.item.status_changed'
      ) {
        const updatedTicket = event.payload.ticket as KitchenTicket | undefined;
        const updatedOrder = event.payload.order as Order | undefined;

        if (updatedTicket) {
          setTickets((prev) => {
            const idx = prev.findIndex((t) => t.id === updatedTicket.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = updatedTicket;
              return copy;
            }
            return [...prev, updatedTicket];
          });
        }

        if (updatedOrder) {
          setOrders((prev) => {
            const idx = prev.findIndex((o) => o.id === updatedOrder.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = updatedOrder;
              return copy;
            }
            return [...prev, updatedOrder];
          });
        }
      }
    },
    [restaurantSlug, soundEnabled, fetchKitchenData]
  );

  const { connected } = useRestaurantRealtime(restaurantSlug, handleRealtimeEvent);

  const handleTicketAction = useCallback(
    async (payload: TicketActionPayload) => {
      setBusyTicketId(payload.ticketId);
      setError(null);
      try {
        const res = await fetch('/api/kitchen/tickets', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            restaurantSlug,
            ...payload,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          ticket?: KitchenTicket;
          order?: Order;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'Ticket update failed');
        }
        if (data.ticket) {
          setTickets((prev) =>
            prev.map((t) => (t.id === data.ticket!.id ? data.ticket! : t))
          );
        }
        if (data.order) {
          setOrders((prev) =>
            prev.map((o) => (o.id === data.order!.id ? data.order! : o))
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ticket update failed');
      } finally {
        setBusyTicketId(null);
      }
    },
    [restaurantSlug]
  );

  const ordersById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);

  const activeTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.status !== 'bumped')
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [tickets]
  );

  const bumpedTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.status === 'bumped')
        .sort(
          (a, b) =>
            new Date(b.bumped_at || b.created_at).getTime() -
            new Date(a.bumped_at || a.created_at).getTime()
        ),
    [tickets]
  );

  const allDayCounts = useMemo(
    () => computeAllDayCounts(tickets, ordersById, stationFilterId),
    [tickets, ordersById, stationFilterId]
  );

  const visibleStations = useMemo(
    () =>
      stationFilterId === 'all'
        ? stations
        : stations.filter((s) => s.id === stationFilterId),
    [stations, stationFilterId]
  );

  return (
    <div
      className="dark-radial-glow min-h-screen bg-[#0B0B0C] text-white"
      onClick={() => unlockKitchenAudio()}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#0B0B0C]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand + Restaurant Selector + LIVE indicator */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF5A2B]/40 bg-[#FF5A2B]/15 text-[#FF5A2B]">
                <ChefHat className="h-5 w-5" />
              </div>
              <div>
                <div className="font-mono-label text-[10px] text-zinc-400">
                  Kitchen Display System
                </div>
                <div className="text-sm font-bold tracking-tight text-white">
                  {restaurant?.name ?? 'Loading…'} KDS
                </div>
              </div>
            </div>

            {/* Restaurant Switcher */}
            <div className="flex items-center rounded-xl border border-white/[0.09] bg-[#131316] p-1">
              {RESTAURANTS.map((r) => {
                const selected = r.slug === restaurantSlug;
                return (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => setRestaurantSlug(r.slug)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition ${
                      selected
                        ? 'bg-[#FF5A2B] text-white shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            {/* LIVE auto-reconnect dot */}
            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${
                connected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className="font-mono-label text-[10px] font-bold">
                {connected ? 'LIVE' : 'RECONNECTING'}
              </span>
            </div>
          </div>

          {/* Right Controls: View Mode, Sound, Recall, Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-xl border border-white/[0.09] bg-[#131316] p-1">
              <button
                type="button"
                onClick={() => setViewMode('columns')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                  viewMode === 'columns'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Station Columns
              </button>
              <button
                type="button"
                onClick={() => setViewMode('expo')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                  viewMode === 'expo'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Expo / All-Day
              </button>
            </div>

            {/* Sound Alert Toggle */}
            <button
              type="button"
              onClick={() => {
                unlockKitchenAudio();
                setSoundEnabled((prev) => {
                  const next = !prev;
                  if (next) playNewOrderBeep();
                  return next;
                });
              }}
              className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                soundEnabled
                  ? 'border-[#FF5A2B]/50 bg-[#FF5A2B]/15 text-[#FF8A5C]'
                  : 'border-white/[0.09] bg-[#131316] text-zinc-400 hover:text-white'
              }`}
              title="Toggle new order sound alert"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            {/* Recall Bumped Tickets */}
            <button
              type="button"
              onClick={() => setRecallOpen(true)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.09] bg-[#131316] px-3.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-200"
            >
              <RotateCcw className="h-4 w-4 text-amber-300" />
              Recall
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white">
                {bumpedTickets.length}
              </span>
            </button>

            {/* Manual Refresh */}
            <button
              type="button"
              onClick={() => void fetchKitchenData(restaurantSlug)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.09] bg-[#131316] text-zinc-300 transition hover:bg-white/10 hover:text-white"
              title="Refresh tickets"
              aria-label="Refresh tickets"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Station Filter Pills */}
        <div className="mx-auto flex max-w-[1800px] items-center gap-2 overflow-x-auto border-t border-white/[0.06] px-4 py-2.5 sm:px-6">
          <span className="font-mono-label shrink-0 text-[10px] text-zinc-500">Stations:</span>
          <button
            type="button"
            onClick={() => setStationFilterId('all')}
            className={`min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
              stationFilterId === 'all'
                ? 'border-[#FF5A2B] bg-[#FF5A2B] text-white'
                : 'border-white/10 bg-[#131316] text-zinc-300 hover:border-white/25'
            }`}
          >
            All Stations ({activeTickets.length})
          </button>
          {stations.map((st) => {
            const count = activeTickets.filter((t) => t.station_id === st.id).length;
            const selected = stationFilterId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStationFilterId(st.id)}
                className={`min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                  selected
                    ? 'border-[#FF5A2B] bg-[#FF5A2B] text-white'
                    : 'border-white/10 bg-[#131316] text-zinc-300 hover:border-white/25'
                }`}
              >
                {st.name} ({count})
              </button>
            );
          })}
        </div>

        {/* All-Day Count Summary Strip */}
        <div className="mx-auto flex max-w-[1800px] items-center gap-2.5 overflow-x-auto border-t border-white/[0.06] bg-[#131316]/60 px-4 py-2 sm:px-6">
          <span className="font-mono-label shrink-0 text-[10px] font-bold text-[#FF8A5C]">
            All-Day Count
          </span>
          {allDayCounts.length === 0 ? (
            <span className="text-xs text-zinc-500">No pending items across active tickets</span>
          ) : (
            <div className="flex items-center gap-2">
              {allDayCounts.map((entry) => {
                const pendingPlusCooking = entry.pendingQty + entry.cookingQty;
                if (pendingPlusCooking === 0) return null;
                return (
                  <span
                    key={entry.key}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0B0C] px-2.5 py-1 text-xs font-medium text-zinc-200"
                  >
                    <span className="font-mono font-bold text-[#FF8A5C]">
                      {pendingPlusCooking} ×
                    </span>
                    <span>
                      {entry.name}
                      {entry.variantName ? ` (${entry.variantName})` : ''}
                    </span>
                    <span className="font-mono-label text-[9px] text-zinc-400">
                      {entry.pendingQty > 0 ? 'pending' : 'cooking'}
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Main Board */}
      <main className="mx-auto max-w-[1800px] p-4 sm:p-6">
        {newOrderFlash && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#FF5A2B]/60 bg-[#FF5A2B]/20 px-4 py-3 text-sm font-semibold text-white">
            <span>🔔 {newOrderFlash}</span>
            <button
              type="button"
              onClick={() => setNewOrderFlash(null)}
              className="text-xs text-zinc-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-500/50 bg-red-500/15 px-4 py-3 text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchKitchenData(restaurantSlug)}
              className="rounded-lg border border-red-400/40 px-3 py-1 text-xs font-semibold hover:bg-red-500/20"
            >
              Retry
            </button>
          </div>
        )}

        {loading && tickets.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-white/[0.09] bg-[#131316]"
              />
            ))}
          </div>
        ) : viewMode === 'expo' ? (
          <ExpoView
            stations={stations}
            tickets={tickets}
            ordersById={ordersById}
            stationFilterId={stationFilterId}
            settings={settings}
            nowMs={nowMs}
            busyTicketId={busyTicketId}
            onAction={handleTicketAction}
          />
        ) : (
          <div
            className={`grid grid-cols-1 gap-5 ${
              visibleStations.length === 1
                ? 'md:grid-cols-1 max-w-2xl'
                : visibleStations.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {visibleStations.map((station) => {
              const stationTickets = activeTickets.filter((t) => t.station_id === station.id);
              return (
                <section
                  key={station.id}
                  className="flex flex-col rounded-2xl border border-white/[0.09] bg-[#131316]/45 p-3.5"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5A2B]" />
                      <h2 className="font-mono-label text-xs font-bold text-white">
                        {station.name}
                      </h2>
                    </div>
                    <span className="font-mono-label rounded-md border border-white/10 bg-[#0B0B0C] px-2 py-0.5 text-[11px] text-zinc-300">
                      {stationTickets.length} active
                    </span>
                  </div>

                  {stationTickets.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 py-14 text-center text-xs text-zinc-500">
                      No active tickets for {station.name}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {stationTickets.map((ticket) => (
                        <TicketCard
                          key={ticket.id}
                          ticket={ticket}
                          order={ordersById.get(ticket.order_id)}
                          settings={settings}
                          nowMs={nowMs}
                          busy={busyTicketId === ticket.id}
                          onAction={handleTicketAction}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Recall Drawer for Bumped Tickets */}
      <RecallDrawer
        open={recallOpen}
        onClose={() => setRecallOpen(false)}
        bumpedTickets={bumpedTickets}
        ordersById={ordersById}
        stations={stations}
        settings={settings}
        nowMs={nowMs}
        busyTicketId={busyTicketId}
        onAction={handleTicketAction}
      />
    </div>
  );
}
