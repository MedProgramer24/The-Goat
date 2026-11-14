import * as THREE from "three";

/**
 * Procedural textures drawn at runtime on 2D canvases. No image downloads:
 * every texture is generated here and owned by this project.
 */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Deterministic PRNG so the concrete looks identical on every visit. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/** Cool concrete grain with faint formwork seams. Tiles seamlessly. */
export function concreteTexture(seed = 7, base = 118): THREE.CanvasTexture {
  const size = 256;
  const [c, g] = canvas(size, size);
  const img = g.createImageData(size, size);
  const r = rng(seed);
  // Value noise at two scales, summed.
  const grid = (n: number) => Array.from({ length: n * n }, () => r());
  const coarse = grid(8);
  const fine = grid(32);
  const sample = (arr: number[], n: number, x: number, y: number) => {
    const gx = (x / size) * n,
      gy = (y / size) * n;
    const x0 = Math.floor(gx) % n,
      y0 = Math.floor(gy) % n;
    const x1 = (x0 + 1) % n,
      y1 = (y0 + 1) % n;
    const fx = gx - Math.floor(gx),
      fy = gy - Math.floor(gy);
    const s = (t: number) => t * t * (3 - 2 * t);
    const a = arr[y0 * n + x0] + (arr[y0 * n + x1] - arr[y0 * n + x0]) * s(fx);
    const b = arr[y1 * n + x0] + (arr[y1 * n + x1] - arr[y1 * n + x0]) * s(fx);
    return a + (b - a) * s(fy);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v =
        base +
        (sample(coarse, 8, x, y) - 0.5) * 12 +
        (sample(fine, 32, x, y) - 0.5) * 14 +
        (r() - 0.5) * 9;
      const i = (y * size + x) * 4;
      img.data[i] = v;
      img.data[i + 1] = v + 2;
      img.data[i + 2] = v + 5;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Formwork seam every half tile.
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.fillRect(0, size / 2, size, 2);
  // Must repeat: panel UVs are in metres (well beyond 0..1).
  return toTexture(c, [1, 1]);
}

/** Wired-glass pattern for door vision panels. */
export function wireGlassTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(64, 64);
  g.fillStyle = "#2a2e33";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "rgba(220,220,210,0.35)";
  g.lineWidth = 1;
  for (let i = -64; i < 128; i += 10) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 64, 64);
    g.moveTo(i + 64, 0);
    g.lineTo(i, 64);
    g.stroke();
  }
  return toTexture(c, [2, 2]);
}

/** Painted door stencil: chapter numeral(s) above, club name below. Transparent background. */
export function stencilTexture(numerals: string, name: string): THREE.CanvasTexture {
  const [c, g] = canvas(512, 768);
  g.clearRect(0, 0, 512, 768);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "rgba(155,161,169,0.92)";
  g.font = `800 ${numerals.length > 2 ? 170 : 230}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(numerals, 256, 170);
  g.fillStyle = "rgba(242,239,232,0.95)";
  let size = 120;
  g.font = `800 ${size}px "Big Shoulders", "Arial Narrow", sans-serif`;
  while (g.measureText(name).width > 470 && size > 40) {
    size -= 4;
    g.font = `800 ${size}px "Big Shoulders", "Arial Narrow", sans-serif`;
  }
  g.fillText(name, 256, 560);
  return toTexture(c);
}

/** Brass era plate (text: two short lines). */
export function plateTexture(line1: string, line2: string): THREE.CanvasTexture {
  const [c, g] = canvas(512, 160);
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, "#a8843c");
  grad.addColorStop(1, "#7a5c24");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#d6b46a";
  g.lineWidth = 6;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = "#f6e7c4";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 40px "IBM Plex Mono", ui-monospace, monospace`;
  g.fillText(line1, 256, 58);
  g.font = `600 46px "IBM Plex Mono", ui-monospace, monospace`;
  g.fillText(line2, 256, 112);
  return toTexture(c);
}

/** Floor inlay marker: chapter numeral on a brass disc (transparent around). */
export function markerTexture(label: string): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#8a6a2c";
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#c9a25a";
  g.lineWidth = 8;
  g.stroke();
  g.fillStyle = "#f6e7c4";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `800 ${label.length > 2 ? 96 : 140}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(label, 128, 136);
  return toTexture(c);
}

/** Soft radial glow (white, alpha falloff) used for light pools; tinted via material colour. */
export function glowTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** Ensures the project fonts are ready before drawing stencils (falls back silently). */
export async function fontsReady(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(`800 120px "Big Shoulders"`),
      document.fonts.load(`600 40px "IBM Plex Mono"`),
    ]);
  } catch {
    /* system fallback fonts are acceptable */
  }
}
