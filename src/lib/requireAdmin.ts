import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validSession } from "./db";

/**
 * Server-side auth gate for admin pages. Must be called at the top of every
 * admin page component: redirecting here prevents the page (and its data)
 * from ever being serialized into the response.
 */
export async function requireAdmin(): Promise<void> {
  const store = await cookies();
  const token = store.get("noor_admin")?.value;
  if (!(await validSession(token))) {
    redirect("/admin/login");
  }
}
