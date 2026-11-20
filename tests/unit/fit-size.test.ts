import { describe, expect, it } from "vitest";
import { fitSize } from "@/components/world/textures";

/** The original shrink loop that fitSize replaces (performance work, 2026-11-20). */
function loop(width: (s: number) => number, max: number, start: number, min: number, step: number) {
  let size = start;
  while (width(size) > max && size > min) size -= step;
  return size;
}

describe("fitSize", () => {
  it("returns exactly what the shrink loop returned, in far fewer measurements", () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5000; i++) {
      // Text width grows with size but not perfectly linearly (hinting, rounding).
      const perPx = 2 + rnd() * 40;
      const bump = rnd() * 6;
      const width = (s: number) => Math.round(s * perPx + Math.sin(s) * bump);
      const step = rnd() < 0.5 ? 1 : 4;
      const start = Math.round(20 + rnd() * 200) + (rnd() < 0.3 ? 0.5 : 0);
      const min = 6 + Math.floor(rnd() * 30);
      const max = 50 + rnd() * 4000;
      let calls = 0;
      const counted = (s: number) => (calls++, width(s));
      expect(fitSize(counted, max, start, min, step)).toBe(loop(width, max, start, min, step));
      expect(calls).toBeLessThanOrEqual(12);
    }
  });
});
