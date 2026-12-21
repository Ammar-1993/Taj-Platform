import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import MobileHeader from "../MobileHeader";
import { useAuth } from "@/context/AuthContext";
import { usePathname } from "next/navigation";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

describe("MobileHeader (Zero-CLS Shell & Drawer Accessibility)", () => {
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (usePathname as jest.Mock).mockReturnValue("/dashboard");
  });

  it("reserves a 40x40 avatar placeholder when user is null and hides closed drawer from accessibility tree", () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      logout: mockLogout,
    });

    const { container } = render(<MobileHeader />);

    // Fixed 40x40 placeholder prevents header height shift during hydration
    const placeholder = container.querySelector("header .w-10.h-10.rounded-full");
    expect(placeholder).not.toBeNull();
    expect(placeholder).toHaveAttribute("aria-hidden", "true");

    const openMenuBtn = screen.getByRole("button", {
      name: "فتح القائمة الجانبية",
    });
    expect(openMenuBtn).toHaveAttribute("type", "button");
    expect(openMenuBtn).toHaveAttribute("aria-expanded", "false");

    // Closed drawer must be aria-hidden so off-screen links do not leak into a11y tree
    const drawerNav = container.querySelector('nav[aria-label="القائمة الجانبية للجوال"]');
    expect(drawerNav?.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(drawerNav?.parentElement?.className).toContain("invisible");
  });

  it("opens and closes the mobile drawer with proper ARIA states and active link semantics", () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: {
        id: 5,
        name: "خالد العتيبي",
        avatar_url: null,
        roles: [{ id: 1, name: "student" }],
      },
      logout: mockLogout,
    });

    render(<MobileHeader />);

    const openMenuBtn = screen.getByRole("button", {
      name: "فتح القائمة الجانبية",
    });
    fireEvent.click(openMenuBtn);

    expect(openMenuBtn).toHaveAttribute("aria-expanded", "true");

    const dashboardLink = screen.getByRole("link", { name: "لوحة التحكم" });
    expect(dashboardLink).toHaveAttribute("aria-current", "page");

    const closeMenuBtn = screen.getByRole("button", {
      name: "إغلاق القائمة الجانبية",
    });
    expect(closeMenuBtn).toHaveAttribute("type", "button");
    fireEvent.click(closeMenuBtn);

    expect(openMenuBtn).toHaveAttribute("aria-expanded", "false");
  });
});
