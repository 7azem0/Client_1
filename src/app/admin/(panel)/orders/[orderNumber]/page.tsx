import Link from "next/link";
import { notFound } from "next/navigation";
import {
  allowedActions,
  getOrder,
  getNotifications,
  STATUS_AR,
  type OrderStatus,
} from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { requireAdmin } from "@/lib/auth/authorization";
import OrderActions from "@/components/admin/OrderActions";
import PrintButton from "@/components/admin/PrintButton";
import ManualPaymentActions from "@/components/admin/ManualPaymentActions";
import { getPaymentAttempts } from "@/lib/payments";

const statusStyles: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PENDING_CONFIRMATION: "bg-blue-100 text-blue-800",
  PAID: "bg-emerald-100 text-emerald-800",
  PROCESSING: "bg-indigo-100 text-indigo-800",
  PACKED: "bg-violet-100 text-violet-800",
  SHIPPED: "bg-cyan-100 text-cyan-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-stone-200 text-stone-600",
  REFUNDED: "bg-red-100 text-red-700",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  await requireAdmin();
  const order = await getOrder(orderNumber);
  if (!order) notFound();

  const [notifications, paymentAttempts] = await Promise.all([
    getNotifications(),
    getPaymentAttempts(order.orderNumber),
  ]);
  const orderNotifications = notifications.filter(
    (n) => n.orderNumber === order.orderNumber
  );
  const actions = allowedActions(order.status).filter(
    (action) => action !== "pay" || order.customer.payment === "cod"
  );
  const pendingManualPayment = paymentAttempts.find(
    (payment) => payment.provider === "MANUAL" && payment.status === "PENDING"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-gold-dark hover:underline"
          >
            ← عودة للطلبات
          </Link>
          <h1 className="mt-1 text-2xl font-black" dir="ltr">
            {order.orderNumber}
          </h1>
          <div className="mt-1 text-xs text-ink/55">
            {new Date(order.createdAt).toLocaleString("ar-EG")}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PrintButton />
          <span
            className={`rounded-full px-4 py-2 text-xs font-black ${
              statusStyles[order.status]
            }`}
          >
            {STATUS_AR[order.status]}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-base font-black">المنتجات</h2>
            <ul className="divide-y divide-stone-100">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <div className="font-bold">{i.name}</div>
                    <div className="text-[11px] text-ink/50">
                      {i.size && `مقاس ${i.size}`}
                      {i.size && i.color && " • "}
                      {i.color && `لون ${i.color}`} • {i.qty} ×{" "}
                      {formatPrice(i.price)} ج.م
                    </div>
                  </div>
                  <div className="font-black">
                    {formatPrice(i.price * i.qty)} ج.م
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1.5 border-t border-stone-200 pt-4 text-sm">
              <div className="flex justify-between text-ink/60">
                <span>المجموع الفرعي</span>
                <span className="font-bold">{formatPrice(order.subtotal)} ج.م</span>
              </div>
              <div className="flex justify-between text-ink/60">
                <span>الشحن</span>
                <span className="font-bold">
                  {order.shipping === 0 ? "مجاني" : `${order.shipping} ج.م`}
                </span>
              </div>
              <div className="flex justify-between text-base font-black">
                <span>الإجمالي</span>
                <span>{formatPrice(order.total)} ج.م</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-base font-black">سجل الحالة</h2>
            <ol className="space-y-4">
              {[...order.timeline].reverse().map((t, idx) => (
                <li key={idx} className="flex gap-3 text-sm">
                  <div className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-gold" />
                  <div>
                    <div className="font-black">{STATUS_AR[t.status]}</div>
                    <div className="text-[11px] text-ink/50">
                      {new Date(t.at).toLocaleString("ar-EG")} • بواسطة {t.by}
                    </div>
                    {t.note && (
                      <div className="mt-0.5 text-[11px] text-ink/60">{t.note}</div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="space-y-6">
          {pendingManualPayment && (
            <ManualPaymentActions
              orderNumber={order.orderNumber}
              payment={pendingManualPayment}
            />
          )}

          {paymentAttempts.length > 0 && (
            <div className="rounded-2xl bg-white p-6 shadow-card">
              <h2 className="mb-4 text-base font-black">سجل محاولات الدفع</h2>
              <ul className="space-y-3 text-xs">
                {paymentAttempts.map((payment) => (
                  <li key={payment.id} className="rounded-xl bg-stone-50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-black">{payment.provider} — {payment.method}</span>
                      <span className="font-bold">{payment.status}</span>
                    </div>
                    <div className="mt-1 text-ink/50" dir="ltr">
                      {payment.providerReference ?? payment.id} • {formatPrice(payment.amount)} ج.م
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] leading-5 text-ink/45">
                البطاقات لا تُعتمد يدويًا من هذه الشاشة؛ يعتمدها callback موقّع من Paymob فقط.
              </p>
            </div>
          )}

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-base font-black">إجراءات الحالة</h2>
            <OrderActions orderNumber={order.orderNumber} actions={actions} />
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-base font-black">العميل</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-[11px] font-bold text-ink/50">الاسم</dt>
                <dd className="font-bold">{order.customer.name}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold text-ink/50">الهاتف</dt>
                <dd className="font-bold" dir="ltr">
                  {order.customer.phone}
                </dd>
              </div>
              {order.customer.email && (
                <div>
                  <dt className="text-[11px] font-bold text-ink/50">
                    البريد الإلكتروني
                  </dt>
                  <dd className="font-bold" dir="ltr">
                    {order.customer.email}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] font-bold text-ink/50">العنوان</dt>
                <dd className="font-bold leading-6">
                  {order.customer.governorate} — {order.customer.address}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold text-ink/50">طريقة الدفع</dt>
                <dd className="font-bold">{order.customer.payment}</dd>
              </div>
              {order.customer.notes && (
                <div>
                  <dt className="text-[11px] font-bold text-ink/50">ملاحظات</dt>
                  <dd className="leading-6 text-ink/70">{order.customer.notes}</dd>
                </div>
              )}
              {order.paymentRef && (
                <div>
                  <dt className="text-[11px] font-bold text-ink/50">مرجع الدفع</dt>
                  <dd className="font-bold" dir="ltr">
                    {order.paymentRef}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-card">
            <h2 className="mb-4 text-base font-black">
              الإشعارات المرسلة ({orderNotifications.length})
            </h2>
            <ul className="space-y-3">
              {orderNotifications.map((n) => (
                <li key={n.id} className="rounded-xl bg-sand/50 p-3 text-[11px]">
                  <div className="font-black">
                    {n.channel === "EMAIL" ? "✉️ بريد" : "💬 واتساب"} — {n.subject}
                  </div>
                  <div className="mt-1 leading-5 text-ink/60">{n.body}</div>
                  <div className="mt-1 text-ink/40" dir="ltr">
                    {n.to} • {new Date(n.createdAt).toLocaleString("ar-EG")}
                  </div>
                </li>
              ))}
              {notifications.length === 0 && (
                <li className="text-xs text-ink/45">لا إشعارات بعد لهذا الطلب</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
