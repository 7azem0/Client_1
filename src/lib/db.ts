import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { products as seedProducts, type Product } from "./products";
import {
  statusMessage,
  type Action,
  type Notification,
  type Order,
  type OrderStatus,
} from "./orderState";
import { sendNotificationEmail } from "./mailer";

/* Re-export shared state machine for server-side callers */
export {
  ACTION_LABELS,
  STATUS_AR,
  allowedActions,
  TRANSITIONS,
} from "./orderState";
export type { Action, Notification, Order, OrderStatus, TimelineEntry, OrderItem } from "./orderState";

const DATA_DIR = path.join(process.cwd(), "data");
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const NOTIFS_FILE = path.join(DATA_DIR, "notifications.json");
const SESSIONS_FILE = path.join(DATA_DIR, "sessions.json");

/* --------------------------- Helpers ---------------------------- */

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
}

function uid(): string {
  return crypto.randomUUID();
}

/* --------------------------- Products --------------------------- */

export async function getProducts(): Promise<Product[]> {
  try {
    await fs.access(PRODUCTS_FILE);
  } catch {
    await writeJson(PRODUCTS_FILE, seedProducts);
  }
  return readJson<Product[]>(PRODUCTS_FILE, seedProducts);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const list = await getProducts();
  return list.find((p) => p.slug === slug);
}

export async function getFeatured(): Promise<Product[]> {
  const list = await getProducts();
  return list.filter((p) => p.featured);
}

/** Overwrites the product catalog (used for stock decrement at checkout). */
export async function writeProducts(list: Product[]): Promise<void> {
  await writeJson(PRODUCTS_FILE, list);
}

export async function updateProduct(
  id: string,
  patch: Partial<Pick<Product, "stock" | "price" | "featured" | "compareAtPrice">>
): Promise<Product | null> {
  const list = await getProducts();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  list[idx] = { ...list[idx], ...patch };
  await writeJson(PRODUCTS_FILE, list);
  return list[idx];
}

/* ----------------------------- Orders --------------------------- */

function normalizeOrder(o: Partial<Order> & { orderNumber: string }): Order {
  const status = o.status ?? "PENDING_CONFIRMATION";
  const createdAt = o.createdAt ?? new Date().toISOString();
  return {
    ...o,
    status,
    createdAt,
    updatedAt: o.updatedAt ?? createdAt,
    timeline:
      o.timeline && o.timeline.length > 0
        ? o.timeline
        : [{ status, at: createdAt, by: "system" }],
    currency: o.currency ?? "EGP",
  } as Order;
}

