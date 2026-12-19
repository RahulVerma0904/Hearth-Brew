'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Do guests need to download an app?',
    a: 'No. Guests simply scan the table QR code with their native phone camera. The menu opens instantly in any mobile browser in English or Hindi.',
  },
  {
    q: 'How do multiple guests at the same table order together?',
    a: 'Everyone who scans the table QR joins the same live table session with their own Guest Chip (A, R, S). Each person sees who added what and can split the bill by guest chip, equally, or pay for the whole table.',
  },
  {
    q: 'Does it work with our existing kitchen stations?',
    a: 'Yes. Every dish routes automatically to its assigned KDS station (Tandoor, Curry, Bar, Espresso, Grill) with live SLA countdown timers and one-tap bump/recall.',
  },
  {
    q: 'How fast can we launch a new outlet?',
    a: 'Under 5 minutes. Use the New Restaurant Wizard in the Admin Console to configure GST, service charge, WiFi, and tables, then download the print-ready A4 QR PDF.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'Guests can pay via Razorpay / UPI, Stripe / Cards, or request Cash / Card terminal at the table. Digital GST receipts are generated and emailed automatically.',
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="rounded-2xl border border-white/[0.09] bg-[#131316] overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition hover:bg-white/[0.02]"
              aria-expanded={isOpen}
            >
              <span className="text-sm font-semibold text-white sm:text-base">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#FF5A2B] transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-white/[0.06] px-6 py-4 text-sm leading-relaxed text-zinc-400">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
