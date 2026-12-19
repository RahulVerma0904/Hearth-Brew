'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, ArrowRight } from 'lucide-react';

interface SubmittedLead {
  id: string;
  name: string;
  email: string;
  restaurant_name: string;
  tables_count: number;
}

export function DemoForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [phone, setPhone] = useState('');
  const [tablesCount, setTablesCount] = useState('12');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedLead | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          restaurant_name: restaurantName.trim(),
          phone: phone.trim(),
          tables_count: Number(tablesCount) || 10,
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Please check your details and try again.');
        return;
      }
      setSubmitted(json.lead as SubmittedLead);
      setName('');
      setEmail('');
      setRestaurantName('');
      setPhone('');
      setMessage('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-[#131316] p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <p className="font-mono-label text-[11px] text-emerald-400">DEMO REQUEST CONFIRMED</p>
        <h3 className="mt-2 text-2xl font-bold text-white">
          We&apos;ll see you soon, {submitted.name}!
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
          Your walkthrough for <span className="font-semibold text-white">{submitted.restaurant_name}</span>{' '}
          ({submitted.tables_count} tables) has been logged under reference{' '}
          <span className="font-mono text-xs text-[#FF5A2B]">{submitted.id}</span>. Confirmation sent
          to {submitted.email}.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(null)}
          className="mt-6 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-white/5"
        >
          Submit Another Request
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 sm:p-8 space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
            Your Name *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Mehta"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
          />
        </div>
        <div>
          <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
            Work Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@restaurant.in"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
            Restaurant Name *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder="Zaika Kitchen"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
          />
        </div>
        <div>
          <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
            Phone (Optional)
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98200 12345"
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
          />
        </div>
        <div>
          <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
            Tables Count
          </label>
          <input
            type="number"
            min={1}
            max={500}
            value={tablesCount}
            onChange={(e) => setTablesCount(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white focus:border-[#FF5A2B] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="font-mono-label mb-1.5 block text-[11px] text-zinc-400">
          What would you like to streamline?
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your outlets, kitchen stations, or POS setup..."
          className="w-full rounded-xl border border-white/10 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
        />
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A2B] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#ff6d42] disabled:opacity-50"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Scheduling Demo...
          </>
        ) : (
          <>
            Book a Live Demo
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
