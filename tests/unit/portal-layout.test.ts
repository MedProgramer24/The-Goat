import { describe, expect, it } from "vitest";
import { CORRIDOR } from "@/components/world/layout";
import { PORTAL, portalActive, portalDistance } from "@/components/world/portal-layout";

describe("arrival portal layout", () => {
  it("stands exactly where the career tunnel begins", () => {
    expect(PORTAL.z).toBe(CORRIDOR.zStart);
    // The doorway is wide and tall enough for the camera's path at eye height.
    expect(PORTAL.cy - PORTAL.hole).toBeLessThan(0);
    expect(PORTAL.cy + PORTAL.hole).toBeGreaterThan(CORRIDOR.eye + 0.5);
    // The leaves are larger than the hole, so they tuck behind the frame.
    expect(PORTAL.door).toBeGreaterThan(PORTAL.hole);
  });

  it("frames the whole portal on desktop and phone screens, inside the chamber", () => {
    for (const [fov, aspect] of [
      [62, 16 / 9],
      [62, 4 / 3],
      [80, 390 / 844],
    ]) {
      const d = portalDistance(fov, aspect);
      const halfH = Math.tan((fov * Math.PI) / 360) * d;
      const halfW = halfH * aspect;
      // At least most of the frame is in view in both directions…
      expect(halfW).toBeGreaterThan(PORTAL.outer * 0.95);
      expect(halfH).toBeGreaterThan(PORTAL.outer * 0.85);
      // …and the camera (with the 1.3× arrival dolly) stays inside the chamber.
      expect(PORTAL.z + d * 1.3).toBeLessThan(PORTAL.end);
    }
  });

  it("only arrival and opening count as an active portal", () => {
    expect(portalActive("arrival")).toBe(true);
    expect(portalActive("opening")).toBe(true);
    expect(portalActive("off")).toBe(false);
    expect(portalActive("done")).toBe(false);
  });
});
