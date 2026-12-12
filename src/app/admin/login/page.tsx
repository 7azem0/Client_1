import Link from "next/link";
import AdminLoginForm from "@/components/admin/LoginForm";

export const metadata = {
  title: "تسجيل دخول المدير",
  robots: { index: false },
};

export default function AdminLoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-20">
      <div className="mb-8 text-center">
        <Link href="/" className="text-3xl font-black">
          الشيخ شعبان
        </Link>
        <div className="mt-2 text-sm font-bold text-ink/60">
          لوحة تحكم المتجر
        </div>
      </div>
      <div className="card p-6">
        <AdminLoginForm />
      </div>
    </div>
  );
}
