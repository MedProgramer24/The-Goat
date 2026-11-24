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
  /** The chapter's club, or (the Hall of Trophies) a place that is not a club. */
  club: Omit<PlaceholderClub, "slug"> & { slug: string };
  side: -1 | 1;
  z: number;
  /** Whether this door leads into a built room (slice: Sporting CP + Manchester United). */
  hasRoom: boolean;
  /**
   * The Hall of Trophies' door closes the tunnel's end (it faces the visitor, on the tunnel's
   * axis) instead of standing in a side wall. Its room runs on along the tunnel (-z).
   */
  end?: true;
  /** How far before the door the camera stands "at" it (default DOOR_APPROACH). */
  approach?: number;
};

const club = (slug: string) => clubs.find((c) => c.slug === slug)!;

/** Every chapter door, in career order along the tunnel: five clubs, then Portugal (A-004). */
export const DOORS: DoorSpec[] = [
  { club: club("sporting-cp"), side: -1, z: -14, hasRoom: true },
  { club: club("manchester-united"), side: 1, z: -29, hasRoom: true },
  { club: club("real-madrid"), side: -1, z: -44, hasRoom: true },
  { club: club("juventus"), side: 1, z: -58, hasRoom: true },
  { club: club("al-nassr"), side: -1, z: -72, hasRoom: true },
  // The final chapter takes the frame that was reserved for it, last before the pitch.
  { club: club("portugal"), side: 1, z: -84, hasRoom: true },
];

/** Chapter 5 (the return) has a floor marker of its own, linked by a light trace to the United door. */
export const RETURN_MARKER = { chapter: 5, z: -65, toDoor: "manchester-united" } as const;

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
  return progressForZ(door.z + (door.approach ?? DOOR_APPROACH));
}
export function proximity(cameraZ: number, door: DoorSpec): number {
  const d = Math.abs(cameraZ - (door.z + (door.approach ?? DOOR_APPROACH)));
  return Math.max(0, 1 - d / 7);
}

/**
 * The Hall of Trophies (owner request, 2026-11-24): a gold double door closing the tunnel's end,
 * where the floodlit pitch was. Its room holds every title and award, and the gold statue.
 */
export const HALL_DOOR: DoorSpec = {
  club: { slug: "hall", name: "Hall of Trophies", chapters: [], tint: "#b8923f" },
  side: 1,
  z: CORRIDOR.zEnd,
  hasRoom: true,
  end: true,
  // The walk ends at railEnd: the door is "near" from there.
  approach: CORRIDOR.railEnd - CORRIDOR.zEnd - 0.5,
};
export function doorBySlug(slug: string): DoorSpec | undefined {
  return slug === "hall" ? HALL_DOOR : DOORS.find((d) => d.club.slug === slug);
}

// ---------- Rooms ----------

/** A room's inner size in metres: depth from the door wall, half its width, ceiling height. */
export type RoomDims = { depth: number; halfWidth: number; height: number };

/** The original shared box. Manchester United keeps it until its own redesign stage. */
export const ROOM: RoomDims = { depth: 7, halfWidth: 2.5, height: 3.0 };

/** Room-local coordinates → world: u = metres into the room from the door wall, v = along the tunnel axis. */
export function roomPoint(door: DoorSpec, u: number, y: number, v: number): Vec3 {
  // The end door: u runs on along the tunnel (-z), v across it (+x). A rotation, not a mirror.
  if (door.end) return [v, y, door.z - u];
  return [door.side * (CORRIDOR.width / 2 + u), y, door.z + v];
}

/** World Y angle of a room-local Y angle (room-local plane rotations into world space). */
export function worldAngle(door: DoorSpec, local: number) {
  if (door.end) return local + Math.PI / 2;
  return door.side > 0 ? local : -local;
}

export type StationKind =
  | "chapter"
  | "seasons"
  | "stats"
  | "matches"
  | "match"
  | "exit"
  /** The national team's honours vitrine (Portugal). */
  | "honours"
  /** The Hall of Trophies: the statue, one vitrine per team, and the individual awards. */
  | "statue"
  | "trophies-sporting-cp"
  | "trophies-manchester-united"
  | "trophies-real-madrid"
  | "trophies-juventus"
  | "trophies-al-nassr"
  | "trophies-portugal"
  | "awards";

export type StationSpec = {
  id: StationKind;
  /** Where the HTML hotspot label is anchored (the centre of the station's display face). */
  anchor: Vec3;
  /** Camera pose when this station is open. */
  pose: { pos: Vec3; look: Vec3 };
  /**
   * World Y rotation of the station's display (a plane facing +z before rotation), for rooms
   * whose displays do not hang on the four walls (Portugal's round room). Else: FACE_OF.
   */
  angle?: number;
};

