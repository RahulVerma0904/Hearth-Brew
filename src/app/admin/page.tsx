'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  UtensilsCrossed,
  QrCode,
  Tag,
  Users,
  MessageSquareHeart,
  Plus,
  Store,
  Loader2,
  ExternalLink,
  ArrowLeft,
} from 'lucide-react';
import { useRestaurantRealtime } from '@/hooks/use-restaurant-realtime';
import type { AdminDashboardData } from '@/components/admin/types';
import { NewRestaurantModal } from '@/components/admin/NewRestaurantModal';
import { AnalyticsTab } from '@/components/admin/AnalyticsTab';
import { MenuManagerTab } from '@/components/admin/MenuManagerTab';
import { TablesQrTab } from '@/components/admin/TablesQrTab';
import { DealsCouponsTab } from '@/components/admin/DealsCouponsTab';
import { StaffSettingsTab } from '@/components/admin/StaffSettingsTab';
import { ReviewsCustomersTab } from '@/components/admin/ReviewsCustomersTab';

type AdminTab = 'analytics' | 'menu' | 'tables' | 'deals' | 'staff' | 'reviews';

const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'menu', label: 'Menu Manager', icon: UtensilsCrossed },
  { id: 'tables', label: 'Tables & QR', icon: QrCode },
  { id: 'deals', label: 'Deals & Coupons', icon: Tag },
  { id: 'staff', label: 'Staff & Settings', icon: Users },
  { id: 'reviews', label: 'Reviews & Customers', icon: MessageSquareHeart },
];

export default function AdminDashboardPage() {
  const [slug, setSlug] = useState('hearth-and-brew');
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [ownerPin, setOwnerPin] = useState('');
  const [ownerPinError, setOwnerPinError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('staff_session');
      if (raw) {
        const parsed = JSON.parse(raw) as { role?: string };
        if (parsed.role === 'owner') setOwnerUnlocked(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleOwnerUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerPinError(null);
    const res = await fetch('/api/staff/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurantSlug: slug, pin: ownerPin }),
    });
    const json = await res.json();
    if (!res.ok || json.staff?.role !== 'owner') {
      setOwnerPinError('Owner PIN required (e.g. 1111)');
      return;
    }
    localStorage.setItem('staff_session', JSON.stringify({ ...json.staff, restaurantSlug: slug }));
    setOwnerUnlocked(true);
  };
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const fetchDashboard = useCallback(async (targetSlug = slug) => {
    try {
      const res = await fetch(`/api/admin?restaurant=${encodeURIComponent(targetSlug)}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error('Failed to load admin data');
      }
      const json = (await res.json()) as AdminDashboardData;
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    fetchDashboard(slug);
  }, [slug, fetchDashboard]);

  const { connected } = useRestaurantRealtime(slug, () => {
    fetchDashboard(slug);
  });

  if (!ownerUnlocked) {
    return (
      <div className="dark-radial-glow min-h-screen bg-[#0B0B0C] text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleOwnerUnlock}
          className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#131316] p-6 space-y-4 shadow-2xl"
        >
          <div>
            <p className="font-mono-label text-[10px] text-[#FF5A2B]">HEARTH &amp; BREW</p>
            <h1 className="mt-1 text-xl font-bold">Owner Console Access</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Enter your 4-digit Owner PIN to manage menu, QR codes, and worker access.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={ownerPin}
            onChange={(e) => setOwnerPin(e.target.value)}
            placeholder="Owner PIN (Demo: 1111)"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-center font-mono text-lg tracking-widest text-white focus:border-[#FF5A2B] focus:outline-none"
          />
          {ownerPinError && <p className="text-xs text-red-400">{ownerPinError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#FF5A2B] py-3 text-sm font-semibold text-white transition hover:bg-[#ff6d42]"
          >
            Unlock Owner Console
          </button>
          <div className="text-center">
            <Link href="/" className="text-xs text-zinc-400 hover:text-white underline">
              ← Back to Hearth &amp; Brew
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="dark-radial-glow min-h-screen bg-[#0B0B0C] text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.09] bg-[#0B0B0C]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#131316] text-zinc-400 transition hover:text-white"
              title="Back to Landing Page"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-label text-[10px] text-[#FF5A2B]">Owner Console</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    connected
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      connected ? 'bg-emerald-400' : 'bg-zinc-500'
                    }`}
                  />
                  {connected ? 'Live' : 'Syncing'}
                </span>
              </div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                {data?.restaurant.name || 'Admin Dashboard'}
              </h1>
            </div>
          </div>

          {/* Restaurant Switcher + Wizard + Surface Links */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#131316] px-3 py-1.5">
              <Store className="h-4 w-4 text-[#FF5A2B]" />
              <select
                aria-label="Select Restaurant"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="bg-transparent text-sm font-medium text-white focus:outline-none"
              >
                {(data?.restaurants ?? [{ slug: 'hearth-and-brew', name: 'Hearth & Brew' }]).map((r) => (
                  <option key={r.slug} value={r.slug} className="bg-[#131316] text-white">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A2B] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#ff6d42]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Restaurant Wizard
            </button>

            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href={`/r/${slug}/t/T1`}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#131316] px-3 py-2 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
              >
                Guest <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                href="/staff/login"
                target="_blank"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#131316] px-3 py-2 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
              >
                Staff POS <ExternalLink className="h-3 w-3" />
              </Link>
              <Link
                href="/kitchen"
                target="_blank"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#131316] px-3 py-2 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
              >
                KDS <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Tab Strip */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-0 sm:px-6">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  active
                    ? 'border-[#FF5A2B] text-white'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#FF5A2B]' : 'text-zinc-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {loading && !data ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-zinc-400">
            <Loader2 className="h-7 w-7 animate-spin text-[#FF5A2B]" />
            <p className="text-sm">Loading {slug} console...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center">
            <p className="text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => fetchDashboard(slug)}
              className="mt-4 rounded-xl bg-[#FF5A2B] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : data ? (
          <>
            {activeTab === 'analytics' && <AnalyticsTab data={data} />}
            {activeTab === 'menu' && (
              <MenuManagerTab
                data={data}
                onRefresh={() => fetchDashboard(slug)}
                onToast={showToast}
              />
            )}
            {activeTab === 'tables' && (
              <TablesQrTab
                data={data}
                onRefresh={() => fetchDashboard(slug)}
                onToast={showToast}
              />
            )}
            {activeTab === 'deals' && (
              <DealsCouponsTab
                data={data}
                onRefresh={() => fetchDashboard(slug)}
                onToast={showToast}
              />
            )}
            {activeTab === 'staff' && (
              <StaffSettingsTab
                data={data}
                onRefresh={() => fetchDashboard(slug)}
                onToast={showToast}
              />
            )}
            {activeTab === 'reviews' && (
              <ReviewsCustomersTab
                data={data}
                onRefresh={() => fetchDashboard(slug)}
                onToast={showToast}
              />
            )}
          </>
        ) : null}
      </main>

      <NewRestaurantModal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={(newSlug) => {
          setSlug(newSlug);
          showToast(`Created ${newSlug} — switched workspace`);
        }}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-white/15 bg-[#131316] px-4 py-3 text-sm font-medium text-white shadow-2xl">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#FF5A2B]" />
          {toast}
        </div>
      )}
    </div>
  );
}
