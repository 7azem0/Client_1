
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AuthMode = "login" | "register";

type AuthFormProps = {
  mode: AuthMode;
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (isRegister && password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isRegister
              ? { fullName, email, phone, password }
              : { identifier, password }
          ),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "حدث خطأ. يرجى المحاولة مرة أخرى.");
        return;
      }

      const role = data.user?.role;

      router.replace(role === "ADMIN" ? "/" : "/account");
      router.refresh();
      
    } catch {
      setError("تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md">
      <div className="card overflow-hidden border border-stone-100">
        <div className="pattern-bg border-b border-gold/20 bg-cream px-6 py-8 text-center">
          <p className="section-kicker">الشيخ شعبان • رياض الصالحين</p>

          <h1 className="text-2xl font-black text-ink">
            {isRegister ? "إنشاء حساب جديد" : "مرحباً بعودتك"}
          </h1>

          <p className="mt-2 text-sm text-ink/60">
            {isRegister
              ? "أنشئ حسابك لمتابعة طلباتك والاستمتاع بتجربة تسوق أسهل."
              : "سجّل الدخول للوصول إلى حسابك ومتابعة طلباتك."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 md:p-8">
          {isRegister ? (
            <>
              <div>
                <label htmlFor="fullName" className="label">
                  الاسم بالكامل
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="اكتب اسمك بالكامل"
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="email" className="label">
                  البريد الإلكتروني
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="input"
                  dir="ltr"
                />
              </div>

              <div>
                <label htmlFor="phone" className="label">
                  رقم الهاتف
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="input"
                  dir="ltr"
                />
                <p className="mt-1.5 text-xs text-ink/50">
                  أدخل رقم هاتف مصري صالح.
                </p>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="identifier" className="label">
                البريد الإلكتروني أو رقم الهاتف
              </label>
              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                maxLength={254}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="البريد الإلكتروني أو 01xxxxxxxxx"
                className="input"
                dir="auto"
              />
            </div>
          )}

          <div>
            <label htmlFor="password" className="label">
              كلمة المرور
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              minLength={isRegister ? 12 : undefined}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="input"
              dir="ltr"
            />
            {isRegister && (
              <p className="mt-1.5 text-xs text-ink/50">
                يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل.
              </p>
            )}
          </div>

          {isRegister && (
            <div>
              <label htmlFor="confirmPassword" className="label">
                تأكيد كلمة المرور
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="أعد كتابة كلمة المرور"
                className="input"
                dir="ltr"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "يرجى الانتظار..."
              : isRegister
                ? "إنشاء الحساب"
                : "تسجيل الدخول"}
          </button>

          <div className="border-t border-stone-100 pt-5 text-center text-sm text-ink/65">
            {isRegister ? (
              <>
                لديك حساب بالفعل؟{" "}
                <Link
                  href="/login"
                  className="font-black text-gold-dark hover:underline"
                >
                  سجّل الدخول
                </Link>
              </>
            ) : (
              <>
                ليس لديك حساب؟{" "}
                <Link
                  href="/register"
                  className="font-black text-gold-dark hover:underline"
                >
                  أنشئ حساباً جديداً
                </Link>
              </>
            )}
          </div>
        </form>
      </div>

      <p className="mt-5 text-center text-xs leading-6 text-ink/45">
        بيانات حسابك مخصصة لإدارة تجربتك وطلباتك في المتجر.
      </p>
    </section>
  );
}
