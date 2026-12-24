import { NextResponse } from "next/server";
import { getStoreCheckoutSettings } from "@/lib/store-settings";
import {
  getProducts,
  pushNotifications,
  saveOrder,
  writeProducts,
  type Order,
} from "@/lib/db";

type OrderBody = {
  customer: {
    name: string;
    phone: string;
    email?: string;
    governorate: string;
    address: string;
    notes?: string;
    payment: string;
  };
  items: Array<{
    slug: string;
    name?: string;
    price?: number;
    qty: number;
    size?: string;
    color?: string;
  }>;
  subtotal?: number;
  shipping?: number;
  total?: number;
  currency?: string;
};

// ---------------------------------------------------------------------------
// Order rate limiter (per client IP): max 10 orders / hour.
// In-memory, single-instance — same pattern as the login limiter.
// ---------------------------------------------------------------------------
const WINDOW_MS = 60 * 60 * 1000;
const MAX_ORDERS = 10;
const orderAttempts = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

function ordersBlocked(ip: string): boolean {
  const now = Date.now();
  if (orderAttempts.size > 1000) {
    for (const [key, entry] of orderAttempts) {
      if (entry.resetAt < now) orderAttempts.delete(key);
    }
  }
  const entry = orderAttempts.get(ip);
  if (!entry || entry.resetAt < now) return false;
  return entry.count >= MAX_ORDERS;
}

