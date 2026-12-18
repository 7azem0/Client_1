"use client";

import { useState } from "react";
import { writeAdminToken } from "./AdminGuard";

export default function AdminLoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "فشل تسجيل الدخول");
      }
      // Persist the token: localStorage + JS-written cookie (works even if
      // the proxy strips Set-Cookie headers), then do a full page load so
      // the server layout sees the session.
      writeAdminToken(data.token);
      window.location.href = "/admin";
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="admin-pass">
          كلمة مرور المدير
        </label>
        <input
          id="admin-pass"
          type="password"
          className="input"
          dir="ltr"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
      </div>
      {error && (
        <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={loading}
        className="btn-primary w-full disabled:opacity-50"
      >
        {loading ? "جارٍ الدخول..." : "دخول لوحة التحكم"}
      </button>
      <p className="text-center text-[11px] leading-5 text-ink/45">
        كلمة المرور تُضبط عبر متغير البيئة{" "}
        <code className="rounded bg-sand px-1.5 py-0.5 font-bold text-gold-dark" dir="ltr">
          ADMIN_PASSWORD
        </code>
      </p>
    </form>
  );
}
