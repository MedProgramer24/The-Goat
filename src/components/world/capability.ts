import type { Tier } from "./store";

/**
 * Whether the device can run the 3D world. There is no user-facing 2D mode:
 * when this fails, the same HTML panels lay themselves out as a readable page.
 */
export type Capability =
  | { ok: true; tier: Tier; reducedMotion: boolean; coarse: boolean; software: boolean }
  | { ok: false; reason: "no-webgl2" | "save-data" | "low-memory" | "forced-off" };

export function detectCapability(): Capability {
  const params = new URLSearchParams(window.location.search);
  // Test hook for the readable layout (not a mode offered to visitors).
  if (params.get("3d") === "off") return { ok: false, reason: "forced-off" };

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return { ok: false, reason: "save-data" };
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory < 2) {
    return { ok: false, reason: "low-memory" };
  }

  // Software rasterisers (no GPU: virtual machines, disabled acceleration) run the
  // world but are far too slow for the lit arrival portal.
  let software = false;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return { ok: false, reason: "no-webgl2" };
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    return { ok: false, reason: "no-webgl2" };
  }

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Desktop starts at medium (the HD 520 target). Touch devices start high: their screens have
  // 2-3 pixels per point, and their own quality steps (world-scene DPR) keep them sharp.
  // The runtime frame monitor only ever steps down from here.
  return { ok: true, tier: coarse ? "high" : "medium", reducedMotion, coarse, software };
}
