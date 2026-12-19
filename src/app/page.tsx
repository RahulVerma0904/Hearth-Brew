import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wifi,
} from 'lucide-react';
import { HearthLandingPreviews } from '@/components/landing/HearthLandingPreviews';

const STEPS = [
  { num: '01', title: 'Scan Table QR', desc: 'Guests scan the QR on their table — no app download or login needed.' },
  { num: '02', title: 'Browse & Customize', desc: 'Veg/Non-Veg/Jain filters, EN/HI toggle, spice levels, and add-ons.' },
  { num: '03', title: 'Direct to Kitchen', desc: 'Items route straight to Grill & Oven, Kitchen, or Espresso Bar.' },
  { num: '04', title: 'Live Prep Timer', desc: 'Guests watch real-time cooking progress and countdown at the table.' },
  { num: '05', title: '1-Tap Waiter Call', desc: 'Need water, cutlery, or help? Floor map alerts the nearest waiter.' },
  { num: '06', title: 'Split & Pay at Table', desc: 'Pay full, split by guest, or split equally via UPI, Card, or Cash.' },
  { num: '07', title: 'Instant Receipt', desc: 'Digital GST receipt on-screen and emailed instantly.' },
  { num: '08', title: 'Feedback Loop', desc: '5-star moments go to Google Reviews; private feedback reaches the owner.' },
];

const SIGNATURE_DISHES = [
  { name: 'Smoked Burrata Margherita', tag: "Chef's Pick", price: '₹480', desc: '48-hour fermented sourdough crust, San Marzano tomatoes & fresh basil.' },
  { name: 'Chargrilled Herb Chicken', tag: 'Wood-Fired', price: '₹520', desc: 'Hearth-roasted free-range chicken, charred broccolini & lemon jus.' },
  { name: 'Single-Origin Flat White', tag: 'Bestseller', price: '₹210', desc: 'Chikmagalur arabica double ristretto with silky microfoam.' },
  { name: 'Espresso Tiramisu', tag: 'House Dessert', price: '₹280', desc: 'Savoiardi soaked in fresh espresso, layered with mascarpone cream.' },
];

