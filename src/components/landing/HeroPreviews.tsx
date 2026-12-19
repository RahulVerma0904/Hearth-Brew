'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCircle2, Flame, Sparkles, UtensilsCrossed, CreditCard } from 'lucide-react';

type PhoneTab = 'menu' | 'tracker' | 'pay';

const FLOOR_TABLES = [
  { code: 'T1', seats: 2, state: 'Free', tone: 'border-white/10 bg-white/[0.03] text-zinc-400', pulse: false },
  { code: 'T2', seats: 4, state: 'Cooking · 6m', tone: 'border-amber-500/40 bg-amber-500/10 text-amber-300', pulse: false },
  { code: 'T3', seats: 4, state: 'Water Call', tone: 'border-[#FF5A2B]/60 bg-[#FF5A2B]/15 text-[#FF5A2B]', pulse: true },
  { code: 'T4', seats: 6, state: 'Ordering (A, R)', tone: 'border-blue-500/40 bg-blue-500/10 text-blue-300', pulse: false },
  { code: 'T5', seats: 4, state: 'Ready to Serve', tone: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300', pulse: true },
  { code: 'T6', seats: 2, state: 'Paid · ₹1,420', tone: 'border-white/15 bg-white/[0.05] text-zinc-300', pulse: false },
];

export function HeroPreviews() {
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('menu');

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
      {/* Interactive Guest Phone Preview */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="lg:col-span-5"
      >
        <div className="mx-auto w-full max-w-[330px] rounded-[2.2rem] border border-white/15 bg-[#131316] p-3 shadow-2xl shadow-black/70">
          {/* Notch */}
          <div className="mx-auto mb-2.5 flex w-24 items-center justify-center rounded-full bg-[#0B0B0C] py-1">
            <span className="h-1.5 w-10 rounded-full bg-zinc-800" />
          </div>

          {/* Warm Cream Guest Screen */}
          <div className="overflow-hidden rounded-[1.6rem] bg-[#F6F1E7] text-[#181615]">
            <div className="flex items-center justify-between border-b border-black/10 px-4 py-3">
              <div>
                <p className="font-mono-label text-[9px] text-[#6B6560]">ZAIKA · TABLE T5</p>
                <p className="text-sm font-bold">Group Session (A, R)</p>
              </div>
              <span className="rounded-full bg-[#FF5A2B] px-2.5 py-1 text-[10px] font-semibold text-white">
                EN / हिं
              </span>
            </div>

            {/* Interactive Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 bg-black/5 p-1.5 mx-3 mt-3 rounded-xl">
              {[
                { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
                { id: 'tracker', label: 'Tracker', icon: Flame },
                { id: 'pay', label: 'Split Pay', icon: CreditCard },
              ].map((t) => {
                const Icon = t.icon;
                const active = phoneTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPhoneTab(t.id as PhoneTab)}
                    className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      active ? 'bg-white text-[#181615] shadow-sm' : 'text-[#6B6560] hover:text-[#181615]'
                    }`}
                  >
                    <Icon className="h-3 w-3 text-[#FF5A2B]" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="min-h-[230px] p-3.5">
              <AnimatePresence mode="wait">
                {phoneTab === 'menu' && (
                  <motion.div
                    key="menu"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-2.5"
                  >
                    <div className="rounded-xl bg-white p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            VEG · BESTSELLER
                          </span>
                          <p className="mt-1 text-xs font-bold">Smoked Dal Makhani</p>
                          <p className="text-[10px] text-[#6B6560]">स्मोक्ड दाल मखनी</p>
                        </div>
                        <span className="text-xs font-bold">₹420</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700">
                            CHEF&apos;S PICK
                          </span>
                          <p className="mt-1 text-xs font-bold">Old Delhi Butter Chicken</p>
                          <p className="text-[10px] text-[#6B6560]">बटर चिकन · Medium Spice</p>
                        </div>
                        <span className="text-xs font-bold">₹540</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-[#181615] px-3.5 py-2.5 text-white">
                      <span className="text-[11px] font-medium">2 items · Chip A</span>
                      <span className="text-xs font-bold text-[#FF5A2B]">Send to Kitchen →</span>
                    </div>
                  </motion.div>
                )}

                {phoneTab === 'tracker' && (
                  <motion.div
                    key="tracker"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-3"
                  >
                    <div className="rounded-xl bg-white p-3.5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-label text-[10px] text-[#FF5A2B]">
                          ORDER #104 · ROUND 1
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          ~8 min left
                        </span>
                      </div>
                      <div className="mt-3 space-y-2">
                        {[
                          { label: 'Order Accepted', done: true },
                          { label: 'Tandoor & Curry Cooking', done: true },
                          { label: 'Plating & Ready', done: false },
                        ].map((step) => (
                          <div key={step.label} className="flex items-center gap-2 text-xs">
                            <CheckCircle2
                              className={`h-3.5 w-3.5 ${
                                step.done ? 'text-emerald-600' : 'text-zinc-300'
                              }`}
                            />
                            <span className={step.done ? 'font-medium' : 'text-[#6B6560]'}>
                              {step.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-black/10 bg-white/70 px-3 py-2 text-[11px]">
                      <span>Need water or cutlery?</span>
                      <span className="font-semibold text-[#FF5A2B]">1-Tap Call</span>
                    </div>
                  </motion.div>
                )}

                {phoneTab === 'pay' && (
                  <motion.div
                    key="pay"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="space-y-2.5"
                  >
                    <div className="rounded-xl bg-white p-3.5 shadow-sm space-y-2">
                      <p className="font-mono-label text-[10px] text-[#6B6560]">
                        SPLIT BY GUEST CHIP
                      </p>
                      <div className="flex items-center justify-between text-xs">
                        <span>Guest A (You)</span>
                        <span className="font-bold">₹740</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span>Guest R (Riya)</span>
                        <span className="font-bold">₹680</span>
                      </div>
                      <div className="border-t border-black/10 pt-2 flex items-center justify-between text-xs font-bold">
                        <span>Total incl. GST</span>
                        <span>₹1,420</span>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#FF5A2B] py-2.5 text-center text-xs font-bold text-white">
                      Pay ₹740 via UPI / Razorpay
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Live Floor Map Preview */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.12 }}
        className="lg:col-span-7"
      >
        <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-5 sm:p-6 shadow-2xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <p className="font-mono-label text-[10px] text-[#FF5A2B]">
                  REAL-TIME FLOOR TELEMETRY
                </p>
                <h3 className="text-base font-semibold text-white">
                  Main Dining Floor · Staff POS View
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[#FF5A2B]/30 bg-[#FF5A2B]/10 px-3 py-1.5 text-xs text-[#FF5A2B]">
              <Bell className="h-3.5 w-3.5" />
              <span>1 Open Call (T3)</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {FLOOR_TABLES.map((t) => (
              <div
                key={t.code}
                className={`rounded-xl border p-4 transition ${t.tone} ${
                  t.pulse ? 'animate-pulse-ring' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-sm font-bold text-white">{t.code}</span>
                  <span className="text-[11px] text-zinc-400">{t.seats} seats</span>
                </div>
                <p className="mt-3 text-xs font-medium">{t.state}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3 border-t border-white/[0.07] pt-4 text-xs">
            <div className="rounded-xl bg-[#0B0B0C] p-3 border border-white/[0.06]">
              <span className="font-mono-label text-[10px] text-zinc-500">AVG PREP TIME</span>
              <p className="mt-1 text-base font-bold text-white">11 min</p>
            </div>
            <div className="rounded-xl bg-[#0B0B0C] p-3 border border-white/[0.06]">
              <span className="font-mono-label text-[10px] text-zinc-500">WAITER SLA</span>
              <p className="mt-1 text-base font-bold text-emerald-400">28 sec</p>
            </div>
            <div className="rounded-xl bg-[#0B0B0C] p-3 border border-white/[0.06]">
              <span className="font-mono-label text-[10px] text-zinc-500">MULTI-TENANT</span>
              <p className="mt-1 flex items-center gap-1 text-base font-bold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#FF5A2B]" />
                Zaika + Brew &amp; Bun
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
