import { clubs, type PlaceholderClub } from "@/content/placeholder";

/**
 * The world map (metres, three.js units). The tunnel runs along -Z; club rooms
 * physically exist behind their doors. Pure data + maths: no three.js imports,
 * so server components and unit tests can use it.
 */
export type Vec3 = [number, number, number];

export const CORRIDOR = {
  width: 4.2,
  height: 3.0,
  zStart: 3,
  zEnd: -96,
  eye: 1.65,
  railStart: 0,
  railEnd: -82,
} as const;

export type DoorSpec = {
  club: PlaceholderClub;
  side: -1 | 1;
  z: number;
  /** Whether this door leads into a built room (slice: Sporting CP + Manchester United). */
  hasRoom: boolean;
};

const club = (slug: string) => clubs.find((c) => c.slug === slug)!;

/** All five chapter doors, in career order along the tunnel. */
export const DOORS: DoorSpec[] = [
  { club: club("sporting-cp"), side: -1, z: -14, hasRoom: true },
  { club: club("manchester-united"), side: 1, z: -29, hasRoom: true },
  { club: club("real-madrid"), side: -1, z: -44, hasRoom: false },
  { club: club("juventus"), side: 1, z: -58, hasRoom: false },
  { club: club("al-nassr"), side: -1, z: -72, hasRoom: false },
];

/** Chapter 5 (the return) has a floor marker of its own, linked by a light trace to the United door. */
export const RETURN_MARKER = { chapter: 5, z: -65, toDoor: "manchester-united" } as const;
/** Reserved, unlit frame for a possible future Portugal chapter (no content). */
export const RESERVED_FRAME = { side: 1 as const, z: -84 };

export const DOOR_W = 1.0;
export const DOOR_H = 2.1;
/** Camera stands this far before a door (towards the entrance) when "at" it. */
export const DOOR_APPROACH = 3.6;

export function railZ(progress: number): number {
  return CORRIDOR.railStart + (CORRIDOR.railEnd - CORRIDOR.railStart) * progress;
}
export function progressForZ(z: number): number {
  const p = (z - CORRIDOR.railStart) / (CORRIDOR.railEnd - CORRIDOR.railStart);
  return Math.min(1, Math.max(0, p));
}
export function doorProgress(door: DoorSpec): number {
  return progressForZ(door.z + DOOR_APPROACH);
}
export function proximity(cameraZ: number, door: DoorSpec): number {
  const d = Math.abs(cameraZ - (door.z + DOOR_APPROACH));
  return Math.max(0, 1 - d / 7);
}
export function doorBySlug(slug: string): DoorSpec | undefined {
  return DOORS.find((d) => d.club.slug === slug);
}

// ---------- Rooms ----------

export const ROOM = { depth: 7, halfWidth: 2.5, height: 3.0 } as const;

/** Room-local coordinates → world: u = metres into the room from the door wall, v = along the tunnel axis. */
export function roomPoint(door: DoorSpec, u: number, y: number, v: number): Vec3 {
  return [door.side * (CORRIDOR.width / 2 + u), y, door.z + v];
}

export type StationKind = "chapter" | "seasons" | "stats" | "matches" | "match" | "exit";

export type StationSpec = {
  id: StationKind;
  /** Where the HTML hotspot label is anchored. */
  anchor: Vec3;
  /** Camera pose when this station is open. */
  pose: { pos: Vec3; look: Vec3 };
};

export type RoomSpec = { door: DoorSpec; stations: StationSpec[]; idle: { pos: Vec3; look: Vec3 } };

function station(
  door: DoorSpec,
  id: StationKind,
  au: number,
  ay: number,
  av: number,
  cu: number,
  cv: number,
): StationSpec {
  const anchor = roomPoint(door, au, ay, av);
  return { id, anchor, pose: { pos: roomPoint(door, cu, CORRIDOR.eye, cv), look: anchor } };
}

function buildRoom(slug: string, kinds: StationKind[]): RoomSpec {
  const door = doorBySlug(slug)!;
  const all: Record<StationKind, StationSpec> = {
    chapter: station(door, "chapter", ROOM.depth - 0.06, 1.75, 0, 3.4, 0),
    seasons: station(door, "seasons", 3.0, 1.65, ROOM.halfWidth - 0.06, 3.0, -0.7),
    stats: station(door, "stats", 3.0, 1.8, -ROOM.halfWidth + 0.06, 3.0, 0.7),
    matches: station(door, "matches", 5.4, 1.55, -ROOM.halfWidth + 0.06, 5.4, 0.6),
    match: station(door, "match", 5.4, 1.6, ROOM.halfWidth - 0.06, 5.4, -0.6),
    exit: station(door, "exit", 0.02, 2.35, 0, 2.6, 0),
  };
  return {
    door,
    stations: kinds.map((k) => all[k]),
    idle: {
      pos: roomPoint(door, 0.9, CORRIDOR.eye, 0),
      look: roomPoint(door, ROOM.depth, 1.45, 0),
    },
  };
}

export const ROOMS: Record<string, RoomSpec> = {
  "sporting-cp": buildRoom("sporting-cp", [
    "chapter",
    "seasons",
    "stats",
    "matches",
    "match",
    "exit",
  ]),
  "manchester-united": buildRoom("manchester-united", ["chapter", "stats", "exit"]),
};

/** Camera path from the tunnel rail through a door into the room (for the walk-in flight). */
export function doorwayPath(door: DoorSpec): Vec3[] {
  const W = CORRIDOR.width;
  return [
    [0, CORRIDOR.eye, door.z + DOOR_APPROACH],
    [door.side * (W / 2 - 1.2), CORRIDOR.eye, door.z + 0.4],
    [door.side * (W / 2 + 0.35), CORRIDOR.eye, door.z],
    ROOMS[door.club.slug]?.idle.pos ?? [door.side * (W / 2 + 1.4), CORRIDOR.eye, door.z],
  ];
}

/** World-space anchor for a door's HTML hotspot (above the door, on the corridor side). */
export function doorAnchor(door: DoorSpec): Vec3 {
  return [door.side * (CORRIDOR.width / 2 - 0.05), 2.45, door.z];
}
