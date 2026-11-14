import type { Tier } from "./store";

export const PREF_KEY = "goat-view-mode"; // "2d" | "3d"

export type Capability =
  | { ok: true; tier: Tier; reducedMotion: boolean }
  | { ok: false; reason: "no-webgl2" | "save-data" | "low-memory" | "user-2d" | "forced-off" };

function readPref(): string | null {
  try {
    return window.localStorage.getItem(PREF_KEY);
  } catch {
    return null;
  }
}

export function setPref(mode: "2d" | "3d") {
  try {
    window.localStorage.setItem(PREF_KEY, mode);
  } catch {
    /* storage unavailable: preference is per-visit only */
  }
}

/** Decides whether the 3D stage may load, before any 3D code is downloaded. */
export function detectCapability(): Capability {
  const params = new URLSearchParams(window.location.search);
  if (params.get("3d") === "off") return { ok: false, reason: "forced-off" };
  if (readPref() === "2d" && params.get("3d") !== "on") return { ok: false, reason: "user-2d" };

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return { ok: false, reason: "save-data" };
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 4) {
    return { ok: false, reason: "low-memory" };
  }

  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return { ok: false, reason: "no-webgl2" };
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return { ok: false, reason: "no-webgl2" };
  }

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Desktop starts at medium (the HD 520 target); touch devices start low.
  // The runtime frame monitor only ever steps down from here.
  return { ok: true, tier: coarse ? "low" : "medium", reducedMotion };
}
