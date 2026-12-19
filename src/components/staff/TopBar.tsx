'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, ChefHat, LogOut, Settings, Store } from 'lucide-react';
import type { StaffSession } from './types';

interface TopBarProps {
  restaurantSlug: string;
  onSwitchRestaurant: (slug: string) => void;
  connected: boolean;
  staff: StaffSession;
  onLogout: () => void;
  alertCount: number;
  onToggleNotificationsMobile?: () => void;
}

const RESTAURANT_OPTIONS = [
  { slug: 'zaika', name: 'Zaika' },
  { slug: 'brew-and-bun', name: 'Brew & Bun' },
];

export function TopBar({
  restaurantSlug,
  onSwitchRestaurant,
  connected,
  staff,
  onLogout,
  alertCount,
  onToggleNotificationsMobile,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0B0B0C]/90 backdrop-blur-md border-b border-white/[0.09]">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Restaurant Switcher + LIVE dot */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#FF5A2B]/15 border border-[#FF5A2B]/40 flex items-center justify-center text-[#FF5A2B] font-bold text-sm">
              POS
            </div>
            <span className="hidden sm:inline font-semibold text-sm tracking-tight text-white">
              Floor &amp; POS
            </span>
          </div>

          <div className="h-5 w-px bg-white/[0.09] hidden sm:block" />

          {/* Restaurant Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#131316] border border-white/[0.09]">
            {RESTAURANT_OPTIONS.map((opt) => {
              const active = restaurantSlug === opt.slug;
              return (
                <button
                  key={opt.slug}
                  type="button"
                  onClick={() => onSwitchRestaurant(opt.slug)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#FF5A2B] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Store className="w-3 h-3 hidden md:inline" />
                  {opt.name}
                </button>
              );
            })}
          </div>

          {/* LIVE Realtime Dot */}
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-mono-label ${
              connected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
            title={connected ? 'Realtime SSE Connected' : 'Reconnecting to realtime stream...'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            {connected ? 'LIVE' : 'SYNC'}
          </div>
        </div>

        {/* Right: Quick Links + Mobile Alerts + Staff Badge + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <nav className="hidden md:flex items-center gap-1.5 mr-1">
            <Link
              href={`/kitchen?restaurant=${encodeURIComponent(restaurantSlug)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131316] hover:bg-white/[0.06] border border-white/[0.09] text-xs text-zinc-300 hover:text-white transition-colors"
            >
              <ChefHat className="w-3.5 h-3.5 text-[#FF5A2B]" />
              Kitchen KDS
            </Link>
            <Link
              href={`/admin?restaurant=${encodeURIComponent(restaurantSlug)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#131316] hover:bg-white/[0.06] border border-white/[0.09] text-xs text-zinc-300 hover:text-white transition-colors"
            >
              <Settings className="w-3.5 h-3.5 text-zinc-400" />
              Admin
            </Link>
          </nav>

          {onToggleNotificationsMobile && (
            <button
              type="button"
              onClick={onToggleNotificationsMobile}
              className="lg:hidden relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#131316] border border-white/[0.09] text-zinc-300 hover:text-white"
              aria-label="Toggle Notifications"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF5A2B] text-white text-[10px] font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>
          )}

          {/* Logged-in Staff Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131316] border border-white/[0.09]">
            <div className="w-6 h-6 rounded-full bg-[#FF5A2B]/20 text-[#FF5A2B] flex items-center justify-center text-xs font-bold">
              {staff.name.charAt(0).toUpperCase()}
            </div>
            <div className="leading-tight">
              <div className="text-xs font-medium text-white">{staff.name}</div>
              <div className="font-mono-label text-[9px] text-zinc-400">{staff.role}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#131316] hover:bg-red-500/15 border border-white/[0.09] hover:border-red-500/35 text-xs text-zinc-400 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
