
import AuthForm from "@/components/auth/AuthForm";

export const metadata = {
  title: "تسجيل الدخول | الشيخ شعبان",
  description: "سجّل الدخول إلى حسابك في متجر الشيخ شعبان.",
};

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center bg-cream px-4 py-12 md:py-16">
      <AuthForm mode="login" />
    </div>
  );
}
