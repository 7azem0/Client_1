import "server-only";

import {
  getSessionToken,
  getSessionUser,
} from "@/lib/auth/session";

export async function getCurrentUser() {
  const token = await getSessionToken();
  return getSessionUser(token);
}