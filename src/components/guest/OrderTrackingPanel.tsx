'use client';

import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, ChefHat, Clock, PlusCircle, UtensilsCrossed } from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import { formatCurrency } from '@/lib/pricing';
import type { Order, OrderStatus } from '@/types/domain';

interface OrderTrackingPanelProps {
  orders: Order[];
  locale: GuestLocale;
  currencySymbol: string;
  onAddMoreItems: () => void;
}

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'cooking', label: 'Cooking' },
  { key: 'ready', label: 'Ready' },
  { key: 'served', label: 'Served' },
];

function statusIndex(status: OrderStatus): number {
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function CountdownRing({
  createdAt,
  estimatedReadyAt,
  status,
  locale,
}: {
  createdAt: string;
  estimatedReadyAt: string | null;
  status: OrderStatus;
  locale: GuestLocale;
}) {
  const t = guestMessages[locale];
  const reduceMotion = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (status === 'ready' || status === 'served' || status === 'cancelled') return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [status]);

  if (!estimatedReadyAt || status === 'ready' || status === 'served') {
    return (
      <div className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
        <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <Check className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs font-bold">
            {status === 'ready'
              ? 'Your order is ready for pickup / serving!'
              : 'Served at your table — enjoy your meal!'}
          </p>
          <p className="text-[11px] text-emerald-700">
            Need anything else? Tap Call Waiter anytime.
          </p>
        </div>
      </div>
    );
  }

  const startMs = new Date(createdAt).getTime();
  const targetMs = new Date(estimatedReadyAt).getTime();
  const totalMs = Math.max(60_000, targetMs - startMs);
  const remainingMs = Math.max(0, targetMs - nowMs);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress = Math.min(1, Math.max(0, 1 - remainingMs / totalMs));
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F6F1E7] border border-[#181615]/10">
      <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="rgba(24,22,21,0.12)"
            strokeWidth="4.5"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="var(--brand-accent, #FF5A2B)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              transition: reduceMotion ? 'none' : 'stroke-dashoffset 0.9s linear',
            }}
          />
        </svg>
        <ChefHat
          className="w-4 h-4 absolute"
          style={{ color: 'var(--brand-accent, #FF5A2B)' }}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[#181615]">
          {remainingMs > 0
            ? `${t.yourFoodCooking} · ${formatted} ${t.left}`
            : 'Finishing touches in the kitchen...'}
        </p>
        <p className="text-[11px] text-[#6B6560] mt-0.5 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>Live kitchen sync active</span>
        </p>
      </div>
    </div>
  );
}

export function OrderTrackingPanel({
  orders,
  locale,
  currencySymbol,
  onAddMoreItems,
}: OrderTrackingPanelProps) {
  const t = guestMessages[locale];
  const activeOrders = orders
    .filter((o) => o.status !== 'cancelled')
    .slice()
    .sort((a, b) => b.round_number - a.round_number);

  if (activeOrders.length === 0) return null;

  return (
    <section className="px-4 pt-3 pb-1 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UtensilsCrossed
            className="w-4 h-4"
            style={{ color: 'var(--brand-accent, #FF5A2B)' }}
          />
          <h2 className="text-xs font-mono-label text-[#6B6560]">
            LIVE ORDER TRACKER ({activeOrders.length}{' '}
            {activeOrders.length === 1 ? 'ROUND' : 'ROUNDS'})
          </h2>
        </div>

        <button
          type="button"
          onClick={onAddMoreItems}
          className="min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-white transition"
          style={{ color: 'var(--brand-accent, #FF5A2B)' }}
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.orderMore}</span>
        </button>
      </div>

      {activeOrders.map((order) => {
        const currentIdx = statusIndex(order.status);
        const rejectedItems = order.items.filter((i) => i.status === 'rejected');

        return (
          <div
            key={order.id}
            className="bg-white rounded-3xl p-4 border border-[#181615]/10 shadow-sm space-y-3.5"
          >
            {/* Round Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-xl bg-[#181615] text-[#F6F1E7] text-[11px] font-mono-label">
                  ROUND {order.round_number} · #{order.order_number}
                </span>
              </div>
              <span className="text-sm font-bold text-[#181615]">
                {formatCurrency(order.total_paise, currencySymbol)}
              </span>
            </div>

            {/* Countdown Ring */}
            <CountdownRing
              createdAt={order.created_at}
              estimatedReadyAt={order.estimated_ready_at}
              status={order.status}
              locale={locale}
            />

            {/* 5-step Status Stepper */}
            <div className="grid grid-cols-5 gap-1 pt-1">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                return (
                  <div key={step.key} className="flex flex-col items-center text-center">
                    <div className="w-full flex items-center">
                      <div
                        className={`h-1.5 flex-1 rounded-full transition-colors ${
                          done ? '' : 'bg-[#181615]/10'
                        }`}
                        style={
                          done
                            ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                            : undefined
                        }
                      />
                    </div>
                    <span
                      className={`mt-1.5 text-[10px] font-bold leading-tight ${
                        isCurrent
                          ? 'text-[#181615]'
                          : done
                            ? 'text-[#6B6560]'
                            : 'text-[#6B6560]/60'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Rejected / Out-of-stock Item Alerts */}
            {rejectedItems.length > 0 && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Kitchen Alert — Item Unavailable</span>
                </div>
                {rejectedItems.map((ri) => (
                  <p key={ri.id} className="text-xs text-rose-800">
                    <span className="font-semibold">{ri.name}</span> was cancelled
                    {ri.rejection_reason ? `: ${ri.rejection_reason}` : ' (out of stock)'}.
                  </p>
                ))}
              </div>
            )}

            {/* Items summary */}
            <div className="pt-2 border-t border-[#181615]/8 space-y-1.5">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 text-xs ${
                    item.status === 'rejected' ? 'line-through opacity-55' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#F6F1E7] text-[#181615] text-[10px] font-bold flex items-center justify-center shrink-0">
                      {item.guest_chip}
                    </span>
                    <span className="font-semibold truncate">
                      {item.quantity}× {item.name}
                    </span>
                    {item.variant_name && (
                      <span className="text-[#6B6560] text-[11px] shrink-0">
                        ({item.variant_name})
                      </span>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize shrink-0 ${
                      item.status === 'ready' || item.status === 'served'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-[#F6F1E7] text-[#6B6560]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
