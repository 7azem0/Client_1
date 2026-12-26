"use client";

import { useId, useState, type FormEvent } from "react";
import {
  recommendSize,
  supportsSizeRecommendation,
} from "@/lib/size-recommendation";

type SizeRecommendationProps = {
  sizes?: readonly string[];
  category?: string;
};

export default function SizeRecommendation({
  sizes,
  category,
}: SizeRecommendationProps) {
  const id = useId();
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [recommendedSize, setRecommendedSize] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (!supportsSizeRecommendation(sizes, category)) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setRecommendedSize(null);

    if (!height.trim() || !weight.trim()) {
      setError("أدخل الطول بالسنتيمتر والوزن بالكيلوجرام.");
      return;
    }

    const recommendation = recommendSize({
      sizes: sizes ?? [],
      height: Number(height),
      weight: Number(weight),
    });

    if (!recommendation) {
      setError("تحقق من القياسات المدخلة وحاول مرة أخرى.");
      return;
    }

    setRecommendedSize(recommendation);
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="mt-10 rounded-2xl border border-gold/30 bg-white p-5 shadow-card"
    >
      <h2 id={`${id}-title`} className="text-lg font-black">
        📏 مساعد اختيار المقاس
      </h2>
      <p className="mt-2 text-xs leading-6 text-ink/60">
        إذا كنت لا تعرف مقاسك، أدخل طولك بالسنتيمتر ووزنك بالكيلوجرام وسنقترح
        لك المقاس المناسب.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label htmlFor={`${id}-height`} className="text-xs font-bold text-ink/70">
          الطول (سم)
          <input
            id={`${id}-height`}
            className="input mt-2"
            type="number"
            inputMode="decimal"
            min="120"
            max="220"
            step="0.1"
            required
            value={height}
            onChange={(event) => {
              setHeight(event.target.value);
              setRecommendedSize(null);
              setError("");
            }}
          />
        </label>

        <label htmlFor={`${id}-weight`} className="text-xs font-bold text-ink/70">
          الوزن (كغ)
          <input
            id={`${id}-weight`}
            className="input mt-2"
            type="number"
            inputMode="decimal"
            min="30"
            max="200"
            step="0.1"
            required
            value={weight}
            onChange={(event) => {
              setWeight(event.target.value);
              setRecommendedSize(null);
              setError("");
            }}
          />
        </label>

        <button type="submit" className="btn-primary sm:col-span-2">
          اقترح لي المقاس
        </button>
      </form>

      <div aria-live="polite">
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">
            {error}
          </p>
        )}

        {recommendedSize && (
          <div className="mt-4 rounded-xl bg-gold/10 p-4 text-sm text-ink">
            المقاس المقترح:{" "}
            <strong className="text-xl text-gold-dark">{recommendedSize}</strong>
            <p className="mt-1 text-xs text-ink/55">
              يمكنك اختيار هذا المقاس من أزرار المقاس أعلاه.
            </p>
          </div>
        )}
      </div>

      <p className="mt-4 text-[10px] leading-5 text-ink/45">
        التوصية تقريبية وتعتمد على قياسات شائعة، وقد تختلف حسب القصّة والقماش.
      </p>
    </section>
  );
}
