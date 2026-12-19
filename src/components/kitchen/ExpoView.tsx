'use client';

import { ChefHat, Clock, Layers } from 'lucide-react';
import type { KitchenStation, KitchenTicket, Order, RestaurantSettings } from '@/types/domain';
import { TicketCard, type TicketActionPayload } from './TicketCard';
import {
  computeAllDayCounts,
  formatElapsedMMSS,
  formatOrderNumber,
  formatTableLabel,
  getSlaTier,
} from './utils';

interface ExpoViewProps {
  stations: KitchenStation[];
  tickets: KitchenTicket[];
  ordersById: Map<string, Order>;
  stationFilterId: string | 'all';
  settings: RestaurantSettings | null;
  nowMs: number;
  busyTicketId: string | null;
  onAction: (payload: TicketActionPayload) => Promise<void>;
}

export function ExpoView({
  stations,
  tickets,
  ordersById,
  stationFilterId,
  settings,
  nowMs,
  busyTicketId,
  onAction,
}: ExpoViewProps) {
  const stationMap = new Map(stations.map((s) => [s.id, s]));
  const allDayEntries = computeAllDayCounts(tickets, ordersById, stationFilterId);

  const activeTickets = tickets.filter(
    (t) => t.status !== 'bumped' && (stationFilterId === 'all' || t.station_id === stationFilterId)
  );

  // Group active tickets by order_id for Expo coordination
  const orderGroupsMap = new Map<string, { order: Order; tickets: KitchenTicket[] }>();
  for (const ticket of activeTickets) {
    const order = ordersById.get(ticket.order_id);
    if (!order) continue;
    const group = orderGroupsMap.get(order.id) ?? { order, tickets: [] };
    group.tickets.push(ticket);
    orderGroupsMap.set(order.id, group);
  }

  const orderGroups = Array.from(orderGroupsMap.values()).sort(
    (a, b) => new Date(a.order.created_at).getTime() - new Date(b.order.created_at).getTime()
  );

  return (
    <div className="space-y-6">
      {/* All-Day Production Summary Grid */}
      <section className="rounded-2xl border border-white/[0.09] bg-[#131316] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FF5A2B]" />
            <h2 className="font-mono-label text-xs font-semibold text-white">
              All-Day Batch Summary
            </h2>
          </div>
          <span className="font-mono-label text-[11px] text-zinc-400">
            {allDayEntries.reduce((sum, e) => sum + e.totalActiveQty, 0)} active items
          </span>
        </div>

        {allDayEntries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-sm text-zinc-500">
            No pending or cooking items in queue.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {allDayEntries.map((entry) => {
              const st = stationMap.get(entry.stationId);
              return (
                <div
                  key={entry.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0B0C] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">
                      {entry.name}
                      {entry.variantName ? (
                        <span className="ml-1.5 text-xs font-normal text-zinc-400">
                          ({entry.variantName})
                        </span>
                      ) : null}
                    </div>
                    <div className="font-mono-label mt-0.5 text-[10px] text-zinc-500">
                      {st?.name ?? 'Station'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs">
                    {entry.pendingQty > 0 && (
                      <span className="rounded-md border border-white/15 bg-white/10 px-2 py-1 font-bold text-white">
                        {entry.pendingQty} P
                      </span>
                    )}
                    {entry.cookingQty > 0 && (
                      <span className="rounded-md border border-[#FF5A2B]/50 bg-[#FF5A2B]/20 px-2 py-1 font-bold text-[#FF8A5C]">
                        {entry.cookingQty} C
                      </span>
                    )}
                    {entry.readyQty > 0 && (
                      <span className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 font-bold text-emerald-300">
                        {entry.readyQty} R
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Expo Order-by-Order Coordination */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-[#FF5A2B]" />
            <h2 className="font-mono-label text-xs font-semibold text-white">
              Expo Order Board ({orderGroups.length} active orders)
            </h2>
          </div>
        </div>

        {orderGroups.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#131316]/60 py-14 text-center text-sm text-zinc-500">
            All orders are clear. Waiting for incoming tickets…
          </div>
        ) : (
          <div className="space-y-4">
            {orderGroups.map(({ order, tickets: orderTickets }) => {
              const slaTier = getSlaTier(order.created_at, nowMs, settings);
              const elapsed = formatElapsedMMSS(order.created_at, nowMs);
              const readyCount = orderTickets.filter((t) => t.status === 'ready').length;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/[0.09] bg-[#131316]/80 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-label text-sm font-bold text-white">
                        {formatTableLabel(order.table_code)} · {formatOrderNumber(order.order_number)} ·
                        R{order.round_number}
                      </span>
                      <span className="font-mono-label rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-zinc-300">
                        {readyCount}/{orderTickets.length} STATIONS READY
                      </span>
                    </div>
                    <div
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
                        slaTier === 'red'
                          ? 'animate-pulse border-red-500/60 bg-red-500/20 text-red-300'
                          : slaTier === 'amber'
                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                            : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {elapsed}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {orderTickets.map((ticket) => (
                      <TicketCard
                        key={ticket.id}
                        ticket={ticket}
                        order={order}
                        stationName={stationMap.get(ticket.station_id)?.name}
                        settings={settings}
                        nowMs={nowMs}
                        busy={busyTicketId === ticket.id}
                        onAction={onAction}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
