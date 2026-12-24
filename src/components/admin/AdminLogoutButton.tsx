"use client";

import { useState } from "react";

export default function AdminLogoutButton() {
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      window.location.assign("/admin/login");
    }
  }

  return (
    <button type="button" onClick={logout} disabled={busy}
      className="rounded-full bg-ink px-4 py-2 text-xs font-black text-cream transition hover:bg-red-600 disabled:opacity-50">
      {busy ? "جارٍ الخروج..." : "خروج"}
    </button>
  );
}
