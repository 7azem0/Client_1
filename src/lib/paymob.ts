import "server-only";

import {
  buildPaymobCheckoutUrl,
  splitCustomerName,
  toInternationalPhone,
  toPiasters,
} from "./paymob-core";

export {
  buildPaymobCheckoutUrl,
  paymobBoolean,
  paymobTransactionHmacPayload,
  toInternationalPhone,
  toPiasters,
  verifyPaymobTransactionHmac,
} from "./paymob-core";

const DEFAULT_CHECKOUT_BASE_URL = "https://eg.checkout.paymob.com/";

export class PaymobConfigurationError extends Error {
  constructor(message = "Paymob is not configured") {
    super(message);
    this.name = "PaymobConfigurationError";
  }
}

export class PaymobApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`Paymob request failed with status ${status}`);
    this.name = "PaymobApiError";
    this.status = status;
  }
}

export type PaymobConfig = {
  secretKey: string;
  publicKey: string;
  hmacSecret: string;
  cardIntegrationId: number;
  siteUrl: string;
  checkoutBaseUrl: string;
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new PaymobConfigurationError(`Missing ${name}`);
  return value;
}

function validUrl(value: string, name: string, httpsOnly = false, originOnly = false): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new PaymobConfigurationError(`Invalid ${name}`);
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    (httpsOnly && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    (originOnly && (url.pathname !== "/" || url.search || url.hash))
  ) {
    throw new PaymobConfigurationError(`Invalid ${name}`);
  }
  // Normalize origins rather than preserving empty query/fragment delimiters
  // or other textual edge cases when callback URLs are appended.
  return originOnly ? url.origin : value.replace(/\/+$/, "");
}

export function getPaymobConfig(): PaymobConfig {
  const secretKey = requiredEnv("PAYMOB_SECRET_KEY");
  const publicKey = requiredEnv("PAYMOB_PUBLIC_KEY");
  const hmacSecret = requiredEnv("PAYMOB_HMAC_SECRET");
  const siteUrl = validUrl(
    requiredEnv("SITE_URL"),
    "SITE_URL",
    process.env.NODE_ENV === "production",
    true
  );
  const integrationValue = requiredEnv("PAYMOB_CARD_INTEGRATION_ID");
  const cardIntegrationId = Number(integrationValue);
  if (!Number.isInteger(cardIntegrationId) || cardIntegrationId <= 0) {
    throw new PaymobConfigurationError("Invalid PAYMOB_CARD_INTEGRATION_ID");
  }
  const checkoutBaseUrl = validUrl(
    process.env.PAYMOB_CHECKOUT_BASE_URL?.trim() || DEFAULT_CHECKOUT_BASE_URL,
    "PAYMOB_CHECKOUT_BASE_URL",
    true
  );
  const checkoutHost = new URL(checkoutBaseUrl).hostname;
  if (checkoutHost !== "paymob.com" && !checkoutHost.endsWith(".paymob.com")) {
    throw new PaymobConfigurationError("PAYMOB_CHECKOUT_BASE_URL must use a Paymob host");
  }
  return { secretKey, publicKey, hmacSecret, cardIntegrationId, siteUrl, checkoutBaseUrl };
}

export function isPaymobConfigured(): boolean {
  try {
    getPaymobConfig();
    return true;
  } catch {
    return false;
  }
}

export type PaymobIntentItem = {
  name: string;
  amount: number;
  quantity?: number;
  description?: string;
};

export type PaymobIntentInput = {
  orderNumber: string;
  amount: number;
  currency: string;
  items: PaymobIntentItem[];
  customer: {
    name: string;
    phone: string;
    email: string;
    governorate: string;
    address: string;
  };
};

type PaymobIntentResponse = {
  id?: string;
  intention_order_id?: number | string;
  client_secret?: string;
  payment_keys?: Array<{ order_id?: number | string }>;
};

export async function createPaymobIntention(
  input: PaymobIntentInput,
  config: PaymobConfig = getPaymobConfig()
): Promise<{ clientSecret: string; paymobOrderId: string; intentionId: string }> {
  const amountCents = toPiasters(input.amount);
  const items = input.items.map((item) => ({
    name: item.name.slice(0, 50),
    amount: toPiasters(item.amount),
    description: (item.description || `Order ${input.orderNumber}`).slice(0, 255),
    quantity: item.quantity ?? 1,
  }));
  const itemsTotal = items.reduce((sum, item) => sum + item.amount * item.quantity, 0);
  // Items are optional. If rounding or a legacy order makes their sum differ,
  // omit them rather than sending an invalid intention; the server total is
  // still the amount that Paymob charges and the webhook verifies.
  const itemPayload = itemsTotal === amountCents ? items : [];

  const { firstName, lastName } = splitCustomerName(input.customer.name);
  const siteUrl = config.siteUrl.replace(/\/+$/, "");
  // billing_data is optional in the Intention API. When no email was collected,
  // omit the whole object: its schema requires email, so sending a placeholder
  // or a partial object can make Paymob reject the intention. Phone-only orders
  // remain valid without billing_data.
  const billingData = input.customer.email
    ? {
        first_name: firstName,
        last_name: lastName,
        email: input.customer.email,
        phone_number: toInternationalPhone(input.customer.phone),
        street: input.customer.address.slice(0, 255),
        building: "NA",
        apartment: "NA",
        floor: "NA",
        city: input.customer.governorate.slice(0, 100),
        state: input.customer.governorate.slice(0, 100),
        country: "EG",
        postal_code: "NA",
      }
    : null;
  const response = await fetch("https://accept.paymob.com/v1/intention/", {
    method: "POST",
    headers: {
      Authorization: `Token ${config.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: amountCents,
      currency: input.currency,
      payment_methods: [config.cardIntegrationId],
      ...(itemPayload.length > 0 ? { items: itemPayload } : {}),
      ...(billingData ? { billing_data: billingData } : {}),
      extras: { orderNumber: input.orderNumber },
      special_reference: input.orderNumber,
      expiration: 3600,
      notification_url: `${siteUrl}/api/payments/paymob/webhook`,
      redirection_url: `${siteUrl}/pay/${encodeURIComponent(input.orderNumber)}?return=1`,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });

  const data = (await response.json().catch(() => null)) as PaymobIntentResponse | null;
  if (!response.ok || !data) throw new PaymobApiError(response.status);

  const clientSecret = data.client_secret;
  const paymobOrderId = data.intention_order_id ?? data.payment_keys?.[0]?.order_id;
  if (!clientSecret || paymobOrderId === undefined || paymobOrderId === null || paymobOrderId === "") {
    throw new PaymobApiError(response.ok ? 502 : response.status);
  }

  return {
    clientSecret,
    paymobOrderId: String(paymobOrderId),
    intentionId: String(data.id || ""),
  };
}
