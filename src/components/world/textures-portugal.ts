import * as THREE from "three";

/**
 * Procedural textures for Portugal's room, "The Captain's Room" (docs/m2/12): calçada portuguesa,
 * lioz limestone, green lacquer, cork, oxblood leather, the coffered dome, silver and the red shirt.
 * Drawn at runtime on 2D canvases; nothing is downloaded. Deterministic, so every visit matches.
 */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  colors: string[],
  r: () => number,
  size: [number, number] = [0.6, 1.8],
) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    const s = size[0] + r() * (size[1] - size[0]);
    g.fillRect(r() * w, r() * h, s, s);
  }
}

/** Lioz: Lisbon's cream limestone, faint cloud and fossil specks; ashlar joints (1 tile = 1.8 m). */
export function liozTexture(joints = true): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S, S);
  const r = rng(503);
  g.fillStyle = "#e3d6bb";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const x = r() * S,
      y = r() * S,
      rad = 20 + r() * 70;
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    const tone = r() < 0.5 ? "205,190,160" : "244,236,218";
    grad.addColorStop(0, `rgba(${tone},${0.16 + r() * 0.14})`);
    grad.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = grad;
    // Wrap the cloud across the edges so the tile repeats without a seam.
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S]) g.fillRect(x - rad + dx, y - rad + dy, 2 * rad, 2 * rad);
  }
  speckle(
    g,
    S,
    S,
    2600,
    ["rgba(165,145,112,.35)", "rgba(250,246,236,.45)", "rgba(185,165,135,.3)"],
    r,
  );
  if (joints) {
    // Courses of 0.45 m, blocks of 0.9 m, offset every other course (512 px = 1.8 m).
    const course = S / 4,
      block = S / 2;
    g.strokeStyle = "rgba(138,118,88,0.55)";
    g.lineWidth = 1.6;
    for (let k = 0; k < 4; k++) {
      const y = k * course;
      g.beginPath();
      g.moveTo(0, y + 0.8);
      g.lineTo(S, y + 0.8);
      g.stroke();
      for (let x = (k % 2) * (block / 2); x < S; x += block) {
        g.beginPath();
        g.moveTo(x + 0.8, y);
        g.lineTo(x + 0.8, y + course);
        g.stroke();
      }
    }
  }
  return toTexture(c);
}

