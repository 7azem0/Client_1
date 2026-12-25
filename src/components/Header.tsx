
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";

const nav = [
  { href: "/", label: "الرئيسية" },
  { href: "/products?category=thobes", label: "الثياب" },
  { href: "/products?category=abayas", label: "العبايات" },
  { href: "/products?category=shoes", label: "الأحذية" },
  { href: "/products?category=accessories", label: "الإكسسوارات" },
  { href: "/products?category=gifts", label: "الهدايا" },
  { href: "/products", label: "كل المنتجات" },
];

type HeaderUser = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
};

export default function Header() {
  const items = useCart((s) => s.items);
  const pathname = usePathname();

  // Cart data is persisted in localStorage, so wait until mounting
  // before displaying the cart count to avoid hydration mismatches.
  const [mounted, setMounted] = useState(false);
  const [search, setSearch] = useState("");

  // Customer authentication state.
  const [accountUser, setAccountUser] = useState<HeaderUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSearch(window.location.search);

    const controller = new AbortController();

    async function checkCustomerSession() {
      setAuthChecked(false);

      try {
        const response = await fetch("/api/auth/me", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          setAccountUser(null);
          return;
        }

        const data: { user?: HeaderUser } = await response.json();
        setAccountUser(data.user ?? null);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setAccountUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setAuthChecked(true);
        }
      }
    }

    void checkCustomerSession();

    return () => controller.abort();
  }, [pathname]);

  const count = mounted
    ? items.reduce((n, i) => n + i.qty, 0)
    : 0;

  function isActive(href: string): boolean {
    const qIndex = href.indexOf("?");

    if (qIndex === -1) {
      return pathname === href;
    }

    if (!mounted || pathname !== href.slice(0, qIndex)) {
      return false;
    }

    return search === href.slice(qIndex);
  }

  const linkClass = (active: boolean) =>
    [
      "rounded-full px-3 py-2 text-sm font-bold transition",
      active
        ? "bg-white text-ink shadow-sm ring-1 ring-stone-200"
        : "text-ink/75 hover:bg-white hover:text-ink",
    ].join(" ");

  const mobileLinkClass = (active: boolean) =>
    [
      "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition",
      active
        ? "bg-ink text-cream"
        : "text-ink/75 hover:bg-white",
    ].join(" ");

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-cream/90 backdrop-blur">
      {/* Row 1: brand (right, RTL start) + desktop navigation */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:h-20 md:px-6">
        {/* Store logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="الشيخ شعبان — رياض الصالحين"
            className="h-10 w-10 rounded-full object-cover ring-1 ring-gold/40 md:h-11 md:w-11"
          />

          <span className="flex flex-col leading-tight">
            <span className="whitespace-nowrap text-lg font-black tracking-tight md:text-xl">
              الشيخ شعبان
            </span>

            <span className="hidden whitespace-nowrap text-[10px] font-bold text-gold-dark sm:block">
              رياض الصالحين • منذ 1995
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={linkClass(isActive(n.href))}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Row 2: action buttons — always their own level, at every resolution */}
      <div className="border-t border-stone-200/70">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 md:gap-3 md:px-6 md:py-2.5">
          {/* RTL start (right): shipping info + search */}
          <span className="hidden shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-gold-dark ring-1 ring-gold/30 sm:inline">
            شحن لكل المحافظات
          </span>

          {/* Desktop search */}
          <form
            action="/search"
            method="get"
            className="relative hidden md:block"
          >
            <input
              type="search"
              name="q"
              maxLength={100}
              placeholder="ابحث…"
              aria-label="ابحث في المتجر"
              className="h-10 w-36 rounded-full border border-stone-200 bg-white ps-4 pe-9 text-xs font-bold text-ink placeholder:text-ink/40 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20 lg:w-52"
            />

            <button
              type="submit"
              aria-label="بحث"
              className="absolute inset-y-0 end-0 flex w-9 items-center justify-center text-ink/45 transition hover:text-gold-dark"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </button>
          </form>

          {/* Mobile search */}
          <Link
            href="/search"
            aria-label="بحث"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-stone-200 transition hover:ring-gold md:hidden"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>

          {/* Push the remaining buttons to the RTL end (left corner) */}
          <div className="flex-1" aria-hidden="true" />

          {/* Customer account */}
          {authChecked ? (
            <Link
              href={accountUser ? "/account" : "/login"}
              aria-label={accountUser ? "حسابي" : "تسجيل الدخول"}
              title={accountUser ? accountUser.fullName : "تسجيل الدخول"}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white text-ink transition hover:border-gold hover:text-gold-dark md:w-auto md:px-3"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21a7 7 0 0 1 14 0" />
              </svg>

              <span className="hidden text-xs font-bold md:inline">
                {accountUser ? "حسابي" : "دخول"}
              </span>
            </Link>
          ) : (
            <div
              aria-hidden="true"
              className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-stone-100"
            />
          )}

          {/* Administrator controls — always visible for admins, every resolution */}
          {authChecked && accountUser?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex shrink-0 whitespace-nowrap rounded-full bg-ink px-4 py-2.5 text-xs font-black text-cream transition hover:bg-gold hover:text-ink"
            >
              إدارة المتجر
            </Link>
          )}

          {/* Shopping cart */}
          <Link
            href="/cart"
            className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-cream transition hover:bg-gold hover:text-ink"
            aria-label="سلة التسوق"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 6h15l-1.5 9h-12z" />
              <path d="M6 6 5 3H2" />
              <circle cx="9" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>

            {count > 0 && (
              <span className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-black text-ink ring-2 ring-cream">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile navigation */}
      <nav className="flex gap-1 overflow-x-auto border-t border-stone-200/70 px-4 py-2 lg:hidden">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={mobileLinkClass(isActive(n.href))}
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
