"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Tahoma, Arial, sans-serif",
          background: "#FBF8F3",
          color: "#171717",
          textAlign: "center",
        }}
      >
        <div style={{ padding: "2rem" }}>
          <div style={{ fontSize: 36, fontWeight: 900, color: "#B8963E" }}>
            الشيخ شعبان
          </div>
          <h1 style={{ fontSize: 22, marginTop: 16 }}>
            حدث خطأ غير متوقع
          </h1>
          <p style={{ fontSize: 14, color: "#57534e", marginTop: 8 }}>
            نعتذر — حاول إعادة تحميل الصفحة.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              padding: "12px 28px",
              borderRadius: 999,
              border: "none",
              background: "#171717",
              color: "#FBF8F3",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
