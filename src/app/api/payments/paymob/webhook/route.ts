import { NextResponse } from "next/server";
import { getPaymobConfig, PaymobConfigurationError } from "@/lib/paymob";
import { processPaymobWebhook } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let config;
  try {
    config = getPaymobConfig();
  } catch (err) {
    if (err instanceof PaymobConfigurationError) {
      return NextResponse.json({ ok: false, error: "PAYMENT_NOT_CONFIGURED" }, { status: 503 });
    }
    throw err;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }
  const suppliedHmac = new URL(req.url).searchParams.get("hmac");
  const result = await processPaymobWebhook(body, suppliedHmac, config);
  return NextResponse.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
