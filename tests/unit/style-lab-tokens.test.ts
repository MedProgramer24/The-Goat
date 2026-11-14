import { describe, expect, it } from "vitest";
import { programmeTokens, tunnelTokens } from "@/components/style-lab/tokens";
import { contrastRatio, formatRatio, luminance } from "@/lib/contrast";

describe("contrast helpers", () => {
  it("matches the WCAG reference values for black and white", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(formatRatio(contrastRatio("#FFFFFF", "#000000"))).toBe("21.00:1");
  });

  it("is symmetric", () => {
    expect(contrastRatio("#E2A23A", "#131517")).toBeCloseTo(
      contrastRatio("#131517", "#E2A23A"),
      10,
    );
  });

  it("rejects malformed colours", () => {
    expect(() => luminance("#fff")).toThrow();
  });
});

describe("M3 palette meets its WCAG thresholds", () => {
  for (const token of [...tunnelTokens, ...programmeTokens].filter((t) => t.against)) {
    it(`${token.name} ${token.hex} vs ${token.against} ≥ ${token.min}:1`, () => {
      expect(contrastRatio(token.hex, token.against!)).toBeGreaterThanOrEqual(token.min);
    });
  }

  it("reproduces the measured values published in docs/m3/01", () => {
    expect(formatRatio(contrastRatio("#F2EFE8", "#0B0C0D"))).toBe("17.05:1");
    expect(formatRatio(contrastRatio("#8A5300", "#F6F4EF"))).toBe("5.76:1");
    expect(formatRatio(contrastRatio("#767C84", "#F6F4EF"))).toBe("3.83:1");
  });
});
