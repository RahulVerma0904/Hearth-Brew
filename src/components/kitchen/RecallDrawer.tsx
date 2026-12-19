'use client';

import { RotateCcw, X } from 'lucide-react';
import type { KitchenStation, KitchenTicket, Order, RestaurantSettings } from '@/types/domain';
import { TicketCard, type TicketActionPayload } from './TicketCard';

interface RecallDrawerProps {
  open: boolean;
  onClose: () => void;
  bumpedTickets: KitchenTicket[];
  ordersById: Map<string, Order>;
  stations: KitchenStation[];
  settings: RestaurantSettings | null;
  nowMs: number;
  busyTicketId: string | null;
  onAction: (payload: TicketActionPayload) => Promise<void>;
}

export function RecallDrawer({
  open,
  onClose,
  bumpedTickets,
  ordersById,
  stations,
  settings,
  nowMs,
  busyTicketId,
  onAction,
}: RecallDrawerProps) {
  if (!open) return null;

  const stationMap = new Map(stations.map((s) => [s.id, s]));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-xl flex-col border-l border-white/[0.09] bg-[#0B0B0C]">
        <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="h-4 w-4 text-amber-300" />
            <h2 className="font-mono-label text-xs font-semibold text-white">
              Bumped Tickets — Recall ({bumpedTickets.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#131316] text-zinc-300 hover:bg-white/10 hover:text-white"
            aria-label="Close recall drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {bumpedTickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center text-sm text-zinc-500">
              No bumped tickets to recall.
            </div>
          ) : (
            bumpedTickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
                order={ordersById.get(ticket.order_id)}
                stationName={stationMap.get(ticket.station_id)?.name}
                settings={settings}
                nowMs={nowMs}
                busy={busyTicketId === ticket.id}
                onAction={onAction}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
