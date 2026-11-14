/**
 * M3 art-direction palette (proposal docs/m3/01, approved). Style-lab only for
 * now; the app's global tokens are unchanged until the design system is adopted.
 *
 * `against` + `min` let the style lab show live contrast and let unit tests
 * enforce WCAG thresholds: 4.5 for text, 3 for UI boundaries, 0 for surfaces.
 */
export type Token = {
  name: string;
  hex: string;
  role: "surface" | "text" | "accent" | "boundary" | "decorative";
  against?: string;
  min: number;
};

export const tunnelTokens: Token[] = [
  { name: "tunnel", hex: "#0B0C0D", role: "surface", min: 0 },
  { name: "surface", hex: "#131517", role: "surface", min: 0 },
  { name: "raised", hex: "#1C1F22", role: "surface", min: 0 },
  { name: "floodlight", hex: "#F2EFE8", role: "text", against: "#0B0C0D", min: 4.5 },
  { name: "chalk", hex: "#9BA1A9", role: "text", against: "#1C1F22", min: 4.5 },
  { name: "sodium", hex: "#E2A23A", role: "accent", against: "#131517", min: 4.5 },
  { name: "seam", hex: "#3A3F45", role: "decorative", min: 0 },
  { name: "seam-strong", hex: "#5C636B", role: "boundary", against: "#0B0C0D", min: 3 },
];

export const programmeTokens: Token[] = [
  { name: "paper", hex: "#F6F4EF", role: "surface", min: 0 },
  { name: "ink", hex: "#15171A", role: "text", against: "#F6F4EF", min: 4.5 },
  { name: "graphite", hex: "#50565E", role: "text", against: "#F6F4EF", min: 4.5 },
  { name: "sodium-deep", hex: "#8A5300", role: "accent", against: "#F6F4EF", min: 4.5 },
  { name: "rule", hex: "#767C84", role: "boundary", against: "#F6F4EF", min: 3 },
];
