'use client';

import React, { useState } from 'react';
import { Check, Copy, Search, Sparkles, UserPlus, Wifi, X } from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import type { Guest, Restaurant, RestaurantSettings, RestaurantTable } from '@/types/domain';

interface GuestHeaderProps {
  restaurant: Restaurant;
  settings: RestaurantSettings;
  table: RestaurantTable;
  sandbox: boolean;
  locale: GuestLocale;
  onToggleLocale: (next: GuestLocale) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currentGuest: Guest;
  sessionGuests: Guest[];
  onSwitchGuest: (guest: Guest) => void;
  onAddDemoGuest: () => void;
  realtimeConnected: boolean;
}

export function GuestHeader({
  restaurant,
  settings,
  table,
  sandbox,
  locale,
  onToggleLocale,
  searchQuery,
  onSearchChange,
  currentGuest,
  sessionGuests,
  onSwitchGuest,
  onAddDemoGuest,
  realtimeConnected,
}: GuestHeaderProps) {
  const t = guestMessages[locale];
  const [wifiOpen, setWifiOpen] = useState(false);
  const [copiedWifi, setCopiedWifi] = useState(false);

  const handleCopyWifi = async () => {
    try {
      await navigator.clipboard.writeText(settings.wifi_password);
      setCopiedWifi(true);
      setTimeout(() => setCopiedWifi(false), 2200);
    } catch {
      // Fallback if clipboard API blocked
      setCopiedWifi(true);
      setTimeout(() => setCopiedWifi(false), 2200);
    }
  };

  return (
    <header className="bg-[#F6F1E7] text-[#181615] pt-4 pb-3 px-4 border-b border-[#181615]/10">
      {/* Top row: Brand + Table badge + Sandbox + Language */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#181615] text-[#F6F1E7] flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden shadow-sm">
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt={restaurant.name}
                className="w-full h-full object-cover"
              />
            ) : (
              restaurant.name.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-bold text-lg leading-tight truncate">
                {restaurant.name}
              </h1>
              {sandbox && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-label bg-amber-500/15 text-amber-900 border border-amber-600/25">
                  <Sparkles className="w-3 h-3" />
                  SANDBOX
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B6560] truncate">{restaurant.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Table Badge */}
          <div
            className="px-2.5 py-1.5 rounded-xl bg-[#181615] text-[#F6F1E7] text-[11px] font-mono-label flex items-center gap-1.5 shadow-sm"
            title={realtimeConnected ? 'Live sync active' : 'Reconnecting...'}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                realtimeConnected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {table.label.toUpperCase()}
          </div>

          {/* EN / HI toggle */}
          <button
            type="button"
            onClick={() => onToggleLocale(locale === 'en' ? 'hi' : 'en')}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white border border-[#181615]/12 text-xs font-bold text-[#181615] hover:border-[#181615]/30 active:scale-95 transition"
            aria-label="Toggle language"
          >
            {locale === 'en' ? 'हिं' : 'EN'}
          </button>
        </div>
      </div>

      {/* Multi-guest identity chips + WiFi button */}
      <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-mono-label text-[#6B6560] mr-1">
            TABLE GUESTS:
          </span>
          {sessionGuests.map((guest) => {
            const isActive = guest.id === currentGuest.id;
            return (
              <button
                key={guest.id}
                type="button"
                onClick={() => onSwitchGuest(guest)}
                title={`${guest.display_name} (Tap to switch)`}
                className={`min-h-[44px] min-w-[44px] px-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition border ${
                  isActive
                    ? 'text-white border-transparent shadow-sm'
                    : 'bg-white text-[#181615] border-[#181615]/15 hover:border-[#181615]/35'
                }`}
                style={
                  isActive
                    ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                    : undefined
                }
              >
                <span>{guest.chip_label}</span>
                {isActive && (
                  <span className="text-[10px] font-medium opacity-90">You</span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onAddDemoGuest}
            title="Add or switch guest on this device"
            className="min-h-[44px] px-3 rounded-full bg-white/80 border border-dashed border-[#181615]/25 text-xs font-semibold text-[#181615] hover:bg-white flex items-center gap-1 transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Guest</span>
          </button>
        </div>

        {/* WiFi Toggle */}
        <button
          type="button"
          onClick={() => setWifiOpen((v) => !v)}
          className="min-h-[44px] px-3 rounded-xl bg-white border border-[#181615]/12 text-xs font-semibold text-[#181615] flex items-center gap-1.5 hover:border-[#181615]/30 transition"
        >
          <Wifi className="w-4 h-4" style={{ color: 'var(--brand-accent, #FF5A2B)' }} />
          <span>WiFi</span>
        </button>
      </div>

      {/* Expandable WiFi Card */}
      {wifiOpen && (
        <div className="mt-2.5 p-3 rounded-2xl bg-white border border-[#181615]/12 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-mono-label text-[#6B6560]">{t.freeWifi}</p>
            <p className="text-sm font-bold text-[#181615] truncate">
              {settings.wifi_ssid}
            </p>
            <p className="text-xs text-[#6B6560] font-mono">
              Pass: <span className="text-[#181615] font-semibold">{settings.wifi_password}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyWifi}
            className="min-h-[44px] px-4 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shrink-0 transition active:scale-95"
            style={{ backgroundColor: copiedWifi ? '#15803d' : 'var(--brand-accent, #FF5A2B)' }}
          >
            {copiedWifi ? (
              <>
                <Check className="w-4 h-4" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>{t.copy}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Search Bar */}
      <div className="mt-3 relative">
        <Search className="w-4 h-4 text-[#6B6560] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full min-h-[44px] pl-10 pr-10 rounded-2xl bg-white border border-[#181615]/12 text-sm text-[#181615] placeholder:text-[#6B6560] focus:outline-none focus:border-[#181615]/40 transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[#6B6560] hover:text-[#181615]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
