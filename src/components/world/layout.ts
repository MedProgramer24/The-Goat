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

/** A room's inner size in metres: depth from the door wall, half its width, ceiling height. */
export type RoomDims = { depth: number; halfWidth: number; height: number };

/** The original shared box. Manchester United keeps it until its own redesign stage. */
export const ROOM: RoomDims = { depth: 7, halfWidth: 2.5, height: 3.0 };

/** Room-local coordinates → world: u = metres into the room from the door wall, v = along the tunnel axis. */
export function roomPoint(door: DoorSpec, u: number, y: number, v: number): Vec3 {
  return [door.side * (CORRIDOR.width / 2 + u), y, door.z + v];
}

export type StationKind = "chapter" | "seasons" | "stats" | "matches" | "match" | "exit";

export type StationSpec = {
  id: StationKind;
  /** Where the HTML hotspot label is anchored (the centre of the station's display face). */
  anchor: Vec3;
  /** Camera pose when this station is open. */
  pose: { pos: Vec3; look: Vec3 };
};

export type RoomSpec = {
  door: DoorSpec;
  dims: RoomDims;
  stations: StationSpec[];
  idle: { pos: Vec3; look: Vec3 };
};

/** Station placement in room-local terms: anchor (u, y, v) and camera (u, v) at eye height. */
type Place = { a: [number, number, number]; cam: [number, number] };

function buildRoom(
  slug: string,
  dims: RoomDims,
  kinds: StationKind[],
  places: Partial<Record<StationKind, Place>>,
): RoomSpec {
  const door = doorBySlug(slug)!;
  const stations = kinds.map((id) => {
    const { a, cam } = places[id]!;
    const anchor = roomPoint(door, a[0], a[1], a[2]);
    return {
      id,
      anchor,
      pose: { pos: roomPoint(door, cam[0], CORRIDOR.eye, cam[1]), look: anchor },
    };
  });
  return {
    door,
    dims,
    stations,
    idle: {
      pos: roomPoint(door, 0.9, CORRIDOR.eye, 0),
      look: roomPoint(door, dims.depth, 1.45, 0),
    },
  };
}

/**
 * Sporting CP, "the Academy Room" (docs/m2/08 §4): 7.5 × 6 × 3 m. Displays sit in bays
 * between the locker runs; the chapter board is on the back wall in a tile frame.
 */
export const SPORTING_ROOM: RoomDims = { depth: 7.5, halfWidth: 3, height: 3 };
export const SPORTING_BAYS = { near: 3.2, far: 5.5 } as const;
const SP = SPORTING_ROOM;
const sportingPlaces: Record<StationKind, Place> = {
  // Camera distances (owner request, 2026-11-17): each display fills most of the free view.
  chapter: { a: [SP.depth - 0.07, 1.72, 0], cam: [4.5, 0] },
  seasons: { a: [SPORTING_BAYS.near, 1.62, SP.halfWidth - 0.08], cam: [SPORTING_BAYS.near, 1.0] },
  stats: { a: [SPORTING_BAYS.near, 1.66, -SP.halfWidth + 0.1], cam: [SPORTING_BAYS.near, -1.1] },
  matches: { a: [SPORTING_BAYS.far, 1.55, -SP.halfWidth + 0.08], cam: [SPORTING_BAYS.far, -0.9] },
  // The TV stands out from the wall on its bracket: the anchor is the picture's face.
  match: { a: [SPORTING_BAYS.far, 1.62, SP.halfWidth - 0.72], cam: [SPORTING_BAYS.far, 0.63] },
  // Clear of the tunnel wall plane (u = 0) so its backing plate never shows through it.
  exit: { a: [0.06, 2.4, 0], cam: [2.8, 0] },
};

const legacyPlaces: Record<StationKind, Place> = {
  chapter: { a: [ROOM.depth - 0.06, 1.75, 0], cam: [3.4, 0] },
  seasons: { a: [3.0, 1.65, ROOM.halfWidth - 0.06], cam: [3.0, -0.7] },
  stats: { a: [3.0, 1.8, -ROOM.halfWidth + 0.06], cam: [3.0, 0.7] },
  matches: { a: [5.4, 1.55, -ROOM.halfWidth + 0.06], cam: [5.4, 0.6] },
  match: { a: [5.4, 1.6, ROOM.halfWidth - 0.06], cam: [5.4, -0.6] },
  exit: { a: [0.02, 2.35, 0], cam: [2.6, 0] },
};

export const ROOMS: Record<string, RoomSpec> = {
  "sporting-cp": buildRoom(
    "sporting-cp",
    SPORTING_ROOM,
    ["chapter", "seasons", "stats", "matches", "match", "exit"],
    sportingPlaces,
  ),
  "manchester-united": buildRoom(
    "manchester-united",
    ROOM,
    ["chapter", "stats", "exit"],
    legacyPlaces,
  ),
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
