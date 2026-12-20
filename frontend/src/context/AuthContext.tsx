"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '@/services/api';
import { tokenStorage } from '@/lib/tokenStorage';
import { disconnectEcho } from '@/lib/echo';
import { User } from '@/types'; // تأكد من أن واجهة User مُعرفة في هذا المسار

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (token: string, userData: User) => void;
    logout: () => Promise<void>;
    setUser: (user: User) => void;
}

// قيمة افتراضية undefined لضمان استخدام الـ Context داخل AuthProvider فقط
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            const token = tokenStorage.getToken();
            
            // إذا لم يكن هناك توكن، أوقف التحميل فوراً ووفر استهلاك السيرفر
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                // استخدام مسارات API v1 الموحدة
                const response = await authService.getMe();
                if (response.data?.roles?.some((r) => r.name === 'admin')) {
                    tokenStorage.clearToken();
                    disconnectEcho();
                    setUser(null);
                    return;
                }
                setUser(response.data);
            } catch (error) {
                console.warn("انتهت صلاحية الجلسة أو التوكن غير صالح", error);
                tokenStorage.clearToken();
                disconnectEcho();
                setUser(null);
            } finally {
                // ضمان إيقاف التحميل سواء نجح الطلب أو فشل
                setLoading(false);
            }
        };

        fetchUser();
    }, []);

    const login = useCallback((token: string, userData: User) => {
        // عزل بوابات المصادقة: رفض تثبيت جلسة المتصفح العامة لأي حساب يحمل صلاحية الإدارة
        if (userData?.roles?.some((r) => r.name === 'admin')) {
            tokenStorage.clearToken();
            disconnectEcho();
            setUser(null);
            return;
        }

        // تحصين الكوكي (Security Hardening)
        tokenStorage.setToken(token);
        
        setUser(userData);
    }, []);

    const logout = useCallback(async () => {
        try {
            // إتلاف التوكن من جهة الخادم (Best Practice)
            await authService.logout();
        } catch (e) {
            console.warn("فشل تسجيل الخروج من الخادم، سيتم مسح الجلسة محلياً", e);
        } finally {
            // التنظيف المحلي في كل الأحوال
            tokenStorage.clearToken();
            disconnectEcho();
            
            // إعادة توجيه المستخدم وتفريغ الذاكرة (Full Reload)
            // ملاحظة: لا نقوم باستدعاء setUser(null) هنا لتجنب تضارب التوجيه (InvalidStateError)
            // بين AuthGuard (الذي يستخدم router.replace) و window.location.
            window.location.href = '/login';
        }
    }, []);

    const contextValue = useMemo(
        () => ({ user, loading, login, logout, setUser }),
        [user, loading, login, logout]
    );

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
};

// حماية الـ Hook من الاستخدام خارج AuthProvider
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("يجب استخدام useAuth بداخل AuthProvider حصراً!");
    }
    return context;
};