import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  exhibitViewZ,
  exhibits,
  frameCentreY,
  frameSize,
  type LicensedImage,
} from "@/content/gallery";
import { anchorPoint } from "@/components/world/anchors";
import { CORRIDOR, DOORS, DOOR_W, RESERVED_FRAME, RETURN_MARKER } from "@/components/world/layout";

const doorOf = (chapter: number) => DOORS.find((d) => d.club.chapters[0] === chapter) ?? null;

describe("museum gallery layout (approved proposal, docs/m2/05)", () => {
  it("has 29 frames across the six chapters", () => {
    expect(exhibits).toHaveLength(29);
    const per = Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map((n) => [n, exhibits.filter((x) => x.chapter === n).length]),
    );
    expect(per).toEqual({ 1: 6, 2: 6, 3: 6, 4: 5, 5: 3, 6: 3 });
    expect(new Set(exhibits.map((x) => x.id)).size).toBe(29);
  });

  it("is chronological along the walk", () => {
    const byDepth = [...exhibits].sort((a, b) => b.z - a.z);
    for (let i = 1; i < byDepth.length; i++)
      expect(byDepth[i].chapter).toBeGreaterThanOrEqual(byDepth[i - 1].chapter);
  });

  it("places each chapter's photographs before its own door and after the previous one", () => {
    for (const x of exhibits) {
      const door = doorOf(x.chapter);
      const prev = DOORS.filter((d) => d.z > (door?.z ?? RETURN_MARKER.z)).at(-1);
      if (x.chapter === 6 && x.size === "centre") {
        // The finale centrepiece stands after the last door, before the pitch.
        expect(x.z).toBeLessThan(doorOf(6)!.z);
        expect(x.z).toBeGreaterThan(CORRIDOR.railEnd);
        continue;
      }
      if (x.chapter === 5) {
        // The return has no door of its own: its collection sits between door 4 and the return marker.
        expect(x.z).toBeLessThan(doorOf(4)!.z);
        expect(x.z).toBeGreaterThan(RETURN_MARKER.z);
        continue;
      }
      expect(x.z, x.id).toBeGreaterThan(door!.z);
      if (prev) expect(x.z, x.id).toBeLessThan(prev.z);
    }
  });

  it("keeps clear of every door (1.8 m on its wall, 1.0 m opposite) and the reserved frame", () => {
    for (const x of exhibits) {
      const half = frameSize(x)[0] / 2;
      for (const d of DOORS) {
        const gap = Math.abs(x.z - d.z) - half - DOOR_W / 2;
        const min = d.side === x.side ? 1.8 - DOOR_W / 2 : 1.0 - DOOR_W / 2;
        expect(gap, `${x.id} vs ${d.club.slug}`).toBeGreaterThanOrEqual(min);
      }
      if (x.side === RESERVED_FRAME.side)
        expect(Math.abs(x.z - RESERVED_FRAME.z) - half).toBeGreaterThan(1.5);
    }
  });

  it("frames on the same wall never overlap", () => {
    for (const a of exhibits)
      for (const b of exhibits) {
        if (a === b || a.side !== b.side) continue;
        const gap = Math.abs(a.z - b.z) - frameSize(a)[0] / 2 - frameSize(b)[0] / 2;
        expect(gap, `${a.id} / ${b.id}`).toBeGreaterThan(0.1);
      }
  });

  it("hangs between 0.7 m and 2.62 m, clear of the skirting and the cable tray (2.65 m)", () => {
    for (const x of exhibits) {
      const [, h] = frameSize(x);
      expect(frameCentreY(x) - h / 2).toBeGreaterThanOrEqual(0.7);
      expect(frameCentreY(x) + h / 2).toBeLessThanOrEqual(2.62);
    }
  });

  it("puts each door's centrepiece on the wall opposite that door", () => {
    for (const n of [1, 2, 3, 4]) {
      const centres = exhibits.filter((x) => x.chapter === n && x.size === "centre");
      expect(centres).toHaveLength(1);
      expect(centres[0].side).toBe(-doorOf(n)!.side);
    }
  });

  it("stands the camera on the rail when an exhibit is open", () => {
    for (const x of exhibits) {
      const z = exhibitViewZ(x);
      expect(z).toBeLessThanOrEqual(CORRIDOR.railStart);
      expect(z).toBeGreaterThanOrEqual(CORRIDOR.railEnd);
    }
  });

  it("anchors a caption under every frame", () => {
    for (const x of exhibits) {
      const a = anchorPoint(`exhibit:${x.id}`);
      expect(a?.kind).toBe("exhibit");
      expect(a!.point[1]).toBeLessThan(frameCentreY(x) - frameSize(x)[1] / 2);
    }
  });
});

describe("authenticity rules", () => {
  it("shows only photographs the owner approved, and fills every frame", () => {
    const approved = [
      // Shortlist recommended set (2026-11-15)
      ...["G1", "G5", "G6", "G9", "G10", "G11", "G12", "G15", "G16", "G17"],
      ...["G18", "G19", "G20", "G21", "G22"],
      // Second set filling the remaining frames (2026-11-16)
      ...["S1", "S2", "S3", "S4", "S5", "M1", "M2", "M3", "R1", "R3", "R4", "J1", "J3", "N2"],
    ];
    const used = exhibits.flatMap((x) => (x.image ? [x.image.shortlistId] : []));
    expect([...used].sort()).toEqual([...approved].sort());
    expect(exhibits.filter((x) => !x.image)).toEqual([]);
  });

  it("serves each approved photograph from the project, uncropped, in a frame of its orientation", () => {
    for (const x of exhibits) {
      if (!x.image) continue;
      expect(existsSync(join("public", x.image.src)), x.image.src).toBe(true);
      expect(x.image.src).toMatch(/^\/gallery\/[a-z0-9-]+\.jpg$/);
      const portraitPhoto = x.image.height > x.image.width;
      const [w, h] = frameSize(x);
      expect(h > w, x.id).toBe(portraitPhoto);
    }
  });

  it("shows no unverified years", () => {
    expect(exhibits.filter((x) => x.year !== null)).toEqual([]);
  });

  it("refuses any photograph without a complete licence record", () => {
    const complete = (img: LicensedImage) =>
      [img.src, img.author, img.licence, img.licenceUrl, img.sourceUrl, img.attribution].every(
        (v) => typeof v === "string" && v.trim().length > 0,
      ) &&
      /^https:\/\//.test(img.licenceUrl) &&
      /^https:\/\//.test(img.sourceUrl);
    for (const x of exhibits) if (x.image) expect(complete(x.image), x.id).toBe(true);
  });
});
