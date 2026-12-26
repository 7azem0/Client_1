# Payments

## Methods

- **Card:** the server creates a Paymob Intention and redirects the customer to Paymob-hosted Unified Checkout. Card details never enter the storefront or its database.
- **InstaPay / Vodafone Cash:** the customer transfers to `01149496290` (`+20 11 49496290`) and uploads a JPG, PNG, WebP, or PDF receipt (maximum 5 MB). This wallet destination is separate from the official WhatsApp number `01025261642`. The order remains `PENDING_PAYMENT` until an administrator reviews the receipt and approves the exact payment attempt.
- **Cash on delivery:** unchanged.

The old `/api/payments/simulate` endpoint and the pay page's success/failure simulation buttons have been removed. A browser redirect, a client-supplied order/user ID, or a simulated success can never mark an order paid.

## Paymob configuration

Copy `.env.example` values into the production server's private environment. The card/Paymob option is **disabled by default** in Admin → Settings → Payment methods and can be toggled there without removing the Paymob integration. It remains hidden and rejected at order creation until the option is enabled **and** all of these are present with matching Test/Live credentials:

- `PAYMOB_SECRET_KEY`
- `PAYMOB_PUBLIC_KEY`
- `PAYMOB_HMAC_SECRET`
- `PAYMOB_CARD_INTEGRATION_ID` (numeric ID for the card integration)
- `SITE_URL` (public HTTPS origin in production)

The Egypt hosted checkout default is:

```text
https://eg.checkout.paymob.com/?publicKey=<public key>&clientSecret=<intention client secret>
```

`PAYMOB_CHECKOUT_BASE_URL` can override the checkout base for an approved testing environment, but it must remain on a Paymob host. `SITE_URL` must be a clean public origin (no path, query, or fragment). Do not put secret keys in either URL or in frontend code.

`billing_data` is omitted when the customer did not provide an email, rather than sending an invalid placeholder email. When an email is present, the intention includes the complete billing object, including the customer's phone number.

Official redirect reference: [Paymob Unified Checkout (Redirection)](https://developers.paymob.com/paymob-docs/checkout-experiences/unified-checkout-redirection).

For each intention, the server sends:

```text
notification_url = https://<public-origin>/api/payments/paymob/webhook
redirection_url  = https://<public-origin>/pay/<orderNumber>?return=1
special_reference = <store orderNumber>
```

Configure the card integration's **Webhook URL** to the public `notification_url`. The per-intention `redirection_url` supplies the browser return URL. Paymob appends the signed response query parameters to that URL. The browser return is display-only; Paymob explicitly says not to use it to update order status.

The processed POST callback is authenticated with HMAC-SHA512 over Paymob's documented 20 fields, using the `hmac` **query parameter**. The webhook also checks the Paymob order ID, merchant order reference, amount in piasters, currency, integration ID, and transaction state. Duplicate transaction IDs are recorded idempotently. Invalid signatures and mismatches make no paid-state change.

## Manual proof storage and approval

`PAYMENT_PROOF_DIR` defaults to `data/payment-proofs`, outside `public`. Use persistent private storage in production; an ephemeral serverless filesystem is not sufficient. Files receive random names, are checked for allowed MIME type, size, and file signature, and are downloaded only through an admin-authorized route with attachment/no-sniff headers.

A new manual proof replaces an earlier pending attempt. Admin approval checks that the payment belongs to the order, has a valid stored proof (including its file signature and size), uses the order's manual method, and has exactly the order total. Approval and order status history are written in one transaction.

Verified Paymob callbacks are also reconciled when an order was cancelled or another attempt already paid it: the payment attempt is recorded and flagged `reconciliationRequired`, but the order is never reopened or overwritten. Refunding a secondary attempt does not refund the order while another paid attempt remains.

## Guest/access safety

New orders receive a random 128-bit order suffix and a random 32-byte access token. Only its SHA-256 hash is stored. The token is sent once in an HttpOnly, SameSite=Lax cookie. Registered orders use the server-derived `userId`; a browser-supplied user ID is never trusted. Guest tracking/payment APIs require the matching cookie or an authenticated owner/admin.

Existing `userId: null` orders are **not** automatically linked or backfilled. A guest can deliberately recover access at `/order/<orderNumber>/access` by supplying the stored phone number. Recovery issues a new guest capability but does not change `userId`.

## Validation still required before deployment

This repository can be statically checked without credentials, but that is not a live payment test. `npx tsc --noEmit`, `npm run test:payments`, and `npm run test:stock` cover the credential-independent helpers only. Before production deployment:

1. Run Prisma migrations and the legacy order import against the real PostgreSQL database.
2. Run `npm run db:seed` and verify the size/color variants (including the conservative upgrade of untouched legacy seed variants), then run checkout/stock concurrency, migration/import, tracking, and end-to-end tests against that database.
3. Use Paymob Test credentials and a public tunnel/endpoint to test intention creation, hosted checkout, successful/declined/pending callbacks, duplicate callbacks, tampered HMAC, wrong amount/currency/reference, and manual proof approval.
4. Confirm the production server has the Paymob keys, public HTTPS callback URLs, persistent proof storage, and database migrations applied.
5. Deploy only from the production server containing `docker-compose.yml` and its production `.env`; this sandbox is not the production deployment target.
