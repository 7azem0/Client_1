import { NextResponse } from "next/server";
import { getStoreCheckoutSettings } from "@/lib/store-settings";
import { isPaymobConfigured } from "@/lib/paymob";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getStoreCheckoutSettings();
  const cardAvailable = isPaymobConfigured();
  return NextResponse.json(
    {
      ...settings,
      cardAvailable,
      paymentMethods: settings.paymentMethods.map((method) =>
        method.id === "card"
          ? { ...method, enabled: method.enabled && cardAvailable }
          : method
      ).filter((method) => method.enabled),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
