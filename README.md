# الشيخ شعبان — Islamic Clothing Store (Shikh Shaban · Reyad Al-Salheen)

Arabic RTL e-commerce storefront + admin panel built with **Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS**.

## Prerequisites

- **Node.js 20+** (tested on Node 20.20) — check with `node --version`
- npm 9+ (comes with Node)

## Run (development)

```bash
cd store
npm install
npm run dev
```

Open **http://localhost:3000**

> `node_modules` and the `.next` build cache are not part of the download —
> `npm install` regenerates them on first run.

## Admin panel

- URL: **http://localhost:3000/admin**
- Default password: **`noor2026`**
- Override it with an env var: `ADMIN_PASSWORD=yourpass npm run dev`

## Run (production build)

```bash
cd store
npm install
npm run build
npm start
```

## Deployment

### Docker (recommended)

```bash
cd store
docker build -t noor-store .
docker run -d -p 3000:3000 \
  -v noor-data:/app/data \
  -e ADMIN_PASSWORD=your-strong-password \
  -e SITE_URL=https://yourdomain.com \
  --name noor noor-store
```

- Multi-stage image (build → pruned production runtime), small attack surface.
- Mount a volume at `/app/data` so orders/sessions survive restarts
  (without it the container reseeds products and starts empty).
- A `HEALTHCHECK` hits `/api/health` automatically.

### Vercel

1. Push the `store/` folder to a Git repo and import it in Vercel.
2. Set env vars `ADMIN_PASSWORD` and `SITE_URL` in project settings.
3. Note: JSON-file persistence is ephemeral on serverless — swap
   `src/lib/db.ts` for a real database (PostgreSQL) before serious traffic.

### VPS / any Linux server

```bash
npm ci && npm run build
npm start                 # or: pm2 start npm --name noor -- start
```

Put nginx/caddy in front for TLS; the app already sends security headers
(`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy`, HSTS) and does not expose the `X-Powered-By` header.

### Production hardening included

- **Login rate limiting**: 5 failed attempts / IP / 15 min → HTTP 429
  (in-memory; move to Redis if you run multiple instances).
- **Secure cookies**: admin cookie gets the `Secure` flag under HTTPS.
- **Health endpoint**: `GET /api/health` for uptime monitors.
- **Arabic error pages**: custom 404 and error boundaries.

## Data & fresh start

All data lives in JSON files under `store/data/`:

| File | Contents |
|---|---|
| `products.json` | catalog (auto-seeded on first run) |
| `orders.json` | placed orders |
| `notifications.json` | generated email/WhatsApp messages |
| `sessions.json` | admin login sessions |

Delete the `data/` folder to reset everything — it re-seeds automatically.

## Optional environment variables

| Variable | Default | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | `noor2026` | admin panel password |
| `SITE_URL` | `https://noor-store.example` | canonical URL for sitemap/SEO/JSON-LD |

Example (`.env.local`):

```
ADMIN_PASSWORD=change-me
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
- Persistence: JSON files (no database required for the demo)

## Project layout

```
store/
  src/
    app/            # pages + API route handlers
    components/     # storefront + admin components
    lib/            # data layer, cart store, order state machine
  public/products/  # product images
  data/             # JSON persistence (generated)
  tailwind.config.ts, tsconfig.json, next.config.mjs
```

## Tests done before packaging

- All public + admin routes return 200 (auth-gated correctly)
- Full order lifecycle (card + COD) verified via API
- Unauthenticated admin requests leak zero data
- Hydration-safe cart UI (localStorage-gated rendering)
- `tsc --noEmit` passes clean
- Production build (`next build`) + `next start` smoke-tested
- Security headers present; login rate-limited; health check OK
