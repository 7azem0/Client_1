import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import { DEFAULT_PAYMENT_METHODS, DEFAULT_SHIPPING } from "@/lib/store-settings";
import StoreSettingsForm from "@/components/admin/StoreSettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const records = await prisma.storeSetting.findMany({ where: { key: { in: ["shipping", "payments"] } } });
  const values = new Map<string, Record<string, unknown>>(
    records.map((record) => [record.key, record.value as Record<string, unknown>] as const),
  );
  const rawShipping = values.get("shipping");
  const shipping = {
    freeShippingThreshold: Number(rawShipping?.freeShippingThreshold ?? DEFAULT_SHIPPING.freeShippingThreshold),
    flatShipping: Number(rawShipping?.flatShipping ?? DEFAULT_SHIPPING.flatShipping),
  };
  const rawMethods = (values.get("payments")?.methods as typeof DEFAULT_PAYMENT_METHODS | undefined) ?? DEFAULT_PAYMENT_METHODS;
  const paymentMethods = DEFAULT_PAYMENT_METHODS.map((method) => ({
    ...method, enabled: rawMethods.find((item) => item.id === method.id)?.enabled ?? method.enabled,
  }));
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-black">الشحن وطرق الدفع</h1><p className="mt-1 text-sm text-ink/55">إعدادات الشحن وطرق الدفع التي تظهر للعملاء في صفحة إتمام الشراء.</p></header>
    <StoreSettingsForm shipping={shipping} paymentMethods={paymentMethods} />
  </div>;
}
