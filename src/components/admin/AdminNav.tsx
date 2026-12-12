"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AdminLogoutButton from "./AdminLogoutButton";

const links = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/orders", label: "الطلبات" },
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/notifications", label: "الإشعارات" },
];

export default function AdminNav() {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav className="flex flex-wrap gap-1.5">
        {links.map((l) => {
          const active =
            l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 text-xs font-black transition ${
                active
                  ? "bg-gold text-ink"
                  : "bg-white text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-2">
        <Link
          href="/"
          className="rounded-full bg-white px-4 py-2 text-xs font-black text-ink/70 ring-1 ring-stone-200 hover:ring-gold"
        >
          عرض المتجر ↗
        </Link>
        <AdminLogoutButton />
      </div>
    </div>
  );
}
