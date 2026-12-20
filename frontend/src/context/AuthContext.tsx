"use client";

import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useLayoutEffect,
    useCallback,
    useMemo,
} from 'react';
import { authService } from '@/services/api';
import { tokenStorage, sanitizeUserSnapshot } from '@/lib/tokenStorage';
import { disconnectEcho } from '@/lib/echo';
import { User } from '@/types';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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
    const [user, setUserState] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    // ترطيب فوري للقطة المستخدم غير الحساسة قبل أول رسم للمتصفح (Zero Hydration Mismatch + Parallel Data Fetching)
    useIsomorphicLayoutEffect(() => {
        const token = tokenStorage.getToken();
        if (!token) {
            tokenStorage.clearCachedUser?.();
            setLoading(false);
            return;
        }

        const cachedUser = tokenStorage.getCachedUser?.() ?? null;
        if (cachedUser) {
            setUserState(cachedUser);
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        const fetchUser = async () => {
            const token = tokenStorage.getToken();

            // إذا لم يكن هناك توكن، أوقف التحميل فوراً ووفر استهلاك السيرفر
            if (!token) {
                tokenStorage.clearCachedUser?.();
                if (isMounted) setLoading(false);
                return;
            }

            try {
                // إعادة التحقق الخلفي دائماً من صلاحية الجلسة عبر API v1
                const response = await authService.getMe();
                if (!isMounted) return;

                if (response.data?.roles?.some((r) => r.name === 'admin')) {
                    tokenStorage.clearToken();
                    disconnectEcho();
                    setUserState(null);
                    return;
                }

                tokenStorage.setCachedUser?.(response.data);
                setUserState((prev) => {
                    if (
                        prev &&
                        JSON.stringify(sanitizeUserSnapshot(prev)) ===
                            JSON.stringify(sanitizeUserSnapshot(response.data))
                    ) {
                        return prev;
                    }
                    return response.data;
                });
            } catch (error) {
                console.warn("انتهت صلاحية الجلسة أو التوكن غير صالح", error);
                tokenStorage.clearToken();
                disconnectEcho();
                if (isMounted) setUserState(null);
            } finally {
                // ضمان إيقاف التحميل سواء نجح الطلب أو فشل
                if (isMounted) setLoading(false);
            }
        };

        fetchUser();

        return () => {
            isMounted = false;
        };
    }, []);

    const setUser = useCallback((nextUser: User) => {
        tokenStorage.setCachedUser?.(nextUser);
        setUserState(nextUser);
    }, []);

    const login = useCallback((token: string, userData: User) => {
        // عزل بوابات المصادقة: رفض تثبيت جلسة المتصفح العامة لأي حساب يحمل صلاحية الإدارة
        if (userData?.roles?.some((r) => r.name === 'admin')) {
            tokenStorage.clearToken();
            disconnectEcho();
            setUserState(null);
            return;
        }

        // تحصين الكوكي وحفظ لقطة الواجهة الفورية (Security Hardening + Instant Shell Hydration)
        tokenStorage.setToken(token);
        tokenStorage.setCachedUser?.(userData);

        setUserState(userData);
        setLoading(false);
    }, []);

    const logout = useCallback(async () => {
        try {
            // إتلاف التوكن من جهة الخادم (Best Practice)
            await authService.logout();
        } catch (e) {
            console.warn("فشل تسجيل الخروج من الخادم، سيتم مسح الجلسة محلياً", e);
        } finally {
            // التنظيف المحلي الذري للتوكن واللقطة المخبأة في كل الأحوال
            tokenStorage.clearToken();
            disconnectEcho();
            
            // إعادة توجيه المستخدم وتفريغ الذاكرة (Full Reload)
            // ملاحظة: لا نقوم باستدعاء setUserState(null) هنا لتجنب تضارب التوجيه (InvalidStateError)
            // بين AuthGuard (الذي يستخدم router.replace) و window.location.
            window.location.href = '/login';
        }
    }, []);

    const contextValue = useMemo(
        () => ({ user, loading, login, logout, setUser }),
        [user, loading, login, logout, setUser]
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