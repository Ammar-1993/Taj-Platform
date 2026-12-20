import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "../AuthContext";
import { authService } from "@/services/api";
import { tokenStorage } from "@/lib/tokenStorage";
import { disconnectEcho } from "@/lib/echo";
import type { User } from "@/types";

jest.mock("@/services/api", () => ({
  authService: {
    getMe: jest.fn(),
    logout: jest.fn(),
  },
}));

jest.mock("@/lib/tokenStorage", () => {
  const actual = jest.requireActual("@/lib/tokenStorage");
  return {
    ...actual,
    tokenStorage: {
      getToken: jest.fn(),
      setToken: jest.fn(),
      clearToken: jest.fn(),
      getCachedUser: jest.fn(),
      setCachedUser: jest.fn(),
      clearCachedUser: jest.fn(),
    },
  };
});

jest.mock("@/lib/echo", () => ({
  disconnectEcho: jest.fn(),
}));

function AuthProbe() {
  const { user, loading } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="user-name">{user?.name ?? "guest"}</span>
    </div>
  );
}

describe("AuthProvider instant snapshot hydration & revalidation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("hydrates cached user snapshot immediately before getMe resolves and revalidates in background", async () => {
    const cachedTeacher: User = {
      id: 4,
      name: "أ. أحمد عبدالله",
      email: "teacher@taj.com",
      phone: "0501234567",
      roles: [{ id: 2, name: "teacher" }],
    };

    let resolveGetMe!: (val: { status: string; data: User }) => void;
    const pendingGetMe = new Promise<{ status: string; data: User }>((resolve) => {
      resolveGetMe = resolve;
    });

    (tokenStorage.getToken as jest.Mock).mockReturnValue("valid-token");
    (tokenStorage.getCachedUser as jest.Mock).mockReturnValue(cachedTeacher);
    (authService.getMe as jest.Mock).mockReturnValue(pendingGetMe);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    // Immediately hydrated without waiting for getMe network round-trip
    expect(screen.getByTestId("loading").textContent).toBe("false");
    expect(screen.getByTestId("user-name").textContent).toBe("أ. أحمد عبدالله");
    expect(authService.getMe).toHaveBeenCalledTimes(1);

    // Background revalidation updates snapshot when server returns updated name
    const refreshedTeacher: User = {
      ...cachedTeacher,
      name: "أ. أحمد عبدالله المحدّث",
    };
    resolveGetMe({ status: "success", data: refreshedTeacher });

    await waitFor(() => {
      expect(screen.getByTestId("user-name").textContent).toBe(
        "أ. أحمد عبدالله المحدّث"
      );
    });
    expect(tokenStorage.setCachedUser).toHaveBeenCalledWith(refreshedTeacher);
  });

  it("clears token, disconnects Echo, and drops cached user if background getMe fails", async () => {
    const cachedStudent: User = {
      id: 8,
      name: "خالد",
      email: "student@taj.com",
      phone: "0509999999",
      roles: [{ id: 1, name: "student" }],
    };

    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    (tokenStorage.getToken as jest.Mock).mockReturnValue("expired-token");
    (tokenStorage.getCachedUser as jest.Mock).mockReturnValue(cachedStudent);
    (authService.getMe as jest.Mock).mockRejectedValueOnce(new Error("401"));

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("user-name").textContent).toBe("guest");
    });

    expect(tokenStorage.clearToken).toHaveBeenCalledTimes(1);
    expect(disconnectEcho).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });
});
