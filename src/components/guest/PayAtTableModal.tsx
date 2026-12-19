'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  Mail,
  Receipt as ReceiptIcon,
  ShieldCheck,
  Smartphone,
  Star,
  X,
} from 'lucide-react';
import { guestMessages, type GuestLocale } from '@/i18n/messages';
import {
  computeEqualSplit,
  computeSplitByGuest,
  formatCurrency,
} from '@/lib/pricing';
import type {
  Guest,
  Order,
  Payment,
  Receipt,
  Restaurant,
  RestaurantSettings,
  SplitMode,
} from '@/types/domain';
import type { SessionFinancials } from './types';

interface PayAtTableModalProps {
  open: boolean;
  onClose: () => void;
  locale: GuestLocale;
  restaurant: Restaurant;
  settings: RestaurantSettings;
  tableCode: string;
  sessionId: string;
  currentGuest: Guest;
  orders: Order[];
  financials: SessionFinancials;
  onPaymentSuccess: () => void;
}

const REVIEW_TAGS = ['Food', 'Service', 'Ambience', 'Value', 'Speed'];
const TIP_OPTIONS = [0, 2000, 5000, 10000];

export function PayAtTableModal({
  open,
  onClose,
  locale,
  restaurant,
  settings,
  tableCode,
  sessionId,
  currentGuest,
  orders,
  financials,
  onPaymentSuccess,
}: PayAtTableModalProps) {
  const t = guestMessages[locale];
  const reduceMotion = useReducedMotion();
  const sym = restaurant.currency_symbol;

  const [splitMode, setSplitMode] = useState<SplitMode>('all');
  const [selectedGuestIds, setSelectedGuestIds] = useState<string[]>([currentGuest.id]);
  const [equalParts, setEqualParts] = useState(2);
  const [partialRupees, setPartialRupees] = useState('200');
  const [tipPaise, setTipPaise] = useState(0);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [method, setMethod] = useState<'razorpay' | 'cash'>('razorpay');
  const [razorpayChannel, setRazorpayChannel] = useState<'UPI' | 'Card' | 'Netbanking' | 'Wallet'>('UPI');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Post-payment state
  const [paidResult, setPaidResult] = useState<{
    payment: Payment;
    receipt: Receipt;
    receiptHtml: string;
    emailSent: boolean;
    provider: 'razorpay' | 'cash';
  } | null>(null);

  // Review state
  const [rating, setRating] = useState(0);
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const guestShares = useMemo(() => computeSplitByGuest(orders), [orders]);

  const equalAmounts = useMemo(
    () => computeEqualSplit(financials.balance_due_paise, equalParts),
    [financials.balance_due_paise, equalParts]
  );

  const payableAmountPaise = useMemo(() => {
    const due = financials.balance_due_paise;
    if (due <= 0) return 0;
    if (splitMode === 'all') return due;
    if (splitMode === 'by_guest') {
      const sum = guestShares
        .filter((g) => selectedGuestIds.includes(g.guest_id))
        .reduce((s, g) => s + g.total_paise, 0);
      return Math.min(due, Math.max(0, sum || due));
    }
    if (splitMode === 'equal') {
      return equalAmounts[0] ?? due;
    }
    const parsed = Math.round((parseFloat(partialRupees) || 0) * 100);
    return Math.min(due, Math.max(100, parsed));
  }, [
    financials.balance_due_paise,
    splitMode,
    guestShares,
    selectedGuestIds,
    equalAmounts,
    partialRupees,
  ]);

  const toggleGuestSelection = (guestId: string) => {
    setSelectedGuestIds((prev) =>
      prev.includes(guestId) ? prev.filter((id) => id !== guestId) : [...prev, guestId]
    );
  };

  const handlePay = async () => {
    if (payableAmountPaise <= 0 || submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/r/${restaurant.slug}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          provider: method,
          amountPaise: payableAmountPaise,
          tipPaise,
          splitMode,
          guestIds: splitMode === 'by_guest' ? selectedGuestIds : [currentGuest.id],
          recipientEmail: recipientEmail.trim() || null,
          idempotencyKey: `pay_${sessionId}_${Date.now()}`,
          confirmSandboxCapture: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Payment failed');
        setSubmitting(false);
        return;
      }

      // If paying by cash, also notify waiter so staff knows to collect cash
      if (method === 'cash') {
        fetch(`/api/r/${restaurant.slug}/calls`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tableCode,
            sessionId,
            guestId: currentGuest.id,
            reason: 'bill',
            note: `Cash payment of ${formatCurrency(payableAmountPaise + tipPaise, sym)} ready`,
          }),
        }).catch(() => {});
      }

      setPaidResult({
        payment: data.payment,
        receipt: data.receipt,
        receiptHtml: data.receiptHtml || '',
        emailSent: Boolean(data.emailSent),
        provider: method,
      });
      onPaymentSuccess();
    } catch {
      setError('Network error while processing payment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || reviewSubmitting) return;
    setReviewSubmitting(true);
    try {
      await fetch(`/api/r/${restaurant.slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          guestId: currentGuest.id,
          rating,
          tags: reviewTags,
          comment: reviewComment.trim(),
        }),
      });
      setReviewSubmitted(true);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const toggleReviewTag = (tag: string) => {
    setReviewTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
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
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.div
            initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative z-10 w-full max-w-lg max-h-[92vh] bg-[#F6F1E7] text-[#181615] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-[#181615]/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ReceiptIcon
                  className="w-5 h-5"
                  style={{ color: 'var(--brand-accent, #FF5A2B)' }}
                />
                <h2 className="text-lg font-bold">{t.payAtTable}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close payment modal"
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#F6F1E7] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {paidResult ? (
                /* PAID STAMP + RECEIPT + REVIEW */
                <div className="space-y-4">
                  {/* PAID Stamp Animation */}
                  <div className="bg-white rounded-3xl p-6 border border-emerald-200 text-center space-y-3 relative overflow-hidden">
                    <motion.div
                      initial={reduceMotion ? { opacity: 1 } : { scale: 2.2, rotate: -14, opacity: 0 }}
                      animate={reduceMotion ? { opacity: 1 } : { scale: 1, rotate: -6, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                      className="inline-block px-6 py-2 rounded-2xl border-4 border-emerald-600 text-emerald-700 font-mono-label text-2xl font-black tracking-widest"
                    >
                      {t.paid}
                    </motion.div>

                    <div>
                      <p className="text-2xl font-bold text-[#181615]">
                        {formatCurrency(
                          paidResult.payment.amount_paise + paidResult.payment.tip_paise,
                          sym
                        )}
                      </p>
                      <p className="text-xs text-[#6B6560] mt-1">
                        {paidResult.provider === 'cash'
                          ? 'Cash payment recorded · Waiter has been notified'
                          : `Paid via Razorpay (${razorpayChannel}) · Receipt #${paidResult.receipt.receipt_number}`}
                      </p>
                    </div>
                  </div>

                  {/* On-Screen Digital Receipt Preview */}
                  <div className="bg-white rounded-3xl p-4 border border-[#181615]/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-label text-[#6B6560]">
                        DIGITAL RECEIPT
                      </span>
                      <span className="text-xs font-mono font-bold">
                        #{paidResult.receipt.receipt_number}
                      </span>
                    </div>
                    <div className="text-xs space-y-1 text-[#181615] pt-2 border-t border-[#181615]/10">
                      <div className="flex justify-between">
                        <span className="text-[#6B6560]">Restaurant</span>
                        <span className="font-semibold">{restaurant.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B6560]">GSTIN</span>
                        <span className="font-mono">{settings.gst_number}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6B6560]">Paid Amount</span>
                        <span className="font-bold">
                          {formatCurrency(paidResult.payment.amount_paise, sym)}
                        </span>
                      </div>
                      {paidResult.payment.tip_paise > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[#6B6560]">Staff Tip</span>
                          <span className="font-bold">
                            {formatCurrency(paidResult.payment.tip_paise, sym)}
                          </span>
                        </div>
                      )}
                      {paidResult.receipt.recipient_email && (
                        <div className="flex justify-between text-emerald-700 pt-1">
                          <span>Receipt sent to</span>
                          <span className="font-semibold">
                            {paidResult.receipt.recipient_email}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 1-5 Star Review Prompt */}
                  <div className="bg-white rounded-3xl p-5 border border-[#181615]/10 space-y-3">
                    {reviewSubmitted ? (
                      <div className="text-center space-y-3 py-2">
                        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                        <h3 className="font-bold text-base">
                          {rating >= 4
                            ? 'Thank you for the love!'
                            : 'Thank you for your honest feedback'}
                        </h3>
                        {rating >= 4 ? (
                          <div className="space-y-2.5">
                            <p className="text-xs text-[#6B6560]">
                              Would you mind sharing your experience on Google Reviews? It helps us a lot!
                            </p>
                            <a
                              href={settings.google_review_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] px-5 rounded-2xl text-white text-xs font-bold items-center gap-2 shadow-sm"
                              style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                            >
                              <span>Review us on Google</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        ) : (
                          <p className="text-xs text-[#6B6560]">
                            Your feedback has been sent privately to our restaurant manager so we can make your next visit much better.
                          </p>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitReview} className="space-y-3.5">
                        <div className="text-center">
                          <h3 className="font-bold text-sm">{t.reviewPrompt}</h3>
                          <div className="flex items-center justify-center gap-2 mt-2.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                aria-label={`Rate ${star} stars`}
                                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition active:scale-90"
                              >
                                <Star
                                  className={`w-7 h-7 ${
                                    star <= rating
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-[#181615]/20'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>

                        {rating > 0 && (
                          <>
                            <div className="flex flex-wrap gap-1.5 justify-center">
                              {REVIEW_TAGS.map((tag) => {
                                const active = reviewTags.includes(tag);
                                return (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() => toggleReviewTag(tag)}
                                    className={`min-h-[36px] px-3 rounded-full text-xs font-semibold border transition ${
                                      active
                                        ? 'bg-[#181615] text-white border-[#181615]'
                                        : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                );
                              })}
                            </div>

                            <textarea
                              rows={2}
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder={
                                rating >= 4
                                  ? 'What did you love most?'
                                  : 'Tell our manager what we could improve...'
                              }
                              className="w-full rounded-2xl bg-[#F6F1E7] border border-[#181615]/12 p-3 text-xs text-[#181615] focus:outline-none"
                            />

                            <button
                              type="submit"
                              disabled={reviewSubmitting}
                              className="w-full min-h-[44px] rounded-2xl bg-[#181615] text-white text-xs font-bold flex items-center justify-center gap-2"
                            >
                              {reviewSubmitting ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                t.submitReview
                              )}
                            </button>
                          </>
                        )}
                      </form>
                    )}
                  </div>
                </div>
              ) : (
                /* BILL + SPLIT + PAYMENT SELECTOR */
                <>
                  {error && (
                    <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
                      {error}
                    </div>
                  )}

                  {/* Live Bill Summary */}
                  <div className="bg-white rounded-3xl p-4 border border-[#181615]/10 space-y-2">
                    <div className="flex justify-between text-xs text-[#6B6560]">
                      <span>Total Table Bill</span>
                      <span className="font-semibold text-[#181615]">
                        {formatCurrency(financials.total_bill_paise, sym)}
                      </span>
                    </div>
                    {financials.total_paid_paise > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                        <span>Already Paid</span>
                        <span>-{formatCurrency(financials.total_paid_paise, sym)}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#181615]/10 flex justify-between text-base font-bold">
                      <span>Balance Due</span>
                      <span>{formatCurrency(financials.balance_due_paise, sym)}</span>
                    </div>
                  </div>

                  {/* Split Mode Selector */}
                  <div className="bg-white rounded-3xl p-4 border border-[#181615]/10 space-y-3">
                    <p className="text-xs font-mono-label text-[#6B6560]">Split Mode</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'all', label: t.splitAll },
                          { id: 'by_guest', label: t.splitByGuest },
                          { id: 'equal', label: t.splitEqual },
                          { id: 'partial', label: t.splitPartial },
                        ] as const
                      ).map((mode) => {
                        const active = splitMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setSplitMode(mode.id)}
                            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition ${
                              active
                                ? 'bg-[#181615] text-white border-[#181615]'
                                : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                            }`}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Split by Guest details */}
                    {splitMode === 'by_guest' && (
                      <div className="pt-2 space-y-2">
                        {guestShares.length === 0 ? (
                          <p className="text-xs text-[#6B6560]">No guest items yet.</p>
                        ) : (
                          guestShares.map((share) => {
                            const checked = selectedGuestIds.includes(share.guest_id);
                            return (
                              <button
                                key={share.guest_id}
                                type="button"
                                onClick={() => toggleGuestSelection(share.guest_id)}
                                className={`w-full min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between text-xs transition ${
                                  checked
                                    ? 'border-[#181615] bg-[#F6F1E7] font-bold'
                                    : 'border-[#181615]/12 bg-white'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span
                                    className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center"
                                    style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                                  >
                                    {share.guest_chip}
                                  </span>
                                  <span>Guest {share.guest_chip}</span>
                                </span>
                                <span>{formatCurrency(share.total_paise, sym)}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* Split Equally details */}
                    {splitMode === 'equal' && (
                      <div className="pt-2 flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold">Split among:</span>
                        <div className="flex items-center gap-1.5">
                          {[2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setEqualParts(n)}
                              className={`min-h-[44px] min-w-[44px] rounded-xl text-xs font-bold border ${
                                equalParts === n
                                  ? 'text-white border-transparent'
                                  : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                              }`}
                              style={
                                equalParts === n
                                  ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                                  : undefined
                              }
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Partial Amount details */}
                    {splitMode === 'partial' && (
                      <div className="pt-2">
                        <label className="block text-xs text-[#6B6560] mb-1">
                          Enter amount ({sym})
                        </label>
                        <input
                          type="number"
                          min={1}
                          step="1"
                          value={partialRupees}
                          onChange={(e) => setPartialRupees(e.target.value)}
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F6F1E7] border border-[#181615]/15 text-sm font-bold"
                        />
                      </div>
                    )}
                  </div>

                  {/* Tip + Optional Email */}
                  <div className="bg-white rounded-3xl p-4 border border-[#181615]/10 space-y-3">
                    <p className="text-xs font-mono-label text-[#6B6560]">
                      Add Tip (Optional)
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {TIP_OPTIONS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setTipPaise(amt)}
                          className={`min-h-[44px] rounded-xl text-xs font-bold border ${
                            tipPaise === amt
                              ? 'text-white border-transparent'
                              : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                          }`}
                          style={
                            tipPaise === amt
                              ? { backgroundColor: 'var(--brand-accent, #FF5A2B)' }
                              : undefined
                          }
                        >
                          {amt === 0 ? 'No Tip' : formatCurrency(amt, sym)}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1">
                      <label className="block text-xs font-mono-label text-[#6B6560] mb-1.5">
                        Email for Digital Receipt (Optional)
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#6B6560] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="guest@example.com"
                          className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#F6F1E7] border border-[#181615]/12 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Payment Method */}
                  <div className="bg-white rounded-3xl p-4 border border-[#181615]/10 space-y-3">
                    <p className="text-xs font-mono-label text-[#6B6560]">
                      Payment Method
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMethod('razorpay')}
                        className={`min-h-[52px] p-3 rounded-2xl border flex items-center gap-2.5 text-left transition ${
                          method === 'razorpay'
                            ? 'border-[#181615] bg-[#F6F1E7] ring-1 ring-[#181615]'
                            : 'border-[#181615]/12 bg-white'
                        }`}
                      >
                        <Smartphone className="w-5 h-5 shrink-0 text-indigo-600" />
                        <div>
                          <p className="text-xs font-bold">Razorpay</p>
                          <p className="text-[10px] text-[#6B6560]">UPI / Card / Wallet</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMethod('cash')}
                        className={`min-h-[52px] p-3 rounded-2xl border flex items-center gap-2.5 text-left transition ${
                          method === 'cash'
                            ? 'border-[#181615] bg-[#F6F1E7] ring-1 ring-[#181615]'
                            : 'border-[#181615]/12 bg-white'
                        }`}
                      >
                        <Banknote className="w-5 h-5 shrink-0 text-emerald-700" />
                        <div>
                          <p className="text-xs font-bold">Cash</p>
                          <p className="text-[10px] text-[#6B6560]">Pay waiter at table</p>
                        </div>
                      </button>
                    </div>

                    {method === 'razorpay' && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(['UPI', 'Card', 'Netbanking', 'Wallet'] as const).map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setRazorpayChannel(ch)}
                            className={`min-h-[36px] px-3 rounded-xl text-[11px] font-bold border ${
                              razorpayChannel === ch
                                ? 'bg-[#181615] text-white border-[#181615]'
                                : 'bg-[#F6F1E7] text-[#181615] border-[#181615]/12'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer CTA */}
            {!paidResult && financials.balance_due_paise > 0 && (
              <div className="p-4 bg-white border-t border-[#181615]/10 space-y-2">
                <button
                  type="button"
                  disabled={submitting || payableAmountPaise <= 0}
                  onClick={handlePay}
                  className="w-full min-h-[50px] px-5 rounded-2xl text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition"
                  style={{ backgroundColor: 'var(--brand-accent, #FF5A2B)' }}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : method === 'cash' ? (
                    <>
                      <Banknote className="w-4 h-4" />
                      <span>
                        Confirm Cash {formatCurrency(payableAmountPaise + tipPaise, sym)}
                      </span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>
                        Pay {formatCurrency(payableAmountPaise + tipPaise, sym)} via{' '}
                        {razorpayChannel}
                      </span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-center text-[#6B6560] flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>256-bit encrypted · Instant digital receipt</span>
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
