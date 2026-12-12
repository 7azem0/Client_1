import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/db";

export async function POST(req: Request) {
  const cookieToken = req.headers.get("cookie")?.match(/noor_admin=([^;]+)/)?.[1];
  const bearer =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? undefined;

  await deleteSession(cookieToken);
  if (bearer && bearer !== cookieToken) {
    await deleteSession(bearer);
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("noor_admin", "", { path: "/", maxAge: 0 });
  return res;
}
