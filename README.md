# Zaika OS — Multi-Tenant Restaurant Dine-In Platform

> **"Your waiters can't be everywhere. Your software can."**

A complete, production-ready, white-label multi-tenant dine-in platform featuring **QR Table Ordering**, **Live Kitchen Display System (KDS)**, **Staff POS & Live Floor Map**, **Pay-at-Table (Razorpay UPI/Card + Split Bill + Cash)**, and an **Admin / Owner Console**.

Seeded out of the box with **Zaika** (North Indian, `₹`) and **Brew & Bun** (Specialty Café, `₹`) to demonstrate white-label multi-tenancy.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), TypeScript (`strict: true`), Tailwind CSS, Framer Motion
- **Database & Realtime**: Supabase (Postgres + Row Level Security, Auth, Realtime, Storage) with automatic **Sandbox Mode** fallback (`data/sandbox-db.json` + SSE `/api/realtime/stream`) when cloud keys are absent
- **State & Validation**: Zod, TanStack Query, Zustand (persisted guest cart + offline retry queue)
- **Payments**: Pluggable `PaymentProvider` interface (`RazorpayProvider` with HMAC webhook verification + sandbox UPI/Card/Netbanking simulator, `StripeProvider` stub, `CashProvider`)
- **Email & QR**: Resend + HTML Receipt template (with sandbox preview fallback); `qrcode` + `jspdf` for printable A4 QR sheets & HMAC-SHA256 signed table tokens
- **i18n & PWA**: English + Hindi (`en` / `hi`) guest toggle, PWA `manifest.webmanifest` + Service Worker menu cache
- **Testing**: Vitest (unit tests) + Playwright (E2E acceptance journeys)

---

## Quick Start (Local Sandbox Mode)

No external API keys are required to run locally:

```bash
# 1. Install dependencies
npm install

# 2. Seed initial restaurants (Zaika & Brew & Bun)
npm run seed

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to launch any surface:

| Surface | Route | Notes |
| --- | --- | --- |
| Marketing Landing | `/` | Interactive phone + floor map preview, 8-step story, demo lead form |
| Guest Mobile App | `/r/zaika/t/T5` | No login required; supports `?as=R` for multi-guest testing |
| Staff POS & Floor Map | `/staff/login` → `/staff` | Demo PINs: Owner `1111`, Manager `2222`, Waiter `3333`, Chef `4444` |
| Kitchen Display (KDS) | `/kitchen` | Station columns (`Tandoor`, `Curry`, `Drinks`), Expo view, SLA timers |
| Admin / Owner Console | `/admin` | New Restaurant Wizard, Menu, Deals, A4 QR PDF, Staff, Analytics |

---

## Environment Variables (`.env.example`)

Copy `.env.example` to `.env.local` for production keys:

- `NEXT_PUBLIC_APP_URL` — Public base URL (used in signed QR links)
- `QR_SIGNING_SECRET` — HMAC-SHA256 secret for table QR token signing/verification
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Optional locally; enables live Supabase Postgres/RLS/Realtime
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Optional locally; enables live Razorpay orders & webhook verification
- `STRIPE_SECRET_KEY` — Optional stubbed adapter
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` — Optional locally; enables live email receipt delivery

---

## Database Migrations & Seeding

1. Apply `supabase/migrations/001_initial_schema.sql` to your Supabase Postgres instance (creates all 27 tenant-scoped tables, enums, indexes, and RLS policies).
2. Run `npm run seed` to populate `data/sandbox-db.json` with Zaika & Brew & Bun.

---

## Running Tests

```bash
# TypeScript typecheck
npm run typecheck

# Vitest unit tests (QR signing, pricing/deals/coupons, split-bill math, idempotency)
npm test

# Playwright E2E acceptance tests (requires dev server on port 3100)
npm run test:e2e
```

---

## Deploy Steps (Vercel + Supabase)

1. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
2. Deploy the Next.js app to Vercel and configure all `.env.example` variables in Vercel Project Settings.
3. Point Razorpay Webhooks to `https://<your-domain>/api/r/<restaurant>/payments/webhook`.

---

## Demo Script (2-Minute Walkthrough)

1. **Landing (`/`)**: Show the hero and launch links.
2. **Guest Scan (`/r/zaika/t/T5` at 390px)**: Switch language EN/HI, copy guest WiFi password, open **Paneer Makhani** (Half, Medium spice), add **Mango Lassi**, view automatic Happy Hour savings in cart, and tap **Send Order**.
3. **Kitchen (`/kitchen` at 1280px)**: Show tickets routed to **Curry** and **Drinks**, set an ETA, and click **Mark Ready** — watch the guest tracking stepper & countdown update live.
4. **Help Call**: On Guest App, tap **Call Waiter → Water**. On **Staff POS (`/staff`)**, see the pulsing red ring on `T5`, click **I'll take it** (guest sees *"Waiter is on the way"*), then **Resolve**.
5. **Pay & Review**: On Guest App, tap **Pay at Table**, test **Split by Guest** or **Razorpay UPI**, enter an email for the receipt, view the **PAID** stamp & digital receipt, and submit a 5-star review.
6. **Admin (`/admin`)**: Create a new restaurant via **New Restaurant Wizard** and download the **A4 QR PDF**.

---

## Known Limitations & Next Steps

- **Sandbox Persistence**: When Supabase env vars are omitted, state persists in `data/sandbox-db.json` on a single Node process (not suitable for multi-instance serverless without Supabase configured).
- **Stripe Adapter**: `StripeProvider` is stubbed behind the `PaymentProvider` interface; wire `stripe` SDK `paymentIntents.create` + `webhooks.constructEvent` for live Stripe regions.
- **Image Storage**: Dish photo URLs currently accept external/public URLs; connect Supabase Storage bucket uploads in `MenuManagerTab` for direct drag-and-drop file uploads.
- **Geofencing**: `geofence_enabled` / `geofence_radius_m` settings are stored per restaurant; add client `navigator.geolocation` verification in `/api/r/[restaurant]/bootstrap` if strict on-premise enforcement is required.
