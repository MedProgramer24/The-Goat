import { frameCentreY, frameSize, getExhibit } from "@/content/gallery";
import { CORRIDOR, DOORS, RETURN_MARKER, ROOMS, doorAnchor, type Vec3 } from "./layout";

/**
 * HTML elements pinned to points in the 3D world (door labels, station
 * hotspots, the tunnel title). The shell registers them from the DOM; the
 * scene projects them to the screen every rendered frame.
 */
export type AnchorKind = "door" | "station" | "label" | "exhibit" | "screen";
export type Anchor = {
  el: HTMLElement;
  point: Vec3;
  kind: AnchorKind;
  key: string;
  /** "screen" anchors: the picture size in metres, laid out along the wall (x) and up (y). */
  size?: [number, number];
  /** "screen" anchors: the picture's world Y rotation, when it does not hang on a side wall. */
  angle?: number;
};

/** The match display's picture (Sporting CP's CRT, docs/m2/08): width and height in metres. */
export const MATCH_SCREEN: [number, number] = [1.2, 0.9];
/** Manchester United's wall-mounted flat screen (16:9). */
export const UNITED_SCREEN: [number, number] = [1.6, 0.9];
/** Portugal's screen, set in a 1.5 m arched bay (16:9). */
export const PORTUGAL_SCREEN: [number, number] = [1.28, 0.72];
export const SCREENS: Record<string, [number, number]> = {
  juventus: UNITED_SCREEN,
  "al-nassr": UNITED_SCREEN,
  "sporting-cp": MATCH_SCREEN,
  "manchester-united": UNITED_SCREEN,
  "real-madrid": UNITED_SCREEN,
  portugal: PORTUGAL_SCREEN,
};

let anchors: Anchor[] = [];

/** World point for a `data-anchor` key: door:<slug>, station:<club>:<id>, title, return, portal. */
export function anchorPoint(
  key: string,
): { point: Vec3; kind: AnchorKind; size?: [number, number]; angle?: number } | null {
  const [type, a, b] = key.split(":");
  if (type === "screen") {
    // The match display's picture, so a video player can lie exactly on the glass.
    const st = ROOMS[a]?.stations.find((s) => s.id === "match");
    return st
      ? { point: st.anchor, kind: "screen", size: SCREENS[a] ?? MATCH_SCREEN, angle: st.angle }
      : null;
  }
  if (type === "door") {
    const door = DOORS.find((d) => d.club.slug === a);
    return door ? { point: doorAnchor(door), kind: "door" } : null;
  }
  if (type === "station") {
    const st = ROOMS[a]?.stations.find((s) => s.id === b);
    if (!st) return null;
    // Labels sit just above their board (the exit sign: just below it).
    const lift = st.id === "exit" ? -0.25 : st.id === "chapter" ? 0.78 : 0.62;
    return { point: [st.anchor[0], st.anchor[1] + lift, st.anchor[2]], kind: "station" };
  }
  if (type === "exhibit") {
    const x = getExhibit(a);
    if (!x) return null;
    const [, h] = frameSize(x);
    // Just below the frame, on the corridor side of the wall.
    return {
      point: [x.side * (CORRIDOR.width / 2 - 0.06), frameCentreY(x) - h / 2 - 0.05, x.z],
      kind: "exhibit",
    };
  }
  if (type === "title") return { point: [0, 2.05, -7], kind: "label" };
  if (type === "return") return { point: [0, 0.6, RETURN_MARKER.z], kind: "label" };
  // Above the photograph in the tunnel mouth, so its label and credit never cover it.
  if (type === "portal") return { point: [0, 2.4, CORRIDOR.zEnd + 3], kind: "label" };
  return null;
}

export function scanAnchors(root: ParentNode) {
  const found: Anchor[] = [];
  root.querySelectorAll<HTMLElement>("[data-anchor]").forEach((el) => {
    // Skip pages the router keeps mounted but hidden (display: none).
    if (el.checkVisibility && !el.checkVisibility()) return;
    const key = el.dataset.anchor!;
    const p = anchorPoint(key);
    if (p) found.push({ el, key, ...p });
  });
  anchors = found;
}

export function getAnchors() {
  return anchors;
}

export function clearAnchors() {
  for (const a of anchors) {
    a.el.style.transform = "";
    a.el.style.opacity = "";
    delete a.el.dataset.near;
    delete a.el.dataset.hidden;
  }
  anchors = [];
}
