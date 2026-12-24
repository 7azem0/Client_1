"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">(
    "idle"
  );
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || comment.trim().length < 5) {
      setError("أكمل اسمك واكتب رأيًا لا يقل عن 5 أحرف.");
      setState("error");
      return;
    }
    setState("saving");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذّر إرسال الرأي");
      setState("done");
      setComment("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر إرسال الرأي");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl bg-green-50 p-5 text-sm font-bold text-green-700">
        ✓ شكرًا لك! تم استلام رأيك وسيظهر بعد مراجعته واعتماده.
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-stone-200 bg-white p-5"
    >
      <div className="mb-3 text-sm font-black">اكتب رأيك</div>

      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-bold text-ink/60">التقييم:</span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} نجوم`}
              className={`text-xl transition hover:scale-110 ${
                n <= rating ? "text-gold" : "text-stone-300"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <input
          className="input"
          placeholder="اسمك"
          maxLength={50}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="mb-3">
        <textarea
          className="input min-h-24"
          placeholder="رأيك في المنتج…"
          maxLength={600}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          required
        />
      </div>

      {state === "error" && error && (
        <div className="mb-3 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={state === "saving"}
        className="btn-primary w-full disabled:opacity-50"
      >
        {state === "saving" ? "جارٍ الإرسال…" : "إرسال الرأي"}
      </button>
    </form>
  );
}
