import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymobCheckoutConfig = {
  publicKey: string;
  checkoutBaseUrl: string;
};

export function toPiasters(amount: unknown): number {
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) throw new Error("Invalid amount");
  return Math.round(value * 100);
}

export function toInternationalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (/^01[0-9]{9}$/.test(digits)) return `+20${digits.slice(1)}`;
  if (digits.startsWith("20") && digits.length === 12) return `+${digits}`;
  if (phone.trim().startsWith("+")) return phone.trim();
  return `+${digits}`;
}

export function splitCustomerName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const firstName = (parts.shift() || "NA").slice(0, 50);
  const lastName = (parts.join(" ") || firstName).slice(0, 50);
  return { firstName, lastName };
}

export function buildPaymobCheckoutUrl(
  config: PaymobCheckoutConfig,
  clientSecret: string
): string {
  const url = new URL(config.checkoutBaseUrl);
  url.searchParams.set("publicKey", config.publicKey);
  url.searchParams.set("clientSecret", clientSecret);
  return url.toString();
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function hmacValue(value: unknown): string {
  if (value === null || value === undefined || typeof value === "object") return "";
  return String(value);
}

/** Paymob's documented POST callback field order (HMAC-SHA512). */
export function paymobTransactionHmacPayload(obj: Record<string, unknown>): string {
  const order = asRecord(obj.order);
  const source = asRecord(obj.source_data);
  const claims = asRecord(obj.payment_key_claims);
  const orderId = typeof obj.order === "object" && obj.order !== null ? order.id : obj.order;
  const owner = obj.owner ?? claims.owner;
  return [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    orderId,
    owner,
    obj.pending,
    source.pan,
    source.sub_type,
    source.type,
    obj.success,
  ].map(hmacValue).join("");
}

export function verifyPaymobTransactionHmac(
  obj: Record<string, unknown>,
  suppliedHmac: string | null,
  hmacSecret: string
): boolean {
  if (!suppliedHmac || !/^[a-f0-9]{128}$/i.test(suppliedHmac)) return false;
  const expected = createHmac("sha512", hmacSecret)
    .update(paymobTransactionHmacPayload(obj))
    .digest("hex");
  return timingSafeEqual(Buffer.from(suppliedHmac, "hex"), Buffer.from(expected, "hex"));
}

export function paymobBoolean(value: unknown): boolean {
  return value === true || value === "true";
}
