import { getNotifications } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/authorization";
import NotificationActions from "@/components/admin/NotificationActions";
import type { Notification } from "@/lib/orderState";

function StatusBadge({ n }: { n: Notification }) {
  const map: Record<Notification["status"], { label: string; cls: string }> = {
    SENT: {
      label:
        n.channel === "WHATSAPP" ? "تم الإرسال (يدوي)" : "تم الإرسال ✓",
      cls: "bg-green-100 text-green-700",
    },
    SIMULATED: {
      label: n.channel === "WHATSAPP" ? "جاهز للإرسال" : "وضع تجريبي",
      cls: "bg-amber-100 text-amber-700",
    },
    FAILED: { label: "فشل الإرسال", cls: "bg-red-100 text-red-700" },
    SKIPPED: { label: "بدون بريد", cls: "bg-stone-100 text-stone-500" },
  };
  const { label, cls } = map[n.status] ?? map.SIMULATED;
  return (
    <span
      className={`rounded-full px-3 py-1 text-[10px] font-black ${cls}`}
    >
      {label}
    </span>
  );
}

export default async function AdminNotificationsPage() {
  await requireAdmin();
  const notifications = await getNotifications();

  const counts = notifications.reduce(
    (acc, n) => {
      acc[n.status] = (acc[n.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">الإشعارات</h1>
        <p className="mt-1 text-sm text-ink/55">
          {notifications.length} إشعار (بريد + واتساب) — يُولَّد تلقائيًا مع كل
          تغيير حالة للطلب.
          {counts.SENT ? ` ${counts.SENT} تم إرسالها فعليًا.` : ""}
          {!counts.SENT && " البريد يُرسل تلقائيًا عند إعداد SMTP في .env.local."}
        </p>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div key={n.id} className="rounded-2xl bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-black">
                {n.channel === "EMAIL" ? "✉️ بريد إلكتروني" : "💬 واتساب"} —{" "}
                {n.subject}
              </div>
              <StatusBadge n={n} />
            </div>
            <p className="mt-2 text-sm leading-7 text-ink/70">{n.body}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-4 text-[11px] text-ink/45">
                <span dir="ltr">
                  إلى: {n.to || "—"}
                </span>
                <span>
                  الطلب: <span dir="ltr">{n.orderNumber}</span>
                </span>
                <span>{new Date(n.createdAt).toLocaleString("ar-EG")}</span>
              </div>
              <NotificationActions notification={n} />
            </div>
          </div>
        ))}

        {notifications.length === 0 && (
          <div className="rounded-2xl bg-white p-12 text-center text-sm text-ink/50 shadow-card">
            لا إشعارات بعد — أنشئ طلبًا من المتجر ثم حرّك حالته من قسم الطلبات
            لتوليد الإشعارات.
          </div>
        )}
      </div>
    </div>
  );
}
