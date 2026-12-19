'use client';

import { useState } from 'react';
import { Star, MessageSquareReply, Users, Send, Loader2 } from 'lucide-react';
import { AdminDashboardData } from './types';

interface ReviewsCustomersTabProps {
  data: AdminDashboardData;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function ReviewsCustomersTab({ data, onRefresh, onToast }: ReviewsCustomersTabProps) {
  const { restaurant, reviews, optInCustomers } = data;
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const handleSendReply = async (reviewId: string) => {
    const reply = (replyDrafts[reviewId] || '').trim();
    if (!reply) return;
    setSendingId(reviewId);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reply_review',
          restaurantSlug: restaurant.slug,
          reviewId,
          reply,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      await onRefresh();
      onToast('Manager reply published');
    } catch {
      onToast('Could not send reply');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Reviews Inbox */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquareReply className="h-4 w-4 text-[#FF5A2B]" />
            <h3 className="text-base font-semibold text-white">Guest Reviews Inbox</h3>
          </div>
          <span className="font-mono-label text-[11px] text-zinc-400">
            {reviews.length} reviews
          </span>
        </div>

        {reviews.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            No guest reviews submitted yet for {restaurant.name}.
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-white/[0.07] bg-[#0B0B0C] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${idx < rev.rating ? 'fill-amber-400' : 'text-zinc-700'}`}
                      />
                    ))}
                    <span className="ml-2 text-xs font-semibold text-white">{rev.rating}.0</span>
                  </div>
                  <span className="text-xs text-zinc-500">
                    {new Date(rev.created_at).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>

                {rev.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {rev.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                <p className="text-sm text-zinc-200">{rev.comment || 'No written comment.'}</p>

                {rev.manager_reply ? (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    <span className="font-mono-label block text-[10px] text-emerald-400 mb-1">
                      Manager Reply
                    </span>
                    {rev.manager_reply}
                  </div>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[rev.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                      }
                      placeholder="Write a personal manager reply..."
                      className="flex-1 rounded-xl border border-white/10 bg-[#131316] px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-[#FF5A2B] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={sendingId === rev.id || !(replyDrafts[rev.id] || '').trim()}
                      onClick={() => handleSendReply(rev.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A2B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff6d42] disabled:opacity-40"
                    >
                      {sendingId === rev.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Opt-In Customers */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#FF5A2B]" />
            <h3 className="text-base font-semibold text-white">Opt-In Customers</h3>
          </div>
          <span className="font-mono-label text-[11px] text-zinc-400">
            {optInCustomers.length}
          </span>
        </div>

        {optInCustomers.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            No marketing opt-in guests yet.
          </p>
        ) : (
          <div className="space-y-3">
            {optInCustomers.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#0B0B0C] p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF5A2B]/15 text-xs font-bold text-[#FF5A2B]">
                    {g.chip_label}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{g.display_name}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {g.email || g.phone || 'Verified Guest'}
                    </p>
                  </div>
                </div>
                <span className="font-mono-label shrink-0 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                  Opted In
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
