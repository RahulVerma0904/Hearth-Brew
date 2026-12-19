'use client';

import React from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  HelpCircle,
  Receipt,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Order, WaiterCall, WaiterCallReason } from '@/types/domain';
import { formatElapsedSeconds, formatResponseDiff } from './types';

interface NotificationCentreProps {
  waiterCalls: WaiterCall[];
  readyOrders: Order[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onCallAction: (callId: string, action: 'acknowledge' | 'resolve') => Promise<void>;
  onMarkOrderServed: (orderId: string) => Promise<void>;
  onSelectTableById: (tableId: string) => void;
  busyId: string | null;
  nowMs: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const REASON_META: Record<
  WaiterCallReason,
  { label: string; icon: React.ReactNode; pillClass: string }
> = {
  water: {
    label: 'Water',
    icon: <Droplets className="w-3.5 h-3.5" />,
    pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  cutlery: {
    label: 'Cutlery',
    icon: <Utensils className="w-3.5 h-3.5" />,
    pillClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  bill: {
    label: 'Bill',
    icon: <Receipt className="w-3.5 h-3.5" />,
    pillClass: 'bg-[#FF5A2B]/15 text-[#FF8A65] border-[#FF5A2B]/35',
  },
  help: {
    label: 'Help',
    icon: <HelpCircle className="w-3.5 h-3.5" />,
    pillClass: 'bg-red-500/15 text-red-300 border-red-500/35',
  },
  other: {
    label: 'Request',
    icon: <Bell className="w-3.5 h-3.5" />,
    pillClass: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40',
  },
};

export function NotificationCentre({
  waiterCalls,
  readyOrders,
  soundEnabled,
  onToggleSound,
  onCallAction,
  onMarkOrderServed,
  onSelectTableById,
  busyId,
  nowMs,
  mobileOpen = false,
  onCloseMobile,
}: NotificationCentreProps) {
  const openCalls = waiterCalls.filter((c) => c.status !== 'resolved');
  const totalCount = openCalls.length + readyOrders.length;

  const content = (
    <div className="flex flex-col h-full bg-[#131316] border border-white/[0.09] rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/[0.09] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#FF5A2B]" />
          <div>
            <h2 className="text-sm font-semibold text-white">Notification Centre</h2>
            <p className="font-mono-label text-[10px] text-zinc-500">
              {totalCount} active {totalCount === 1 ? 'alert' : 'alerts'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute Web Audio chime' : 'Enable Web Audio chime'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
              soundEnabled
                ? 'bg-[#FF5A2B]/15 border-[#FF5A2B]/40 text-[#FF8A65]'
                : 'bg-[#0B0B0C] border-white/[0.09] text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Chime' : 'Muted'}</span>
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg bg-[#0B0B0C] border border-white/[0.09] text-zinc-400 hover:text-white"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* Waiter Calls */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-label text-[10px] text-zinc-400">
              Waiter Calls ({openCalls.length})
            </span>
          </div>

          {openCalls.length === 0 ? (
            <div className="rounded-xl bg-[#0B0B0C]/60 border border-white/[0.06] p-4 text-center text-xs text-zinc-500">
              No active waiter calls
            </div>
          ) : (
            <div className="space-y-2.5">
              {openCalls.map((call) => {
                const reasonMeta = REASON_META[call.reason] ?? REASON_META.other;
                const ackTime = formatResponseDiff(call.created_at, call.acknowledged_at);
                const isBusy = busyId === call.id;

                return (
                  <div
                    key={call.id}
                    className={`rounded-xl bg-[#0B0B0C] border p-3 transition-colors ${
                      call.status === 'open'
                        ? 'border-red-500/40'
                        : 'border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTableById(call.table_id)}
                          className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                        >
                          {call.table_code}
                        </button>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${reasonMeta.pillClass}`}
                        >
                          {reasonMeta.icon}
                          {reasonMeta.label}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400">
                        <Clock className="w-3 h-3 text-[#FF5A2B]" />
                        {formatElapsedSeconds(call.created_at, nowMs)}
                      </span>
                    </div>

                    {call.note && (
                      <p className="text-xs text-zinc-300 mb-2 bg-white/[0.03] rounded-lg px-2.5 py-1.5">
                        &ldquo;{call.note}&rdquo;
                      </p>
                    )}

                    {call.status === 'acknowledged' && (
                      <div className="text-[11px] text-amber-300/90 mb-2 flex items-center justify-between">
                        <span>Taken by {call.assigned_staff_name || 'Staff'}</span>
                        {ackTime && (
                          <span className="font-mono-label text-[9px] text-zinc-400">
                            Response: {ackTime}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      {call.status === 'open' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onCallAction(call.id, 'acknowledge')}
                          className="flex-1 h-9 rounded-lg bg-[#FF5A2B] hover:bg-[#ff6d42] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          I&apos;ll take it
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void onCallAction(call.id, 'resolve')}
                        className="flex-1 h-9 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ready-to-serve Orders */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-label text-[10px] text-zinc-400">
              Ready to Serve ({readyOrders.length})
            </span>
          </div>

          {readyOrders.length === 0 ? (
            <div className="rounded-xl bg-[#0B0B0C]/60 border border-white/[0.06] p-4 text-center text-xs text-zinc-500">
              No orders waiting for pickup
            </div>
          ) : (
            <div className="space-y-2.5">
              {readyOrders.map((order) => {
                const isBusy = busyId === order.id;
                return (
                  <div
                    key={order.id}
                    className="rounded-xl bg-[#0B0B0C] border border-emerald-500/35 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTableById(order.table_id)}
                          className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                        >
                          {order.table_code}
                        </button>
                        <span className="text-xs font-medium text-emerald-300">
                          Order #{order.order_number} · R{order.round_number}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {formatElapsedSeconds(order.created_at, nowMs)}
                      </span>
                    </div>

                    <div className="text-[11px] text-zinc-400 mb-2.5 line-clamp-2">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onMarkOrderServed(order.id)}
                      className="w-full h-9 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Served
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[340px] xl:w-[370px] shrink-0 h-[calc(100vh-112px)] sticky top-20">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm h-full p-3">{content}</div>
        </div>
      )}
    </>
  );
}
