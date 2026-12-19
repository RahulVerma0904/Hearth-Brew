'use client';

import { useState } from 'react';
import { Plus, Tag, TicketPercent, Loader2 } from 'lucide-react';
import { formatCurrency } from '@/lib/pricing';
import type { Deal } from '@/types/domain';
import { AdminDashboardData } from './types';

interface DealsCouponsTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function DealsCouponsTab({ data, onRefresh, onToast }: DealsCouponsTabProps) {
  const { restaurant, deals, coupons } = data;
  const sym = restaurant.currency_symbol || '₹';

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<Deal['type']>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [submitting, setSubmitting] = useState(false);

  const handleAddDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        action: 'add_deal',
        restaurantSlug: restaurant.slug,
        title: title.trim(),
        description: description.trim(),
        type,
      };
      if (type === 'flat') {
        payload.discount_paise = Math.round(Number(discountValue) * 100);
      } else if (type === 'percent' || type === 'happy_hour') {
        payload.discount_pct = Number(discountValue);
      }

      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed');
      setTitle('');
      setDescription('');
      setDiscountValue('15');
      setShowAdd(false);
      await onRefresh();
      onToast('Deal added and live in guest cart');
    } catch {
      onToast('Failed to add deal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-label text-[11px] text-zinc-400">
            {deals.length} Deals · {coupons.length} Coupons
          </p>
          <h2 className="text-xl font-semibold text-white">Deals & Promo Coupons</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42]"
        >
          <Plus className="h-4 w-4" />
          {showAdd ? 'Close Form' : 'Add Deal'}
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleAddDeal}
          className="rounded-2xl border border-[#FF5A2B]/30 bg-[#131316] p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-white">Create Automatic Deal</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Deal Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Feast 15% Off"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Deal Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Deal['type'])}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
              >
                <option value="percent">Percent Off (%)</option>
                <option value="flat">Flat Off (₹)</option>
                <option value="happy_hour">Happy Hour (%)</option>
                <option value="combo">Combo</option>
                <option value="bogo">BOGO</option>
              </select>
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                {type === 'flat' ? 'Discount (₹)' : 'Discount (%)'}
              </label>
              <input
                type="number"
                min="1"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                disabled={type === 'bogo' || type === 'combo'}
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#FF5A2B] focus:outline-none disabled:opacity-40"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Auto-applied at checkout"
                className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5A2B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ff6d42] disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Publish Deal
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Deals */}
        <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#FF5A2B]" />
            <h3 className="text-base font-semibold text-white">Automatic Deals</h3>
          </div>
          {deals.length === 0 ? (
            <p className="py-6 text-sm text-zinc-500">No deals configured yet.</p>
          ) : (
            <div className="space-y-3">
              {deals.map((d) => (
                <div
                  key={d.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#0B0B0C] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{d.title}</span>
                      <span className="font-mono-label rounded-md bg-[#FF5A2B]/15 px-2 py-0.5 text-[10px] text-[#FF5A2B]">
                        {d.type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-400">
                      {d.description || 'Applied automatically when eligible.'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-emerald-400">
                      {d.discount_pct
                        ? `${d.discount_pct}% OFF`
                        : d.discount_paise
                          ? `${formatCurrency(d.discount_paise, sym)} OFF`
                          : 'Active'}
                    </span>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {d.is_active ? 'Live' : 'Paused'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Coupons */}
        <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6">
          <div className="mb-4 flex items-center gap-2">
            <TicketPercent className="h-4 w-4 text-[#FF5A2B]" />
            <h3 className="text-base font-semibold text-white">Promo Coupons</h3>
          </div>
          {coupons.length === 0 ? (
            <p className="py-6 text-sm text-zinc-500">No promo coupons created yet.</p>
          ) : (
            <div className="space-y-3">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#0B0B0C] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono rounded-lg border border-dashed border-[#FF5A2B]/50 bg-[#FF5A2B]/10 px-2.5 py-1 text-xs font-bold text-[#FF5A2B]">
                        {c.code}
                      </span>
                      <span className="text-xs text-zinc-400">
                        Min order {formatCurrency(c.min_order_paise, sym)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-500">
                      Used {c.used_count} / {c.max_uses} times
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-white">
                      {c.discount_type === 'percent'
                        ? `${c.value}% OFF`
                        : `${formatCurrency(c.value, sym)} OFF`}
                    </span>
                    <p className="mt-0.5 text-[11px] text-emerald-400">
                      {c.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
