import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getSessionUser } from "@/lib/auth/session";

export type UserRole = "CUSTOMER" | "ADMIN";

export async function getRequestUser(req: Request) {
  const cookieHeader = req.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("shikh_session="));

  if (!cookie) {
    return null;
  }

  const token = cookie.slice("shikh_session=".length);

  return getSessionUser(token);
}

export async function requireAuthenticatedUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireCustomer() {
  const user = await requireAuthenticatedUser();

  if (user.role !== "CUSTOMER") {
    redirect("/admin");
  }

  return user;
}

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  return user;
}

export async function isAdminRequest(req: Request): Promise<boolean> {
  const user = await getRequestUser(req);
  return user?.role === "ADMIN";
}

export async function isCustomerRequest(req: Request): Promise<boolean> {
  const user = await getRequestUser(req);
  return user?.role === "CUSTOMER";
}