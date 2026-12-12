import { NextResponse } from "next/server";
import { checkPassword, createSession } from "@/lib/db";

// ---------------------------------------------------------------------------
// Simple in-memory rate limiter for login attempts (per client IP).
// Best-effort for a single-instance deploy (VPS/Docker); for serverless
// multi-instance deployments move this to Redis/Upstash.
// ---------------------------------------------------------------------------
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

function isBlocked(ip: string): boolean {
  const now = Date.now();
  // Opportunistic cleanup so the map can't grow unbounded
  if (attempts.size > 1000) {
    for (const [key, entry] of attempts) {
      if (entry.resetAt < now) attempts.delete(key);
    }
  }
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function clearFailures(ip: string): void {
  attempts.delete(ip);
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  if (isBlocked(ip)) {
    return NextResponse.json(
      {
        ok: false,
        error: "عدد محاولات الدخول كبير — حاول مرة أخرى بعد 15 دقيقة",
      },
      { status: 429 }
    );
  }

  let password = "";
  try {
    const body = await req.json();
    password = String(body.password ?? "");
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  if (!checkPassword(password)) {
    recordFailure(ip);
    return NextResponse.json(
      { ok: false, error: "كلمة المرور غير صحيحة" },
      { status: 401 }
    );
  }

  clearFailures(ip);
  const token = await createSession();

  // Set httpOnly cookie (primary auth for server components).
  // `secure` in production so it only travels over HTTPS.
  const res = NextResponse.json({ ok: true, token });
  res.cookies.set("noor_admin", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
  return res;
}
