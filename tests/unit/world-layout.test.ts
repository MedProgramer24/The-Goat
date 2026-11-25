import { describe, expect, it } from "vitest";
import { anchorPoint } from "@/components/world/anchors";
import {
  CORRIDOR,
  DOORS,
  DOOR_APPROACH,
  RETURN_MARKER,
  ROOMS,
  doorAnchor,
  doorBySlug,
  doorProgress,
  doorwayPath,
  progressForZ,
  proximity,
  railZ,
} from "@/components/world/layout";
import { parseLocation as parseWith, sameLocation } from "@/components/world/location";
import { allMatchPages } from "@/content/match-archive";

// The same slug → club map the world layout sends to the client.
const matchClub = Object.fromEntries(allMatchPages.map((m) => [m.slug, m.club]));
const parseLocation = (pathname: string) => parseWith(pathname, matchClub);
import { clubs } from "@/content/placeholder";

describe("tunnel rail", () => {
  it("maps progress to rail z and back, clamped to 0..1", () => {
    expect(railZ(0)).toBe(CORRIDOR.railStart);
    expect(railZ(1)).toBe(CORRIDOR.railEnd);
    for (const p of [0, 0.25, 0.5, 1]) expect(progressForZ(railZ(p))).toBeCloseTo(p, 10);
    expect(progressForZ(100)).toBe(0);
    expect(progressForZ(-1000)).toBe(1);
  });

  it("proximity is 1 at a door's approach point and fades with distance", () => {
    const d = DOORS[0];
    expect(proximity(d.z + DOOR_APPROACH, d)).toBe(1);
    expect(proximity(d.z + DOOR_APPROACH + 3.5, d)).toBeCloseTo(0.5, 5);
    expect(proximity(d.z + DOOR_APPROACH + 20, d)).toBe(0);
  });
});

describe("the world map", () => {
  it("has every chapter door in career order (five clubs, then Portugal), alternating walls", () => {
    expect(DOORS.map((d) => d.club.slug)).toEqual(clubs.map((c) => c.slug));
    for (let i = 1; i < DOORS.length; i++) {
      expect(DOORS[i].z).toBeLessThan(DOORS[i - 1].z);
      expect(DOORS[i].side).toBe(-DOORS[i - 1].side);
      expect(doorProgress(DOORS[i])).toBeGreaterThan(doorProgress(DOORS[i - 1]));
    }
  });

  it("places the return marker after the United door, and Portugal's door last before the pitch", () => {
    const united = doorBySlug(RETURN_MARKER.toDoor)!;
    expect(RETURN_MARKER.z).toBeLessThan(united.z);
    const portugal = doorBySlug("portugal")!;
    // The final chapter takes the frame reserved for it at z −84, on the right.
    expect(portugal).toMatchObject({ side: 1, z: -84 });
    expect(DOORS.at(-1)).toBe(portugal);
    expect(portugal.z).toBeGreaterThan(CORRIDOR.zEnd);
  });

  it("builds rooms behind every door: six stations at Sporting CP and Portugal, five at the others", () => {
    expect(Object.keys(ROOMS)).toEqual([
      "sporting-cp",
      "manchester-united",
      "real-madrid",
      "juventus",
      "al-nassr",
      "portugal",
    ]);
    expect(ROOMS.portugal.stations.map((s) => s.id)).toEqual([
      "chapter",
      "honours",
      "stats",
      "matches",
      "match",
      "exit",
    ]);
    expect(ROOMS.juventus.stations.map((s) => s.id)).toEqual([
      "chapter",
      "stats",
      "matches",
      "match",
      "exit",
    ]);
    expect(ROOMS["real-madrid"].stations.map((s) => s.id)).toEqual([
      "chapter",
      "stats",
      "matches",
      "match",
      "exit",
    ]);
    expect(ROOMS["sporting-cp"].stations.map((s) => s.id)).toEqual([
      "chapter",
      "seasons",
      "stats",
      "matches",
      "match",
      "exit",
    ]);
    // The match wall and screen fill the bay reserved in the design (owner, 2026-11-17).
    expect(ROOMS["manchester-united"].stations.map((s) => s.id)).toEqual([
      "chapter",
      "stats",
      "matches",
      "match",
      "exit",
    ]);
    for (const d of DOORS) expect(d.hasRoom).toBe(Boolean(ROOMS[d.club.slug]));
  });

  it("keeps every room's stations and camera poses inside the room", () => {
    for (const room of Object.values(ROOMS)) {
      const { door, dims } = room;
      const inside = ([x, y, z]: number[], margin = 0) => {
        const u = door.side * x - CORRIDOR.width / 2;
        const v = z - door.z;
        return (
          u >= -margin &&
          u <= dims.depth + margin &&
          Math.abs(v) <= dims.halfWidth + margin &&
          y > 0 &&
          y < dims.height
        );
      };
      for (const s of room.stations) {
        expect(inside(s.anchor, 0.01)).toBe(true);
        expect(inside(s.pose.pos)).toBe(true);
      }
      expect(inside(room.idle.pos)).toBe(true);
    }
  });

  it("rooms on either side do not overlap each other or the next door's room", () => {
    const rooms = Object.values(ROOMS);
    for (let i = 0; i < rooms.length; i++)
      for (let j = i + 1; j < rooms.length; j++) {
        const a = rooms[i].door,
          b = rooms[j].door;
        const apart =
          a.side !== b.side ||
          Math.abs(a.z - b.z) > rooms[i].dims.halfWidth + rooms[j].dims.halfWidth;
        expect(apart).toBe(true);
      }
  });

  it("walks the doorway from the rail, through the threshold, into the room", () => {
    const door = doorBySlug("sporting-cp")!;
    const path = doorwayPath(door);
    expect(path[0][0]).toBe(0);
    expect(path[path.length - 1]).toEqual(ROOMS["sporting-cp"].idle.pos);
    // Crosses the wall plane at the door.
    expect(Math.abs(path[2][0])).toBeGreaterThan(CORRIDOR.width / 2);
    expect(path[2][2]).toBe(door.z);
  });

  it("resolves hotspot anchors", () => {
    expect(anchorPoint("door:juventus")?.kind).toBe("door");
    expect(anchorPoint("station:sporting-cp:matches")?.kind).toBe("station");
    expect(anchorPoint("station:manchester-united:seasons")).toBeNull();
    expect(anchorPoint("title")?.kind).toBe("label");
    expect(anchorPoint("nope")).toBeNull();
  });
});

