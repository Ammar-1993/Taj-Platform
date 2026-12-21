"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import BrandEmblem from "@/components/ui/BrandEmblem";
import { Mail, Lock, ArrowLeft } from "lucide-react";
import ErrorBanner from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { authService } from "@/services/api";
import { tokenStorage } from "@/lib/tokenStorage";
import { validateEmailField, validateLoginPasswordField } from "@/lib/validators";
import { getSafeRedirectPath } from "@/lib/redirect";

const ADMIN_PORTAL_BLOCKED_MESSAGE =
  "لا يُسمح بتسجيل دخول حسابات الإدارة عبر هذه البوابة. يرجى استخدام بوابة الإدارة المخصصة.";

interface LoginApiErrorShape {
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
}

function LoginFormContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const validateEmail = (): string => {
    const err = validateEmailField(email);
    setEmailError(err);
    return err;
  };

  const validatePassword = (): string => {
    const err = validateLoginPasswordField(password);
    setPasswordError(err);
    return err;
  };

  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const currentEmailError = validateEmail();
    const currentPasswordError = validatePassword();

    if (currentEmailError || currentPasswordError) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await authService.login({ email, password });
      const { token, user } = response.data;

      if (user?.roles?.some((r) => r.name === "admin")) {
        tokenStorage.clearToken();
        setError(ADMIN_PORTAL_BLOCKED_MESSAGE);
        return;
      }

      login(token, user);
      router.push(getSafeRedirectPath(searchParams.get("redirect")));
    } catch (err: unknown) {
      const apiErr = err as LoginApiErrorShape;
      const status = apiErr?.response?.status;
      const serverMessage = apiErr?.response?.data?.message;

      if (status === 403 && typeof serverMessage === "string" && serverMessage.trim()) {
        setError(serverMessage);
      } else if (status === 429) {
        setError("تم تجاوز عدد المحاولات المسموح بها، يرجى الانتظار دقيقة والمحاولة مجدداً.");
      } else {
        setError("بيانات الدخول غير صحيحة، يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center py-10 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-7 flex flex-col items-center">
          <BrandEmblem size="lg" className="mb-4" />

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            تسجيل الدخول
          </h1>
          <p className="mt-1.5 text-slate-600 text-sm font-medium">
            سجل دخولك لمتابعة حصصك ولوحة التحكم في منصة تاج
          </p>
        </div>

        <Card
          variant="default"
          className="bg-white border-slate-200/90 shadow-sm rounded-2xl overflow-hidden"
        >
          <CardContent className="p-6 sm:p-8">
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              {error && <ErrorBanner message={error} />}

              <div className="space-y-4">
                <Input
                  id="login-email"
                  name="email"
                  autoComplete="email"
                  label="البريد الإلكتروني"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError("");
                  }}
                  onBlur={validateEmail}
                  error={emailError}
                  placeholder="name@taj.com"
                  dir="ltr"
                  icon={<Mail className="w-4 h-4" />}
                />

                <Input
                  id="login-password"
                  name="password"
                  autoComplete="current-password"
                  label="كلمة المرور"
                  labelAction={
                    <Link
                      href="/forgot-password"
                      className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors motion-reduce:transition-none rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                    >
                      نسيت كلمة المرور؟
                    </Link>
                  }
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
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="default"
                  size="lg"
                  isLoading={isLoading}
                  className="w-full text-base font-bold rounded-xl motion-reduce:transition-none group"
                >
                  {!isLoading ? (
                    <span className="flex items-center gap-2">
                      تسجيل الدخول
                      <ArrowLeft className="w-4 h-4 opacity-85 group-hover:opacity-100 group-hover:-translate-x-1 transition-transform motion-reduce:transition-none" />
                    </span>
                  ) : (
                    <span>جاري تسجيل الدخول...</span>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>

          <div className="bg-slate-50/70 border-t border-slate-100 px-6 py-4 text-center">
            <p className="text-slate-600 text-sm font-medium">
              ليس لديك حساب؟{" "}
              <Link
                href="/register"
                className="font-bold text-brand-600 hover:text-brand-700 transition-colors motion-reduce:transition-none underline-offset-4 hover:underline mr-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                أنشئ حساباً جديداً
              </Link>
            </p>
          </div>
        </Card>

        <p className="mt-6 text-center text-[11px] text-slate-600 font-medium select-none">
          جميع الحقوق محفوظة &copy; {new Date().getFullYear()} منصة تاج التعليمية
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-slate-50" />}>
      <LoginFormContent />
    </Suspense>
  );
}
