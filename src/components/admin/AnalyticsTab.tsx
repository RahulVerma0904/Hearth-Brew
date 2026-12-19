'use client';

import { Download, IndianRupee, ShoppingBag, Receipt, Clock, BellRing, TrendingUp } from 'lucide-react';
import { formatCurrency } from '@/lib/pricing';
import { AdminDashboardData, downloadCsv } from './types';

interface AnalyticsTabProps {
  data: AdminDashboardData;
}

export function AnalyticsTab({ data }: AnalyticsTabProps) {
  const { analytics, restaurant } = data;
  const sym = restaurant.currency_symbol || '₹';

  const kpis = [
    {
      label: "Today's Revenue",
      value: formatCurrency(analytics.totalRevenuePaise, sym),
      icon: IndianRupee,
      sub: 'Gross settled + active',
    },
    {
      label: 'Orders',
      value: String(analytics.totalOrders),
      icon: ShoppingBag,
      sub: 'Excluding cancelled',
    },
    {
      label: 'Avg Ticket',
      value: formatCurrency(analytics.avgTicketPaise, sym),
      icon: Receipt,
      sub: 'Per table order',
    },
    {
      label: 'Avg Prep Time',
      value: `${analytics.avgPrepMinutes} min`,
      icon: Clock,
      sub: 'Kitchen start → ready',
    },
    {
      label: 'Waiter Response',
      value: `${analytics.avgWaiterResponseSec}s`,
      icon: BellRing,
      sub: 'Call → acknowledged',
    },
  ];

  const maxCount = Math.max(1, ...analytics.topDishes.map((d) => d.count));
  const totalPayments =
    analytics.paymentMix.razorpay + analytics.paymentMix.cash + analytics.paymentMix.stripe;

  const paymentRows = [
    { label: 'Razorpay / UPI', count: analytics.paymentMix.razorpay, color: '#FF5A2B' },
    { label: 'Cash at Table', count: analytics.paymentMix.cash, color: '#10B981' },
    { label: 'Stripe / Card', count: analytics.paymentMix.stripe, color: '#3B82F6' },
  ];

  const handleExportCsv = () => {
    const headers = ['Dish Name', 'Units Sold', `Revenue (${restaurant.currency})`];
    const rows = analytics.topDishes.map((d) => [
      d.name,
      d.count,
      (d.revenuePaise / 100).toFixed(2),
    ]);
    rows.push([]);
    rows.push(['Metric', 'Value', 'Notes']);
    rows.push(["Today's Revenue", (analytics.totalRevenuePaise / 100).toFixed(2), restaurant.currency]);
    rows.push(['Total Orders', analytics.totalOrders, '']);
    rows.push(['Avg Ticket', (analytics.avgTicketPaise / 100).toFixed(2), restaurant.currency]);
    rows.push(['Avg Prep Time (min)', analytics.avgPrepMinutes, '']);
    rows.push(['Waiter Response (sec)', analytics.avgWaiterResponseSec, '']);
    downloadCsv(`${restaurant.slug}-analytics.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-label text-[11px] text-zinc-400">Live Telemetry</p>
          <h2 className="text-xl font-semibold text-white">Revenue & Operations Overview</h2>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#131316] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#FF5A2B]/50 hover:bg-white/5"
        >
          <Download className="h-4 w-4 text-[#FF5A2B]" />
          Export Analytics CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/[0.09] bg-[#131316] p-5 transition hover:border-white/20"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono-label text-[10px] text-zinc-400">{kpi.label}</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF5A2B]/15 text-[#FF5A2B]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold tracking-tight text-white">{kpi.value}</div>
              <p className="mt-1 text-xs text-zinc-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Top Dishes & Payment Mix */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#FF5A2B]" />
              <h3 className="text-base font-semibold text-white">Top Dishes</h3>
            </div>
            <span className="font-mono-label text-[10px] text-zinc-500">
              {analytics.topDishes.length} items ordered
            </span>
          </div>

          {analytics.topDishes.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">
              No completed dish orders yet for {restaurant.name}.
            </p>
          ) : (
            <div className="space-y-4">
              {analytics.topDishes.slice(0, 8).map((dish, idx) => {
                const pct = Math.round((dish.count / maxCount) * 100);
                return (
                  <div key={dish.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-label w-5 text-[11px] text-zinc-500">
                          #{idx + 1}
                        </span>
                        <span className="font-medium text-white">{dish.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-zinc-400">{dish.count} sold</span>
                        <span className="font-semibold text-white">
                          {formatCurrency(dish.revenuePaise, sym)}
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FF5A2B] to-[#ff8a5c] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Payment Mix</h3>
            <span className="font-mono-label text-[10px] text-zinc-500">
              {totalPayments} txns
            </span>
          </div>

          <div className="space-y-5">
            {paymentRows.map((row) => {
              const pct = totalPayments > 0 ? Math.round((row.count / totalPayments) * 100) : 0;
              return (
                <div key={row.label} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="text-zinc-200">{row.label}</span>
                    </div>
                    <span className="font-mono-label text-xs text-zinc-400">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-[#0B0B0C] p-4">
            <p className="font-mono-label text-[10px] text-zinc-500">GST & Service Config</p>
            <p className="mt-1 text-sm text-zinc-300">
              Tax: <span className="font-semibold text-white">{data.settings.tax_rate_pct}%</span> ·
              Service:{' '}
              <span className="font-semibold text-white">{data.settings.service_charge_pct}%</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
