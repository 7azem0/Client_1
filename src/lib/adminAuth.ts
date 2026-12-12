import { validSession } from "./db";

/**
 * Extracts admin session from a Request:
 * 1. noor_admin cookie (primary)
 * 2. Authorization: Bearer <token> (fallback for cookie-blocked environments)
 */
export async function isAdminRequest(req: Request): Promise<boolean> {
  const cookieToken = req.headers.get("cookie")?.match(/noor_admin=([^;]+)/)?.[1];
  if (await validSession(cookieToken)) return true;

  const bearer =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? undefined;
  if (await validSession(bearer)) return true;

  return false;
}
