import { NextResponse } from "next/server";
import { getStoreCheckoutSettings } from "@/lib/store-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getStoreCheckoutSettings();
  return NextResponse.json(settings, {
    headers: { "Cache-Control": "no-store" },
  });
}