describe("URL → world location", () => {
  it("maps each address to its place in the world", () => {
    expect(parseLocation("/en")).toEqual({ kind: "tunnel", info: false });
    expect(parseLocation("/en/about")).toEqual({ kind: "tunnel", info: true });
    expect(parseLocation("/en/clubs/sporting-cp")).toEqual({
      kind: "room",
      club: "sporting-cp",
      match: null,
    });
    expect(parseLocation("/en/matches/2002-10-07-sporting-cp-moreirense")).toEqual({
      kind: "room",
      club: "sporting-cp",
      match: "2002-10-07-sporting-cp-moreirense",
    });
  });

  it("treats unknown clubs as the tunnel", () => {
    expect(parseLocation("/en/clubs/not-a-club")).toEqual({ kind: "tunnel", info: false });
  });

  it("compares locations", () => {
    expect(sameLocation(parseLocation("/en"), parseLocation("/en/"))).toBe(true);
    expect(sameLocation(parseLocation("/en"), parseLocation("/en/about"))).toBe(false);
    expect(
      sameLocation(
        parseLocation("/en/clubs/sporting-cp"),
        parseLocation("/en/matches/2002-10-26-boavista-sporting-cp"),
      ),
    ).toBe(false);
  });
});

describe("the end door (owner request, 2026-11-25)", () => {
  it("closes the tunnel's end on its axis, near from the end of the walk", () => {
    const door = doorBySlug("end")!;
    expect(door.end).toBe(true);
    expect(door.hasRoom).toBe(false);
    expect(door.z).toBe(CORRIDOR.zEnd);
    expect(proximity(CORRIDOR.railEnd, door)).toBeGreaterThan(0.35);
    expect(doorAnchor(door)[0]).toBe(0);
  });

  it("is not a room: no room, no address", () => {
    expect(ROOMS.end).toBeUndefined();
    expect(parseLocation("/en/hall")).toEqual({ kind: "tunnel", info: false });
  });
});
