'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Clock, Flame, Smartphone, Sparkles, UtensilsCrossed } from 'lucide-react';

export function HearthLandingPreviews() {
  const [phoneTab, setPhoneTab] = useState<'menu' | 'track' | 'pay'>('menu');

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-stretch">
      {/* Interactive Guest Phone Preview */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#131316] p-5 flex flex-col justify-between shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#FF5A2B]" />
            <span className="font-mono-label text-[10px] text-zinc-400">
              Table QR Experience · T5
            </span>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-label text-[10px] text-emerald-300">
            No App Needed
          </span>
        </div>

        {/* Phone Frame */}
        <div className="rounded-2xl bg-[#F6F1E7] text-[#181615] p-4 space-y-3 border border-white/10">
          <div className="flex items-center justify-between border-b border-[#181615]/10 pb-2.5">
            <div>
              <p className="font-mono-label text-[10px] text-[#6B6560]">HEARTH &amp; BREW · TABLE 05</p>
              <p className="text-sm font-bold">Group Session (A, R)</p>
            </div>
            <span className="rounded-full bg-[#FF5A2B] px-2.5 py-1 text-[10px] font-bold text-white">
              LIVE MENU
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white p-1 border border-[#181615]/10">
            {(
              [
                { id: 'menu', label: 'Menu' },
                { id: 'track', label: 'Tracker' },
                { id: 'pay', label: 'Split Pay' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPhoneTab(t.id)}
                className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                  phoneTab === t.id
                    ? 'bg-[#181615] text-white'
                    : 'text-[#6B6560] hover:text-[#181615]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {phoneTab === 'menu' && (
            <div className="space-y-2">
              <div className="rounded-xl bg-white p-3 border border-[#181615]/10 flex items-center justify-between">
                <div>
                  <span className="inline-block rounded bg-[#FF5A2B]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#FF5A2B] mb-1">
                    CHEF&apos;S PICK
                  </span>
                  <p className="text-xs font-bold">Smoked Burrata Margherita</p>
                  <p className="text-[11px] text-[#6B6560]">48h Sourdough · ₹480</p>
                </div>
                <span className="rounded-lg bg-[#FF5A2B] px-2.5 py-1 text-xs font-bold text-white">
                  + Add
                </span>
              </div>
              <div className="rounded-xl bg-white p-3 border border-[#181615]/10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">Single-Origin Flat White</p>
                  <p className="text-[11px] text-[#6B6560]">Chikmagalur Arabica · ₹210</p>
                </div>
                <span className="rounded-lg bg-[#181615] px-2.5 py-1 text-xs font-bold text-white">
                  + Add
                </span>
              </div>
            </div>
          )}

          {phoneTab === 'track' && (
            <div className="rounded-xl bg-white p-3.5 border border-[#181615]/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-[10px] text-[#FF5A2B]">ORDER #015 · WOOD OVEN</span>
                <span className="flex items-center gap-1 text-xs font-bold text-[#181615]">
                  <Clock className="w-3.5 h-3.5 text-[#FF5A2B]" /> 09:42
                </span>
              </div>
              <p className="text-xs font-semibold">Your sourdough pizza is baking</p>
              <div className="grid grid-cols-4 gap-1 text-[9px] font-bold text-center">
                <div className="rounded bg-emerald-600 text-white py-1">Received</div>
                <div className="rounded bg-emerald-600 text-white py-1">Accepted</div>
                <div className="rounded bg-[#FF5A2B] text-white py-1">Cooking</div>
                <div className="rounded bg-[#F6F1E7] text-[#6B6560] py-1">Ready</div>
              </div>
            </div>
          )}

          {phoneTab === 'pay' && (
            <div className="rounded-xl bg-white p-3.5 border border-[#181615]/10 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[#6B6560]">Guest A · Margherita</span>
                <span className="font-bold">₹480</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#6B6560]">Guest R · Flat White</span>
                <span className="font-bold">₹210</span>
              </div>
              <div className="pt-2 border-t border-[#181615]/10 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Split by Guest · UPI
                </span>
                <span className="rounded-lg bg-[#181615] px-2.5 py-1 text-[11px] font-bold text-white">
                  Pay Now
                </span>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Live Kitchen & Floor Preview */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#131316] p-5 flex flex-col justify-between shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono-label text-[10px] text-zinc-400">
              Hearth &amp; Brew · Live Floor &amp; Kitchen Sync
            </span>
          </div>
          <span className="rounded-full border border-[#FF5A2B]/30 bg-[#FF5A2B]/10 px-2.5 py-0.5 font-mono-label text-[10px] text-[#FF5A2B]">
            Owner Controlled
          </span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 mb-4">
          {[
            { code: 'T1', zone: 'Main Dining', status: 'FREE', tone: 'border-white/10 text-zinc-400' },
            { code: 'T2', zone: 'Main Dining', status: 'COOKING · 08m', tone: 'border-amber-500/40 text-amber-300' },
            { code: 'T5', zone: 'Garden Patio', status: 'READY TO SERVE', tone: 'border-emerald-500/40 text-emerald-300' },
          ].map((t) => (
            <div
              key={t.code}
              className={`rounded-2xl border bg-[#0B0B0C] p-3.5 ${t.tone}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-white">{t.code}</span>
                <UtensilsCrossed className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="text-[11px] text-zinc-500 mb-1">{t.zone}</p>
              <p className="font-mono-label text-[10px] font-bold">{t.status}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0B0B0C] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono-label text-[10px] text-[#FF5A2B] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Grill &amp; Oven Station
            </span>
            <span className="font-mono-label text-[10px] text-zinc-500">SLA &lt; 15m</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#131316] px-3.5 py-2.5 border border-white/[0.07]">
            <div>
              <p className="text-xs font-semibold text-white">1× Smoked Burrata Margherita (9&quot;)</p>
              <p className="text-[11px] text-zinc-400">Table 05 · Medium Spice · Dairy, Gluten</p>
            </div>
            <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono-label text-[10px] text-emerald-300">
              In Oven
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#FF5A2B]" /> Instant QR ordering, KDS routing &amp; UPI checkout
          </span>
          <span className="font-mono-label text-[10px] text-zinc-500">Gorakhpur · Uttar Pradesh</span>
        </div>
      </motion.div>
    </div>
  );
}
