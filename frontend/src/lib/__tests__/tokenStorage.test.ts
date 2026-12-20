import Cookies from "js-cookie";
import {
  tokenStorage,
  AUTH_TOKEN_COOKIE_KEY,
  AUTH_USER_SNAPSHOT_KEY,
} from "../tokenStorage";
import type { User } from "@/types";

jest.mock("js-cookie", () => ({
  get: jest.fn(),
  set: jest.fn(),
  remove: jest.fn(),
}));

describe("tokenStorage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
  });

  it("retrieves auth_token from cookies", () => {
    (Cookies.get as jest.Mock).mockReturnValue("mock-jwt-token");
    expect(tokenStorage.getToken()).toBe("mock-jwt-token");
    expect(Cookies.get).toHaveBeenCalledWith(AUTH_TOKEN_COOKIE_KEY);
  });

  it("stores auth_token with strict SameSite and 7-day expiry", () => {
    tokenStorage.setToken("new-token");
    expect(Cookies.set).toHaveBeenCalledWith(
      AUTH_TOKEN_COOKIE_KEY,
      "new-token",
      expect.objectContaining({
        expires: 7,
        sameSite: "lax",
      })
    );
  });

  it("clears auth_token from cookies and purges cached user snapshot atomically", () => {
    (Cookies.get as jest.Mock).mockReturnValue("mock-jwt-token");
    tokenStorage.setCachedUser({
      id: 7,
      name: "أ. أحمد عبدالله",
      email: "teacher@taj.com",
      phone: "0500000000",
      roles: [{ id: 2, name: "teacher" }],
    });
    expect(window.localStorage.getItem(AUTH_USER_SNAPSHOT_KEY)).not.toBeNull();

    tokenStorage.clearToken();

    expect(Cookies.remove).toHaveBeenCalledWith(AUTH_TOKEN_COOKIE_KEY);
    expect(window.localStorage.getItem(AUTH_USER_SNAPSHOT_KEY)).toBeNull();
  });

  it("sanitizes KYC file paths and wallet data when caching user snapshot", () => {
    (Cookies.get as jest.Mock).mockReturnValue("mock-jwt-token");
    const rawTeacher: User = {
      id: 12,
      name: "أ. خالد",
      email: "khaled@taj.com",
      phone: "0511111111",
      roles: [{ id: 2, name: "teacher" }],
      wallet: { balance: "950.00" },
      teacher_profile: {
        id: 3,
        user_id: 12,
        subject_id: 1,
        bio: "معلم رياضيات",
        is_verified: true,
        average_rating: 4.9,
        reviews_count: 18,
        national_id_path: "private/kyc/id.pdf",
        degree_path: "private/kyc/degree.pdf",
      },
    };

    tokenStorage.setCachedUser(rawTeacher);
    const cached = tokenStorage.getCachedUser();

    expect(cached).not.toBeNull();
    expect(cached?.name).toBe("أ. خالد");
    expect(cached?.wallet).toBeUndefined();
    expect(cached?.teacher_profile?.is_verified).toBe(true);
    expect(cached?.teacher_profile?.national_id_path).toBeUndefined();
    expect(cached?.teacher_profile?.degree_path).toBeUndefined();
  });

  it("never caches or returns admin role snapshots", () => {
    (Cookies.get as jest.Mock).mockReturnValue("admin-token");
    tokenStorage.setCachedUser({
      id: 1,
      name: "مدير النظام",
      email: "admin@taj.com",
      phone: "0500000001",
      roles: [{ id: 1, name: "admin" }],
    });

    expect(window.localStorage.getItem(AUTH_USER_SNAPSHOT_KEY)).toBeNull();
    expect(tokenStorage.getCachedUser()).toBeNull();
  });

  it("purges and ignores cached user snapshot if auth_token cookie is missing", () => {
    window.localStorage.setItem(
      AUTH_USER_SNAPSHOT_KEY,
      JSON.stringify({
        id: 5,
        name: "طالب",
        email: "student@taj.com",
        phone: "0522222222",
        roles: [{ id: 3, name: "student" }],
      })
    );
    (Cookies.get as jest.Mock).mockReturnValue(undefined);

    expect(tokenStorage.getCachedUser()).toBeNull();
    expect(window.localStorage.getItem(AUTH_USER_SNAPSHOT_KEY)).toBeNull();
  });
});
