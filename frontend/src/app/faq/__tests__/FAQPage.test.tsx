import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import FAQPage from "../page";
import { useAuth } from "@/context/AuthContext";

jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

describe("FAQPage (Landmarks, ARIA States & Support Chat Event)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({ user: null });
  });

  it("renders <main>, primary <h1>, accessible searchbox, and aria-pressed category pills", () => {
    render(<FAQPage />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "الأسئلة الشائعة" })
    ).toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", {
      name: "ابحث في الأسئلة الشائعة",
    });
    expect(searchInput).toBeInTheDocument();

    const allBtn = screen.getByRole("button", { name: "جميع الأسئلة" });
    expect(allBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(searchInput, { target: { value: "عبارة غير موجودة إطلاقاً" } });
    const clearBtn = screen.getByRole("button", { name: "مسح البحث" });
    expect(clearBtn).toHaveAttribute("type", "button");

    // Empty search state heading remains sequential <h2> (no skipped <h3>)
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "لا توجد نتائج تطابق بحثك",
      })
    ).toBeInTheDocument();

    fireEvent.click(clearBtn);
    expect(searchInput).toHaveValue("");
  });

  it("dispatches open-taj-support-chat custom event when AI assistant CTA is clicked", () => {
    const dispatchSpy = jest.spyOn(window, "dispatchEvent");
    render(<FAQPage />);

    const aiBtn = screen.getByRole("button", {
      name: /اسأل مساعد تاج الذكي/i,
    });
    fireEvent.click(aiBtn);

    expect(
      dispatchSpy.mock.calls.some(
        ([evt]) => (evt as Event).type === "open-taj-support-chat"
      )
    ).toBe(true);
    dispatchSpy.mockRestore();
  });
});