export type RoomSpec = {
  door: DoorSpec;
  dims: RoomDims;
  stations: StationSpec[];
  idle: { pos: Vec3; look: Vec3 };
};

/**
 * Station placement in room-local terms: anchor (u, y, v) and camera (u, v) at eye height.
 * `face`: room-local Y rotation of the display (round rooms); mirrored for left-hand doors.
 */
type Place = {
  a: [number, number, number];
  cam: [number, number];
  face?: number;
  /** Where the camera looks, when not at the anchor (room-local u, y, v). */
  look?: [number, number, number];
  /** The camera's height, when not at eye level. */
  camY?: number;
};

function buildRoom(
  slug: string,
  dims: RoomDims,
  kinds: StationKind[],
  places: Partial<Record<StationKind, Place>>,
): RoomSpec {
  const door = doorBySlug(slug)!;
  const stations = kinds.map((id) => {
    const { a, cam, face, look, camY } = places[id]!;
    const anchor = roomPoint(door, a[0], a[1], a[2]);
    return {
      id,
      anchor,
      pose: {
        pos: roomPoint(door, cam[0], camY ?? CORRIDOR.eye, cam[1]),
        look: look ? roomPoint(door, look[0], look[1], look[2]) : anchor,
      },
      ...(face === undefined ? {} : { angle: worldAngle(door, face) }),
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
const sportingPlaces: Partial<Record<StationKind, Place>> = {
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

/**
 * Manchester United, "the Home Room" (docs/m2/08 §5): 9 × 7 × 3.2 m. A straight section by
 * the door (brick) opens into a horseshoe apse of radius 3.5 m (oak and open cubbies). The
 * chapter board stands at the apex; statistics, the match wall and the flat-screen TV use the
 * brick bays near the door (the bay reserved in the design now holds the match wall).
 */
export const UNITED_ROOM: RoomDims = { depth: 9, halfWidth: 3.5, height: 3.2 };
/** The apse: centre (u) and radius. The straight section runs from the door to its centre. */
export const UNITED_APSE = { u: 5.5, r: 3.5 } as const;
const MU = UNITED_ROOM;
const unitedPlaces: Partial<Record<StationKind, Place>> = {
  chapter: { a: [MU.depth - 0.5, 1.8, 0], cam: [5.6, 0] },
  stats: { a: [1.2, 1.72, -MU.halfWidth + 0.1], cam: [1.2, -1.7] },
  matches: { a: [3.3, 1.6, -MU.halfWidth + 0.08], cam: [3.3, -1.45] },
  // A wall-mounted flat screen: the anchor is the picture's face.
  match: { a: [3.3, 1.68, MU.halfWidth - 0.12], cam: [3.3, 1.5] },
  seasons: { a: [2.6, 1.68, MU.halfWidth - 0.12], cam: [2.6, 1.5] },
  exit: { a: [0.06, 2.5, 0], cam: [3.0, 0] },
};

/**
 * Real Madrid, "The Hall" (docs/m2/09 §1, owner go-ahead 2026-11-17): a white limestone nave
 * 10 × 6 m under a segmental barrel vault (walls to 3.0 m, crown 4.2 m), with a two-step dais at
 * the far end for the chapter slab. Glass match wall and LED ribbon on one side, a screen
 * recessed in the stone on the other.
 */
export const REAL_ROOM: RoomDims = { depth: 10, halfWidth: 3, height: 4.2 };
/** Where the vault springs from the walls, and the dais (from u, height). */
export const REAL_HALL = { spring: 3.0, daisFrom: 8.4, daisHeight: 0.3 } as const;
const RM = REAL_ROOM;
const realPlaces: Partial<Record<StationKind, Place>> = {
  chapter: { a: [RM.depth - 0.62, 2.1, 0], cam: [6.6, 0] },
  matches: { a: [2.9, 1.6, -RM.halfWidth + 0.08], cam: [2.9, -0.95] },
  // The LED ribbon runs above the lockers.
  stats: { a: [6.0, 2.66, -RM.halfWidth + 0.06], cam: [6.0, 0.9] },
  // A screen recessed in the stone: the anchor is the picture's face.
  match: { a: [4.1, 1.62, RM.halfWidth - 0.05], cam: [4.1, 1.15] },
  seasons: { a: [4.1, 1.62, RM.halfWidth - 0.05], cam: [4.1, 1.15] },
  exit: { a: [0.06, 2.55, 0], cam: [3.2, 0] },
};

/**
 * Portugal, "The Captain's Room" (docs/m2/12, owner approval 2026-11-19): a low vestibule from
 * the door, then a round room of 14 arched bays under a coffered saucer dome with an oculus.
 * The honours vitrine stands at the centre; the chapter board in the captain's niche on the axis.
 */
export const PORTUGAL_ROTUNDA = {
  /** Vestibule from the door wall: length, width, height. */
  vestibule: { len: 2.4, w: 2.4, h: 2.7 },
  /** Wall face distance from the centre (the 14-sided plan's apothem), and the number of bays. */
  r: 4.5,
  sides: 14,
  /** Cornice height, dome rise, oculus radius. */
  wall: 4.2,
  rise: 2.6,
  oculus: 1.1,
  /** Niche depth (cubbies and station bays) and the captain's niche, deeper. */
  niche: 0.5,
  captain: 0.7,
} as const;
const PR = PORTUGAL_ROTUNDA;
/** The rotunda's centre, metres into the room from the door wall. */
export const PORTUGAL_CENTRE = PR.vestibule.len + PR.r;
/** Room-local (u, v) at radius r from the centre toward bay k (bay 0 is the entry). */
export function bayPoint(k: number, r: number): [number, number] {
  const t = (k * 2 * Math.PI) / PR.sides;
  return [PORTUGAL_CENTRE - r * Math.cos(t), -r * Math.sin(t)];
}
/** Room-local Y rotation that turns a display (+z) toward the centre from bay k. */
export function bayFace(k: number) {
  const t = (k * 2 * Math.PI) / PR.sides;
  return Math.atan2(Math.cos(t), Math.sin(t));
}
/** Which bay holds which station (cubbies take the rest; bay 0 is the way in). */
export const PORTUGAL_BAYS = { stats: 3, match: 10, matches: 11, chapter: 7 } as const;
export const PORTUGAL_ROOM: RoomDims = {
  depth: PORTUGAL_CENTRE + PR.r / Math.cos(Math.PI / PR.sides) + PR.captain + 0.1,
  // Out to the back of the side niches.
  halfWidth: PR.r + PR.niche + 0.1,
  height: PR.wall + PR.rise,
};
const bayPlace = (k: number, y: number, back: number, cam: number): Place => {
  const [u, v] = bayPoint(k, PR.r + back - 0.04);
  const [cu, cv] = bayPoint(k, cam);
  return { a: [u, y, v], cam: [cu, cv], face: bayFace(k) };
};
// Camera radii (owner request, 2026-11-23): close enough that each display fills the view as in
// the Home Room (the bays' faces are at about 5 m from the centre).
const portugalPlaces: Partial<Record<StationKind, Place>> = {
  chapter: bayPlace(PORTUGAL_BAYS.chapter, 1.55, PR.captain, 2.8),
  stats: bayPlace(PORTUGAL_BAYS.stats, 1.6, PR.niche, 3.4),
  matches: bayPlace(PORTUGAL_BAYS.matches, 1.55, PR.niche, 3.25),
  match: bayPlace(PORTUGAL_BAYS.match, 1.65, PR.niche, 3.5),
  // The engraved plate on the vitrine's drum, facing the way in; the camera looks at the trophies
  // above it (not down at the plate), so the view stays level.
  honours: {
    a: [PORTUGAL_CENTRE - 0.815, 0.6, 0],
    cam: [PORTUGAL_CENTRE - 2.7, 0],
    face: bayFace(0) + Math.PI,
    look: [PORTUGAL_CENTRE, 1.25, 0],
  },
  // Over the arch to the vestibule, seen from inside the rotunda.
  exit: {
    a: [PR.vestibule.len + 0.03, 3.15, 0],
    cam: [PORTUGAL_CENTRE - 1.2, 0],
    face: Math.PI / 2,
  },
};

/**
 * The Hall of Trophies (owner request, 2026-11-24): a black marble and walnut hall past the
 * tunnel's end. The gold statue stands at its centre; one lit vitrine per team along the side
 * walls, in career order (left from the door, then right from the far end); the individual
 * awards on the back wall.
 */
export const HALL_ROOM: RoomDims = { depth: 16, halfWidth: 6.5, height: 6 };
export const HALL = {
  /** The statue's centre (u) and its plinth's height. */
  statueU: 8.4,
  plinth: 1.05,
  /** Vitrines: centres along the walls (u), width, height, depth out from the wall. */
  vitrineU: [3.9, 8.4, 12.9],
  vitrine: { w: 2.6, h: 2.15, base: 0.55, depth: 0.6 },
  /** The title plate above each vitrine (the station's board). */
  plateY: 3.2,
} as const;
const HR = HALL_ROOM;
/** Which vitrine holds which team: [side of the hall (−1 left, +1 right), index along it]. */
export const HALL_VITRINES: Record<string, [-1 | 1, number]> = {
  "sporting-cp": [-1, 0],
  "manchester-united": [-1, 1],
  "real-madrid": [-1, 2],
  juventus: [1, 2],
  "al-nassr": [1, 1],
  portugal: [1, 0],
};
const vitrinePlace = (slug: string): Place => {
  const [side, i] = HALL_VITRINES[slug];
  const u = HALL.vitrineU[i];
  const front = side * (HR.halfWidth - HALL.vitrine.depth - 0.01);
  return {
    a: [u, HALL.plateY, front],
    cam: [u, side * (HR.halfWidth - HALL.vitrine.depth - 2.9)],
    look: [u, 2.0, front],
    // A left-wall (v−) vitrine faces +v; a right-wall one faces −v.
    face: side < 0 ? 0 : Math.PI,
  };
};
const hallPlaces: Partial<Record<StationKind, Place>> = {
  // The name plate on the plinth's front; the camera looks up at the statue above it.
  statue: {
    a: [HALL.statueU - 0.66, 0.62, 0],
    cam: [HALL.statueU - 4.6, 0],
    look: [HALL.statueU, 2.15, 0],
    face: -Math.PI / 2,
  },
  "trophies-sporting-cp": vitrinePlace("sporting-cp"),
  "trophies-manchester-united": vitrinePlace("manchester-united"),
  "trophies-real-madrid": vitrinePlace("real-madrid"),
  "trophies-juventus": vitrinePlace("juventus"),
  "trophies-al-nassr": vitrinePlace("al-nassr"),
  "trophies-portugal": vitrinePlace("portugal"),
  // The awards wall: its title plate high on the back wall, the gold balls and boots below.
  awards: {
    // In front of its walnut backing board (whose face is 6 cm from the wall).
    a: [HR.depth - 0.07, 3.55, 0],
    cam: [HR.depth - 5.9, 0],
    camY: 1.9,
    look: [HR.depth, 2.1, 0],
    face: -Math.PI / 2,
  },
  // Over the doorway, seen from inside.
  exit: { a: [0.04, 3.55, 0], cam: [5.2, 0], face: Math.PI / 2 },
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
    UNITED_ROOM,
    ["chapter", "stats", "matches", "match", "exit"],
    unitedPlaces,
  ),
  "real-madrid": buildRoom(
    "real-madrid",
    REAL_ROOM,
    ["chapter", "stats", "matches", "match", "exit"],
    realPlaces,
  ),
  // Juventus: the Home Room's architecture in Juventus's materials (owner decision, 2026-11-19).
  juventus: buildRoom(
    "juventus",
    UNITED_ROOM,
    ["chapter", "stats", "matches", "match", "exit"],
    unitedPlaces,
  ),
  // Al Nassr: the Home Room's architecture in Al Nassr's materials (owner decision, 2026-11-19).
  "al-nassr": buildRoom(
    "al-nassr",
    UNITED_ROOM,
    ["chapter", "stats", "matches", "match", "exit"],
    unitedPlaces,
  ),
  portugal: buildRoom(
    "portugal",
    PORTUGAL_ROOM,
    ["chapter", "honours", "stats", "matches", "match", "exit"],
    portugalPlaces,
  ),
  hall: buildRoom(
    "hall",
    HALL_ROOM,
    [
      "statue",
      "trophies-sporting-cp",
      "trophies-manchester-united",
      "trophies-real-madrid",
      "trophies-juventus",
      "trophies-al-nassr",
      "trophies-portugal",
      "awards",
      "exit",
    ],
    hallPlaces,
  ),
};

/** Camera path from the tunnel rail through a door into the room (for the walk-in flight). */
export function doorwayPath(door: DoorSpec): Vec3[] {
  const W = CORRIDOR.width;
  if (door.end)
    return [
      [0, CORRIDOR.eye, door.z + (door.approach ?? DOOR_APPROACH)],
      [0, CORRIDOR.eye, door.z + 1.4],
      [0, CORRIDOR.eye, door.z - 0.6],
      ROOMS[door.club.slug]?.idle.pos ?? [0, CORRIDOR.eye, door.z - 2],
    ];
  return [
    [0, CORRIDOR.eye, door.z + DOOR_APPROACH],
    [door.side * (W / 2 - 1.2), CORRIDOR.eye, door.z + 0.4],
    [door.side * (W / 2 + 0.35), CORRIDOR.eye, door.z],
    ROOMS[door.club.slug]?.idle.pos ?? [door.side * (W / 2 + 1.4), CORRIDOR.eye, door.z],
  ];
}

/** World-space anchor for a door's HTML hotspot (above the door, on the corridor side). */
export function doorAnchor(door: DoorSpec): Vec3 {
  if (door.end) return [0, DOOR_H + 0.75, door.z + 0.1];
  return [door.side * (CORRIDOR.width / 2 - 0.05), 2.45, door.z];
}
