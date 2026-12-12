"use client";

import { clearAdminToken } from "./AdminGuard";

export default function AdminLogoutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        clearAdminToken();
        try {
          await fetch("/api/admin/logout", { method: "POST" });
        } catch {
          /* ignore — local token already cleared */
        }
        window.location.href = "/admin/login";
      }}
      className="rounded-full bg-ink px-4 py-2 text-xs font-black text-cream transition hover:bg-red-600"
    >
      خروج
    </button>
  );
}
