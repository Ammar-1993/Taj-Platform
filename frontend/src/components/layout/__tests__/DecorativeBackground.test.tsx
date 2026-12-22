import React from "react";
import { render } from "@testing-library/react";
import DecorativeBackground from "../DecorativeBackground";

describe("DecorativeBackground (Zero-CLS Viewport-Locked Mesh Blobs)", () => {
  it("locks ambient mesh blobs inside a static h-screen container so async content growth causes 0 CLS", () => {
    const { container } = render(<DecorativeBackground />);

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root.className).toContain("pointer-events-none");

    const viewportLockedBlobs = root.querySelector(".h-screen.overflow-hidden");
    expect(viewportLockedBlobs).not.toBeNull();
    expect(viewportLockedBlobs?.children).toHaveLength(3);
  });

  it("omits the radial dot matrix grid when showGrid is false while preserving the h-screen blob container", () => {
    const { container } = render(<DecorativeBackground showGrid={false} />);

    const root = container.firstElementChild as HTMLElement;
    expect(root.children).toHaveLength(1);
    expect(root.firstElementChild?.className).toContain("h-screen");
  });
});
