# الشيخ شعبان — Islamic Clothing Store (Shikh Shaban · Reyad Al-Salheen)

Arabic RTL e-commerce storefront + admin panel built with **Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS · PostgreSQL (Prisma) for catalog, accounts, and orders**.

> **Repo layout:** the app lives at the **repository root** (there is no `store/`
> subfolder — run every command from here).

## Prerequisites

- **Node.js 22+** — check with `node --version`
- npm 9+ (comes with Node)
- **PostgreSQL 15+** — required for customer accounts, the catalog, and orders.
  Easiest way: Docker (below). The storefront can render from seed data without
  a database; checkout and admin order management require PostgreSQL.

## Quick start (development)

```bash
npm install                 # also runs `prisma generate` via postinstall
```

Create `.env.local` from the template, then set its values locally. Never commit
real database, admin, payment, or email credentials:

```bash
cp .env.example .env.local
# Set DATABASE_URL and SITE_URL in .env.local.
```

Start PostgreSQL and apply migrations — two options:

```bash
# Option A: bundled Postgres via Docker (recommended)
docker compose up -d db
npm run db:check            # verifies the connection
npm run db:migrate          # applies prisma/migrations
npm run db:seed             # loads the catalog (categories + products)

# Option B: an external/managed Postgres
# just point DATABASE_URL at it and run `npm run db:migrate`
```

Then:

```bash
npm run dev
```

Open **http://localhost:3000**

> `node_modules/` and `.next/` are not part of the download —
> `npm install` regenerates them on first run (including the Prisma client).

### Without a database

If `DATABASE_URL` is unset, the storefront can render the seeded catalog for
builds and previews. Customer accounts, checkout, order tracking, and admin
order management require PostgreSQL; `/login`, `/register`, and `/account`
will not work until Postgres is up.

## Admin panel

- URL: **http://localhost:3000/admin** (redirects unauthenticated users to login)
- Admins use **database accounts** (the old admin password setting is obsolete):
  1. Register a normal account at `/register`
  2. Promote it (from the project folder):

     ```bash
     # Git Bash
     export ADMIN_EMAIL="your-account-email@example.com"
     export CONFIRM_ADMIN_PROMOTION="YES"
     npm run admin:promote
     unset ADMIN_EMAIL CONFIRM_ADMIN_PROMOTION
     ```
  3. Log in at `/admin/login` with that account's email/phone + password
- Full Arabic walkthrough: **[ADMIN_SETUP_AR.md](./ADMIN_SETUP_AR.md)**

## Customer accounts

- `/register`, `/login`, `/account` — customers create an account to track
  their orders.
- Passwords are hashed with **scrypt** (per-user salt, timing-safe comparison),
  minimum 12 characters, login attempts rate-limited per IP.
- Sessions are stored in PostgreSQL (`Session` table).

## Production build (local)

```bash
npm ci
npm run db:migrate           # requires DATABASE_URL
npm run build
npm start
```

## Deployment

### Docker Compose (recommended — app + database)

```bash
# 1. create .env next to docker-compose.yml (compose reads it automatically)
# Set POSTGRES_PASSWORD to a strong unique value locally; do not commit .env.
cat > .env <<'EOF'
POSTGRES_PASSWORD=
SITE_URL=https://yourdomain.com
EOF

# 2. build + start (db runs migrations automatically via the app entrypoint)
docker compose up -d --build
```

- The app container runs `prisma migrate deploy` on start, then `npm start`.
- Named volumes persist Postgres data and legacy JSON/payment-proof files
  under `/app/data`; PostgreSQL remains authoritative for catalog and orders.
- Health check: `GET /api/health` (built into the image).
- Put a reverse proxy (nginx/caddy) in front for TLS.

### Docker (image only, external database)

```bash
docker build -t shikh-shaban-store .
docker run -d -p 3000:3000 \
  -v noor-data:/app/data \
  -e DATABASE_URL \
  -e SITE_URL=https://yourdomain.com \
  --name noor shikh-shaban-store
```

### Vercel

