# الشيخ شعبان — Islamic Clothing Store (Shikh Shaban · Reyad Al-Salheen)

Arabic RTL e-commerce storefront + admin panel built with **Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS · PostgreSQL (Prisma) for customer accounts**.

> **Repo layout:** the app lives at the **repository root** (there is no `store/`
> subfolder — run every command from here).

## Prerequisites

- **Node.js 20+** (tested on Node 20.20) — check with `node --version`
- npm 9+ (comes with Node)
- **PostgreSQL 15+** — only needed for customer accounts (register/login).
  Easiest way: Docker (below). The storefront, cart, checkout, and admin panel
  work without a database (JSON persistence).

## Quick start (development)

```bash
npm install                 # also runs `prisma generate` via postinstall
```

Create `.env.local` (see `.env.example` for a full template):

```bash
DATABASE_URL="postgresql://shikh_shaban_app:YOUR_PASSWORD@127.0.0.1:5432/shikh_shaban_store"
ADMIN_PASSWORD=change-me
SITE_URL=http://localhost:3000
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

If `DATABASE_URL` is unset, everything except customer accounts still runs:
the storefront, search, cart, checkout, order tracking, and the admin panel.
`/login`, `/register`, and `/account` will not work until Postgres is up.

## Admin panel

- URL: **http://localhost:3000/admin** (redirects to `/admin/login`)
- Admins are **database accounts now** (no `ADMIN_PASSWORD` env var):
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
cat > .env <<'EOF'
POSTGRES_PASSWORD=use-a-url-safe-password
ADMIN_PASSWORD=your-strong-password
SITE_URL=https://yourdomain.com
EOF

# 2. build + start (db runs migrations automatically via the app entrypoint)
docker compose up -d --build
```

- The app container runs `prisma migrate deploy` on start, then `npm start`.
- Named volumes persist **both** layers: Postgres data and the JSON store
  files (`products/orders/notifications/sessions`) under `/app/data`.
- Health check: `GET /api/health` (built into the image).
- Put a reverse proxy (nginx/caddy) in front for TLS.

### Docker (image only, external database)

```bash
docker build -t shikh-shaban-store .
docker run -d -p 3000:3000 \
  -v noor-data:/app/data \
  -e DATABASE_URL="postgresql://user:pass@HOST:5432/shikh_shaban_store" \
  -e ADMIN_PASSWORD=your-strong-password \
  -e SITE_URL=https://yourdomain.com \
  --name noor shikh-shaban-store
```

### Vercel

1. Import this repo in Vercel (root = repo root).
2. Provision a Postgres (Neon, Supabase, Vercel Postgres…) and set
   `DATABASE_URL`, plus `ADMIN_PASSWORD` and `SITE_URL`, in project settings.
3. Build command: default works — `postinstall` runs `prisma generate`.
   Run `npm run db:migrate` once against the new database (from your machine,
   pointing `DATABASE_URL` at it).
4. Note: JSON-file persistence is **ephemeral on serverless** — for serious
   traffic migrate `src/lib/db.ts` to PostgreSQL (the Prisma schema already
   defines the target tables).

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

Two persistence layers:

**1. JSON files under `data/`** (storefront + admin — no database required):

| File | Contents |
|---|---|
| `products.json` | catalog (auto-seeded on first run) |
| `orders.json` | placed orders |
| `notifications.json` | generated email/WhatsApp messages |
| `sessions.json` | admin login sessions |

Delete the `data/` folder to reset store data — it re-seeds automatically.
(`data/*.json` is gitignored so customer/order records never enter git.)

**2. PostgreSQL** (customer accounts): `User`, `Session`, `RateLimitBucket`
tables via Prisma — see `prisma/schema.prisma`.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | — (unset = no accounts) | PostgreSQL connection string for customer accounts + catalog |
| `SITE_URL` | `https://noor-store.example` | canonical URL for sitemap/SEO/JSON-LD |
| `POSTGRES_PASSWORD` | — | docker-compose only: Postgres password (`.env`) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | — | real email sending (see below) |

Example (`.env.local`):

```
DATABASE_URL=postgresql://shikh_shaban_app:secret@127.0.0.1:5432/shikh_shaban_store
SITE_URL=https://yourdomain.com
```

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
- **Product catalog in PostgreSQL** (authoritative) with compatibility sync to `data/products.json` for checkout; `npm run db:seed` loads the initial catalog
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
- Persistence: JSON files for store data + PostgreSQL for customer accounts
- CI: typecheck + production build on every push/PR (GitHub Actions)

## Project layout

```
.
  src/
    app/            # pages + API route handlers
    components/     # storefront + admin components
    lib/            # data layer (JSON), cart, order state machine, auth + Prisma
  prisma/           # schema.prisma + SQL migrations
  public/products/  # product images
  data/             # JSON persistence (generated, gitignored)
  scripts/          # test-auth.ts, test-db.ts (manual checks)
  docker-compose.yml, Dockerfile, docker-entrypoint.sh
  tailwind.config.ts, tsconfig.json, next.config.mjs, prisma7.config.ts
```

## Architecture status (migration in progress)

- **Storefront + admin** run on the JSON layer in `src/lib/db.ts` — fully
  functional and production-verified.
- **Customer accounts** run on PostgreSQL via Prisma (`src/lib/auth/*`).
- The Prisma schema already defines the future commerce tables
  (`Order`, `Payment`, `Review`, `ReturnRequest`, `InventoryMovement`, …) for
  the planned migration of `db.ts` to Postgres — they are not wired yet.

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
