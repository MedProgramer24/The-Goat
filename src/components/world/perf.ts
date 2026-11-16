import type * as THREE from "three";

/**
 * Development/measurement instrumentation. Active only with `?perf=1`.
 * Exposes window.__goatPerf for the measurement script and an on-screen HUD.
 */
export type PerfData = {
  samples: number[];
  contextLost: number;
  renderer: string;
  tier: string;
  info: () => {
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
    programs: number;
  };
  /** Gallery photos resident on the GPU and their approximate bytes (set by the gallery). */
  gallery?: { photos: number; bytes: number };
};

declare global {
  interface Window {
    __goatPerf?: PerfData;
  }
}

let enabled: boolean | null = null;
function on() {
  if (enabled === null) {
    enabled =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("perf") === "1";
  }
  return enabled;
}

export function recordRenderer(gl: THREE.WebGLRenderer) {
  if (!on()) return;
  const ctx = gl.getContext();
  const ext = ctx.getExtension("WEBGL_debug_renderer_info");
  const renderer = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "unknown";
  window.__goatPerf = {
    samples: [],
    contextLost: 0,
    renderer,
    tier: "",
    info: () => ({
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
    }),
  };
  gl.domElement.addEventListener("webglcontextlost", () => {
    if (window.__goatPerf) window.__goatPerf.contextLost++;
  });
}

/** Records frame-to-frame time; gaps > 250 ms (idle under frameloop="demand") are ignored. */
export function recordFrame(dt: number) {
  if (!on() || !window.__goatPerf || dt > 0.25) return;
  const s = window.__goatPerf.samples;
  s.push(dt * 1000);
  if (s.length > 5000) s.shift();
}

export function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}
