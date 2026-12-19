'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BellRing,
  CheckCircle2,
  Droplets,
  HelpCircle,
  Loader2,
  MessageSquare,
  Receipt,
  Utensils,
  X,
} from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import type { WaiterCall, WaiterCallReason } from '@/types/domain';

interface WaiterCallModalProps {
  open: boolean;
  onClose: () => void;
  locale: GuestLocale;
  onSubmitCall: (reason: WaiterCallReason, note?: string) => Promise<{ ok: boolean; error?: string }>;
}

const REASONS: {
  id: WaiterCallReason;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'water', label: 'Water', icon: Droplets },
  { id: 'cutlery', label: 'Cutlery', icon: Utensils },
  { id: 'bill', label: 'Bill', icon: Receipt },
  { id: 'help', label: 'Help', icon: HelpCircle },
  { id: 'other', label: 'Other', icon: MessageSquare },
];

export function WaiterCallModal({
  open,
  onClose,
  locale,
  onSubmitCall,
}: WaiterCallModalProps) {
  const t = guestMessages[locale];
  const reduceMotion = useReducedMotion();
  const [selectedReason, setSelectedReason] = useState<WaiterCallReason>('water');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const res = await onSubmitCall(selectedReason, note.trim() || undefined);
    setSubmitting(false);
    if (res.ok) {
      setNote('');
      onClose();
    } else if (res.error) {
      setError(res.error);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full max-w-md bg-[#F6F1E7] text-[#181615] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-white border-b border-[#181615]/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing
                  className="w-5 h-5"
                  style={{ color: 'var(--brand-accent, #FF5A2B)' }}
                />
                <h2 className="text-lg font-bold">{t.callWaiter}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close waiter call modal"
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#F6F1E7] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                  {error}
                </div>
              )}

              <div>
                <p className="text-xs font-mono-label text-[#6B6560] mb-2.5">
                  What do you need?
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {REASONS.map((r) => {
                    const Icon = r.icon;
                    const active = selectedReason === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedReason(r.id)}
                        className={`min-h-[64px] p-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition ${
                          active
                            ? 'text-white border-transparent shadow-sm'
                            : 'bg-white text-[#181615] border-[#181615]/12 hover:border-[#181615]/30'
                        }`}
                        style={
                          active
                            ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                            : undefined
                        }
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-xs font-bold">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="waiter-note"
                  className="block text-xs font-mono-label text-[#6B6560] mb-1.5"
                >
                  Optional Note
                </label>
                <input
                  id="waiter-note"
                  type="text"
                  maxLength={240}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. 2 extra spoons, warm water..."
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white border border-[#181615]/12 text-sm text-[#181615] placeholder:text-[#6B6560] focus:outline-none focus:border-[#181615]/40"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] rounded-2xl text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition"
                style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Alerting staff...</span>
                  </>
                ) : (
                  <>
                    <BellRing className="w-4 h-4" />
                    <span>{t.callWaiter}</span>
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ActiveWaiterCallBanner({
  calls,
  locale,
}: {
  calls: WaiterCall[];
  locale: GuestLocale;
}) {
  const t = guestMessages[locale];
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeCalls = calls.filter((c) => c.status !== 'resolved');

  useEffect(() => {
    if (activeCalls.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [activeCalls.length]);

  if (activeCalls.length === 0) return null;

  return (
    <div className="px-4 pt-3 space-y-2">
      {activeCalls.map((call) => {
        const elapsedSec = Math.max(
          0,
          Math.floor((nowMs - new Date(call.created_at).getTime()) / 1000)
        );
        const mins = Math.floor(elapsedSec / 60);
        const secs = elapsedSec % 60;
        const elapsedStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        const isAck = call.status === 'acknowledged';

        return (
          <div
            key={call.id}
            className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 shadow-sm ${
              isAck
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-white border-[#181615]/12 text-[#181615]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isAck ? 'bg-emerald-600 text-white' : 'text-white animate-pulse-ring'
                }`}
                style={
                  !isAck
                    ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                    : undefined
                }
              >
                {isAck ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <BellRing className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  {isAck && call.assigned_staff_name
                    ? `${call.assigned_staff_name} is on the way`
                    : t.waiterOnWay}
                </p>
                <p className="text-[11px] opacity-80 capitalize truncate">
                  Request: {call.reason}
                  {call.note ? ` · "${call.note}"` : ''}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-xl bg-[#181615]/8 text-xs font-mono font-bold shrink-0">
              {elapsedStr}
            </span>
          </div>
        );
      })}
    </div>
  );
}
