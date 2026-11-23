import type { StationKind } from "./layout";
import type { WorldLocation } from "./location";
import type { PortalPhase } from "./portal-layout";

/**
 * Tiny mutable store shared by the canvas (read every frame, no React re-render)
 * and the HTML layer (subscribes to coarse changes only).
 */
export type Motion = "full" | "reduced";
export type Tier = "high" | "medium" | "low";

export type WorldState = {
  /** How the world is shown: undecided (before the capability check), 3D, or the readable layout. */
  view: "pending" | "world" | "flow";
  location: WorldLocation;
  /** Target rail progress in the tunnel, 0..1. */
  progress: number;
  /** Pointer / gyroscope look input, -1..1. */
  pointer: { x: number; y: number };
  /** Extra yaw from drag-to-look (radians): tunnel and rooms each keep their own. */
  yaw: number;
  nearDoor: string | null;
  /** Open station inside the current room (null = room overview). */
  station: StationKind | null;
  /** Selected era on a two-era room's chapter board (chapter number). */
  era: number | null;
  /** True while the camera is flying between places (inputs paused). */
  travelling: boolean;
  /** Incremented to make the camera jump to its target instead of gliding. */
  snap: number;
  /** Screen area covered by an open panel (px), so the camera can centre the scene beside it. */
  inset: { x: number; y: number };
  motion: Motion;
  tier: Tier;
  /** Touch screen (phones, tablets): their quality steps differ from desktop's. */
  touch: boolean;
  /** First-visit intro running. */
  intro: boolean;
  sound: boolean;
  /** Open gallery exhibit in the tunnel (panel state only: never in the URL or history). */
  exhibit: string | null;
  /** The tunnel pose before the exhibit opened; restored when it closes with Esc. */
  exhibitReturn: { progress: number; yaw: number } | null;
  /** Arrival portal phase (first tunnel visit of a session). */
  portal: PortalPhase;
  /** First tunnel visit of the session: the loader waits for "Enter the tunnel". */
  enterGate: boolean;
  /** Polite live-region text (location changes, stations, rooms in preparation). */
  announce: string;
};

type Listener = () => void;

const state: WorldState = {
  view: "pending",
  location: { kind: "tunnel", info: false },
  progress: 0,
  pointer: { x: 0, y: 0 },
  yaw: 0,
  nearDoor: null,
  station: null,
  era: null,
  travelling: false,
  snap: 0,
  inset: { x: 0, y: 0 },
  motion: "full",
  tier: "medium",
  touch: false,
  intro: false,
  sound: false,
  announce: "",
  portal: "off",
  enterGate: false,
  exhibit: null,
  exhibitReturn: null,
};
const listeners = new Set<Listener>();
let invalidator: (() => void) | null = null;

export const world = {
  get: () => state,
  /** Update fields; notify UI subscribers and request a canvas frame. */
  set(patch: Partial<WorldState>) {
    Object.assign(state, patch);
    listeners.forEach((l) => l());
    invalidator?.();
  },
  /** High-frequency update: no UI notification, still requests a frame. */
  poke(patch: Partial<WorldState>) {
    Object.assign(state, patch);
    invalidator?.();
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  setInvalidator(fn: (() => void) | null) {
    invalidator = fn;
  },
  invalidate() {
    invalidator?.();
  },
};
