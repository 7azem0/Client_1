import Link from "next/link";
import { getOrders, STATUS_AR, type OrderStatus } from "@/lib/db";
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

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const all = await getOrders();
  const orders = query
    ? all.filter(
        (o) =>
          o.orderNumber.toLowerCase().includes(query) ||
          o.customer.name.toLowerCase().includes(query) ||
          o.customer.phone.includes(query)
      )
    : all;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">الطلبات</h1>
        <p className="mt-1 text-sm text-ink/55">
          {query
            ? `${orders.length} نتيجة من ${all.length} طلب لـ «${q}»`
            : `${orders.length} طلب إجمالًا`}
        </p>
      </div>

      <form
        method="get"
        action="/admin/orders"
        className="max-w-md no-print"
      >
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          maxLength={100}
          placeholder="بحث برقم الطلب / اسم العميل / الهاتف…"
          className="input"
        />
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full min-w-[720px] text-right text-xs">
          <thead className="bg-sand/60 text-[11px] font-black text-ink/60">
            <tr>
              <th className="px-4 py-3">رقم الطلب</th>
              <th className="px-4 py-3">التاريخ</th>
              <th className="px-4 py-3">العميل</th>
              <th className="px-4 py-3">المحافظة</th>
              <th className="px-4 py-3">الدفع</th>
              <th className="px-4 py-3">الإجمالي</th>
              <th className="px-4 py-3">الحالة</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.map((o) => (
              <tr key={o.orderNumber} className="hover:bg-stone-50">
                <td className="px-4 py-3 font-black" dir="ltr">
                  {o.orderNumber}
                </td>
                <td className="px-4 py-3 text-ink/60">
                  {new Date(o.createdAt).toLocaleString("ar-EG", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 font-bold">{o.customer.name}</td>
                <td className="px-4 py-3 text-ink/70">{o.customer.governorate}</td>
                <td className="px-4 py-3 text-ink/70">{o.customer.payment}</td>
                <td className="px-4 py-3 font-black">{formatPrice(o.total)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-black ${
                      statusStyles[o.status]
                    }`}
                  >
                    {STATUS_AR[o.status]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${o.orderNumber}`}
                    className="font-black text-gold-dark hover:underline"
                  >
                    إدارة ←
                  </Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-ink/40">
                  لا توجد طلبات بعد — جرّب إتمام طلب من المتجر.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
