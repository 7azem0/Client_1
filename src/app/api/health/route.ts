import { NextResponse } from "next/server";

/** Liveness/readiness probe for load balancers, Docker HEALTHCHECK, uptime monitors. */
export function GET() {
  return NextResponse.json({
    ok: true,
    service: "noor-store",
    env: process.env.NODE_ENV,
    uptimeSec: Math.round(process.uptime()),
    ts: new Date().toISOString(),
  });
}
