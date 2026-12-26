import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder, STATUS_AR } from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { canAccessOrderPage } from "@/lib/order-access";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return { title: `طلبك ${orderNumber}`, robots: { index: false } };
}

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  // Use the same response for unknown and unauthorized order numbers so the
  // page does not disclose whether another customer's order exists.
  if (!(await canAccessOrderPage(orderNumber))) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="card p-6 text-center">
          <h1 className="text-xl font-black">الدخول إلى الطلب غير متاح</h1>
          <p className="mt-3 text-sm leading-7 text-ink/60">
            لطلبات الضيوف، استخدم رابط الطلب من نفس المتصفح أو استعد الوصول
            برقم الهاتف المسجل.
          </p>
          <Link
            href={`/order/${encodeURIComponent(orderNumber)}/access`}
            className="btn-primary mt-6 inline-flex"
          >
            استعادة الوصول
          </Link>
        </div>
      </div>
    );
  }

  const order = await getOrder(orderNumber);
  if (!order) notFound();

  const isSuccess = ["PAID", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"].includes(
    order.status
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="card p-8 text-center">
        <div
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-4xl ${
            isSuccess ? "bg-green-100" : "bg-amber-100"
          }`}
        >
          {isSuccess ? "✓" : "⏳"}
        </div>

        <h1 className="mt-6 text-3xl font-black">
          {isSuccess ? "تم استلام طلبك!" : "طلبك قيد المراجعة"}
        </h1>

        <div
          className="mt-3 inline-block rounded-xl bg-sand px-6 py-3 text-xl font-black tracking-wider text-gold-dark"
          dir="ltr"
        >
          {order.orderNumber}
        </div>

        <div className="mt-4">
          <span className="rounded-full bg-ink px-4 py-1.5 text-xs font-black text-cream">
            {STATUS_AR[order.status]}
          </span>
        </div>

        <p className="mt-5 text-sm leading-7 text-ink/65">
          أهلاً {order.customer.name.split(" ")[0]} — إجمالي طلبك{" "}
          <span className="font-black text-ink">{formatPrice(order.total)} ج.م</span>{" "}
          ({order.items.length} منتج).{" "}
          {order.status === "PENDING_PAYMENT"
            ? "أكمل الدفع لتأكيد الطلب."
            : "سنتواصل معك على رقم هاتفك لتأكيد موعد التوصيل إلى " +
              order.customer.governorate +
              "."}
        </p>

        <ul className="mt-6 space-y-3 text-right">
          {order.items.map((i, idx) => (
            <li
              key={idx}
              className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm"
            >
              <div>
                <div className="font-bold">{i.name}</div>
                <div className="text-[11px] text-ink/50">
                  {i.size && `مقاس ${i.size} • `}
                  {i.qty} × {formatPrice(i.price)} ج.م
                </div>
              </div>
              <div className="font-black">{formatPrice(i.price * i.qty)}</div>
            </li>
          ))}
        </ul>

        {/* Status timeline */}
        <div className="mt-8 text-right">
          <div className="mb-4 text-sm font-black">مسار الطلب</div>
          <ol className="space-y-0 border-r-2 border-stone-200 pr-5">
            {[...order.timeline].reverse().map((t, idx) => (
              <li key={idx} className="relative pb-5 last:pb-0">
                <span
                  className={`absolute -right-[27px] top-1 h-3 w-3 rounded-full ring-2 ring-white ${
                    idx === 0 ? "bg-gold" : "bg-stone-300"
                  }`}
                  aria-hidden
                />
                <div className={`text-xs font-black ${idx === 0 ? "text-gold-dark" : "text-ink/80"}`}>
                  {STATUS_AR[t.status]}
                  {idx === 0 && (
                    <span className="mr-2 text-[10px] font-bold text-ink/40">
                      (الحالة الحالية)
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[11px] leading-5 text-ink/50">
                  {new Date(t.at).toLocaleString("ar-EG")}
                  {t.note ? ` — ${t.note}` : ""}
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 rounded-xl bg-sand/70 p-4 text-[11px] leading-6 text-ink/60">
          💬 سنرسل تحديثات الحالة عبر البريد والواتساب. للأسئلة تواصل معنا عبر
          واتساب مع رقم الطلب.
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order.status === "PENDING_PAYMENT" && (
            <Link href={`/pay/${order.orderNumber}`} className="btn-primary">
              إكمال الدفع
            </Link>
          )}
          <Link href="/products" className="btn-outline">
            متابعة التسوق
          </Link>
          <Link href="/" className="btn-outline">
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