1. Import this repo in Vercel (root = repo root).
2. Provision a Postgres (Neon, Supabase, Vercel Postgres…) and set
   `DATABASE_URL` and `SITE_URL` in project settings. Admin access uses database
   accounts; the old admin password setting is obsolete.
3. Build command: default works — `postinstall` runs `prisma generate`.
   Run `npm run db:migrate` once against the new database (from your machine,
   pointing `DATABASE_URL` at it).
4. PostgreSQL is authoritative for the catalog and orders. The old product JSON
   cache is not read or written on Vercel; seed data is used only as a build-time
   fallback when the database is unavailable. Legacy JSON notification/review
   storage is ephemeral on serverless and should not be used for critical data.

### VPS / any Linux server

```bash
npm ci                       # postinstall generates the Prisma client
npm run db:migrate           # DATABASE_URL must be set (.env.local)
npm run build
npm start                    # or: pm2 start npm --name noor -- start
```

Put nginx/caddy in front for TLS; the app already sends security headers
(`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy`, HSTS) and does not expose the `X-Powered-By` header.

### Production hardening included

- **Admin login rate limiting**: 5 failed attempts / IP / 15 min → HTTP 429
  (in-memory; move to Redis if you run multiple instances).
- **Customer auth**: scrypt password hashing, per-IP login/register rate
  limits, server-side input validation (name/email/Egyptian phone/password).
- **Secure cookies**: admin cookie gets the `Secure` flag under HTTPS.
- **Server-side order integrity**: prices recomputed from the catalog, stock
  enforced and decremented, order-creation rate limiting.
- **Health endpoint**: `GET /api/health` for uptime monitors.
- **Arabic error pages**: custom 404 and error boundaries.
- **CI**: GitHub Actions runs `tsc` + `next build` on every push/PR.

## Data & fresh start

PostgreSQL is authoritative for the catalog, customer accounts/sessions, and
orders/payments. The Prisma schema and migrations are in `prisma/`; use
`npm run db:migrate` and `npm run db:seed` for initial setup. Seeding does not
replace or import the December Telegram catalog.

Legacy JSON files under `data/` remain only for compatibility features:

| File | Current use |
|---|---|
| `orders.json` | one-shot legacy order import (`npm run db:orders-import`) |
| `notifications.json` | legacy notification log |
| `reviews.json` | legacy review/moderation storage |
| `payment-proofs/` | private manual-payment receipts |