function recordOrder(ip: string): void {
  const now = Date.now();
  const entry = orderAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    orderAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (ordersBlocked(ip)) {
    return NextResponse.json(
      { ok: false, error: "عدد الطلبات كبير خلال هذه الساعة — حاول لاحقًا" },
      { status: 429 }
    );
  }

  let body: OrderBody;
  try {
    body = (await req.json()) as OrderBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const { customer, items } = body;
  const storeSettings = await getStoreCheckoutSettings();
  if (!storeSettings.paymentMethods.some((method) => method.id === customer?.payment)) {
    return NextResponse.json({ ok: false, error: "طريقة الدفع المختارة غير متاحة حاليًا." }, { status: 400 });
  }
  if (
    !customer?.name?.trim() ||
    !customer?.phone?.trim() ||
    !customer?.address?.trim()
  ) {
    return NextResponse.json(
      { ok: false, error: "Missing required customer fields" },
      { status: 400 }
    );
  }
  if (customer.name.trim().length > 100) {
    return NextResponse.json(
      { ok: false, error: "الاسم طويل جدًا" },
      { status: 400 }
    );
  }
  if (!/^01[0-9]{9}$/.test(customer.phone.trim())) {
    return NextResponse.json(
      { ok: false, error: "Invalid Egyptian phone number" },
      { status: 400 }
    );
  }
  const email = customer.email?.trim() ?? "";
  if (email.length > 120 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return NextResponse.json(
      { ok: false, error: "البريد الإلكتروني غير صحيح" },
      { status: 400 }
    );
  }
  if (customer.address.trim().length > 300) {
    return NextResponse.json(
      { ok: false, error: "العنوان طويل جدًا" },
      { status: 400 }
    );
  }
  if ((customer.notes ?? "").length > 500) {
    return NextResponse.json(
      { ok: false, error: "الملاحظات طويلة جدًا" },
      { status: 400 }
    );
  }
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { ok: false, error: "Cart is empty" },
      { status: 400 }
    );
  }
  if (items.length > 50) {
    return NextResponse.json(
      { ok: false, error: "عدد المنتجات في الطلب كبير جدًا" },
      { status: 400 }
    );
  }
  for (const i of items) {
    if (
      !i?.slug ||
      !Number.isInteger(Number(i.qty)) ||
      Number(i.qty) < 1 ||
      Number(i.qty) > 99
    ) {
      return NextResponse.json(
        { ok: false, error: "بيانات المنتجات غير صحيحة" },
        { status: 400 }
      );
    }
  }

  // ---- Server-side catalog validation (prices are NEVER trusted from client)
  const catalog = await getProducts();
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));

  const requiredQty = new Map<string, number>();
  for (const i of items) {
    requiredQty.set(i.slug, (requiredQty.get(i.slug) ?? 0) + Number(i.qty));
  }

  for (const [slug, qty] of requiredQty) {
    const product = bySlug.get(slug);
    if (!product) {
      return NextResponse.json(
        { ok: false, error: `منتج غير متوفر حاليًا (${slug})` },
        { status: 400 }
      );
    }
    if (qty > product.stock) {
      return returnStockError(product.name, product.stock);
    }
  }

  // Totals recomputed from server prices — client totals are ignored.
  const subtotal = items.reduce(
    (s, i) => s + (bySlug.get(i.slug)?.price ?? 0) * Number(i.qty),
    0
  );
  const shipping =
    subtotal === 0 || subtotal >= storeSettings.shipping.freeShippingThreshold
      ? 0
      : storeSettings.shipping.flatShipping;
  const total = subtotal + shipping;

  const orderNumber = `NOOR-${Date.now().toString(36).toUpperCase()}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;
  const now = new Date().toISOString();
  const isCod = customer.payment === "cod";

  const order: Order = {
    orderNumber,
    customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim(),
      ...(email ? { email } : {}),
      governorate: String(customer.governorate ?? "").slice(0, 50) || "القاهرة",
      address: customer.address.trim(),
      notes: customer.notes?.trim() || "",
      payment: customer.payment,
    },
    items: items.map((i) => ({
      slug: i.slug,
      name: bySlug.get(i.slug)?.name ?? i.name ?? i.slug,
      price: bySlug.get(i.slug)?.price ?? 0,
      qty: Number(i.qty),
      size: i.size ?? null,
      color: i.color ?? null,
    })),
    subtotal,
    shipping,
    total,
    currency: "EGP",
    status: isCod ? "PENDING_CONFIRMATION" : "PENDING_PAYMENT",
    createdAt: now,
    updatedAt: now,
    timeline: [
      {
        status: isCod ? "PENDING_CONFIRMATION" : "PENDING_PAYMENT",
        at: now,
        by: "checkout",
        note: isCod
          ? "طلب جديد — الدفع عند الاستلام"
          : "طلب جديد — بانتظار الدفع",
      },
    ],
  };

  try {
    await saveOrder(order);
  } catch (err) {
    console.error("Failed to persist order:", err);
    return NextResponse.json(
      { ok: false, error: "Could not save order" },
      { status: 500 }
    );
  }

  // ---- Decrement stock for every purchased slug
  try {
    const updated = await getProducts();
    for (const [slug, qty] of requiredQty) {
      const idx = updated.findIndex((p) => p.slug === slug);
      if (idx >= 0) {
        updated[idx] = {
          ...updated[idx],
          stock: Math.max(0, updated[idx].stock - qty),
        };
      }
    }
    await writeProducts(updated);
  } catch (err) {
    // Non-fatal: order is saved; admin can adjust stock manually.
    console.error("Failed to decrement stock:", err);
  }

  // ---- Initial order-placed notification (email + WhatsApp)
  try {
    await pushNotifications(order, order.status);
  } catch (err) {
    console.error("Failed to create order notifications:", err);
  }

  recordOrder(ip);
  console.log(
    `[orders] new ${order.orderNumber} status=${order.status} total=${total} EGP`
  );

  return NextResponse.json(
    {
      ok: true,
      orderNumber,
      total,
      status: order.status,
      requiresPayment: !isCod,
      paymentUrl: isCod ? null : `/pay/${orderNumber}`,
    },
    { status: 201 }
  );
}

function returnStockError(name: string, stock: number) {
  return NextResponse.json(
    {
      ok: false,
      error:
        stock === 0
          ? `نفدت كمية "${name}" — أزله من السلة`
          : `الكمية المطلوبة من "${name}" غير متوفرة (المتاح: ${stock})`,
    },
    { status: 400 }
  );
}
