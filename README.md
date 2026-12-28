# Pizzeria Adria Website & Admin

Modern restaurant website and admin panel built with Next.js and Neon.

## Overview

This project includes:

- A public website (German-first) with:
  - Hero slider
  - Story / gallery / menu sections
  - Reservation & delivery info
  - Notices
  - Reviews
  - Opening hours + location map
- A protected admin area to manage content without code changes
- Neon-backed data and storage
- SEO-ready metadata, Open Graph/Twitter share images, `robots.txt`, and `sitemap.xml`

## Tech Stack

- Next.js (App Router)
- React + TypeScript
- Tailwind CSS
- Neon (Postgres, Auth, Storage)

## Local Development

### 1) Install dependencies

```bash
npm ci
```

### 2) Configure environment

Copy `.env.example` to `.env.local` and configure Neon, storage and the admin allowlist using [MIGRATION.md](MIGRATION.md).
Leave `NEXT_PUBLIC_PAYPAL_ENABLED=false` for cash-only operation. A client ID alone cannot enable checkout.

### 3) Run database migrations

Follow [the database setup instructions](MIGRATION.md#1-neon-postgres) before starting the application.

### 4) Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` – start dev server
- `npm run build` – production build
- `npm run start` – run production server
- `npm run lint` – run ESLint

## Admin

Admin routes are under `/admin`.

From admin you can manage:

- Restaurant settings (contact, location, legal content, notices toggle, about images)
- Opening hours (including split shifts)
- Notices (rich text + optional image)
- Gallery (hero images, static tiles, slider images)
- Menu PDFs (dine-in + delivery)
- Reviews (add/edit/delete/activate/reorder)

## Cash checkout and reporting

1. Accept an order and prepare it. Select **Ready** for pickup or **Delivery** for dispatch. The order remains active and unpaid.
2. Select **Finish** after handoff. Confirm the cash amount only after collection. Cancelling the confirmation leaves the order open.
3. Sales reports attribute paid amounts less refunds to the original order date and exclude cancellations. Order counts include all matching records. Average ticket uses orders with positive net sales. CSV exports retain the original total alongside net sales.

This change leaves historical payment states intact. Reconcile older automatically marked payments with receipts before relying on historical totals. Refresh open POS tabs when deploying so staff use the new confirmation flow.

## SEO & Sharing

Implemented:

- Canonical metadata and locale-aware Open Graph tags
- Twitter summary card metadata
- Dynamic OG/Twitter image routes:
  - `/opengraph-image`
  - `/twitter-image`
- `robots.txt` via `app/robots.ts`
- `sitemap.xml` via `app/sitemap.ts`

Set `NEXT_PUBLIC_SITE_URL` correctly in production to generate absolute URLs.

## Project Structure (high level)

- `app/` – Next.js routes and metadata routes
- `components/public/` – public UI sections
- `components/admin/` – admin UI components
- `app/admin/` – protected admin pages + server actions
- `lib/` – data loaders, helpers, SEO utilities
- `db/migrations/` – schema and policy migrations

## Notes

- Public site and admin are intentionally decoupled: admin edits update Neon, public site reads from it.
- If content does not appear after changes, refresh and verify migrations/policies are applied.
