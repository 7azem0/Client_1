
import AuthForm from "@/components/auth/AuthForm";

export const metadata = {
  title: "إنشاء حساب | الشيخ شعبان",
  description: "أنشئ حساباً جديداً في متجر الشيخ شعبان.",
};

export default function RegisterPage() {
  return (
    <div className="flex flex-1 items-center justify-center bg-cream px-4 py-12 md:py-16">
      <AuthForm mode="register" />
    </div>
  );
}
