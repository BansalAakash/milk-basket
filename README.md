# 🥛 Milk Delivery

A Next.js + Postgres app for customer-facing daily milk subscriptions with per-day skip control.

## Stack

- Next.js 16 (App Router, TypeScript)
- PostgreSQL + Prisma 7 (pg adapter)
- Auth.js v5 with Nodemailer (email magic link)
- Tailwind CSS v4

## Setup

```bash
# 1. Install deps (already done by scaffold)
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL, AUTH_SECRET, and EMAIL_* SMTP credentials
# Generate AUTH_SECRET with: openssl rand -base64 32

# 3. Create + migrate the database
npm run db:migrate

# 4. Seed default products
npm run db:seed

# 5. Run dev server
npm run dev
```

Open http://localhost:3000.

## First sign-in / admin

1. Sign in with your email via the magic link.
2. Promote yourself to admin by updating your User row in Postgres:
   ```sql
   UPDATE "User" SET "isAdmin" = true WHERE email = 'you@example.com';
   ```
3. Visit `/admin` to manage the catalog.

## Routes

- `/` — public product catalog
- `/signin` — magic-link sign in
- `/dashboard` — customer dashboard (delivery details, active subscriptions)
- `/dashboard/subscribe/[productId]` — start a new subscription
- `/dashboard/subscriptions/[id]` — manage subscription, toggle skip days
- `/admin` — add/hide products (admin only)

## Data model

- `User`, `Account`, `Session`, `VerificationToken` — Auth.js tables
- `Product` — catalog item (name, unit, unitSize, pricePerUnit in paise)
- `Subscription` — user × product × quantity, with startDate
- `SkipDate` — customer-marked skip days per subscription
- `Delivery` — generated delivery records (reserved for future cron job)

## Out of scope (v1)

- Wallet / online payments
- Delivery agent app
- Live tracking
- Delivery-generation cron (the `Delivery` table is wired up but not auto-populated)
