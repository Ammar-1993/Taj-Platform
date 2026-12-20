import Cookies from "js-cookie";
import type { User } from "@/types";

export const AUTH_TOKEN_COOKIE_KEY = "auth_token";
export const AUTH_USER_SNAPSHOT_KEY = "taj_auth_user_v1";

/**
 * Strips any sensitive or bulky fields before caching a non-sensitive UI snapshot.
 * Never persists KYC file paths, wallet balances/transactions, or admin accounts.
 */
export function sanitizeUserSnapshot(user: User): User {
  const snapshot: User = {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar_url: user.avatar_url ?? null,
    is_active: user.is_active,
    roles: Array.isArray(user.roles)
      ? user.roles.map((r) => ({ id: r.id, name: r.name }))
      : [],
  };

  if (user.student_profile) {
    snapshot.student_profile = {
      id: user.student_profile.id,
      user_id: user.student_profile.user_id,
      grade_level_id: user.student_profile.grade_level_id,
      is_active: user.student_profile.is_active,
      can_book_independently: user.student_profile.can_book_independently,
      ...(user.student_profile.grade_level
        ? {
            grade_level: {
              id: user.student_profile.grade_level.id,
              name: user.student_profile.grade_level.name,
            },
          }
        : {}),
    };
  }

  if (user.teacher_profile) {
    snapshot.teacher_profile = {
      id: user.teacher_profile.id,
      user_id: user.teacher_profile.user_id,
      subject_id: user.teacher_profile.subject_id,
      bio: user.teacher_profile.bio,
      is_verified: user.teacher_profile.is_verified,
      average_rating: user.teacher_profile.average_rating,
      reviews_count: user.teacher_profile.reviews_count,
      ...(user.teacher_profile.subject
        ? {
            subject: {
              id: user.teacher_profile.subject.id,
              name: user.teacher_profile.subject.name,
            },
          }
        : {}),
    };
  }

  if (typeof user.active_slots_count === "number") {
    snapshot.active_slots_count = user.active_slots_count;
  }

  return snapshot;
}

function clearCachedUserInternal(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_USER_SNAPSHOT_KEY);
  } catch {
    // Ignore storage access errors (e.g. strict privacy mode)
  }
}

/**
 * Centralized authentication token & UI session snapshot utility.
 * Encapsulates cookie read/write/clear operations so HTTP clients,
 * SSE streams, WebSockets, and AuthContext share a single contract.
 */
export const tokenStorage = {
  getToken: (): string | undefined => {
    return Cookies.get(AUTH_TOKEN_COOKIE_KEY);
  },

  setToken: (token: string): void => {
    Cookies.set(AUTH_TOKEN_COOKIE_KEY, token, {
      expires: 7,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
  },

  clearToken: (): void => {
    Cookies.remove(AUTH_TOKEN_COOKIE_KEY);
    clearCachedUserInternal();
  },

  getCachedUser: (): User | null => {
    if (typeof window === "undefined") return null;

    // Never return a cached snapshot if the auth_token cookie is missing/expired
    if (!Cookies.get(AUTH_TOKEN_COOKIE_KEY)) {
      clearCachedUserInternal();
      return null;
    }

    try {
      const raw = window.localStorage.getItem(AUTH_USER_SNAPSHOT_KEY);
      if (!raw) return null;

      const parsed = JSON.parse(raw) as Partial<User>;
      if (
        !parsed ||
        typeof parsed.id !== "number" ||
        typeof parsed.name !== "string" ||
        !Array.isArray(parsed.roles) ||
        parsed.roles.some((r) => r?.name === "admin")
      ) {
        clearCachedUserInternal();
        return null;
      }

      return sanitizeUserSnapshot(parsed as User);
    } catch {
      clearCachedUserInternal();
      return null;
    }
  },

  setCachedUser: (user: User): void => {
    if (typeof window === "undefined") return;

    if (
      !user ||
      typeof user.id !== "number" ||
      !Array.isArray(user.roles) ||
      user.roles.some((r) => r?.name === "admin")
    ) {
      clearCachedUserInternal();
      return;
    }

    try {
      window.localStorage.setItem(
        AUTH_USER_SNAPSHOT_KEY,
        JSON.stringify(sanitizeUserSnapshot(user))
      );
    } catch {
      // Ignore storage quota/privacy errors
    }
  },

  clearCachedUser: (): void => {
    clearCachedUserInternal();
  },
};
