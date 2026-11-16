/**
 * The arrival chamber and its airlock portal, in world units (metres). The
 * portal sits exactly where the career tunnel begins (z = +3), so the camera
 * passes from the chamber straight into the tunnel without any cut.
 * Pure data + maths (no three.js), shared by the scene, the camera and tests.
 */
import { CORRIDOR } from "./layout";

export const PORTAL = {
  /** Plane of the bulkhead: the tunnel's entrance. */
  z: CORRIDOR.zStart,
  /** Height of the portal's centre above the floor. */
  cy: 1.75,
  /** Radius of the open doorway. */
  hole: 2.15,
  /** Radius of the door leaves (they tuck behind the inner ring). */
  door: 2.2,
  /** Outer radius of the frame. */
  outer: 3.6,
  /** Chamber: half-width, height and far end. */
  halfW: 5,
  height: 7.5,
  end: 24,
} as const;

/** Phases of the arrival sequence. "off": no portal; "done": the visitor is in the tunnel. */
export type PortalPhase = "off" | "arrival" | "opening" | "done";

export const portalActive = (p: PortalPhase) => p === "arrival" || p === "opening";

/**
 * Camera distance from the portal so that its whole frame fits the screen
 * (vertical and horizontal field of view), slightly cropped like a film frame.
 */
export function portalDistance(fovDeg: number, aspect: number): number {
  const v = Math.tan((fovDeg * Math.PI) / 360);
  const h = v * aspect;
  const extent = PORTAL.outer + 0.1;
  const dv = (extent - 0.25) / v;
  const dh = extent / h;
  return Math.min(PORTAL.end - 4, Math.max(dv, dh) * 0.96);
}
