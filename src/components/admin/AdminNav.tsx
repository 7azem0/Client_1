"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AdminLogoutButton from "./AdminLogoutButton";

const links = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/orders", label: "الطلبات" },
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/customers", label: "العملاء" },
  { href: "/admin/reviews", label: "التقييمات" },
  { href: "/admin/banners", label: "واجهة المتجر" },
  { href: "/admin/videos", label: "الفيديوهات" },
  { href: "/admin/settings", label: "الشحن والدفع" },
  { href: "/admin/notifications", label: "الإشعارات" },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav className="flex flex-wrap gap-1.5">
        {links.map((link) => {
          const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
          return <Link key={link.href} href={link.href}
            className={`rounded-full px-3.5 py-2 text-xs font-black transition ${
              active ? "bg-gold text-ink" : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
            }`}>{link.label}</Link>;
        })}
      </nav>
      <div className="flex items-center gap-2">
        <Link href="/" className="rounded-full bg-white px-4 py-2 text-xs font-black text-ink/70 ring-1 ring-stone-200 hover:ring-gold">عرض المتجر ↗</Link>
        <AdminLogoutButton />
      </div>
    </div>
  );
}
