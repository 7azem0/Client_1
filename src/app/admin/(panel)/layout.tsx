import { cookies } from "next/headers";
import { validSession } from "@/lib/db";
import AdminRestore from "@/components/admin/AdminRestore";
import AdminNav from "@/components/admin/AdminNav";

export const metadata = {
  title: "لوحة التحكم",
  robots: { index: false },
};

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = await cookies();
  const token = store.get("noor_admin")?.value;
  const authed = await validSession(token);

  // No verified session -> render the restore/login gate INSTEAD of the
  // children, so admin data never appears in unauthenticated responses.
  if (!authed) {
    return <AdminRestore />;
  }

  return (
    <div className="min-h-screen bg-stone-100/70">
      <div className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 md:px-6">
          <div className="mb-4 flex items-baseline gap-2">
            <span className="text-xl font-black">الشيخ شعبان</span>
            <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-black text-cream">
              لوحة التحكم
            </span>
          </div>
          <AdminNav />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">{children}</div>
    </div>
  );
}
