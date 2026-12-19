'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Delete, KeyRound, Mail, ShieldCheck, Store } from 'lucide-react';
import { motion } from 'framer-motion';

const RESTAURANTS = [
  { slug: 'zaika', name: 'Zaika', subtitle: 'Modern Indian Kitchen' },
  { slug: 'brew-and-bun', name: 'Brew & Bun', subtitle: 'Craft Coffee & Burgers' },
] as const;

const DEMO_PIN_HINTS = [
  { role: 'Owner', pin: '1111' },
  { role: 'Manager', pin: '2222' },
  { role: 'Waiter', pin: '3333' },
];

const DEMO_EMAILS: Record<string, { role: string; email: string }[]> = {
  zaika: [
    { role: 'Owner', email: 'aarav@zaika.in' },
    { role: 'Manager', email: 'priya@zaika.in' },
    { role: 'Waiter', email: 'vikram@zaika.in' },
  ],
  'brew-and-bun': [{ role: 'Owner', email: 'rhea@brewandbun.in' }],
};

export default function StaffLoginPage() {
  const router = useRouter();
  const [restaurantSlug, setRestaurantSlug] = useState<string>('zaika');
  const [tab, setTab] = useState<'pin' | 'email'>('pin');
  const [pin, setPin] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const submitAuth = async (payload: { pin?: string; email?: string }) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/staff/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantSlug,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Authentication failed');
        if (payload.pin) setPin('');
        setLoading(false);
        return;
      }

      const session = {
        ...data.staff,
        restaurantSlug,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('staff_session', JSON.stringify(session));
      }
      router.push(`/staff?restaurant=${encodeURIComponent(restaurantSlug)}`);
    } catch {
      setError('Network error while signing in. Please try again.');
      setLoading(false);
    }
  };

  const handleDigit = (digit: string) => {
    if (loading || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      void submitAuth({ pin: next });
    }
  };

  const handleBackspace = () => {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  const handleClear = () => {
    if (loading) return;
    setPin('');
    setError(null);
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your staff email address.');
      return;
    }
    void submitAuth({ email: email.trim() });
  };

  return (
    <div className="min-h-screen dark-radial-glow text-zinc-100 flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="font-mono-label">Back to Home</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF5A2B]" />
          <span className="font-mono-label text-[11px] text-zinc-400">Staff POS Terminal</span>
        </div>
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="bg-[#131316] border border-white/[0.09] rounded-2xl p-6 shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#FF5A2B]/15 border border-[#FF5A2B]/35 flex items-center justify-center text-[#FF5A2B]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-mono-label text-[10px] text-[#FF5A2B]">POS & Floor Access</p>
              <h1 className="text-xl font-semibold tracking-tight text-white">Staff Sign In</h1>
            </div>
          </div>

          {/* Restaurant Selector */}
          <div className="mb-5">
            <label className="font-mono-label text-[10px] text-zinc-400 block mb-2">
              Select Restaurant
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {RESTAURANTS.map((r) => {
                const active = restaurantSlug === r.slug;
                return (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => {
                      setRestaurantSlug(r.slug);
                      setError(null);
                    }}
                    className={`text-left p-3 rounded-xl border transition-all ${
                      active
                        ? 'bg-[#FF5A2B]/15 border-[#FF5A2B] text-white'
                        : 'bg-[#0B0B0C]/60 border-white/[0.09] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium text-sm">
                      <Store className={`w-3.5 h-3.5 ${active ? 'text-[#FF5A2B]' : 'text-zinc-500'}`} />
                      {r.name}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{r.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auth Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0B0C] border border-white/[0.09] mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('pin');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === 'pin'
                  ? 'bg-[#1C1C21] text-white border border-white/[0.09]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              4-Digit PIN
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('email');
                setError(null);
              }}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === 'email'
                  ? 'bg-[#1C1C21] text-white border border-white/[0.09]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email Login
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/35 text-red-300 text-xs">
              {error}
            </div>
          )}

          {tab === 'pin' ? (
            <div>
              {/* 4-dot PIN display */}
              <div className="flex items-center justify-center gap-4 py-4 mb-4 rounded-xl bg-[#0B0B0C] border border-white/[0.09]">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < pin.length;
                  return (
                    <div
                      key={idx}
                      className={`w-4 h-4 rounded-full transition-all duration-150 ${
                        filled
                          ? 'bg-[#FF5A2B] scale-110 shadow-[0_0_12px_rgba(255,90,43,0.65)]'
                          : 'bg-zinc-800 border border-white/15'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2.5 mb-5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDigit(digit)}
                    className="h-14 rounded-xl bg-[#0B0B0C]/80 hover:bg-white/[0.06] active:scale-95 border border-white/[0.09] text-lg font-semibold text-white transition-all disabled:opacity-50"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleClear}
                  className="h-14 rounded-xl bg-[#0B0B0C]/50 hover:bg-white/[0.05] border border-white/[0.09] text-xs font-mono-label text-zinc-400 hover:text-white transition-all"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDigit('0')}
                  className="h-14 rounded-xl bg-[#0B0B0C]/80 hover:bg-white/[0.06] active:scale-95 border border-white/[0.09] text-lg font-semibold text-white transition-all disabled:opacity-50"
                >
                  0
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-14 rounded-xl bg-[#0B0B0C]/50 hover:bg-white/[0.05] border border-white/[0.09] flex items-center justify-center text-zinc-400 hover:text-white transition-all"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Demo PIN Hints */}
              <div className="pt-4 border-t border-white/[0.09]">
                <p className="font-mono-label text-[10px] text-zinc-500 mb-2">
                  Demo Quick-Login PINs
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_PIN_HINTS.map((hint) => (
                    <button
                      key={hint.pin}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPin(hint.pin);
                        void submitAuth({ pin: hint.pin });
                      }}
                      className="px-2.5 py-2 rounded-lg bg-[#0B0B0C] hover:bg-[#FF5A2B]/15 border border-white/[0.09] hover:border-[#FF5A2B]/40 text-center transition-colors"
                    >
                      <div className="text-[11px] font-medium text-zinc-200">{hint.role}</div>
                      <div className="font-mono-label text-[11px] text-[#FF5A2B] mt-0.5">
                        {hint.pin}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label className="font-mono-label text-[10px] text-zinc-400 block mb-1.5">
                  Staff Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@zaika.in"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#0B0B0C] border border-white/[0.09] focus:border-[#FF5A2B] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#FF5A2B] hover:bg-[#ff6d42] text-white font-medium text-sm transition-colors disabled:opacity-50"
              >
                {loading ? 'Signing in...' : 'Sign In with Email'}
              </button>

              <div className="pt-4 border-t border-white/[0.09]">
                <p className="font-mono-label text-[10px] text-zinc-500 mb-2">Demo Staff Emails</p>
                <div className="flex flex-wrap gap-1.5">
                  {(DEMO_EMAILS[restaurantSlug] ?? DEMO_EMAILS.zaika).map((item) => (
                    <button
                      key={item.email}
                      type="button"
                      onClick={() => setEmail(item.email)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0B0B0C] hover:bg-white/[0.06] border border-white/[0.09] text-[11px] text-zinc-300 transition-colors"
                    >
                      <span className="text-zinc-500">{item.role}:</span> {item.email}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center py-2 text-[11px] text-zinc-600">
        Manager PIN <span className="text-zinc-400 font-mono">2222</span> required for post-send voids
      </footer>
    </div>
  );
}
