/**
 * Tiny mutable store shared by the canvas (read every frame, no React re-render)
 * and the HTML overlay (subscribes to coarse changes only). Replaces zustand,
 * which the slice did not need.
 */
export type Motion = "full" | "reduced";
export type Tier = "high" | "medium" | "low";

export type TunnelState = {
  /** Target rail progress from native scroll, 0..1. */
  progress: number;
  /** Pointer position for head movement, -1..1 (0 when inactive). */
  pointer: { x: number; y: number };
  /** Slug of the nearest door within proximity, or null. */
  nearDoor: string | null;
  /** Slug of the door currently opening/closing, or null. */
  activeDoor: string | null;
  motion: Motion;
  tier: Tier;
  /** Global light level for the intro (0..1). */
  lights: number;
  /** True while the first-visit intro plays (shows the Skip button). */
  intro: boolean;
};

type Listener = () => void;

const state: TunnelState = {
  progress: 0,
  pointer: { x: 0, y: 0 },
  nearDoor: null,
  activeDoor: null,
  motion: "full",
  tier: "medium",
  lights: 1,
  intro: false,
};
const listeners = new Set<Listener>();
let invalidator: (() => void) | null = null;

export const tunnel = {
  get: () => state,
  /** Update fields; notify UI subscribers and request a canvas frame. */
  set(patch: Partial<TunnelState>) {
    Object.assign(state, patch);
    listeners.forEach((l) => l());
    invalidator?.();
  },
  /** Update without notifying UI (high-frequency inputs), still requests a frame. */
  poke(patch: Partial<TunnelState>) {
    Object.assign(state, patch);
    invalidator?.();
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** The canvas registers its invalidate() so inputs can request frames (frameloop="demand"). */
  setInvalidator(fn: (() => void) | null) {
    invalidator = fn;
  },
  invalidate() {
    invalidator?.();
  },
};
