import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { getCurrentUser } from "./auth/current-user";
import { getRequestUser } from "./auth/authorization";

export const ORDER_ACCESS_DURATION_SECONDS = 30 * 24 * 60 * 60;
const COOKIE_PREFIX = "shikh_order_access_";

export type OrderAccessUser = { id: string; role: "CUSTOMER" | "ADMIN" } | null;

type AccessOrder = {
  userId: string | null;
  accessTokenHash: string | null;
  accessTokenExpiresAt: Date | null;
};

export function hashOrderAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createOrderAccessToken(): {
  token: string;
  hash: string;
  expiresAt: Date;
} {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    hash: hashOrderAccessToken(token),
    expiresAt: new Date(Date.now() + ORDER_ACCESS_DURATION_SECONDS * 1000),
  };
}

export function orderAccessCookieName(orderNumber: string): string {
  // Do not put an arbitrary legacy order number in a cookie name.
  const suffix = createHash("sha256").update(orderNumber).digest("hex").slice(0, 32);
  return `${COOKIE_PREFIX}${suffix}`;
}

export function orderAccessCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ORDER_ACCESS_DURATION_SECONDS,
  };
}

function tokenFromCookieHeader(header: string | null, orderNumber: string): string | null {
  if (!header) return null;
  const name = orderAccessCookieName(orderNumber);
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function tokenIsValid(order: AccessOrder, token: string | null): boolean {
  if (!token || token.length > 128 || !order.accessTokenHash || !order.accessTokenExpiresAt) {
    return false;
  }
  if (order.accessTokenExpiresAt.getTime() <= Date.now()) return false;
  const supplied = Buffer.from(hashOrderAccessToken(token), "hex");
  const expected = Buffer.from(order.accessTokenHash, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function userCanAccess(order: AccessOrder, user: OrderAccessUser): boolean {
  if (user?.role === "ADMIN") return true;
  // Never let a browser-supplied user ID or another customer's capability
  // grant access to an order owned by a registered user.
  if (order.userId) return user?.id === order.userId;
  return false;
}

export async function canAccessOrderRequest(req: Request, orderNumber: string): Promise<boolean> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: {
      userId: true,
      accessTokenHash: true,
      accessTokenExpiresAt: true,
    },
  });
  if (!order) return false;

  const user = await getRequestUser(req);
  if (userCanAccess(order, user)) return true;
  // A registered order is never accessible through a guest capability.
  if (order.userId) return false;
  return tokenIsValid(order, tokenFromCookieHeader(req.headers.get("cookie"), orderNumber));
}

export async function canAccessOrderPage(orderNumber: string): Promise<boolean> {
  const [order, user, cookieStore] = await Promise.all([
    prisma.order.findUnique({
      where: { orderNumber },
      select: {
        userId: true,
        accessTokenHash: true,
        accessTokenExpiresAt: true,
      },
    }),
    getCurrentUser(),
    cookies(),
  ]);
  if (!order) return false;
  if (userCanAccess(order, user)) return true;
  if (order.userId) return false;
  return tokenIsValid(order, cookieStore.get(orderAccessCookieName(orderNumber))?.value ?? null);
}

export function normalizeEgyptianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (/^01[0-9]{9}$/.test(digits)) return digits;
  if (/^20[0-9]{10}$/.test(digits)) return `0${digits.slice(2)}`;
  return digits;
}
