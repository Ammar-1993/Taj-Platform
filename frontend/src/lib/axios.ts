import axios from 'axios';
import { tokenStorage } from './tokenStorage';
import { disconnectEcho } from './echo';
import { getSafeRedirectPath } from './redirect';

// تحديد رابط الـ API بناءً على البيئة (الإنتاج أو المحلي)
// إذا وجد المتغير في Vercel سيستخدمه، وإلا سيستخدم الرابط المحلي
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

const PROTECTED_PATH_PREFIXES = ['/dashboard', '/classroom'];

export const authRedirect = {
    to: (url: string) => {
        if (typeof window !== 'undefined') {
            window.location.href = url;
        }
    },
};

const api = axios.create({
    baseURL: API_URL,
    timeout: 20000,
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
    }
});

// Interceptor لإرفاق التوكن تلقائياً مع كل طلب
api.interceptors.request.use((config) => {
    const token = tokenStorage.getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Interceptor لمعالجة انتهاء صلاحية التوكن (401)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const requestUrl = String(error.config?.url || '');
            const isLoginRequest = requestUrl.includes('/auth/login');
            const isLogoutRequest = requestUrl.includes('/auth/logout');

            if (isLoginRequest || isLogoutRequest) {
                return Promise.reject(error);
            }

            tokenStorage.clearToken();
            disconnectEcho();

            if (typeof window !== 'undefined') {
                const { pathname, search } = window.location;
                const isAlreadyOnLogin = pathname === '/login';
                const isProtectedRoute = PROTECTED_PATH_PREFIXES.some(
                    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
                );
                const isSessionProbe = requestUrl.includes('/auth/me');

                if (!isAlreadyOnLogin && (isProtectedRoute || !isSessionProbe)) {
                    const currentPath = `${pathname}${search}`;
                    const safeTarget = getSafeRedirectPath(currentPath, '');
                    const loginUrl =
                        isProtectedRoute && safeTarget && safeTarget !== '/dashboard'
                            ? `/login?redirect=${encodeURIComponent(safeTarget)}`
                            : '/login';
                    authRedirect.to(loginUrl);
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;