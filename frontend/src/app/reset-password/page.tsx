"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import DecorativeBackground from "@/components/layout/DecorativeBackground";
import BrandEmblem from "@/components/ui/BrandEmblem";
import { Lock, Mail, Loader2 } from "lucide-react";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { authService } from "@/services/api";
import { getApiErrorMessage } from "@/hooks/useApiError";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmationError, setConfirmationError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setEmail(searchParams.get("email") || "");
    setToken(searchParams.get("token") || "");
  }, [searchParams]);

  const validatePassword = () => {
    if (!password) {
      setPasswordError("كلمة المرور مطلوبة");
      return false;
    }

    if (password.length < 8) {
      setPasswordError("يجب أن تكون كلمة المرور 8 أحرف على الأقل");
      return false;
    }

    setPasswordError("");
    return true;
  };

  const validateConfirmation = () => {
    if (!passwordConfirmation) {
      setConfirmationError("يرجى تأكيد كلمة المرور");
      return false;
    }

    if (password !== passwordConfirmation) {
      setConfirmationError("كلمتا المرور غير متطابقتين");
      return false;
    }

    setConfirmationError("");
    return true;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!email || !token) {
      setError("رابط إعادة التعيين غير صالح. يرجى المحاولة من جديد.");
      return;
    }

    const isPasswordValid = validatePassword();
    const isConfirmationValid = validateConfirmation();

    if (!isPasswordValid || !isConfirmationValid) {
      return;
    }

    setIsLoading(true);

    try {
      await authService.resetPassword({
        email,
        token,
        password,
        password_confirmation: passwordConfirmation,
      });

      // Inline card message is sufficient — no toast duplicate
      setSuccess("تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.");
      setPassword("");
      setPasswordConfirmation("");
    } catch (err: unknown) {
      // getApiErrorMessage() translates "passwords.token" → Arabic automatically
      setError(
        getApiErrorMessage(err, "حدث خطأ أثناء إعادة تعيين كلمة المرور. تأكد من صحة البيانات وحاول لاحقاً.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-slate-50">
        <DecorativeBackground />

        <div className="w-full max-w-md relative z-10">
          <Card variant="glass">
            <CardContent className="p-6 sm:p-8 text-center">
              <h1 className="text-2xl font-bold text-gray-900 mb-3">رابط غير صالح</h1>
              <p className="text-slate-600 text-sm mb-6">
                لم يتم العثور على الرمز أو البريد الإلكتروني اللازم لإعادة التعيين. يرجى طلب رابط جديد.
              </p>
              <div className="flex flex-col gap-3">
                <Link href="/forgot-password">
                  <Button className="w-full">طلب رابط جديد</Button>
                </Link>
                <Link href="/login" className="text-indigo-700 hover:text-indigo-900 font-bold">
                  العودة لتسجيل الدخول
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden bg-slate-50">
      <DecorativeBackground />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8 flex flex-col items-center">
          <BrandEmblem size="lg" className="mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            إعادة تعيين كلمة المرور
          </h1>
          <p className="mt-1.5 text-slate-600 text-sm font-medium">
            أدخل كلمة مرور جديدة لتفعيل حسابك مرة أخرى.
          </p>
        </div>

        <Card variant="glass">
          <CardContent className="p-6 sm:p-8">
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}
              {success && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-emerald-700 text-sm font-semibold animate-fade-in-up">
                  {success}
                </div>
              )}

              <div className="space-y-4">
                <Input
                  id="reset-email"
                  name="email"
                  autoComplete="email"
                  label="البريد الإلكتروني"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@taj.com"
                  dir="ltr"
                  icon={<Mail className="w-4 h-4" />}
                  disabled
                />
                <Input
                  id="reset-password"
                  name="password"
                  autoComplete="new-password"
                  label="كلمة المرور الجديدة"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError("");
                  }}
                  onBlur={validatePassword}
                  error={passwordError}
                  placeholder="••••••••"
                  dir="ltr"
                  icon={<Lock className="w-4 h-4" />}
                />
                <Input
                  id="reset-password-confirmation"
                  name="password_confirmation"
                  autoComplete="new-password"
                  label="تأكيد كلمة المرور"
                  type="password"
                  required
                  value={passwordConfirmation}
                  onChange={(e) => {
                    setPasswordConfirmation(e.target.value);
                    if (confirmationError) setConfirmationError("");
                  }}
                  onBlur={validateConfirmation}
                  error={confirmationError}
                  placeholder="••••••••"
                  dir="ltr"
                  icon={<Lock className="w-4 h-4" />}
                />
              </div>

              <div className="pt-2">
                <Button type="submit" isLoading={isLoading} className="w-full group">
                  إعادة تعيين كلمة المرور
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="mt-6 text-center bg-white/40 backdrop-blur-sm py-3 rounded-xl border border-white/50 shadow-sm">
          <p className="text-gray-600 text-sm font-medium">
            تذكرت كلمة المرور؟{" "}
            <Link href="/login" className="font-bold text-indigo-700 hover:text-indigo-900 transition-colors ml-1">
              تسجيل الدخول
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-slate-50">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </main>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
