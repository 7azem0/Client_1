"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const TOKEN_KEY = "noor_admin_token";

export function readAdminToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeAdminToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked — cookie fallback still attempted below */
  }
  try {
    // Also write a readable cookie from JS (works even if Set-Cookie
    // headers are stripped by a proxy). Not httpOnly: it is a backup path.
    // Mark Secure when served over HTTPS so it matches the server-set cookie.
    const secure =
      window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `noor_admin=${token}; path=/; max-age=${
      7 * 24 * 3600
    }; samesite=lax${secure}`;
  } catch {
    /* cookies blocked in this context */
  }
}

export function clearAdminToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
  try {
    document.cookie = "noor_admin=; path=/; max-age=0; samesite=lax";
  } catch {
    /* ignore */
  }
}

/**
 * Client-side auth gate used by the admin layout when the session cookie
 * is missing (e.g. preview environments that strip Set-Cookie).
 * Verifies the localStorage token, restores the cookie, then reloads.
 */
export default function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ok" | "fail">("checking");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const token = readAdminToken();

      // 1) Try cookie-based check first (no body needed)
      try {
        const r = await fetch("/api/admin/me", { credentials: "same-origin" });
        const d = await r.json();
        if (!cancelled && d.ok) {
          setState("ok");
          return;
        }
      } catch {
        /* fall through to token check */
      }

      // 2) Try bearer token from localStorage
      if (token) {
        try {
          const r = await fetch("/api/admin/me", {
            headers: { Authorization: `Bearer ${token}` },
          });
          const d = await r.json();
          if (!cancelled && d.ok) {
            // Restore cookie from JS so server layouts pass, then reload.
            writeAdminToken(token);
            window.location.reload();
            return;
          }
        } catch {
          /* fall through */
        }
      }

      if (!cancelled) setState("fail");
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "fail") {
    router.replace("/admin/login");
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-ink/50">
        جارٍ تحويلك لتسجيل الدخول…
      </div>
    );
  }

  if (state !== "ok") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold border-t-transparent" />
        <div className="text-xs font-bold text-ink/50">جارٍ التحقق من الصلاحية…</div>
      </div>
    );
  }

  return <>{children}</>;
}
