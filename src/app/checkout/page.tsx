"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cartKey, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/products";

const governorates = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "القليوبية",
  "الدقهلية",
  "الشرقية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "السويس",
  "الإسماعيلية",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء",
  "الوادي الجديد",
];

const defaultPaymentMethods = [
  { id: "cod", label: "الدفع عند الاستلام", hint: "ادفع نقدًا عند وصول الطلب", enabled: true },
  { id: "vodafone", label: "فودافون كاش", hint: "تحويل عبر المحفظة", enabled: true },
  { id: "instapay", label: "إنستاباي", hint: "تحويل فوري", enabled: true },
  { id: "card", label: "بطاقة بنكية", hint: "فيزا / ماستركارد عبر Paymob", enabled: false },
];

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);

  // Cart comes from localStorage (absent during SSR) — skeleton until mount
  // prevents a server/client hydration mismatch.
  const [mounted, setMounted] = useState(false);
  const [shippingConfig, setShippingConfig] = useState({ freeShippingThreshold: 1500, flatShipping: 75 });
  const [paymentMethods, setPaymentMethods] = useState(defaultPaymentMethods);
  const [cardAvailable, setCardAvailable] = useState(false);
  useEffect(() => setMounted(true), []);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    governorate: "القاهرة",
    address: "",
    notes: "",
    payment: "cod",
  });
  useEffect(() => {
    let active = true;
    fetch("/api/store-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => {
        if (!active || !settings) return;
        if (settings.shipping) setShippingConfig(settings.shipping);
        const cardAvailable = settings.cardAvailable === true;
        setCardAvailable(cardAvailable);
        if (Array.isArray(settings.paymentMethods)) {
          const availableMethods = settings.paymentMethods.filter((method: { id: string; enabled: boolean }) =>
            method.enabled && (method.id !== "card" || cardAvailable)
          );
          setPaymentMethods(settings.paymentMethods);
          setForm((current) => availableMethods.some((method: { id: string }) => method.id === current.payment)
            ? current : { ...current, payment: availableMethods[0]?.id ?? "" });
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = subtotal >= shippingConfig.freeShippingThreshold ? 0 : shippingConfig.flatShipping;
  const total = subtotal + shipping;
  const availablePaymentMethods = paymentMethods.filter((method) =>
    method.enabled && (method.id !== "card" || cardAvailable)
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (availablePaymentMethods.length === 0) {
      setError("لا توجد طريقة دفع متاحة حاليًا. تواصل معنا لإكمال طلبك.");
      return;
    }
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      setError("من فضلك أكمل الاسم ورقم الهاتف والعنوان.");
      return;
    }
    if (!/^01[0-9]{9}$/.test(form.phone.trim())) {
      setError("رقم الهاتف غير صحيح — يجب أن يبدأ بـ 01 ويتكوّن من 11 رقمًا.");
      return;
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      setError("البريد الإلكتروني غير صحيح — اتركه فارغًا إن لم ترغب في إدخاله.");
      return;
    }
    if (items.length === 0) {
      setError("سلتك فارغة.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: form,
          items: items.map((i) => ({
            slug: i.slug,
            name: i.name,
            price: i.price,
            qty: i.qty,
            size: i.size,
            color: i.color,
          })),
          subtotal,
          shipping,
          total,
          currency: "EGP",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "حدث خطأ، حاول مرة أخرى");
      clear();
      if (data.requiresPayment && data.paymentUrl) {
        router.push(data.paymentUrl);
      } else {
        router.push(`/order/${data.orderNumber}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  }

  if (!mounted) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-sand" />
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="h-40 animate-pulse rounded-2xl bg-white shadow-card" />
            <div className="h-56 animate-pulse rounded-2xl bg-white shadow-card" />
          </div>
          <div className="h-72 animate-pulse rounded-2xl bg-white shadow-card" />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-2xl font-black">لا يوجد ما لإتمامه</h1>
        <p className="mt-2 text-sm text-ink/60">سلتك فارغة حاليًا.</p>
        <Link href="/products" className="btn-primary mt-8">
          تصفّح المنتجات
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="mb-8 flex items-center gap-3 text-xs font-bold text-ink/50">
        <Link href="/cart" className="hover:text-gold-dark">
          السلة
        </Link>
        <span>←</span>
        <span className="text-ink/80">البيانات والدفع</span>
        <span>←</span>
        <span>التأكيد</span>
      </div>

      <h1 className="section-title mb-8">إتمام الشراء</h1>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Contact */}
          <section className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs text-ink">
                1
              </span>
              بيانات التواصل
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">
                  الاسم بالكامل *
                </label>
                <input
                  id="name"
                  className="input"
                  placeholder="مثال: أحمد محمد"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="phone">
                  رقم الهاتف *
                </label>
                <input
                  id="phone"
                  className="input"
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="email">
                  البريد الإلكتروني (اختياري — لاستلام إشعارات الطلب)
                </label>
                <input
                  id="email"
                  type="email"
                  className="input"
                  placeholder="example@mail.com"
                  dir="ltr"
                  inputMode="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
          </section>

          {/* Address */}
          <section className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs text-ink">
                2
              </span>
              عنوان التوصيل
            </h2>
            <div className="grid gap-4">
              <div>
                <label className="label" htmlFor="governorate">
                  المحافظة *
                </label>
                <select
                  id="governorate"
                  className="input"
                  value={form.governorate}
                  onChange={(e) =>
                    setForm({ ...form, governorate: e.target.value })
                  }
                >
                  {governorates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="address">
                  العنوان بالتفصيل *
                </label>
                <input
                  id="address"
                  className="input"
                  placeholder="الشارع، رقم المبنى، الدور، علامة مميزة"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="notes">
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  id="notes"
                  className="input min-h-24"
                  placeholder="مثال: الاتصال قبل الوصول بعشرين دقيقة"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 flex items-center gap-2 text-base font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs text-ink">
                3
              </span>
              طريقة الدفع
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {availablePaymentMethods.map((m) => (
                <label
                  key={m.id}
                  className={`cursor-pointer rounded-xl border-2 p-4 transition ${
                    form.payment === m.id
                      ? "border-gold bg-gold/5"
                      : "border-stone-200 hover:border-gold/50"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={m.id}
                    checked={form.payment === m.id}
                    onChange={(e) =>
                      setForm({ ...form, payment: e.target.value })
                    }
                    className="sr-only"
                  />
                  <div className="text-sm font-black">{m.label}</div>
                  <div className="mt-1 text-[11px] text-ink/55">{m.hint}</div>
                </label>
              ))}
            </div>
            {availablePaymentMethods.length === 0 && (
              <p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-bold leading-5 text-amber-800">
                لا توجد طريقة دفع متاحة حاليًا. تواصل معنا لإكمال طلبك.
              </p>
            )}
            {form.payment === "cod" && (
              <p className="mt-4 rounded-xl bg-sand/70 p-3 text-[11px] font-bold leading-5 text-gold-dark">
                سنتواصل معك لتأكيد الطلب قبل الشحن — هذا يضمن وصول طلبك فقط
                عندما تكون مستعدًا.
              </p>
            )}
          </section>
        </div>

        {/* Summary */}
        <div className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow-card lg:sticky lg:top-28">
          <h2 className="text-base font-black">ملخص الطلب</h2>

          <ul className="max-h-56 space-y-3 overflow-auto">
            {items.map((i) => (
              <li key={cartKey(i)} className="flex items-center gap-3 text-xs">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">
                  {i.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={i.image}
                      alt={i.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      ✨
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="line-clamp-1 font-bold">{i.name}</div>
                  <div className="text-ink/50">
                    {i.size ? `مقاس ${i.size} • ` : ""}
                    {i.qty} × {formatPrice(i.price)}
                  </div>
                </div>
                <div className="font-black">
                  {formatPrice(i.price * i.qty)}
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-stone-200 pt-4 text-sm">
            <div className="flex justify-between text-ink/70">
              <span>المجموع الفرعي</span>
              <span className="font-bold">{formatPrice(subtotal)} ج.م</span>
            </div>
            <div className="flex justify-between text-ink/70">
              <span>الشحن</span>
              <span className="font-bold">
                {shipping === 0 ? "مجاني ✓" : `${shipping} ج.م`}
              </span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-black">
              <span>الإجمالي</span>
              <span>{formatPrice(total)} ج.م</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || availablePaymentMethods.length === 0}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? "جارٍ تأكيد الطلب..." : "تأكيد الطلب"}
          </button>

          <p className="text-center text-[11px] leading-5 text-ink/45">
            بتأكيدك للطلب فأنت توافق على{" "}
            <Link href="/shipping" className="underline hover:text-gold-dark">
              الشحن
            </Link>{" "}
            و
            <Link href="/returns" className="underline hover:text-gold-dark">
              سياسة الإرجاع
            </Link>{" "}
            و
            <Link href="/privacy" className="underline hover:text-gold-dark">
              الخصوصية
            </Link>
            .
          </p>
        </div>
      </form>
    </div>
  );
}
