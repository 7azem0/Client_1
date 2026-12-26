import "server-only";
import { prisma } from "@/lib/prisma";

export const DEFAULT_SHIPPING = {
  freeShippingThreshold: 1500,
  flatShipping: 75,
};

export const DEFAULT_PAYMENT_METHODS = [
  { id: "cod", label: "الدفع عند الاستلام", hint: "ادفع نقدًا عند وصول الطلب", enabled: true },
  { id: "vodafone", label: "فودافون كاش", hint: "تحويل عبر المحفظة", enabled: true },
  { id: "instapay", label: "إنستاباي", hint: "تحويل فوري", enabled: true },
  { id: "card", label: "بطاقة بنكية", hint: "فيزا / ماستركارد عبر Paymob", enabled: false },
];

export async function getStoreCheckoutSettings() {
  const records = await prisma.storeSetting.findMany({
    where: { key: { in: ["shipping", "payments"] } },
    select: { key: true, value: true },
  });
  const values = new Map<string, unknown>(records.map((record) => [record.key, record.value] as const));
  const rawShipping = values.get("shipping") as Record<string, unknown> | undefined;
  const rawPayments = values.get("payments") as { methods?: unknown } | undefined;

  const freeShippingThreshold = Number(rawShipping?.freeShippingThreshold);
  const flatShipping = Number(rawShipping?.flatShipping);
  const shipping = {
    freeShippingThreshold: Number.isFinite(freeShippingThreshold) && freeShippingThreshold >= 0
      ? freeShippingThreshold : DEFAULT_SHIPPING.freeShippingThreshold,
    flatShipping: Number.isFinite(flatShipping) && flatShipping >= 0
      ? flatShipping : DEFAULT_SHIPPING.flatShipping,
  };

  const storedMethods = rawPayments?.methods;
  const hasStoredMethodList = Array.isArray(storedMethods);
  const methods = hasStoredMethodList
    ? storedMethods.filter((method): method is { id: string; label: string; hint: string; enabled: boolean } =>
        typeof method === "object" && method !== null &&
        typeof (method as { id?: unknown }).id === "string" &&
        DEFAULT_PAYMENT_METHODS.some((allowed) => allowed.id === (method as { id: string }).id) &&
        typeof (method as { label?: unknown }).label === "string" &&
        typeof (method as { hint?: unknown }).hint === "string" &&
        typeof (method as { enabled?: unknown }).enabled === "boolean")
    : DEFAULT_PAYMENT_METHODS;

  const enabledMethods = methods.filter((method) => method.enabled);
  return {
    shipping,
    // An explicitly saved empty/disabled list must stay empty. Falling back to
    // defaults here would silently re-enable methods the admin switched off.
    paymentMethods: hasStoredMethodList || enabledMethods.length
      ? enabledMethods
      : DEFAULT_PAYMENT_METHODS,
  };
}
