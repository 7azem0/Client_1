
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth/authorization";
import { formatPrice } from "@/lib/products";
import LogoutButton from "@/components/auth/LogoutButton";

const ORDER_STATUS_AR: Record<string, string> = {
  NEW: "طلب جديد",
  PENDING_PAYMENT: "في انتظار الدفع",
  PENDING_CONFIRMATION: "في انتظار التأكيد",
  PAID: "مدفوع",
  PROCESSING: "جارٍ تجهيز الطلب",
  PACKED: "تم تجهيز الطلب",
  SHIPPED: "تم شحن الطلب",
  DELIVERED: "تم التوصيل",
  CANCELLED: "تم إلغاء الطلب",
  REFUNDED: "مسترد",
};

const PAYMENT_STATUS_AR: Record<string, string> = {
  PENDING: "في انتظار الدفع",
  PAID: "تم الدفع",
  FAILED: "فشل الدفع",
  PARTIALLY_REFUNDED: "تم استرداد جزء من المبلغ",
  REFUNDED: "تم استرداد المبلغ",
};

const PAYMENT_METHOD_AR: Record<string, string> = {
  CASH_ON_DELIVERY: "الدفع عند الاستلام",
  PAYMOB: "Paymob",
  FAWRY: "فوري",
  MANUAL: "دفع يدوي",
  VODAFONE_CASH: "فودافون كاش",
  INSTAPAY: "إنستاباي",
  CARD: "بطاقة بنكية",
};

export const metadata = {
  title: "حسابي | الشيخ شعبان",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AccountPage() {
  const user = await requireAuthenticatedUser();

  const orders = await prisma.order.findMany({
    where: {
      userId: user.id,
    },
    include: {
      items: {
        orderBy: {
          id: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
      {/* Page heading */}
      <div className="mb-8">
        <span className="section-kicker">
          {user.role === "ADMIN" ? "حساب المدير" : "حساب عميل"}
        </span>

        <h1 className="section-title mt-2">
          أهلاً، {user.fullName}
        </h1>

        <p className="mt-2 text-sm leading-7 text-ink/60">
          يمكنك إدارة بيانات حسابك ومتابعة طلباتك من هنا.
        </p>
      </div>

      {/* Profile */}
      <section className="card mb-8 p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black">البيانات الشخصية</h2>
          {user.role === "ADMIN" ? "حساب المدير" : "حساب عميل"}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="label">الاسم بالكامل</p>
            <p className="font-bold">{user.fullName}</p>
          </div>

          <div>
            <p className="label">البريد الإلكتروني</p>
            <p dir="ltr" className="text-right font-bold">
              {user.email ?? "غير مسجل"}
            </p>
          </div>

          <div>
            <p className="label">رقم الهاتف</p>
            <p dir="ltr" className="text-right font-bold">
              {user.phone ?? "غير مسجل"}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-stone-100 pt-5">
          <LogoutButton />
        </div>
      </section>

      {/* Order history */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black">طلباتي</h2>
            <p className="mt-1 text-sm text-ink/55">
              سجل طلباتك السابقة والحالية.
            </p>
          </div>

          <span className="rounded-full bg-sand px-4 py-2 text-sm font-bold">
            {orders.length} طلب
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="card px-6 py-12 text-center">
            <div className="text-4xl" aria-hidden="true">
              🛍️
            </div>

            <h3 className="mt-4 text-xl font-black">
              لا توجد طلبات حتى الآن
            </h3>

            <p className="mt-2 text-sm leading-7 text-ink/60">
              عندما تقوم بإجراء طلب، ستتمكن من متابعة تفاصيله وحالته هنا.
            </p>

            <Link href="/products" className="btn-primary mt-6 inline-flex">
              تصفح المنتجات
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <article key={order.id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 p-5">
                  <div>
                    <p className="text-xs text-ink/50">رقم الطلب</p>
                    <p
                      dir="ltr"
                      className="mt-1 font-black tracking-wide text-gold-dark"
                    >
                      {order.orderNumber}
                    </p>
                    <p className="mt-2 text-xs text-ink/50">
                      {new Date(order.createdAt).toLocaleDateString("ar-EG", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="text-left">
                    <span className="inline-block rounded-full bg-sand px-3 py-1.5 text-xs font-black">
                      {ORDER_STATUS_AR[order.status] ?? order.status}
                    </span>
                    <p className="mt-2 text-xs text-ink/55">
                      {PAYMENT_STATUS_AR[order.paymentStatus] ??
                        order.paymentStatus}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 p-5">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-bold">{item.productName}</p>
                        <p className="mt-1 text-xs text-ink/50">
                          {item.size && `المقاس: ${item.size}`}
                          {item.size && item.color && " • "}
                          {item.color && `اللون: ${item.color}`}
                          {(item.size || item.color) && " • "}
                          الكمية: {item.quantity}
                        </p>
                      </div>

                      <p className="font-bold">
                        {formatPrice(Number(item.lineTotal))} ج.م
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 bg-stone-50/70 p-5">
                  <div>
                    <p className="text-xs text-ink/50">
                      {PAYMENT_METHOD_AR[order.paymentMethod] ??
                        order.paymentMethod}
                    </p>
                    <p className="mt-1 text-lg font-black">
                      {formatPrice(Number(order.total))} ج.م
                    </p>
                  </div>

                  <Link
                    href={`/order/${encodeURIComponent(order.orderNumber)}`}
                    className="btn-outline text-sm"
                  >
                    تفاصيل الطلب
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Continue shopping */}
      <div className="mt-10 text-center">
        <Link href="/products" className="text-sm font-bold text-gold-dark hover:underline">
          ← متابعة التسوق
        </Link>
      </div>
    </main>
  );
}
