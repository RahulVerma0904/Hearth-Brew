'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  QrCode,
  UtensilsCrossed,
  Flame,
  Clock,
  BellRing,
  CreditCard,
  ReceiptText,
  Star,
  Smartphone,
  MonitorCheck,
  ChefHat,
  LayoutDashboard,
  Check,
  ArrowRight,
  Globe2,
  Users,
  ShieldCheck,
  FileDown,
} from 'lucide-react';
import { HeroPreviews } from '@/components/landing/HeroPreviews';
import { FaqAccordion } from '@/components/landing/FaqAccordion';
import { DemoForm } from '@/components/landing/DemoForm';

const SURFACES = [
  {
    label: 'Guest App',
    sub: 'Table T5 · Zaika',
    href: '/r/zaika/t/T5',
    icon: Smartphone,
    primary: true,
  },
  {
    label: 'Staff POS',
    sub: 'Floor & Calls',
    href: '/staff/login',
    icon: MonitorCheck,
    primary: false,
  },
  {
    label: 'Kitchen Display',
    sub: 'Live KDS & SLA',
    href: '/kitchen',
    icon: ChefHat,
    primary: false,
  },
  {
    label: 'Admin Dashboard',
    sub: 'Owner Console',
    href: '/admin',
    icon: LayoutDashboard,
    primary: false,
  },
];

const STORY_STEPS = [
  {
    step: '01',
    title: 'Scan',
    desc: 'Guest scans the table QR standee. Zero app install, instant session.',
    icon: QrCode,
  },
  {
    step: '02',
    title: 'Menu',
    desc: 'Bilingual EN/HI menu with veg/jain filters, spice levels & group chips.',
    icon: UtensilsCrossed,
  },
  {
    step: '03',
    title: 'Kitchen',
    desc: 'Items auto-route to Tandoor, Curry, or Bar KDS with SLA timers.',
    icon: Flame,
  },
  {
    step: '04',
    title: 'Track',
    desc: 'Guests watch live order progress from accepted → cooking → ready.',
    icon: Clock,
  },
  {
    step: '05',
    title: 'Call',
    desc: '1-tap Water, Cutlery, or Help alert pings the floor POS in real time.',
    icon: BellRing,
  },
  {
    step: '06',
    title: 'Pay',
    desc: 'Split by guest chip, split equally, or pay full bill via UPI / card.',
    icon: CreditCard,
  },
  {
    step: '07',
    title: 'Receipt',
    desc: 'Instant GST-compliant digital bill sent straight to guest email.',
    icon: ReceiptText,
  },
  {
    step: '08',
    title: 'Review',
    desc: 'Capture table feedback and manager replies before they leave.',
    icon: Star,
  },
];

const FEATURES = [
  {
    title: 'Bilingual EN / हिंदी Menu',
    desc: 'Instant language toggle with dietary badges (Veg, Non-Veg, Jain) and allergen tags.',
    icon: Globe2,
  },
  {
    title: 'Multiplayer Group Cart',
    desc: 'Every diner at the table gets a Chip (A, R, S). See who ordered what in real time.',
    icon: Users,
  },
  {
    title: 'Station-Routed KDS',
    desc: 'Tickets split automatically across Tandoor, Curry, Bar, and Grill with amber/red SLAs.',
    icon: ChefHat,
  },
  {
    title: 'Live Floor Map & Calls',
    desc: 'Waiters see table states, round timers, and 1-tap water/cutlery/bill requests.',
    icon: BellRing,
  },
  {
    title: 'Split-Bill & Pay-at-Table',
    desc: 'Razorpay UPI, Stripe cards, or cash at table — with proportional tax & tips.',
    icon: CreditCard,
  },
  {
    title: 'A4 QR PDF & Multi-Tenant',
    desc: 'Launch new outlets in 60 seconds, rotate signed QR tokens, and print A4 standees.',
    icon: FileDown,
  },
];

