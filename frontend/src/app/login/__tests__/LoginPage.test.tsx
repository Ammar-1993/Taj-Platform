import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginPage from "../page";
import { authService } from "@/services/api";
import { tokenStorage } from "@/lib/tokenStorage";

const mockPush = jest.fn();
const mockLogin = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useSearchParams: () => ({
    get: () => null,
  }),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    login: mockLogin,
  }),
}));

jest.mock("@/services/api", () => ({
  authService: {
    login: jest.fn(),
  },
}));

jest.mock("@/lib/tokenStorage", () => ({
  tokenStorage: {
    getToken: jest.fn(),
    setToken: jest.fn(),
    clearToken: jest.fn(),
  },
}));

describe("LoginPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("logs in a valid teacher user and redirects to /dashboard", async () => {
    const user = userEvent.setup();
    const mockTeacher = {
      id: 2,
      name: "أ. أحمد عبدالله",
      email: "teacher@taj.com",
      roles: [{ id: 2, name: "teacher" }],
    };

    (authService.login as jest.Mock).mockResolvedValueOnce({
      status: "success",
      data: {
        token: "teacher-sanctum-token",
        user: mockTeacher,
      },
    });

    render(<LoginPage />);

    const emailInput = screen.getByPlaceholderText("name@taj.com");
    const passwordInput = screen.getByPlaceholderText("••••••••");
    expect(emailInput).toHaveAttribute("name", "email");
    expect(emailInput).toHaveAttribute("autocomplete", "email");
    expect(passwordInput).toHaveAttribute("name", "password");
    expect(passwordInput).toHaveAttribute("autocomplete", "current-password");

    await user.type(emailInput, "teacher@taj.com");
    await user.type(passwordInput, "12345678");
    await user.click(screen.getByRole("button", { name: /تسجيل الدخول/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith("teacher-sanctum-token", mockTeacher);
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("displays portal isolation error when backend rejects admin login with 403", async () => {
    const user = userEvent.setup();
    const adminBlockedMsg =
      "لا يُسمح بتسجيل دخول حسابات الإدارة عبر هذه البوابة. يرجى استخدام بوابة الإدارة المخصصة.";

    (authService.login as jest.Mock).mockRejectedValueOnce({
      response: {
        status: 403,
        data: {
          status: "error",
          message: adminBlockedMsg,
        },
      },
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("name@taj.com"), "admin@taj.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "12345678");
    await user.click(screen.getByRole("button", { name: /تسجيل الدخول/i }));

    expect(await screen.findByText(adminBlockedMsg)).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("blocks admin role client-side as defense-in-depth even if response succeeds", async () => {
    const user = userEvent.setup();

    (authService.login as jest.Mock).mockResolvedValueOnce({
      status: "success",
      data: {
        token: "unexpected-admin-token",
        user: {
          id: 1,
          name: "مدير النظام",
          email: "admin@taj.com",
          roles: [{ id: 1, name: "admin" }],
        },
      },
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("name@taj.com"), "admin@taj.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "12345678");
    await user.click(screen.getByRole("button", { name: /تسجيل الدخول/i }));

    expect(
      await screen.findByText(
        "لا يُسمح بتسجيل دخول حسابات الإدارة عبر هذه البوابة. يرجى استخدام بوابة الإدارة المخصصة."
      )
    ).toBeInTheDocument();
    expect(tokenStorage.clearToken).toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("displays generic invalid credentials message on 401 error", async () => {
    const user = userEvent.setup();

    (authService.login as jest.Mock).mockRejectedValueOnce({
      response: {
        status: 401,
        data: {
          status: "error",
          message: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        },
      },
    });

    render(<LoginPage />);

    await user.type(screen.getByPlaceholderText("name@taj.com"), "teacher@taj.com");
    await user.type(screen.getByPlaceholderText("••••••••"), "wrongpass");
    await user.click(screen.getByRole("button", { name: /تسجيل الدخول/i }));

    expect(
      await screen.findByText("بيانات الدخول غير صحيحة، يرجى المحاولة مرة أخرى.")
    ).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });
});
