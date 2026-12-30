import { NextResponse } from "next/server";
import { addReview, getReviews } from "@/lib/db";
import { getCatalogProduct } from "@/lib/catalog";

// ---------------------------------------------------------------------------
// Review rate limiter: max 10 reviews / hour / IP.
// ---------------------------------------------------------------------------
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REVIEWS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

function blocked(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) return false;
  return entry.count >= MAX_REVIEWS;
}

function record(ip: string): void {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") ?? undefined;
  const list = (await getReviews(slug)).filter((review) => review.status === "APPROVED");
  return NextResponse.json({ ok: true, reviews: list });
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (blocked(ip)) {
    return NextResponse.json(
      { ok: false, error: "عدد المراجعات كبير — حاول بعد قليل" },
      { status: 429 }
    );
  }

  let body: { slug?: string; name?: string; rating?: number; comment?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  const slug = String(body.slug ?? "").trim();
  const name = String(body.name ?? "").trim();
  const rating = Number(body.rating);
  const comment = String(body.comment ?? "").trim();

  if (!slug || !name || !comment) {
    return NextResponse.json(
      { ok: false, error: "أكمل الاسم والرأي" },
      { status: 400 }
    );
  }
  if (name.length > 50) {
    return NextResponse.json(
      { ok: false, error: "الاسم طويل جدًا" },
      { status: 400 }
    );
  }
  if (comment.length < 5 || comment.length > 600) {
    return NextResponse.json(
      { ok: false, error: "الرأي يجب أن يكون بين 5 و600 حرف" },
      { status: 400 }
    );
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { ok: false, error: "التقييم من 1 إلى 5" },
      { status: 400 }
    );
  }

  const product = await getCatalogProduct(slug);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: "المنتج غير موجود" },
      { status: 404 }
    );
  }

  record(ip);
  const review = await addReview({ slug, name, rating, comment });
  return NextResponse.json({ ok: true, review }, { status: 201 });
}