const PRICING = [
  {
    name: 'Starter',
    price: '₹2,499',
    period: '/month',
    desc: 'For single-outlet cafés & bistros up to 12 tables.',
    features: [
      'Up to 12 tables & A4 QR PDF',
      'Bilingual EN / HI guest menu',
      '1 Kitchen Display station',
      'UPI / Cash pay-at-table',
    ],
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '₹5,999',
    period: '/month',
    desc: 'For busy dine-in restaurants & bars needing full floor control.',
    features: [
      'Unlimited tables & floor zones',
      'Multi-station KDS + SLA alerts',
      'Multiplayer group cart & split bill',
      'Deals, coupons & review inbox',
    ],
    highlighted: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'For multi-brand hospitality groups & cloud-dine chains.',
    features: [
      'Unlimited outlets & brand themes',
      'Custom POS & ERP webhooks',
      'Dedicated onboarding & SLA',
      'Centralized owner analytics',
    ],
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="dark-radial-glow min-h-screen bg-[#0B0B0C] text-white">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0B0C]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF5A2B] font-bold text-white">
              Z
            </div>
            <span className="text-base font-bold tracking-tight">Zaika OS</span>
            <span className="font-mono-label hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] text-zinc-400 sm:inline-block">
              Dine-In Platform
            </span>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-zinc-400 md:flex">
            <a href="#story" className="transition hover:text-white">
              How It Works
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#pricing" className="transition hover:text-white">
              Pricing
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin"
              className="hidden rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/5 sm:inline-flex"
            >
              Admin Console
            </Link>
            <a
              href="#demo"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A2B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#ff6d42]"
            >
              Book a Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#FF5A2B]/30 bg-[#FF5A2B]/10 px-3.5 py-1.5 text-xs font-medium text-[#FF5A2B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>QR Ordering · Live KDS · Floor POS · Pay-at-Table</span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
            Your waiters can&apos;t be everywhere.{' '}
            <span className="text-[#FF5A2B]">Your software can.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base text-zinc-400 sm:text-lg">
            Turn every table into a self-service ordering, live kitchen tracking, and instant
            UPI split-pay station — while your staff focuses on hospitality.
          </p>

          {/* Direct Launch Buttons to all 4 Live Surfaces */}
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SURFACES.map((s) => {
              const Icon = s.icon;
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={`group flex items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                    s.primary
                      ? 'border-[#FF5A2B] bg-[#FF5A2B] text-white hover:bg-[#ff6d42]'
                      : 'border-white/[0.1] bg-[#131316] text-white hover:border-[#FF5A2B]/50 hover:bg-white/[0.04]'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      s.primary ? 'bg-white/20 text-white' : 'bg-[#FF5A2B]/15 text-[#FF5A2B]'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{s.label}</p>
                    <p
                      className={`truncate text-xs ${
                        s.primary ? 'text-white/80' : 'text-zinc-400'
                      }`}
                    >
                      {s.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Interactive Phone + Floor Map Previews */}
        <div className="mt-14">
          <HeroPreviews />
        </div>
      </section>

      {/* 8-Step Scroll Story */}
      <section id="story" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 max-w-2xl">
            <p className="font-mono-label text-xs text-[#FF5A2B]">THE GUEST JOURNEY</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Scan → Menu → Kitchen → Track → Call → Pay → Receipt → Review
            </h2>
            <p className="mt-3 text-sm text-zinc-400 sm:text-base">
              Every touchpoint synchronized over real-time Server-Sent Events in under 150ms.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STORY_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  className="rounded-2xl border border-white/[0.09] bg-[#131316] p-5 transition hover:border-[#FF5A2B]/40"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-mono-label text-xs font-bold text-[#FF5A2B]">
                      {item.step}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-zinc-200">
                      <Icon className="h-4 w-4 text-[#FF5A2B]" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section id="features" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <p className="font-mono-label text-xs text-[#FF5A2B]">BUILT FOR INDIAN HOSPITALITY</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything required to run a high-velocity dining room
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-white/[0.09] bg-[#131316] p-6 transition hover:border-white/20"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5A2B]/15 text-[#FF5A2B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <p className="font-mono-label text-xs text-[#FF5A2B]">TRANSPARENT PRICING</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Simple plans in ₹ — zero per-order commissions
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {PRICING.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-7 ${
                  plan.highlighted
                    ? 'border-[#FF5A2B] bg-[#131316] shadow-xl shadow-[#FF5A2B]/10'
                    : 'border-white/[0.09] bg-[#131316]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="font-mono-label rounded-full bg-[#FF5A2B]/15 px-3 py-1 text-[10px] text-[#FF5A2B]">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    {plan.period && <span className="text-sm text-zinc-400">{plan.period}</span>}
                  </div>
                  <p className="mt-2 text-sm text-zinc-400">{plan.desc}</p>

                  <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2.5 text-sm text-zinc-200">
                        <Check className="h-4 w-4 shrink-0 text-[#FF5A2B]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href="#demo"
                  className={`mt-8 inline-flex w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold transition ${
                    plan.highlighted
                      ? 'bg-[#FF5A2B] text-white hover:bg-[#ff6d42]'
                      : 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  {plan.name === 'Enterprise' ? 'Talk to Sales' : `Start ${plan.name}`}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <p className="font-mono-label text-xs text-[#FF5A2B]">FAQ</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight">Common Questions</h2>
          </div>
          <FaqAccordion />
        </div>
      </section>

      {/* Book a Demo Section */}
      <section id="demo" className="border-t border-white/[0.08] py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <p className="font-mono-label text-xs text-[#FF5A2B]">LIVE WALKTHROUGH</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Book a Demo for Your Restaurant
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              See how Zaika OS cuts table turn time and boosts average ticket size in 15 minutes.
            </p>
          </div>
          <DemoForm />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">Zaika OS</span>
            <span>· Multi-Tenant Dine-In Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/r/zaika/t/T5" className="hover:text-white">
              Guest App
            </Link>
            <Link href="/staff/login" className="hover:text-white">
              Staff POS
            </Link>
            <Link href="/kitchen" className="hover:text-white">
              Kitchen KDS
            </Link>
            <Link href="/admin" className="hover:text-white">
              Admin Console
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