The old `products.json` compatibility cache is no longer read or written. JSON
files are gitignored and are not durable on Vercel; do not store critical data
there. Deleting `data/` does not reset PostgreSQL.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | — (required for accounts, catalog, and orders) | PostgreSQL connection string |
| `SITE_URL` | `https://noor-store.example` | canonical URL for sitemap/SEO/JSON-LD |
| `POSTGRES_PASSWORD` | — | docker-compose only: Postgres password (`.env`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | — | real email sending (see below) |

Example (`.env.local`):

```
DATABASE_URL=
SITE_URL=https://yourdomain.com
```

Fill in `DATABASE_URL` locally from your database provider; do not commit the
connection string or its password.

## Email notifications (real SMTP)

Out of the box, order emails are **simulated** (recorded + shown in the admin
panel as "وضع تجريبي"). To send them for real, add SMTP credentials to
`.env.local` (see `.env.example` for a commented template):

| Variable | Example | Purpose |
|---|---|---|
| `SMTP_HOST` | `smtp.gmail.com` | SMTP server |
| `SMTP_PORT` | `587` (or `465` for SSL) | Port |
| `SMTP_USER` | `you@gmail.com` | Login |
| `SMTP_PASS` | `**** **** **** ****` | Password (Gmail: App Password) |
| `MAIL_FROM` | `الشيخ شعبان <you@gmail.com>` | Sender header |

**Gmail steps:** enable 2-Step Verification → Google Account → *Security* →
*App Passwords* → create one → paste it as `SMTP_PASS`. Restart the server.

**WhatsApp:** each WhatsApp notification has a **"إرسال عبر واتساب"** button in
the admin panel — it opens WhatsApp pre-filled with the Arabic message to the
customer's number (free `wa.me` click-to-chat); clicking it marks the
notification as sent. For fully automated WhatsApp, wire up Twilio or the
Meta WhatsApp Business Cloud API in `src/lib/mailer.ts`.

## Features

- Full Arabic RTL storefront: home, catalog with filters + sort, search, PDP, cart, checkout
- **Customer accounts**: register / login / account page (scrypt + Postgres sessions)
- **Admin suite** (DB-based admin login): product CRUD with variants & stock, order management, customer accounts (activate/disable), **review moderation**, **homepage banners**, **store settings** (free-shipping threshold, shipping fees, payment methods) — see [ADMIN_SETUP_AR.md](./ADMIN_SETUP_AR.md)
- **Product catalog in PostgreSQL** (authoritative); `npm run db:seed` loads the initial catalog
- **Product search** with Arabic normalization (أ/إ/آ → ا, ة →ه) in the header
- Guest checkout with Egyptian phone validation, 27 governorates, COD/InstaPay/wallet/card options
- **Server-side order integrity**: prices recomputed from the catalog, stock enforced & decremented, order rate limiting
- **WhatsApp ordering**: one-tap order from PDP/cart via `wa.me` with a prefilled message
- **Customer reviews** per product (rate-limited API) + size guide on PDP
- Simulated payment gateway (`/pay/...`) with method-aware transfer instructions
- Order state machine: pending → paid → processing → packed → shipped → delivered (+ cancel/refund)
- Order tracking page with full status **timeline**
- Admin panel: dashboard KPIs, order search, status actions, **printable invoice**, stock/price editing, notification log
- Arabic email (real SMTP when configured) + WhatsApp buttons on every status change — plus order-placed notifications
- Trust pages: contact (with branch map links), shipping, returns, privacy policies
- Testimonials section, PWA manifest, print stylesheet
- SEO: sitemap.xml, robots.txt, Product/Organization JSON-LD (with branch addresses + socials), Open Graph `ar_EG`
- Persistence: PostgreSQL for catalog/accounts/orders; limited legacy JSON compatibility features
- CI: typecheck + production build on every push/PR (GitHub Actions)

## Project layout

```
.
  src/
    app/            # pages + API route handlers
    components/     # storefront + admin components
    lib/            # Prisma data layer, cart, order state machine, auth
  prisma/           # schema.prisma + SQL migrations
  public/products/  # product images
  data/             # legacy JSON/payment-proof storage (generated, gitignored)
  scripts/          # test-auth.ts, test-db.ts (manual checks)
  docker-compose.yml, Dockerfile, docker-entrypoint.sh
  tailwind.config.ts, tsconfig.json, next.config.mjs, prisma7.config.ts
```

## Architecture status

- **Catalog, customer accounts, sessions, and orders** use PostgreSQL via Prisma.
- Seed products in `src/lib/products.ts` provide a build-time fallback when the
  database is unavailable; they are not a runtime JSON cache.
- Legacy JSON remains for the one-shot order import and notification/review
  compatibility features. It is not used for product catalog persistence.

## Scripts & checks

```bash
npm run db:check      # ping the database (tsx scripts/test-db.ts)
npm run test:auth     # password hashing + auth flow assertions
npm run db:generate   # regenerate the Prisma client
npm run db:migrate    # apply pending migrations
npm run db:studio     # browse the database
npx tsc --noEmit      # typecheck
npm run build         # production build (needs DATABASE_URL)
```

CI (`.github/workflows/ci.yml`) runs typecheck + build on every push and PR.

## Tests done before packaging

- All public + admin routes return 200 (auth-gated correctly)
- Full order lifecycle (card + COD) verified via API
- Unauthenticated admin requests leak zero data
- Hydration-safe cart UI (localStorage-gated rendering)
- `tsc --noEmit` passes clean
- Production build (`next build`) + `next start` smoke-tested
- Security headers present; login rate-limited; health check OK
- Fresh-clone build verified with `DATABASE_URL` set; storefront verified
  running without a database
