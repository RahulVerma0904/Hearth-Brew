'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { KitchenTicket, Order, OrderItem, RestaurantSettings } from '@/types/domain';
import {
  formatElapsedMMSS,
  formatEtaCountdown,
  formatOrderNumber,
  formatTableLabel,
  getSlaTier,
} from './utils';

export type TicketActionPayload = {
  ticketId: string;
  action: 'start' | 'ready' | 'bump' | 'recall' | 'set_eta' | 'reject_item';
  etaMinutes?: number;
  orderItemId?: string;
  reason?: string;
};

interface TicketCardProps {
  ticket: KitchenTicket;
  order: Order | undefined;
  stationName?: string;
  settings: RestaurantSettings | null;
  nowMs: number;
  busy?: boolean;
  onAction: (payload: TicketActionPayload) => Promise<void>;
}

const ETA_PRESETS = [5, 10, 15, 20] as const;
const REJECT_REASONS = ['Out of stock', '86’d for today', 'Prep unavailable'] as const;

export function TicketCard({
  ticket,
  order,
  stationName,
  settings,
  nowMs,
  busy = false,
  onAction,
}: TicketCardProps) {
  const [rejectingItemId, setRejectingItemId] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState('');

  const slaTier = getSlaTier(ticket.created_at, nowMs, settings);
  const elapsed = formatElapsedMMSS(ticket.created_at, nowMs);
  const etaCountdown = formatEtaCountdown(order?.estimated_ready_at ?? null, nowMs);

  const stationItems: OrderItem[] = (order?.items ?? []).filter(
    (item) => item.station_id === ticket.station_id
  );

  const isBumped = ticket.status === 'bumped';
  const isReady = ticket.status === 'ready';
  const isCooking = ticket.status === 'cooking';
  const isQueuedOrRecalled = ticket.status === 'queued' || ticket.status === 'recalled';

  const slaBorderClass = isBumped
    ? 'border-white/[0.09]'
    : slaTier === 'red'
      ? 'border-red-500/80 shadow-[0_0_24px_-6px_rgba(239,68,68,0.45)]'
      : slaTier === 'amber'
        ? 'border-amber-400/70 shadow-[0_0_20px_-8px_rgba(251,191,36,0.3)]'
        : 'border-emerald-500/50';

  const slaBadgeClass =
    slaTier === 'red'
      ? 'bg-red-500/20 text-red-300 border-red-500/60 animate-pulse'
      : slaTier === 'amber'
        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';

  const statusBadgeMap: Record<KitchenTicket['status'], { label: string; cls: string }> = {
    queued: { label: 'QUEUED', cls: 'bg-white/10 text-zinc-200 border-white/15' },
    cooking: { label: 'COOKING', cls: 'bg-[#FF5A2B]/20 text-[#FF8A5C] border-[#FF5A2B]/50' },
    ready: { label: 'READY', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' },
    bumped: { label: 'BUMPED', cls: 'bg-zinc-800 text-zinc-400 border-white/10' },
    recalled: { label: 'RECALLED', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' },
  };

  const handleRejectConfirm = async (orderItemId: string, reason: string) => {
    await onAction({
      ticketId: ticket.id,
      action: 'reject_item',
      orderItemId,
      reason: reason.trim() || 'Out of stock',
    });
    setRejectingItemId(null);
    setCustomReason('');
  };

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-[#131316] transition-colors ${slaBorderClass}`}
    >
      {/* Ticket Header */}
      <div className="flex items-start justify-between gap-2 border-b border-white/[0.09] px-4 py-3">
        <div className="min-w-0">
          <div className="font-mono-label text-[11px] font-semibold tracking-wider text-zinc-200">
            {formatTableLabel(ticket.table_code)} · {formatOrderNumber(ticket.order_number)} · R
            {ticket.round_number}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`font-mono-label inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeMap[ticket.status].cls}`}
            >
              {statusBadgeMap[ticket.status].label}
            </span>
            {stationName && (
              <span className="font-mono-label inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-400">
                {stationName}
              </span>
            )}
            {etaCountdown && !isBumped && (
              <span className="font-mono-label inline-flex items-center gap-1 rounded-md border border-[#FF5A2B]/35 bg-[#FF5A2B]/10 px-2 py-0.5 text-[10px] text-[#FF8A5C]">
                ETA {etaCountdown}
              </span>
            )}
          </div>
        </div>

        {/* Live Elapsed Timer + SLA Badge */}
        <div
          className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 tabular-nums ${slaBadgeClass}`}
          title={`SLA: ${slaTier.toUpperCase()}`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span className="font-mono text-sm font-bold tracking-tight">{elapsed}</span>
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 divide-y divide-white/[0.06] px-4 py-1">
        {stationItems.length === 0 ? (
          <div className="py-4 text-xs text-zinc-500">No items assigned to this station.</div>
        ) : (
          stationItems.map((item) => {
            const isRejected = item.status === 'rejected';
            const isItemReady = item.status === 'ready' || item.status === 'served';
            const isRejectingThis = rejectingItemId === item.id;

            return (
              <div key={item.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`inline-flex min-w-[1.75rem] items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-sm font-bold ${
                          isRejected
                            ? 'bg-red-500/15 text-red-400 line-through'
                            : isItemReady
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-[#FF5A2B]/15 text-[#FF8A5C]'
                        }`}
                      >
                        {item.quantity}×
                      </span>
                      <span
                        className={`text-[15px] font-semibold leading-snug ${
                          isRejected
                            ? 'text-zinc-500 line-through'
                            : isItemReady
                              ? 'text-emerald-200'
                              : 'text-white'
                        }`}
                      >
                        {item.name}
                      </span>
                    </div>

                    {/* Variant, Spice, Modifiers */}
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-9">
                      {item.variant_name && (
                        <span className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                          {item.variant_name}
                        </span>
                      )}

                      {item.spice_level && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            item.spice_level === 'Hot'
                              ? 'border-red-500/50 bg-red-500/15 text-red-300'
                              : item.spice_level === 'Medium'
                                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                : 'border-sky-500/30 bg-sky-500/10 text-sky-200'
                          }`}
                        >
                          <Flame className="h-3 w-3" />
                          {item.spice_level}
                        </span>
                      )}

                      {item.modifiers.map((mod) => (
                        <span
                          key={mod}
                          className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300"
                        >
                          + {mod}
                        </span>
                      ))}
                    </div>

                    {/* Special Notes */}
                    {item.notes && (
                      <div className="mt-1.5 ml-9 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-100">
                        <span className="font-mono-label mr-1.5 text-[10px] font-bold text-amber-300">
                          NOTE:
                        </span>
                        {item.notes}
                      </div>
                    )}

                    {/* Bold Highlighted Allergen Warnings */}
                    {item.allergens && item.allergens.length > 0 && (
                      <div className="mt-2 ml-9 flex flex-wrap items-center gap-1.5">
                        {item.allergens.map((allergen) => (
                          <span
                            key={allergen}
                            className="inline-flex items-center gap-1 rounded-md border border-red-500/70 bg-red-500/25 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-red-100"
                          >
                            <AlertTriangle className="h-3 w-3 text-red-300" />
                            {allergen}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Rejected status */}
                    {isRejected && (
                      <div className="mt-1.5 ml-9 inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-[11px] font-semibold text-red-300">
                        <Ban className="h-3 w-3" />
                        REJECTED: {item.rejection_reason || 'Out of stock'}
                      </div>
                    )}
                  </div>

                  {/* Reject / OOS button */}
                  {!isRejected && !isBumped && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setRejectingItemId(isRejectingThis ? null : item.id);
                        setCustomReason('');
                      }}
                      className="min-h-[44px] shrink-0 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-2 text-[11px] font-semibold text-red-300 transition hover:border-red-500/60 hover:bg-red-500/20 disabled:opacity-50"
                      title="Reject / Mark Out of Stock"
                    >
                      Reject / OOS
                    </button>
                  )}
                </div>

                {/* Inline Reject Reason Picker */}
                {isRejectingThis && (
                  <div className="mt-2.5 ml-9 rounded-xl border border-red-500/40 bg-[#0B0B0C] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono-label text-[10px] font-semibold text-red-300">
                        Select OOS / Rejection Reason
                      </span>
                      <button
                        type="button"
                        onClick={() => setRejectingItemId(null)}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {REJECT_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRejectConfirm(item.id, reason)}
                          className="min-h-[36px] rounded-lg border border-red-500/40 bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-200 transition hover:bg-red-500/30"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={customReason}
                        onChange={(e) => setCustomReason(e.target.value)}
                        placeholder="Custom reason..."
                        className="min-h-[38px] flex-1 rounded-lg border border-white/15 bg-[#131316] px-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#FF5A2B] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRejectConfirm(item.id, customReason)}
                        className="min-h-[38px] rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Set ETA Quick Buttons */}
      {!isBumped && (
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] bg-white/[0.02] px-4 py-2.5">
          <span className="font-mono-label text-[10px] text-zinc-400">Set ETA</span>
          <div className="flex items-center gap-1.5">
            {ETA_PRESETS.map((mins) => {
              const active = ticket.eta_minutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void onAction({
                      ticketId: ticket.id,
                      action: 'set_eta',
                      etaMinutes: mins,
                    })
                  }
                  className={`min-h-[36px] min-w-[44px] rounded-lg border px-2.5 font-mono text-xs font-semibold transition disabled:opacity-50 ${
                    active
                      ? 'border-[#FF5A2B] bg-[#FF5A2B]/20 text-[#FF8A5C]'
                      : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:bg-white/[0.08]'
                  }`}
                >
                  {mins}m
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Primary Ticket Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.09] p-3">
        {isBumped ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onAction({ ticketId: ticket.id, action: 'recall' })}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/20 px-4 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Recall Ticket
          </button>
        ) : (
          <>
            {isQueuedOrRecalled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction({ ticketId: ticket.id, action: 'start' })}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF5A2B] px-4 text-sm font-semibold text-white transition hover:bg-[#ff6d43] disabled:opacity-50"
              >
                <Play className="h-4 w-4 fill-current" />
                Start
              </button>
            )}

            {(isQueuedOrRecalled || isCooking) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onAction({ ticketId: ticket.id, action: 'ready' })}
                className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50 ${
                  isCooking
                    ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                    : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Ready
              </button>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void onAction({ ticketId: ticket.id, action: 'bump' })}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:opacity-50 ${
                isReady
                  ? 'flex-1 bg-white text-zinc-950 hover:bg-zinc-200'
                  : 'border border-white/15 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1]'
              }`}
              title="Clear from active board"
            >
              <Trash2 className="h-4 w-4" />
              Bump
            </button>
          </>
        )}
      </div>
    </article>
  );
}