export default function HearthAndBrewHomePage() {
  return (
    <div className="dark-radial-glow min-h-screen bg-[#0B0B0C] text-white">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0B0C]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5A2B] font-bold text-white shadow-lg shadow-[#FF5A2B]/25">
              H
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">Hearth &amp; Brew</span>
              <span className="ml-2 hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono-label text-[10px] text-zinc-400 sm:inline-block">
                Gorakhpur · Uttar Pradesh
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-zinc-400 md:flex">
            <a href="#signatures" className="transition hover:text-white">Signatures</a>
            <a href="#experience" className="transition hover:text-white">How It Works</a>
            <a href="#visit" className="transition hover:text-white">Visit Us</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin"
              className="rounded-xl border border-white/10 bg-[#131316] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:text-white"
            >
              Owner Console
            </Link>
            <Link
              href="/t/T5"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A2B] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-[#FF5A2B]/20 transition hover:bg-[#ff6d42]"
            >
              <QrCode className="h-3.5 w-3.5" />
              Order Menu
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6">
        {/* Hero Section */}
        <section className="text-center space-y-6 mb-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FF5A2B]/30 bg-[#FF5A2B]/10 px-3.5 py-1 text-xs font-medium text-[#FF8A65]">
            <Flame className="h-3.5 w-3.5 text-[#FF5A2B]" />
            <span>Artisan Wood-Fired Kitchen &amp; Specialty Coffee</span>
          </div>

          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl leading-[1.08]">
            Your waiters can&apos;t be everywhere.{' '}
            <span className="text-[#FF5A2B]">Your software can.</span>
          </h1>

          <p className="mx-auto max-w-2xl text-base text-zinc-400 sm:text-lg">
            Scan your table QR to browse the live menu, customize spice &amp; portion, track your
            order straight from our wood oven, and split or pay at your table in seconds.
          </p>

          {/* Portal Launch Buttons */}
          <div className="mx-auto grid max-w-3xl grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            <Link
              href="/t/T5"
              className="group flex flex-col items-start rounded-2xl bg-[#FF5A2B] p-4 text-left text-white shadow-lg shadow-[#FF5A2B]/25 transition hover:bg-[#ff6d42]"
            >
              <QrCode className="mb-2.5 h-5 w-5" />
              <span className="text-sm font-bold">Scan &amp; Order</span>
              <span className="text-[11px] text-white/80">Guest Menu · Table 05</span>
            </Link>

            <Link
              href="/staff/login"
              className="group flex flex-col items-start rounded-2xl border border-white/10 bg-[#131316] p-4 text-left transition hover:border-[#FF5A2B]/40"
            >
              <Users className="mb-2.5 h-5 w-5 text-[#FF5A2B]" />
              <span className="text-sm font-bold text-white">Staff POS</span>
              <span className="text-[11px] text-zinc-400">Allowed Workers Only</span>
            </Link>

            <Link
              href="/kitchen"
              className="group flex flex-col items-start rounded-2xl border border-white/10 bg-[#131316] p-4 text-left transition hover:border-[#FF5A2B]/40"
            >
              <ChefHat className="mb-2.5 h-5 w-5 text-[#FF5A2B]" />
              <span className="text-sm font-bold text-white">Kitchen Board</span>
              <span className="text-[11px] text-zinc-400">Live KDS &amp; Timers</span>
            </Link>

            <Link
              href="/admin"
              className="group flex flex-col items-start rounded-2xl border border-white/10 bg-[#131316] p-4 text-left transition hover:border-[#FF5A2B]/40"
            >
              <ShieldCheck className="mb-2.5 h-5 w-5 text-[#FF5A2B]" />
              <span className="text-sm font-bold text-white">Owner Console</span>
              <span className="text-[11px] text-zinc-400">Menu, QR &amp; Staff Access</span>
            </Link>
          </div>
        </section>

        {/* Interactive Phone + Floor Map Preview */}
        <section className="mb-20">
          <HearthLandingPreviews />
        </section>

        {/* Signature Dishes */}
        <section id="signatures" className="mb-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-label text-[11px] text-[#FF5A2B]">FROM OUR HEARTH</p>
              <h2 className="mt-1 text-2xl font-bold sm:text-3xl">House Signatures</h2>
            </div>
            <Link
              href="/t/T1"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FF5A2B] hover:underline"
            >
              Explore Full Menu <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SIGNATURE_DISHES.map((dish) => (
              <Link
                key={dish.name}
                href="/t/T1"
                className="rounded-2xl border border-white/[0.09] bg-[#131316] p-5 transition hover:border-[#FF5A2B]/40"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-full bg-[#FF5A2B]/15 px-2.5 py-0.5 font-mono-label text-[10px] text-[#FF8A65]">
                    {dish.tag}
                  </span>
                  <span className="font-mono text-sm font-bold text-white">{dish.price}</span>
                </div>
                <h3 className="text-base font-bold text-white">{dish.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{dish.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* 8-Step Dining Story */}
        <section id="experience" className="mb-20">
          <div className="mb-8">
            <p className="font-mono-label text-[11px] text-[#FF5A2B]">SEAMLESS DINE-IN</p>
            <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
              From Table QR to Receipt in 8 Steps
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <div
                key={s.num}
                className="rounded-2xl border border-white/[0.09] bg-[#131316] p-5"
              >
                <span className="font-mono-label text-xs font-bold text-[#FF5A2B]">{s.num}</span>
                <h3 className="mt-2 text-base font-bold text-white">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Visit & Amenities */}
        <section
          id="visit"
          className="rounded-3xl border border-white/[0.09] bg-[#131316] p-6 sm:p-8 grid gap-6 md:grid-cols-3"
        >
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 shrink-0 text-[#FF5A2B] mt-0.5" />
            <div>
              <p className="font-mono-label text-[10px] text-zinc-400">LOCATION</p>
              <p className="mt-1 text-sm font-semibold text-white">Civil Lines, Gorakhpur</p>
              <p className="text-xs text-zinc-400">Uttar Pradesh 273001 · Open 8:00 AM – 11:00 PM</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Wifi className="h-5 w-5 shrink-0 text-[#FF5A2B] mt-0.5" />
            <div>
              <p className="font-mono-label text-[10px] text-zinc-400">GUEST WIFI</p>
              <p className="mt-1 text-sm font-semibold text-white">HearthAndBrew_5G</p>
              <p className="text-xs text-zinc-400">1-tap copy inside the table menu</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CreditCard className="h-5 w-5 shrink-0 text-[#FF5A2B] mt-0.5" />
            <div>
              <p className="font-mono-label text-[10px] text-zinc-400">PAYMENTS &amp; ACCESS</p>
              <p className="mt-1 text-sm font-semibold text-white">UPI, Cards, Split Bill &amp; Cash</p>
              <p className="text-xs text-zinc-400">Managed by Hearth &amp; Brew Owner Console</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
