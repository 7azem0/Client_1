import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/authorization";
import CustomerActions from "@/components/admin/CustomerActions";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdmin();
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: { id: true, fullName: true, email: true, phone: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "desc" }, take: 250,
  });
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-black">العملاء</h1><p className="mt-1 text-sm text-ink/55">{customers.length} حساب عميل — تعطيل الحساب يلغي جلساته الحالية.</p></header>
    <div className="overflow-x-auto rounded-2xl bg-white shadow-card">
      <table className="w-full min-w-[700px] text-right text-xs">
        <thead className="bg-sand/60"><tr><th className="p-3">الاسم</th><th className="p-3">البريد</th><th className="p-3">الهاتف</th><th className="p-3">تاريخ التسجيل</th><th className="p-3">الحالة</th><th /></tr></thead>
        <tbody className="divide-y divide-stone-100">
          {customers.map((customer) => <tr key={customer.id}>
            <td className="p-3 font-bold">{customer.fullName}</td><td className="p-3" dir="ltr">{customer.email ?? "—"}</td>
            <td className="p-3" dir="ltr">{customer.phone ?? "—"}</td>
            <td className="p-3">{customer.createdAt.toLocaleDateString("ar-EG")}</td>
            <td className="p-3">{customer.isActive ? "نشط" : "معطّل"}</td>
            <td className="p-3"><CustomerActions id={customer.id} isActive={customer.isActive} /></td>
          </tr>)}
          {!customers.length && <tr><td colSpan={6} className="p-10 text-center text-ink/45">لا يوجد عملاء بعد.</td></tr>}
        </tbody>
      </table>
    </div>
  </div>;
}
