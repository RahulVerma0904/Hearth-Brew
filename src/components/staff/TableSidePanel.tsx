'use client';

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Banknote,
  CheckCircle2,
  Percent,
  Plus,
  RotateCcw,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import type { Guest, Order, RestaurantTable, TableSession, Zone } from '@/types/domain';
import { formatCurrency } from '@/lib/pricing';
import { TABLE_STATE_META, type SessionFinancials } from './types';

interface TableSidePanelProps {
  table: RestaurantTable | null;
  allTables: RestaurantTable[];
  zones: Zone[];
  session: TableSession | undefined;
  guests: Guest[];
  orders: Order[];
  financials: SessionFinancials | undefined;
  currencySymbol: string;
  onClose: () => void;
  onOpenPosModal: () => void;
  onOrderPatch: (payload: {
    orderId: string;
    action: 'mark_served' | 'void_order' | 'apply_discount';
    reason?: string;
    managerPin?: string;
    discountPaise?: number;
  }) => Promise<boolean>;
  onTableAction: (payload: {
    action: 'close_cash' | 'transfer' | 'reset';
    toTableId?: string;
  }) => Promise<boolean>;
  busy: boolean;
}

export function TableSidePanel({
  table,
  allTables,
  zones,
  session,
  guests,
  orders,
  financials,
  currencySymbol,
  onClose,
  onOpenPosModal,
  onOrderPatch,
  onTableAction,
  busy,
}: TableSidePanelProps) {
  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [voidOrderId, setVoidOrderId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState<string>('');
  const [managerPin, setManagerPin] = useState<string>('');
  const [discountOrderId, setDiscountOrderId] = useState<string | null>(null);
  const [discountAmountRupees, setDiscountAmountRupees] = useState<string>('');
  const [discountReason, setDiscountReason] = useState<string>('');

  if (!table) return null;

  const zone = zones.find((z) => z.id === table.zone_id);
  const meta = TABLE_STATE_META[table.state];
  const freeTables = allTables.filter((t) => t.id !== table.id && t.state === 'free');

  // Group orders by round_number ascending
  const sortedOrders = [...orders].sort((a, b) => a.round_number - b.round_number);

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidOrderId) return;
    const ok = await onOrderPatch({
      orderId: voidOrderId,
      action: 'void_order',
      reason: voidReason.trim() || 'Voided by staff',
      managerPin: managerPin.trim(),
    });
    if (ok) {
      setVoidOrderId(null);
      setVoidReason('');
      setManagerPin('');
    }
  };

  const handleDiscountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountOrderId) return;
    const rupees = parseFloat(discountAmountRupees);
    if (Number.isNaN(rupees) || rupees <= 0) return;
    const ok = await onOrderPatch({
      orderId: discountOrderId,
      action: 'apply_discount',
      discountPaise: Math.round(rupees * 100),
      reason: discountReason.trim() || 'POS discount',
    });
    if (ok) {
      setDiscountOrderId(null);
      setDiscountAmountRupees('');
      setDiscountReason('');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-md h-full bg-[#131316] border-l border-white/[0.09] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.09] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">{table.code}</h2>
              <span
                className={`px-2 py-0.5 rounded-full border text-[9px] font-mono-label ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {table.label} · {table.capacity} seats{zone ? ` · ${zone.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#0B0B0C] border border-white/[0.09] flex items-center justify-center text-zinc-400 hover:text-white"
            aria-label="Close table panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Primary Action: Send to kitchen */}
          <button
            type="button"
            onClick={onOpenPosModal}
            className="w-full h-11 rounded-xl bg-[#FF5A2B] hover:bg-[#ff6d42] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Send to kitchen →
          </button>

          {/* Connected Guests */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono-label text-[10px] text-zinc-400 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Connected Guests ({guests.length})
              </span>
            </div>
            {guests.length === 0 ? (
              <div className="rounded-xl bg-[#0B0B0C] border border-white/[0.07] px-3.5 py-2.5 text-xs text-zinc-500">
                No guests connected yet. Use &ldquo;Send to kitchen →&rdquo; to start a POS order.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {guests.map((g) => (
                  <div
                    key={g.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#0B0B0C] border border-white/[0.09] text-xs"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#FF5A2B]/20 text-[#FF5A2B] font-bold text-[10px] flex items-center justify-center">
                      {g.chip_label}
                    </span>
                    <span className="text-zinc-200">{g.display_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Orders by Round */}
          <div>
            <div className="font-mono-label text-[10px] text-zinc-400 mb-2">
              Orders by Round ({sortedOrders.length})
            </div>

            {sortedOrders.length === 0 ? (
              <div className="rounded-xl bg-[#0B0B0C] border border-white/[0.07] p-4 text-center text-xs text-zinc-500">
                No active orders for this table.
              </div>
            ) : (
              <div className="space-y-3">
                {sortedOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-xl bg-[#0B0B0C] border border-white/[0.09] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-semibold text-white">
                          Round {order.round_number} · #{order.order_number}
                        </span>
                        <span className="ml-2 font-mono-label text-[9px] px-2 py-0.5 rounded-full bg-white/[0.07] text-zinc-300">
                          {order.status}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-white">
                        {formatCurrency(order.total_paise, currencySymbol)}
                      </span>
                    </div>

                    <div className="space-y-1.5 border-t border-white/[0.06] pt-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="text-zinc-200">
                              <span className="font-semibold text-white">{item.quantity}×</span>{' '}
                              {item.name}
                              {item.variant_name && (
                                <span className="text-zinc-400"> ({item.variant_name})</span>
                              )}
                            </div>
                            {(item.spice_level || item.modifiers.length > 0 || item.notes) && (
                              <div className="text-[11px] text-zinc-500">
                                {[item.spice_level, ...item.modifiers, item.notes]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-zinc-300">
                              {formatCurrency(item.total_paise, currencySymbol)}
                            </div>
                            <div className="font-mono-label text-[9px] text-zinc-500">
                              {item.guest_chip} · {item.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Order Actions */}
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/[0.06]">
                      {order.status !== 'served' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void onOrderPatch({ orderId: order.id, action: 'mark_served' })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-medium inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Mark Served
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setDiscountOrderId(order.id);
                          setVoidOrderId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-zinc-300 text-[11px] font-medium inline-flex items-center gap-1"
                      >
                        <Percent className="w-3 h-3" />
                        Apply Discount
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setVoidOrderId(order.id);
                          setDiscountOrderId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-[11px] font-medium inline-flex items-center gap-1"
                      >
                        <ShieldAlert className="w-3 h-3" />
                        Void / Edit
                      </button>
                    </div>

                    {/* Inline Void Form */}
                    {voidOrderId === order.id && (
                      <form
                        onSubmit={(e) => void handleVoidSubmit(e)}
                        className="mt-2 p-3 rounded-xl bg-[#131316] border border-red-500/35 space-y-2"
                      >
                        <p className="font-mono-label text-[10px] text-red-300">
                          Manager PIN (2222) Required to Void
                        </p>
                        <input
                          type="text"
                          required
                          value={voidReason}
                          onChange={(e) => setVoidReason(e.target.value)}
                          placeholder="Reason (e.g. Guest changed mind)"
                          className="w-full h-9 px-3 rounded-lg bg-[#0B0B0C] border border-white/[0.09] text-xs text-white focus:border-red-400 focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <input
                            type="password"
                            required
                            maxLength={4}
                            value={managerPin}
                            onChange={(e) => setManagerPin(e.target.value)}
                            placeholder="PIN (2222)"
                            className="w-28 h-9 px-3 rounded-lg bg-[#0B0B0C] border border-white/[0.09] text-xs text-white focus:border-red-400 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="flex-1 h-9 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm Void
                          </button>
                          <button
                            type="button"
                            onClick={() => setVoidOrderId(null)}
                            className="px-3 h-9 rounded-lg bg-white/5 text-xs text-zinc-400"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Inline Discount Form */}
                    {discountOrderId === order.id && (
                      <form
                        onSubmit={(e) => void handleDiscountSubmit(e)}
                        className="mt-2 p-3 rounded-xl bg-[#131316] border border-[#FF5A2B]/35 space-y-2"
                      >
                        <p className="font-mono-label text-[10px] text-[#FF8A65]">
                          Apply Discount to #{order.order_number}
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={discountAmountRupees}
                            onChange={(e) => setDiscountAmountRupees(e.target.value)}
                            placeholder={`Amount (${currencySymbol})`}
                            className="w-28 h-9 px-3 rounded-lg bg-[#0B0B0C] border border-white/[0.09] text-xs text-white focus:border-[#FF5A2B] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={discountReason}
                            onChange={(e) => setDiscountReason(e.target.value)}
                            placeholder="Reason (e.g. Loyalty comp)"
                            className="flex-1 h-9 px-3 rounded-lg bg-[#0B0B0C] border border-white/[0.09] text-xs text-white focus:border-[#FF5A2B] focus:outline-none"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busy}
                            className="flex-1 h-9 rounded-lg bg-[#FF5A2B] hover:bg-[#ff6d42] text-white text-xs font-semibold"
                          >
                            Apply Discount
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiscountOrderId(null)}
                            className="px-3 h-9 rounded-lg bg-white/5 text-xs text-zinc-400"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Running Bill Breakdown */}
          {financials && session && (
            <div className="rounded-xl bg-[#0B0B0C] border border-white/[0.09] p-4 space-y-2">
              <div className="font-mono-label text-[10px] text-zinc-400 mb-1">
                Running Bill Breakdown
              </div>
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Subtotal</span>
                <span>{formatCurrency(financials.subtotal_paise, currencySymbol)}</span>
              </div>
              {financials.discount_paise > 0 && (
                <div className="flex justify-between text-xs text-emerald-400">
                  <span>Discount</span>
                  <span>-{formatCurrency(financials.discount_paise, currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Tax</span>
                <span>{formatCurrency(financials.tax_paise, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Service Charge</span>
                <span>{formatCurrency(financials.service_charge_paise, currencySymbol)}</span>
              </div>
              {financials.tip_paise > 0 && (
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Tip</span>
                  <span>{formatCurrency(financials.tip_paise, currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold text-white pt-2 border-t border-white/[0.08]">
                <span>Total</span>
                <span>{formatCurrency(financials.total_paise, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Paid</span>
                <span>{formatCurrency(financials.paid_paise, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-[#FF8A65]">
                <span>Balance Due</span>
                <span>{formatCurrency(financials.balance_due_paise, currencySymbol)}</span>
              </div>
            </div>
          )}

          {/* Table Management Actions */}
          {session && (
            <div className="space-y-3 pt-2 border-t border-white/[0.09]">
              <div className="font-mono-label text-[10px] text-zinc-400">Table Operations</div>

              {/* Transfer Table */}
              <div className="flex gap-2">
                <select
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl bg-[#0B0B0C] border border-white/[0.09] text-xs text-white focus:border-[#FF5A2B] focus:outline-none"
                >
                  <option value="">Transfer to free table...</option>
                  {freeTables.map((ft) => (
                    <option key={ft.id} value={ft.id}>
                      {ft.code} · {ft.label} ({ft.capacity} seats)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!transferTargetId || busy}
                  onClick={async () => {
                    if (!transferTargetId) return;
                    const ok = await onTableAction({
                      action: 'transfer',
                      toTableId: transferTargetId,
                    });
                    if (ok) setTransferTargetId('');
                  }}
                  className="px-3.5 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-xs font-medium text-white inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  Transfer
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onTableAction({ action: 'close_cash' })}
                  className="h-11 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Banknote className="w-4 h-4" />
                  Close (Cash Paid)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onTableAction({ action: 'reset' })}
                  className="h-11 rounded-xl bg-[#0B0B0C] hover:bg-white/[0.06] border border-white/[0.09] text-zinc-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset Table
                </button>
              </div>
            </div>
          )}

          {!session && table.state !== 'free' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onTableAction({ action: 'reset' })}
              className="w-full h-11 rounded-xl bg-[#0B0B0C] hover:bg-white/[0.06] border border-white/[0.09] text-zinc-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Table
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
