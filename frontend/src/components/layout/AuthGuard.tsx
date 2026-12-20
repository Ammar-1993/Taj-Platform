"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * AuthGuard: يحمي أي مسار مُغلق (مثل /dashboard).
 * - إذا كان التحميل جاريًا، يعرض هيكل التحميل الممرر (أو شاشة انتظار افتراضية).
 * - إذا انتهى التحميل ولا يوجد مستخدم، يعيد التوجيه لصفحة تسجيل الدخول.
 * - إذا كان المستخدم مسجلاً، يعرض المحتوى بشكل طبيعي.
 */
export default function AuthGuard({ children, fallback }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const target =
        pathname && pathname !== "/login" && pathname !== "/dashboard"
          ? `/login?redirect=${encodeURIComponent(pathname)}`
          : "/login";
      router.replace(target);
    }
  }, [user, loading, router, pathname]);

  if (loading) {
    if (fallback !== undefined) {
      return <>{fallback}</>;
    }
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          <p className="text-gray-500 font-bold text-sm animate-pulse">
            جاري التحقق من الهوية...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    // المستخدم غير مسجل — لا نعرض أي محتوى أثناء انتظار التوجيه
    return null;
  }

  return <>{children}</>;
}
