import * as THREE from "three";

/**
 * Textures of the Hall of Trophies (owner request, 2026-11-24): black marble with fine gold and
 * white veins, and deep red velvet for the vitrines' backs. Procedural, drawn once per room.
 */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Polished black marble (Nero Marquina): a near-black ground, soft clouds, white and gold veins. */
export function blackMarbleTexture(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S, S);
  const r = rng(907);
  g.fillStyle = "#121112";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) {
    const x = r() * S,
      y = r() * S,
      rad = 30 + r() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, `rgba(48,44,46,${0.25 + r() * 0.25})`);
    grd.addColorStop(1, "rgba(48,44,46,0)");
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Veins: long wandering strokes, wrapping so the texture tiles.
  const vein = (color: string, width: number, n: number) => {
    for (let i = 0; i < n; i++) {
      g.strokeStyle = color;
      g.lineWidth = width * (0.5 + r());
      let x = r() * S,
        y = 0;
      const drift = (r() - 0.5) * 2;
      g.beginPath();
      g.moveTo(x, y);
      while (y < S) {
        x += drift * 6 + (r() - 0.5) * 22;
        y += 6 + r() * 14;
        g.lineTo(((x % S) + S) % S, y);
        if (x < 0 || x > S) {
          g.stroke();
          g.beginPath();
          x = ((x % S) + S) % S;
          g.moveTo(x, y);
        }
      }
      g.stroke();
    }
  };
  vein("rgba(225,222,215,0.32)", 1.2, 7);
  vein("rgba(225,222,215,0.14)", 0.6, 16);
  vein("rgba(201,162,78,0.35)", 0.9, 5);
  return toTexture(c);
}

/** Deep red velvet: a dark ground with a soft nap. */
export function velvetTexture(): THREE.CanvasTexture {
  const S = 128;
  const [c, g] = canvas(S, S);
  const r = rng(311);
  g.fillStyle = "#5a1019";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2400; i++) {
    const v = r();
    g.fillStyle =
      v < 0.5 ? `rgba(0,0,0,${0.08 + r() * 0.1})` : `rgba(120,30,40,${0.05 + r() * 0.08})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  return toTexture(c);
}

/** Dark walnut panelling: vertical grain with a raised panel and a thin gold bead. */
export function walnutTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 256);
  const r = rng(523);
  g.fillStyle = "#3d2514";
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "12,6,2" : "92,58,32"},${0.08 + r() * 0.12})`;
    g.fillRect(r() * 128, 0, 1 + r() * 2, 256);
  }
  g.strokeStyle = "rgba(0,0,0,0.55)";
  g.lineWidth = 6;
  g.strokeRect(12, 14, 104, 228);
  g.strokeStyle = "rgba(201,162,78,0.55)";
  g.lineWidth = 1.5;
  g.strokeRect(17, 19, 94, 218);
  return toTexture(c);
}