/** Deep green lacquer with a faint vertical grain under the finish (1 tile = 1 m). */
export function lacquerTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rng(509);
  g.fillStyle = "#14402f";
  g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "6,26,18" : "48,104,78"},${0.012 + r() * 0.022})`;
    g.fillRect(x, 0, 1, S);
  }
  return toTexture(c);
}

/** Cork: Portugal's own material, granular and warm (1 tile = 0.6 m). */
export function corkTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rng(521);
  g.fillStyle = "#b4864f";
  g.fillRect(0, 0, S, S);
  speckle(g, S, S, 16000, ["#8c6236", "#c99a63", "#a2743f", "#6e4a28", "#d5ab76"], r, [0.8, 2.4]);
  return toTexture(c);
}

/** Oxblood leather, buttoned in a diamond grid (1 tile = 0.4 m, four buttons). */
export function oxbloodTexture(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rng(523);
  g.fillStyle = "#8a1c24";
  g.fillRect(0, 0, S, S);
  speckle(g, S, S, 9000, ["rgba(60,5,10,.22)", "rgba(170,60,60,.1)"], r, [0.6, 1.4]);
  const step = S / 2;
  for (const [x, y] of [
    [0, 0],
    [step, 0],
    [0, step],
    [step, step],
    [S, 0],
    [0, S],
    [S, S],
    [S, step],
    [step, S],
  ].flatMap(([x, y]) => [
    [x, y],
    [x + step / 2, y + step / 2],
  ])) {
    const grad = g.createRadialGradient(x, y, 0, x, y, step / 2);
    grad.addColorStop(0, "rgba(30,0,4,.55)");
    grad.addColorStop(0.16, "rgba(40,0,6,.2)");
    grad.addColorStop(0.6, "rgba(190,90,90,.08)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - step / 2, y - step / 2, step, step);
  }
  return toTexture(c);
}

/**
 * Calçada portuguesa for the round floor: small white limestone and black basalt setts with
 * mortar joints. A "mar largo" wave band rings the vitrine (one crest per bay), with a black
 * border at the wall. The texture spans the floor disc: `radius` metres from its centre.
 */
export function calcadaTexture(radius: number, bays: number, px = 2048): THREE.CanvasTexture {
  const steps = calcadaTextureSteps(radius, bays, px);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/**
 * The same drawing, pausing every few rows of stones (incremental room construction). Every
 * stone is drawn exactly as before, in the same order: only the pauses are new.
 */
export function* calcadaTextureSteps(
  radius: number,
  bays: number,
  px = 2048,
  rowsPerStep = 6,
): Generator<void, THREE.CanvasTexture, void> {
  const N = px;
  const ppm = N / (2 * radius);
  const [c, g] = canvas(N, N);
  const r = rng(541);
  g.fillStyle = "#6f6a62";
  g.fillRect(0, 0, N, N);
  const cell = 0.046 * ppm;
  const black = (x: number, y: number) => {
    const d = Math.hypot(x, y),
      a = Math.atan2(x, y);
    if (d > radius - 0.32) return true; // border at the wall
    if (d > radius - 0.47) return false;
    if ((d > 3.34 && d < 3.44) || (d > 1.0 && d < 1.08)) return true; // band edges
    if (d >= 1.08 && d <= 3.34) {
      const v = (d - 1.08) / 0.74 + 0.3 * Math.sin(a * bays);
      return v - Math.floor(v) < 0.46;
    }
    return false;
  };
  for (let row = 0, y = 0; y < N + cell; y += cell * (0.92 + r() * 0.12), row++) {
    for (let x = (row % 2) * cell * 0.5; x < N + cell; x += cell * (0.9 + r() * 0.2)) {
      const px0 = x + (r() - 0.5) * cell * 0.25,
        py0 = y + (r() - 0.5) * cell * 0.25;
      const isBlack = black(px0 / ppm - radius, py0 / ppm - radius);
      const s = cell * (0.88 + r() * 0.1);
      const tone = isBlack ? 34 + r() * 22 : 214 + r() * 26;
      const warm = isBlack ? 0 : r() * 10;
      g.fillStyle = `rgb(${tone + warm},${tone + warm * 0.6},${tone - warm * 0.2})`;
      g.beginPath();
      const rot = r() * Math.PI;
      for (let i = 0; i < 5; i++) {
        const ang = rot + (i / 5) * Math.PI * 2,
          rr = (s / 2) * (0.82 + r() * 0.3);
        const px1 = px0 + Math.cos(ang) * rr,
          py1 = py0 + Math.sin(ang) * rr;
        if (i) g.lineTo(px1, py1);
        else g.moveTo(px1, py1);
      }
      g.closePath();
      g.fill();
    }
    if ((row + 1) % rowsPerStep === 0) yield;
  }
  return toTexture(c, false);
}

/**
 * The coffered dome: `cols` × `rings` coffers on a lathe's UVs (u around, v from the base up).
 * Each coffer is stepped with a soft inner light; only the lowest ring has a gold hairline.
 */
export function domeTexture(cols: number, rings: number): THREE.CanvasTexture {
  const W = 2048,
    H = 1024;
  const [c, g] = canvas(W, H);
  const r = rng(547);
  g.fillStyle = "#f1ebe0";
  g.fillRect(0, 0, W, H);
  const cw = W / cols,
    rh = H / rings;
  for (let ring = 0; ring < rings; ring++)
    for (let k = 0; k < cols; k++) {
      const x = k * cw,
        y = ring * rh;
      for (let step = 0; step < 3; step++) {
        const i = 0.13 + step * 0.06;
        g.fillStyle = `rgba(150,128,96,${0.1 + step * 0.05})`;
        g.fillRect(x + cw * i, y + rh * i, cw * (1 - 2 * i), rh * (1 - 2 * i));
      }
      const grad = g.createLinearGradient(0, y + rh * 0.3, 0, y + rh * 0.8);
      grad.addColorStop(0, "rgba(255,250,240,0)");
      grad.addColorStop(1, "rgba(255,250,240,0.35)");
      g.fillStyle = grad;
      g.fillRect(x + cw * 0.31, y + rh * 0.31, cw * 0.38, rh * 0.38);
      // Canvas row 0 is the top of the texture (v = 1): the lowest ring is the last row.
      if (ring === rings - 1) {
        g.strokeStyle = "#b8913f";
        g.lineWidth = 2;
        g.strokeRect(x + cw * 0.19, y + rh * 0.19, cw * 0.62, rh * 0.62);
      }
    }
  speckle(g, W, H, 30000, ["rgba(200,190,170,.22)", "rgba(255,255,255,.28)"], r);
  const t = toTexture(c, false);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Brushed silver for the cups: soft vertical highlights that read as polished metal unlit. */
export function silverTexture(): THREE.CanvasTexture {
  const W = 256,
    H = 16;
  const [c, g] = canvas(W, H);
  const grad = g.createLinearGradient(0, 0, W, 0);
  const stops: [number, string][] = [
    [0, "#8d9096"],
    [0.12, "#e9ebee"],
    [0.2, "#b9bcc2"],
    [0.38, "#6d7076"],
    [0.5, "#c8cbd0"],
    [0.62, "#f6f7f8"],
    [0.7, "#a7aab0"],
    [0.86, "#75787e"],
    [1, "#8d9096"],
  ];
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  return toTexture(c);
}

/** Portugal's shirt, back view, blank: red, a green collar and cuffs. No number, crest or maker. */
export function portugalShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  const r = rng(557);
  g.fillStyle = "#a3142a";
  g.fillRect(0, 0, 256, 256);
  speckle(g, 256, 256, 5000, ["rgba(0,0,0,.08)", "rgba(255,255,255,.05)"], r, [0.6, 1.4]);
  const shade = g.createLinearGradient(0, 0, 256, 0);
  shade.addColorStop(0, "rgba(0,0,0,.22)");
  shade.addColorStop(0.5, "rgba(255,255,255,.05)");
  shade.addColorStop(1, "rgba(0,0,0,.24)");
  g.fillStyle = shade;
  g.fillRect(0, 0, 256, 256);
  // The shirt silhouette spans the texture: collar at the top centre, cuffs at the sleeve ends.
  g.fillStyle = "#0f5132";
  g.fillRect(100, 0, 56, 12);
  g.fillRect(0, 60, 22, 40);
  g.fillRect(234, 60, 22, 40);
  return toTexture(c, false);
}
