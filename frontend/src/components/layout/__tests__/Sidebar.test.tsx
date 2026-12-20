import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import Sidebar from "../Sidebar";
import { SidebarProvider } from "@/context/SidebarContext";
import { useAuth } from "@/context/AuthContext";
import { usePathname } from "next/navigation";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

describe("Sidebar (Accessibility & Agentic Browsing)", () => {
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (usePathname as jest.Mock).mockReturnValue("/dashboard/payout");
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        id: 2,
        name: "أ. أحمد عبدالله",
        roles: [{ id: 2, name: "teacher" }],
      },
      logout: mockLogout,
    });
  });

  it("exposes discernible accessible names and aria-current on all links even when collapsed by default", () => {
    render(
      <SidebarProvider>
        <Sidebar />
      </SidebarProvider>
    );

    const expectedTeacherLinks = [
      { name: "لوحة التحكم", href: "/dashboard", current: false },
      { name: "السجل المالي", href: "/dashboard/financial-record", current: false },
      { name: "سحب الأرباح", href: "/dashboard/payout", current: true },
      { name: "الجدول والمواعيد", href: "/dashboard/schedule", current: false },
      { name: "ملف التوثيق", href: "/dashboard/profile", current: false },
      { name: "إعدادات الحساب", href: "/dashboard/settings", current: false },
      { name: "الدعم الفني", href: "/dashboard/support", current: false },
    ];

    for (const item of expectedTeacherLinks) {
      const link = screen.getByRole("link", { name: item.name });
      expect(link).toHaveAttribute("href", item.href);
      if (item.current) {
        expect(link).toHaveAttribute("aria-current", "page");
      } else {
        expect(link).not.toHaveAttribute("aria-current");
      }
    }
  });

  it("updates toggle button aria-label and aria-expanded when expanding and collapsing, and invokes logout", () => {
    render(
      <SidebarProvider>
        <Sidebar />
      </SidebarProvider>
    );

    const toggleBtn = screen.getByRole("button", {
      name: "توسيع القائمة الجانبية",
    });
    expect(toggleBtn).toHaveAttribute("type", "button");
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleBtn);

    const collapseBtn = screen.getByRole("button", {
      name: "طي القائمة الجانبية",
    });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");

    const logoutBtn = screen.getByRole("button", { name: "تسجيل الخروج" });
    expect(logoutBtn).toHaveAttribute("type", "button");
    fireEvent.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
