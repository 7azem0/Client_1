import Link from "next/link";
import {
  getNotifications,
  getOrders,
  STATUS_AR,
  type OrderStatus,
} from "@/lib/db";
import { getCatalogProducts } from "@/lib/catalog";
import { formatPrice } from "@/lib/products";
import { requireAdmin } from "@/lib/auth/authorization";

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

export default async function AdminDashboard() {
  await requireAdmin();

  const [orders, products, notifications] = await Promise.all([
    getOrders(),
    getCatalogProducts(),
    getNotifications(),
  ]);

  const activeOrders = orders.filter(
    (o) => o.status !== "CANCELLED" && o.status !== "REFUNDED"
  );
  const revenue = activeOrders
    .filter((o) => o.status !== "PENDING_PAYMENT")
    .reduce((s, o) => s + o.total, 0);
  const pending = orders.filter((o) =>
    ["PENDING_PAYMENT", "PENDING_CONFIRMATION", "PAID", "PROCESSING", "PACKED"].includes(
      o.status
    )
  ).length;
  const lowStock = products.filter((p) => p.stock <= 10);
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter((o) => o.createdAt.startsWith(today));

  const kpis = [
    { label: "طلبات اليوم", value: String(todayOrders.length), sub: `${orders.length} إجمالًا` },
    { label: "الإيرادات", value: `${formatPrice(revenue)} ج.م`, sub: "بدون الملغاة/المستردة" },
    { label: "قيد المعالجة", value: String(pending), sub: "تحتاج إجراء" },
    { label: "مخزون منخفض", value: String(lowStock.length), sub: "≤ 10 قطع" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black">نظرة عامة</h1>
        <p className="mt-1 text-sm text-ink/55">
          {new Date().toLocaleDateString("ar-EG", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white p-5 shadow-card">
            <div className="text-xs font-bold text-ink/50">{k.label}</div>
            <div className="mt-2 text-2xl font-black text-ink">{k.value}</div>
            <div className="mt-1 text-[11px] text-gold-dark">{k.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-black">أحدث الطلبات</h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-gold-dark hover:underline"
            >
              عرض الكل ←
            </Link>
          </div>
          <div className="overflow-hidden rounded-2xl bg-white shadow-card">
            <table className="w-full text-right text-xs">
              <thead className="bg-sand/60 text-[11px] font-black text-ink/60">
                <tr>
                  <th className="px-4 py-3">رقم الطلب</th>
                  <th className="px-4 py-3">العميل</th>
                  <th className="px-4 py-3">الإجمالي</th>
                  <th className="px-4 py-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.orderNumber} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${o.orderNumber}`}
                        className="font-black text-gold-dark hover:underline"
                        dir="ltr"
                      >
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-bold">{o.customer.name}</td>
                    <td className="px-4 py-3 font-bold">{formatPrice(o.total)} ج.م</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-black ${
                          statusStyles[o.status]
                        }`}
                      >
                        {STATUS_AR[o.status]}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-ink/40">
                      لا توجد طلبات بعد
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-black">مخزون منخفض</h2>
              <Link
                href="/admin/products"
                className="text-xs font-bold text-gold-dark hover:underline"
              >
                المنتجات ←
              </Link>
            </div>
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-card">
              {lowStock.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-bold">{p.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      p.stock === 0
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.stock}
                  </span>
                </div>
              ))}
              {lowStock.length === 0 && (
                <div className="text-xs text-ink/45">كل المخزون بخير ✓</div>
              )}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-black">آخر الإشعارات</h2>
              <Link
                href="/admin/notifications"
                className="text-xs font-bold text-gold-dark hover:underline"
              >
                الكل ←
              </Link>
            </div>
            <div className="space-y-2 rounded-2xl bg-white p-4 shadow-card">
              {notifications.slice(0, 4).map((n) => (
                <div key={n.id} className="text-[11px] leading-5">
                  <span className="font-black text-gold-dark">
                    {n.channel === "EMAIL" ? "✉️" : "💬"} {n.subject}
                  </span>
                  <div className="text-ink/50" dir="ltr">
                    {n.to}
                  </div>
                </div>
              ))}
              {notifications.length === 0 && (
                <div className="text-xs text-ink/45">لا إشعارات بعد</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
