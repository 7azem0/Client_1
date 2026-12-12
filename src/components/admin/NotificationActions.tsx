"use client";

import { useRouter } from "next/navigation";
import type { Notification } from "@/lib/orderState";

/** Egyptian local number (01…) → international wa.me format (201…). */
function waLink(n: Notification): string {
  const digits = n.to.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `20${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(
    `${n.subject}\n\n${n.body}`
  )}`;
}

function mailtoLink(n: Notification): string {
  return `mailto:${n.to}?subject=${encodeURIComponent(
    n.subject
  )}&body=${encodeURIComponent(n.body)}`;
}

const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export default function NotificationActions({
  notification,
}: {
  notification: Notification;
}) {
  const router = useRouter();

  async function markSent() {
    // Fire-and-forget: the destination app opens regardless.
    try {
      await fetch(`/api/admin/notifications/${notification.id}`, {
        method: "PATCH",
      });
      router.refresh();
    } catch {
      /* non-critical */
    }
  }

  if (notification.channel === "WHATSAPP") {
    return (
      <a
        href={waLink(notification)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={notification.status !== "SENT" ? markSent : undefined}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-[11px] font-black text-white transition hover:opacity-90 active:scale-95"
      >
        💬 إرسال عبر واتساب
      </a>
    );
  }

  // EMAIL — offer manual mail client only when not already dispatched
  if (notification.status !== "SENT" && isEmail(notification.to)) {
    return (
      <a
        href={mailtoLink(notification)}
        onClick={markSent}
        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[11px] font-black text-cream transition hover:bg-gold hover:text-ink active:scale-95"
      >
        ✉️ فتح البريد وإرسال
      </a>
    );
  }

  return null;
}
