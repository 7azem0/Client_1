import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center md:py-32">
      <div className="select-none text-7xl font-black tracking-tight text-gold md:text-8xl">
        ٤٠٤
      </div>
      <div className="mt-2 text-sm font-black text-ink/40">404</div>
      <h1 className="mt-6 text-2xl font-black md:text-3xl">
        الصفحة التي تبحث عنها غير موجودة
      </h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-ink/60">
        ربما تم نقل الصفحة أو أن الرابط غير صحيح. لا بأس — يمكنك العودة
        للرئيسية أو تصفّح منتجاتنا.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          الصفحة الرئيسية
        </Link>
        <Link href="/products" className="btn-outline">
          تصفّح المنتجات
        </Link>
      </div>
    </div>
  );
}