export async function getOrders(): Promise<Order[]> {
  const raw = await readJson<Array<Partial<Order> & { orderNumber: string }>>(
    ORDERS_FILE,
    []
  );
  return raw
    .map(normalizeOrder)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function getOrder(orderNumber: string): Promise<Order | undefined> {
  const orders = await getOrders();
  return orders.find((o) => o.orderNumber === orderNumber);
}

export async function saveOrder(order: Order): Promise<void> {
  const orders = await readJson<Array<Partial<Order> & { orderNumber: string }>>(
    ORDERS_FILE,
    []
  );
  orders.push(order);
  await writeJson(ORDERS_FILE, orders);
}

/* ------------------------ State machine ------------------------- */

const TRANSITIONS: Record<OrderStatus, Partial<Record<Action, OrderStatus>>> = {
  PENDING_PAYMENT: { pay: "PAID", cancel: "CANCELLED" },
  PENDING_CONFIRMATION: { confirm: "PROCESSING", cancel: "CANCELLED" },
  PAID: { pack: "PACKED", cancel: "REFUNDED" },
  PROCESSING: { pack: "PACKED", cancel: "REFUNDED" },
  PACKED: { ship: "SHIPPED", cancel: "REFUNDED" },
  SHIPPED: { deliver: "DELIVERED" },
  DELIVERED: { refund: "REFUNDED" },
  CANCELLED: {},
  REFUNDED: {},
};

export async function pushNotifications(order: Order, status: OrderStatus): Promise<void> {
  const msg = statusMessage(status, order);
  if (!msg) return;
  const existing = await readJson<Notification[]>(NOTIFS_FILE, []);
  const now = new Date().toISOString();

  // Email: send for real when SMTP is configured (see mailer.ts), otherwise
  // record as SIMULATED. Missing address on the order → SKIPPED.
  const emailResult = await sendNotificationEmail({
    to: order.customer.email ?? "",
    subject: msg.subject,
    body: msg.body,
  });

  const fresh: Notification[] = [
    {
      id: uid(),
      orderNumber: order.orderNumber,
      channel: "EMAIL",
      to: order.customer.email ?? "",
      subject: msg.subject,
      body: msg.body,
      status: emailResult,
      createdAt: now,
    },
    {
      id: uid(),
      orderNumber: order.orderNumber,
      channel: "WHATSAPP",
      to: order.customer.phone,
      subject: msg.subject,
      body: msg.body,
      // WhatsApp has no API wired up yet — the admin panel's
      // "send via WhatsApp" button dispatches it manually (marks SENT).
      status: "SIMULATED",
      createdAt: now,
    },
  ];
  await writeJson(NOTIFS_FILE, [...existing, ...fresh]);
}

export async function applyAction(
  orderNumber: string,
  action: Action,
  by: string,
  opts: { paymentRef?: string; note?: string } = {}
): Promise<{ ok: boolean; order?: Order; error?: string }> {
  const orders = await readJson<Array<Partial<Order> & { orderNumber: string }>>(
    ORDERS_FILE,
    []
  );
  const idx = orders.findIndex((o) => o.orderNumber === orderNumber);
  if (idx < 0) return { ok: false, error: "ORDER_NOT_FOUND" };

  const order = normalizeOrder(orders[idx]);

  // Idempotent pay: already PAID succeeds silently
  if (action === "pay" && order.status === "PAID") {
    return { ok: true, order };
  }

  const next = TRANSITIONS[order.status]?.[action];
  if (!next) {
    return { ok: false, error: `ILLEGAL_TRANSITION ${order.status} + ${action}` };
  }

  const now = new Date().toISOString();
  order.status = next;
  order.updatedAt = now;
  if (opts.paymentRef) order.paymentRef = opts.paymentRef;
  order.timeline = [
    ...(order.timeline ?? []),
    { status: next, at: now, by, note: opts.note },
  ];
  orders[idx] = order;
  await writeJson(ORDERS_FILE, orders);
  await pushNotifications(order, next);

  return { ok: true, order };
}

/* -------------------------- Notifications ----------------------- */

export async function getNotifications(): Promise<Notification[]> {
  const list = await readJson<Notification[]>(NOTIFS_FILE, []);
  return list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

/** Marks a notification as dispatched (admin clicked the send button). */
export async function markNotificationSent(id: string): Promise<boolean> {
  const list = await readJson<Notification[]>(NOTIFS_FILE, []);
  const idx = list.findIndex((n) => n.id === id);
  if (idx < 0) return false;
  if (list[idx].status !== "SENT") {
    list[idx] = { ...list[idx], status: "SENT" };
    await writeJson(NOTIFS_FILE, list);
  }
  return true;
}

/* ----------------------------- Reviews -------------------------- */

export type Review = {
  id: string;
  slug: string;
  name: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
};

const REVIEWS_FILE = path.join(DATA_DIR, "reviews.json");

export async function getReviews(slug?: string): Promise<Review[]> {
  const list = await readJson<Review[]>(REVIEWS_FILE, []);
  const filtered = slug ? list.filter((r) => r.slug === slug) : list;
  return filtered.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function addReview(
  review: Omit<Review, "id" | "createdAt">
): Promise<Review> {
  const list = await readJson<Review[]>(REVIEWS_FILE, []);
  const full: Review = {
    id: uid(),
    createdAt: new Date().toISOString(),
    ...review,
  };
  await writeJson(REVIEWS_FILE, [...list, full]);
  return full;
}

/* --------------------------- Sessions --------------------------- */

type Session = { token: string; createdAt: string };

export async function createSession(): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex");
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  sessions.push({ token, createdAt: new Date().toISOString() });
  await writeJson(SESSIONS_FILE, sessions);
  return token;
}

export async function validSession(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  const s = sessions.find((x) => x.token === token);
  if (!s) return false;
  return Date.now() - Date.parse(s.createdAt) < 7 * 24 * 3600 * 1000;
}

export async function deleteSession(token: string | undefined | null): Promise<void> {
  if (!token) return;
  const sessions = await readJson<Session[]>(SESSIONS_FILE, []);
  await writeJson(
    SESSIONS_FILE,
    sessions.filter((x) => x.token !== token)
  );
}

export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "noor2026";
  const a = crypto.createHash("sha256").update(password).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}
