"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print rounded-full border-2 border-stone-300 px-5 py-2 text-xs font-black text-ink/70 transition hover:border-ink hover:text-ink active:scale-95"
    >
      🖨️ طباعة الفاتورة
    </button>
  );
}
