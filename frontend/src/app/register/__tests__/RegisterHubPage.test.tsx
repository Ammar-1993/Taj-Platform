import React from "react";
import { render, screen } from "@testing-library/react";
import RegisterHubPage from "../page";

describe("RegisterHubPage (RSC & Accessibility)", () => {
  it("renders a semantic <main> landmark, primary <h1> heading, and all 3 role registration links", () => {
    render(<RegisterHubPage />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "مرحباً بك في منصة تاج التعليمية",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /إنشاء حساب طالب/i })
    ).toHaveAttribute("href", "/register/student");
    expect(
      screen.getByRole("link", { name: /إنشاء حساب معلم/i })
    ).toHaveAttribute("href", "/register/teacher");
    expect(
      screen.getByRole("link", { name: /إنشاء حساب ولي أمر/i })
    ).toHaveAttribute("href", "/register/parent");
  });
});
