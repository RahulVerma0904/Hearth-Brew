'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Utensils, MapPin } from 'lucide-react';
import { GuestApp } from './GuestApp';

const TABLES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'] as const;

export function DirectMenuHome({
  initialTable = 'T1',
  qrToken,
  initialAs,
}: {
  initialTable?: string;
  qrToken?: string;
  initialAs?: string;
}) {
  const [tableCode, setTableCode] = useState(
    TABLES.includes(initialTable as (typeof TABLES)[number]) ? initialTable : 'T1'
  );

  return (
    <div className="min-h-screen bg-[#F6F1E7]">
      {/* Table Selector Bar for direct website visitors */}
      <div className="bg-[#181615] text-white border-b border-white/10">
        <div className="max-w-2xl mx-auto px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <Utensils className="w-3.5 h-3.5 text-[#FF5A2B]" />
            <span className="font-mono-label text-[10px] text-zinc-300">
              Select Your Table
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {TABLES.map((code) => {
              const active = tableCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setTableCode(code)}
                  className={`min-h-[30px] px-2.5 rounded-lg font-mono-label text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#FF5A2B] text-white'
                      : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Direct Hearth & Brew Guest Ordering Experience */}
      <GuestApp
        key={tableCode}
        restaurantSlug="hearth-and-brew"
        tableCode={tableCode}
        qrToken={qrToken}
        initialAs={initialAs}
      />

      {/* Subtle Restaurant Footer */}
      <footer className="max-w-2xl mx-auto px-4 pb-24 pt-4 text-center text-xs text-[#6B6560] space-y-2">
        <div className="flex items-center justify-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#FF5A2B]" />
          <span>Hearth &amp; Brew · 42 Indiranagar 100ft Rd, Bengaluru · Open 8 AM – 11 PM</span>
        </div>
        <div className="flex items-center justify-center gap-4 text-[11px]">
          <Link href="/staff/login" className="hover:text-[#181615] underline underline-offset-2">
            Staff POS
          </Link>
          <Link href="/kitchen" className="hover:text-[#181615] underline underline-offset-2">
            Kitchen Display
          </Link>
          <Link href="/admin" className="hover:text-[#181615] underline underline-offset-2">
            Owner Console
          </Link>
        </div>
      </footer>
    </div>
  );
}
