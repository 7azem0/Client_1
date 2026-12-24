"use client";

import { useState } from "react";

export default function AdminLoginForm() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "فشل تسجيل الدخول");
      window.location.assign("/admin");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "حدث خطأ غير متوقع.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" dir="rtl">
      <div>
        <label className="label" htmlFor="admin-identifier">البريد الإلكتروني أو رقم الهاتف</label>
        <input id="admin-identifier" className="input" dir="ltr" type="text"
          autoComplete="username" value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          required maxLength={254} />
      </div>
      <div>
        <label className="label" htmlFor="admin-password">كلمة المرور</label>
        <input id="admin-password" className="input" dir="ltr" type="password"
          autoComplete="current-password" value={password}
          onChange={(event) => setPassword(event.target.value)}
          required maxLength={128} />
      </div>
      {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{error}</div>}
      <button type="submit" disabled={loading}
        className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50">
        {loading ? "جارٍ التحقق..." : "دخول لوحة التحكم"}
      </button>
      <p className="text-center text-[11px] leading-5 text-ink/45">
        الدخول متاح للحسابات التي تم تعيين صلاحية المدير لها مسبقًا.
      </p>
    </form>
  );
}
