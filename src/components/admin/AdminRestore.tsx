"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearAdminToken, readAdminToken, writeAdminToken } from "./AdminGuard";

const TRIED_KEY = "noor_cookie_restore";

/**
 * Rendered instead of the admin panel when the session cookie is missing.
 * Recovers the session from the localStorage token (sets the cookie and
 * reloads), or falls back to the login page. Never renders admin content
 * itself, so no data leaks to unauthenticated requests.
 */
export default function AdminRestore() {
  const router = useRouter();
  const [phase, setPhase] = useState<"checking" | "failed">("checking");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const token = readAdminToken();

      if (token) {
        try {
          const r = await fetch("/api/admin/me", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const d = await r.json();
          if (!cancelled && d.ok) {
            const alreadyTried = sessionStorage.getItem(TRIED_KEY) === "1";
            if (!alreadyTried) {
              // First recovery attempt: restore the cookie, then reload so
              // the server layout can verify it and render the panel.
              sessionStorage.setItem(TRIED_KEY, "1");
              writeAdminToken(token);
              window.location.reload();
              return;
            }
            // Cookie persistence is blocked in this browser context.
            clearAdminToken();
            sessionStorage.removeItem(TRIED_KEY);
          }
        } catch {
          /* fall through to login */
        }
      }

      if (!cancelled) {
        setPhase("failed");
        router.replace("/admin/login");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      <div className="text-sm font-bold text-ink/55">
        {phase === "checking"
          ? "جارٍ استعادة الجلسة…"
          : "جارٍ تحويلك لتسجيل الدخول…"}
      </div>
    </div>
  );
}
