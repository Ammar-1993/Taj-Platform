import { render, screen } from "@testing-library/react";
import { WalletSummary } from "../WalletSummary";
import { useUserRole } from "@/hooks";

// Mock the hook
jest.mock("@/hooks", () => ({
  useUserRole: jest.fn(),
}));

describe("WalletSummary Component", () => {
  it("renders balance correctly", () => {
    (useUserRole as jest.Mock).mockReturnValue({ isTeacher: true });
    render(<WalletSummary balance="150.50" />);
    
    // Check if balance is displayed (CurrencyDisplay usually adds currency symbol)
    expect(screen.getByText(/150.50/)).toBeInTheDocument();
  });

  it("shows 'سحب الأرباح' action link for teachers without nested <button> inside <a>", () => {
    (useUserRole as jest.Mock).mockReturnValue({ isTeacher: true, isParent: false, isStudent: false });
    render(<WalletSummary balance="100" />);
    
    const payoutLink = screen.getByRole("link", { name: /سحب الأرباح/i });
    expect(payoutLink).toHaveAttribute("href", "/dashboard/payout");
    expect(payoutLink.querySelector("button")).toBeNull();
    expect(screen.queryByText("شحن المحفظة")).not.toBeInTheDocument();
  });

  it("shows 'شحن المحفظة' action link for parents without nested <button> inside <a>", () => {
    (useUserRole as jest.Mock).mockReturnValue({ isTeacher: false, isParent: true, isStudent: false });
    render(<WalletSummary balance="100" />);
    
    const topupLink = screen.getByRole("link", { name: /شحن المحفظة/i });
    expect(topupLink).toHaveAttribute("href", "/dashboard/top-up");
    expect(topupLink.querySelector("button")).toBeNull();
    expect(screen.queryByText("سحب الأرباح")).not.toBeInTheDocument();
  });

  it("shows both if user has multiple roles (though rare)", () => {
    (useUserRole as jest.Mock).mockReturnValue({ isTeacher: true, isParent: true, isStudent: false });
    render(<WalletSummary balance="100" />);
    
    expect(screen.getByText("سحب الأرباح")).toBeInTheDocument();
    expect(screen.getByText("شحن المحفظة")).toBeInTheDocument();
  });
});
