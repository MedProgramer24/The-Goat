import { describe, expect, it } from "vitest";
import {
  CORRIDOR,
  DOOR_APPROACH,
  SLICE_DOORS,
  doorProgress,
  progressForZ,
  proximity,
  railZ,
} from "@/components/tunnel/layout";

describe("tunnel rail", () => {
  it("maps progress to rail z and back", () => {
    expect(railZ(0)).toBe(CORRIDOR.railStart);
    expect(railZ(1)).toBe(CORRIDOR.railEnd);
    for (const p of [0, 0.25, 0.5, 1]) expect(progressForZ(railZ(p))).toBeCloseTo(p, 10);
  });

  it("clamps progress to 0..1", () => {
    expect(progressForZ(100)).toBe(0);
    expect(progressForZ(-1000)).toBe(1);
  });

  it("slice has Sporting then Manchester United, on opposite walls, in order", () => {
    expect(SLICE_DOORS.map((d) => d.club.slug)).toEqual(["sporting-cp", "manchester-united"]);
    expect(SLICE_DOORS[0].side).toBe(-SLICE_DOORS[1].side);
    expect(doorProgress(SLICE_DOORS[0])).toBeLessThan(doorProgress(SLICE_DOORS[1]));
  });

  it("proximity is 1 at a door's approach point and fades with distance", () => {
    const d = SLICE_DOORS[0];
    expect(proximity(d.z + DOOR_APPROACH, d)).toBe(1);
    expect(proximity(d.z + DOOR_APPROACH + 3.5, d)).toBeCloseTo(0.5, 5);
    expect(proximity(d.z + DOOR_APPROACH + 20, d)).toBe(0);
  });
});
