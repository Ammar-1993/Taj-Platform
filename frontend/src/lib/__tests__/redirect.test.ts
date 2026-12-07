import { getSafeRedirectPath } from "../redirect";

describe("getSafeRedirectPath", () => {
  it("accepts valid internal relative paths with optional query strings", () => {
    expect(getSafeRedirectPath("/classroom/42?tab=1")).toBe("/classroom/42?tab=1");
    expect(getSafeRedirectPath("/dashboard/payout")).toBe("/dashboard/payout");
    expect(getSafeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(getSafeRedirectPath("  /teachers/7  ")).toBe("/teachers/7");
  });

  it("rejects empty, null, and undefined inputs with fallback", () => {
    expect(getSafeRedirectPath(null)).toBe("/dashboard");
    expect(getSafeRedirectPath(undefined)).toBe("/dashboard");
    expect(getSafeRedirectPath("")).toBe("/dashboard");
    expect(getSafeRedirectPath("   ", "/custom")).toBe("/custom");
  });

  it("rejects external URLs, protocol-relative URLs, backslashes, and dangerous schemes", () => {
    expect(getSafeRedirectPath("https://evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("http://evil.com/dashboard")).toBe("/dashboard");
    expect(getSafeRedirectPath("//evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("//evil.com/dashboard")).toBe("/dashboard");
    expect(getSafeRedirectPath("/\\evil.com")).toBe("/dashboard");
    expect(getSafeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
    expect(getSafeRedirectPath("/javascript:alert(1)")).toBe("/dashboard");
    expect(getSafeRedirectPath("/dashboard\r\nSet-Cookie: a=1")).toBe("/dashboard");
    expect(getSafeRedirectPath("/dashboard\0evil")).toBe("/dashboard");
  });

  it("rejects /login paths to prevent redirect loops", () => {
    expect(getSafeRedirectPath("/login")).toBe("/dashboard");
    expect(getSafeRedirectPath("/login?redirect=/dashboard")).toBe("/dashboard");
    expect(getSafeRedirectPath("/login/callback")).toBe("/dashboard");
  });
});
