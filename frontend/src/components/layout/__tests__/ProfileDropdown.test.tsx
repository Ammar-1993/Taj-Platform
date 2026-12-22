import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ProfileDropdown from "../ProfileDropdown";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({
    unoptimized,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { unoptimized?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...props}
      data-unoptimized={unoptimized ? "true" : "false"}
    />
  ),
}));

describe("ProfileDropdown (Optimized Next/Image R2 Avatar & Fallback)", () => {
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("enables Next.js image optimization for R2 URLs and falls back to initial on error", () => {
    const { container } = render(
      <ProfileDropdown
        userName="أ. أحمد عبدالله"
        imageUrl="https://pub-654abc.r2.dev/avatars/teacher-2.png"
        settingsPath="/dashboard/settings"
        onLogout={mockLogout}
      />
    );

    const trigger = screen.getByRole("button", {
      name: "فتح قائمة الملف الشخصي",
    });
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("width", "40");
    expect(img).toHaveAttribute("height", "40");
    expect(img).toHaveAttribute("sizes", "40px");
    expect(img).toHaveAttribute("data-unoptimized", "false");

    // Simulate image load failure -> graceful fallback to first Arabic initial
    fireEvent.error(img!);
    expect(trigger).toHaveTextContent("أ");
  });

  it("marks non-whitelisted or local HTTP avatar URLs as unoptimized to prevent loader crashes", () => {
    const { container } = render(
      <ProfileDropdown
        userName="سارة محمد"
        imageUrl="http://localhost:8000/storage/avatars/1.png"
        settingsPath="/dashboard/settings"
        onLogout={mockLogout}
      />
    );

    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("data-unoptimized", "true");
  });

  it("opens menu, exposes settings link, and invokes onLogout", () => {
    render(
      <ProfileDropdown
        userName="خالد العتيبي"
        imageUrl={null}
        settingsPath="/dashboard/settings"
        onLogout={mockLogout}
      />
    );

    const trigger = screen.getByRole("button", {
      name: "فتح قائمة الملف الشخصي",
    });
    expect(trigger).toHaveTextContent("خ");

    fireEvent.click(trigger);

    const settingsItem = screen.getByRole("menuitem", {
      name: "إعدادات الحساب",
    });
    expect(settingsItem).toHaveAttribute("href", "/dashboard/settings");

    const logoutItem = screen.getByRole("menuitem", {
      name: "تسجيل الخروج",
    });
    fireEvent.click(logoutItem);
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
