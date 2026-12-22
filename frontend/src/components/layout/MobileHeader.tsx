"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { 
  Menu,
  X,
  LogOut
} from "lucide-react";
import { useNavLinks } from "@/hooks/useNavLinks";
import ProfileDropdown from "./ProfileDropdown";
import { BrandLogo } from "@/components/BrandLogo";

export default function MobileHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const navLinks = useNavLinks();

  // إغلاق القائمة الجانبية عند تغيير المسار (الانتقال لصفحة جديدة)
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // منع التمرير في الخلفية عندما تكون القائمة مفتوحة
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => { document.body.style.overflow = 'auto'; };
  }, [isOpen]);

  return (
    <>
      {/* الشريط العلوي الثابت للموبايل - بتصميم RTL عصري */}
      <header className="md:hidden sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
        {/* اليسار: قائمة الملف الشخصي بحيز ثابت (40×40) لمنع أي CLS أثناء الترطيب */}
        <div className="flex items-center justify-center w-10 h-10 shrink-0">
          {user ? (
            <ProfileDropdown 
              userName={user.name}
              imageUrl={user.avatar_url || null}
              settingsPath="/dashboard/settings"
              onLogout={logout}
            />
          ) : (
            <div
              className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200/60"
              aria-hidden="true"
            />
          )}
        </div>

        {/* المنتصف: البراند */}
        <div className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
          <BrandLogo
            size="sm"
            wordmark="منصة تاج التعليمية"
            clickable
            textClassName="text-base sm:text-lg text-brand-600"
          />
        </div>
        
        {/* اليمين: زر القائمة الجانبية (البداية الطبيعية في RTL) */}
        <button 
          type="button"
          onClick={() => setIsOpen(true)}
          className="p-2 -mr-2 text-text-secondary hover:bg-brand-50 hover:text-brand-600 rounded-taj-sm transition-colors"
          aria-label="فتح القائمة الجانبية"
          aria-expanded={isOpen}
        >
          <Menu className="w-6 h-6" aria-hidden="true" />
        </button>
      </header>

      {/* خلفية التعتيم (Overlay) */}
      {isOpen && (
        <div 
          aria-hidden="true"
          className="md:hidden fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* درج القائمة الجانبية (Slide-out Drawer) */}
      <div 
        aria-hidden={!isOpen}
        className={`md:hidden fixed inset-y-0 right-0 z-[70] w-72 bg-white shadow-2xl transform transition-all duration-300 ease-in-out flex flex-col ${
          isOpen
            ? "translate-x-0 visible"
            : "translate-x-full invisible pointer-events-none"
        }`}
      >
        <div className="p-6 border-b border-surface-subtle flex items-center justify-between">
          <BrandLogo
            size="sm"
            wordmark="منصة تاج التعليمية"
            clickable
            textClassName="text-lg text-brand-600"
          />
          <button 
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-2 -ml-2 text-slate-600 hover:bg-surface-subtle hover:text-text-primary rounded-taj-sm transition-colors"
            aria-label="إغلاق القائمة الجانبية"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        
        <nav
          aria-label="القائمة الجانبية للجوال"
          className="flex-1 overflow-y-auto p-4 space-y-2"
          dir="rtl"
        >
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link 
                key={link.href} 
                href={link.href}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-taj-md font-bold transition-all ${
                  isActive 
                    ? "bg-brand-50 text-brand-700 border-r-4 border-brand-600" 
                    : "text-slate-600 hover:bg-surface-subtle hover:text-brand-600"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`w-5 h-5 ${isActive ? "text-brand-600" : "text-slate-500"}`}
                />
                {link.name}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-surface-subtle">
          <button 
            type="button"
            onClick={() => {
              setIsOpen(false);
              logout();
            }}
            className="flex items-center gap-3 px-4 py-3.5 w-full text-error-text hover:bg-error-bg rounded-taj-md font-bold transition-colors"
          >
            <LogOut className="w-5 h-5" aria-hidden="true" />
            تسجيل الخروج
          </button>
        </div>
      </div>
    </>
  );
}
