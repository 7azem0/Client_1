"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center md:py-32">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-3xl">
        ⚠️
      </div>
      <h1 className="mt-6 text-2xl font-black md:text-3xl">
        حدث خطأ غير متوقع
      </h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-ink/60">
        نعتذر عن هذا الإزعاج — حاول مرة أخرى، وإن استمرت المشكلة فتواصل معنا
        عبر واتساب.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-8">
        إعادة المحاولة
      </button>
    </div>
  );
}
