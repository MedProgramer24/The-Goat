import { clubs, type PlaceholderClub } from "@/content/placeholder";

/**
 * Corridor layout for the M2 vertical slice (metres, three.js units).
 * The corridor runs along -Z; the camera rail is the centre line at eye height.
 * Slice scope: the first stretch with two doors (owner-approved).
 */
export const CORRIDOR = {
  width: 4.2,
  height: 3.0,
  /** Back wall (dressing-room end) and far end of the built geometry. */
  zStart: 3,
  zEnd: -78,
  eye: 1.65,
  /** Camera rail range mapped from progress 0..1. */
  railStart: 0,
  railEnd: -36,
} as const;

export type DoorSpec = {
  club: PlaceholderClub;
  /** Wall side: -1 = left (x < 0), +1 = right. */
  side: -1 | 1;
  /** Door centre along the corridor. */
  z: number;
};

const bySlug = (slug: string) => clubs.find((c) => c.slug === slug)!;

export const SLICE_DOORS: DoorSpec[] = [
  { club: bySlug("sporting-cp"), side: -1, z: -14 },
  { club: bySlug("manchester-united"), side: 1, z: -29 },
];

/** Camera stands this far before a door (towards the entrance) when "at" it. */
export const DOOR_APPROACH = 3.6;

export function railZ(progress: number): number {
  return CORRIDOR.railStart + (CORRIDOR.railEnd - CORRIDOR.railStart) * progress;
}

export function progressForZ(z: number): number {
  const p = (z - CORRIDOR.railStart) / (CORRIDOR.railEnd - CORRIDOR.railStart);
  return Math.min(1, Math.max(0, p));
}

/** Rail progress at which the camera is "at" a door. */
export function doorProgress(door: DoorSpec): number {
  return progressForZ(door.z + DOOR_APPROACH);
}

/** 0..1 closeness of the camera (rail z) to a door; 1 = at the approach point. */
export function proximity(cameraZ: number, door: DoorSpec): number {
  const d = Math.abs(cameraZ - (door.z + DOOR_APPROACH));
  return Math.max(0, 1 - d / 7);
}
