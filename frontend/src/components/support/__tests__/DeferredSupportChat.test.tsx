import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { DeferredSupportChat } from "../DeferredSupportChat";

let mockPathname = "/";

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

jest.mock("../TajSupportChatWidget", () => ({
  TajSupportChatWidget: () => <div data-testid="full-chat-widget" />,
}));

describe("DeferredSupportChat", () => {
  beforeEach(() => {
    mockPathname = "/";
    delete window.__tajPendingSupportOpen;
  });

  it("renders the lightweight FAB shell without loading the full widget", () => {
    render(<DeferredSupportChat />);

    const fab = screen.getByRole("button", {
      name: /فتح المساعد الذكي للدعم الفني/,
    });
    expect(fab).toBeInTheDocument();
    // WCAG 2.5.3 Label in Name: accessible name must include visible text ("مساعد تاج الذكي دعم فوري")
    expect(fab).toHaveAttribute(
      "aria-label",
      expect.stringContaining("مساعد تاج الذكي دعم فوري")
    );
    expect(screen.getByText("مساعد تاج الذكي")).toBeInTheDocument();
    expect(screen.queryByTestId("full-chat-widget")).not.toBeInTheDocument();
  });

  it("does not render inside active classroom sessions", () => {
    mockPathname = "/classroom/12";
    render(<DeferredSupportChat />);

    expect(screen.queryByText("مساعد تاج الذكي")).not.toBeInTheDocument();
  });

  it("stores a pending open request and loads the widget when the FAB is clicked", async () => {
    render(<DeferredSupportChat />);

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /فتح المساعد الذكي للدعم الفني/ })
      );
    });

    expect(window.__tajPendingSupportOpen).toEqual({});
    expect(await screen.findByTestId("full-chat-widget")).toBeInTheDocument();
  });

  it("preserves the initial question from the global open event before the widget mounts", async () => {
    render(<DeferredSupportChat />);

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("open-taj-support-chat", {
          detail: { initialQuestion: "كيف أشحن المحفظة؟" },
        })
      );
    });

    expect(window.__tajPendingSupportOpen).toEqual({
      initialQuestion: "كيف أشحن المحفظة؟",
    });
    expect(await screen.findByTestId("full-chat-widget")).toBeInTheDocument();
  });
});
