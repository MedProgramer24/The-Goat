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

/**
 * The font size the shrink loop `size = start; while (width(size) > max && size > min) size -= step`
 * reaches, in a handful of measurements instead of one per step. Text width grows with font size,
 * so it estimates the size from one measurement, then checks its neighbours on the same sequence
 * of sizes; the result is the loop's exactly. Leaves the font unset: the caller sets it.
 */
export function fitSize(
  width: (size: number) => number,
  max: number,
  start: number,
  min: number,
  step: number,
): number {
  const w0 = width(start);
  if (w0 <= max || start <= min) return start;
  const at = (k: number) => start - k * step;
  const fits = (k: number) => width(at(k)) <= max;
  // The loop never goes past the first size at or below `min`.
  const last = Math.ceil((start - min) / step);
  let k = Math.min(last, Math.max(1, Math.ceil((start - (start * max) / w0) / step)));
  while (k > 1 && fits(k - 1)) k--;
  while (k < last && !fits(k)) k++;
  return at(k);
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
  const nameFont = (n: number) => `800 ${n}px "Big Shoulders", "Arial Narrow", sans-serif`;
  const size = fitSize((n) => ((g.font = nameFont(n)), g.measureText(name).width), 470, 120, 40, 4);
  g.font = nameFont(size);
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
  const fit = (text: string, size: number, y: number) => {
    const f = (n: number) => `600 ${n}px "IBM Plex Mono", ui-monospace, monospace`;
    g.font = f(fitSize((n) => ((g.font = f(n)), g.measureText(text).width), 470, size, 16, 1));
    g.fillText(text, 256, y);
  };
  fit(line1, 40, 58);
  fit(line2, 46, 112);
  return toTexture(c);
}

/** Floor inlay marker: chapter numeral on a brass disc (transparent around). */
export function markerTexture(label: string, sub?: string): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  // A brass medallion: a dark centre within a brass ring, the chapter in raised brass.
  g.fillStyle = "#6e5424";
  g.beginPath();
  g.arc(128, 128, 122, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#2a2216";
  g.beginPath();
  g.arc(128, 128, 100, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#c9a25a";
  g.lineWidth = 5;
  g.beginPath();
  g.arc(128, 128, 112, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#e3c886";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `800 ${label.length > 2 ? 86 : sub ? 112 : 140}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(label, 128, sub ? 112 : 136);
  if (sub) {
    g.font = `600 ${sub.length > 9 ? 22 : 26}px "IBM Plex Mono", monospace`;
    g.fillText(sub, 128, 186, 170);
  }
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

export type BoardStyle =
  | "paper"
  | "chalk"
  | "led"
  | "screen"
  | "sign"
  /** Manual flip-plate scoreboard: a painted timber header, values on black plates. */
  | "flip"
  /** A 4:3 CRT television picture: scanlines and a dark rounded vignette. */
  | "crt"
  /** A cork pin board with its title on a pinned card. */
  | "cork"
  /** A cream enamel sign with dark green lettering. */
  | "enamel"
  /** An honours board: dark timber, gold-leaf lettering, values in a right-hand column. */
  | "honours"
  /** A timber board in a brass frame with cream lettering. */
  | "timber"
  /** A notice board in deep red baize with its title on a brass plate. */
  | "baize"
  /** An engraved brass plate. */
  | "brass"
  /** A white marble slab with gold lettering. */
  | "marble"
  /** An LED ribbon board: one long line of light, figures and their status. */
  | "ribbon"
  /** A frosted, backlit glass panel. */
  | "glass"
  /** Gold lettering on pale stone. */
  | "stone"
  /** Juventus: a board in blackened steel, white lettering. */
  | "steel"
  /** Juventus's match board: black felt with the title on a gold plate. */
  | "felt"
  /** Al Nassr's match board: deep blue felt with the title on a gold plate. */
  | "bluefelt"
  /** Portugal: deep green lacquer in a fine gold frame, cream and gold lettering. */
  | "lacquer"
  /** Portugal's match board: green felt with the title on a gold plate. */
  | "greenfelt";

/**
 * Room board surfaces with text drawn in the project fonts: a painted fixtures
 * board, a chalk season board, an amber LED statistics unit, a match screen
 * and a lit exit sign. Text comes from the server (message catalogue).
 */
export function boardTexture(
  style: BoardStyle,
  title: string,
  lines: string[] = [],
  footer = "",
  w = 1024,
  h = 576,
): THREE.CanvasTexture {
  const steps = boardTextureSteps(style, title, lines, footer, w, h);
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** Marks drawn between pauses in a board's grain (incremental room construction). */
const MARKS_PER_STEP = 2500;

/**
 * The same board, pausing inside its long grain loops (felt, baize, brass, timber, cork):
 * every mark is drawn exactly as before, in the same order; only the pauses are new.
 */
export function* boardTextureSteps(
  style: BoardStyle,
  title: string,
  lines: string[] = [],
  footer = "",
  w = 1024,
  h = 576,
): Generator<void, THREE.CanvasTexture, void> {
  const [c, g] = canvas(w, h);
  const bg: Record<BoardStyle, string> = {
    paper: "#e9e4d8",
    chalk: "#1f2a24",
    led: "#0b0c0d",
    screen: "#0d1512",
    sign: "#101214",
    flip: "#1b1610",
    crt: "#0b1410",
    cork: "#a87848",
    enamel: "#efe8d4",
    honours: "#2b1a0f",
    timber: "#3a2516",
    baize: "#6e1418",
    brass: "#b08a46",
    marble: "#eeece8",
    ribbon: "#07080a",
    glass: "#e9eef2",
    stone: "#ddd6c6",
    steel: "#1c1e21",
    felt: "#151517",
    bluefelt: "#16285c",
    lacquer: "#14402f",
    greenfelt: "#1d4a34",
  };
  const fg: Record<BoardStyle, string> = {
    paper: "#15171a",
    chalk: "#e8e6dc",
    led: "#e2a23a",
    screen: "#cfe8d9",
    sign: "#f2efe8",
    flip: "#f2efe8",
    crt: "#d6f0de",
    cork: "#15171a",
    enamel: "#1d4a33",
    honours: "#e2c068",
    timber: "#f1e6cc",
    baize: "#2a1a0e",
    brass: "#2a1d0c",
    marble: "#6e5218",
    ribbon: "#f2f6ff",
    glass: "#1b2430",
    stone: "#a8843c",
    steel: "#f1f0ec",
    felt: "#1a1408",
    bluefelt: "#1a1408",
    lacquer: "#f1e6cc",
    greenfelt: "#1a1408",
  };
  g.fillStyle = bg[style];
  g.fillRect(0, 0, w, h);
  if (style === "flip") return flipBoard(c, g, w, h, title, lines, footer);
  if (style === "steel") {
    // Blackened steel with faint mill scale, a riveted edge (then the shared text layout).
    const r = rng(277);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`;
      g.fillRect(0, r() * h, w, 1);
    }
    g.strokeStyle = "#3a3d42";
    g.lineWidth = 14;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = "#4b4f55";
    for (let x = 30; x < w - 20; x += 64) {
      g.fillRect(x, 20, 6, 6);
      g.fillRect(x, h - 26, 6, 6);
    }
  }
  if (style === "honours") return honoursBoard(c, g, w, h, title, lines, footer);
  if (style === "ribbon") return ribbonBoard(c, g, w, h, title, lines, footer);
  if (style === "marble" || style === "stone" || style === "glass") {
    // Veins (marble), grain (stone) or a frosted glow (glass), then a fine gold or steel edge.
    const r = rng(style === "marble" ? 241 : style === "stone" ? 251 : 257);
    if (style === "glass") {
      const glow = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
      glow.addColorStop(0, "rgba(255,255,255,0.9)");
      glow.addColorStop(1, "rgba(200,212,224,0.6)");
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
    } else
      for (let i = 0; i < (style === "marble" ? 7 : 300); i++) {
        if (style === "marble") {
          g.strokeStyle = `rgba(150,150,155,${0.12 + r() * 0.15})`;
          g.lineWidth = 1 + r() * 2;
          g.beginPath();
          let x = r() * w,
            y = 0;
          g.moveTo(x, y);
          while (y < h) {
            x += (r() - 0.5) * 60;
            y += 20 + r() * 40;
            g.lineTo(x, y);
          }
          g.stroke();
        } else {
          g.fillStyle = `rgba(${r() < 0.5 ? "150,140,120" : "255,250,235"},${0.06 + r() * 0.06})`;
          g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 3);
        }
      }
    g.strokeStyle = style === "glass" ? "rgba(120,135,150,0.7)" : "#c2a15a";
    g.lineWidth = style === "glass" ? 6 : 10;
    g.strokeRect(5, 5, w - 10, h - 10);
  }
  if (style === "stone" || style === "glass") {
    // Single-line signage (exit, the match wall's title) centred; the tickets sit below on glass.
    g.fillStyle = fg[style];
    g.textAlign = "center";
    const f = (n: number) => `800 ${n}px "Big Shoulders", "Arial Narrow", sans-serif`;
    const size = fitSize(
      (n) => ((g.font = f(n)), g.measureText(title).width),
      w - 90,
      style === "stone" ? Math.min(110, h * 0.5) : 70,
      30,
      4,
    );
    g.font = f(size);
    g.fillText(title, w / 2, style === "stone" ? h / 2 + size * 0.35 : 110);
    if (style === "glass") g.fillRect(w * 0.35, 130, w * 0.3, 3);
    return toTexture(c);
  }
  if (
    style === "baize" ||
    style === "felt" ||
    style === "bluefelt" ||
    style === "greenfelt" ||
    style === "brass" ||
    style === "timber" ||
    style === "lacquer"
  ) {
    // Felt / brass / timber grain.
    const r = rng(
      style === "baize" || style === "felt" || style === "bluefelt" || style === "greenfelt"
        ? 211
        : style === "brass"
          ? 223
          : 227,
    );
    // Lacquer's grain is a few faint hairlines under the finish, not a dense stripe.
    const marks = style === "lacquer" ? w / 3 : (w * h) / 50;
    for (let i = 0; i < marks; i++) {
      g.fillStyle =
        style === "brass"
          ? `rgba(${r() < 0.5 ? "255,240,190" : "60,40,10"},${0.05 + r() * 0.06})`
          : style === "baize"
            ? `rgba(${r() < 0.5 ? "0,0,0" : "180,60,60"},${0.06 + r() * 0.06})`
            : style === "felt"
              ? `rgba(${r() < 0.5 ? "0,0,0" : "120,120,126"},${0.05 + r() * 0.05})`
              : style === "bluefelt"
                ? `rgba(${r() < 0.5 ? "0,0,20" : "90,120,200"},${0.05 + r() * 0.05})`
                : style === "greenfelt"
                  ? `rgba(${r() < 0.5 ? "0,12,4" : "110,170,130"},${0.05 + r() * 0.05})`
                  : style === "lacquer"
                    ? `rgba(${r() < 0.5 ? "4,20,12" : "60,120,90"},${0.008 + r() * 0.012})`
                    : `rgba(${r() < 0.5 ? "10,5,2" : "120,80,45"},${0.06 + r() * 0.08})`;
      if (style === "timber") g.fillRect(0, r() * h, w, 1 + r() * 2);
      else if (style === "lacquer") g.fillRect(r() * w, 0, 1, h);
      else g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      if ((i + 1) % MARKS_PER_STEP === 0) yield;
    }
    // Brass frame (baize, timber) or bevelled edge (brass).
    g.strokeStyle = style === "brass" ? "rgba(60,40,10,0.6)" : "#b08a46";
    g.lineWidth = style === "brass" ? 8 : style === "lacquer" ? 10 : 18;
    g.strokeRect(9, 9, w - 18, h - 18);
    if (style === "lacquer") {
      // A second, hair-thin gold line inside the frame.
      g.lineWidth = 2;
      g.strokeRect(26, 26, w - 52, h - 52);
    }
  }
  if (style === "baize" || style === "felt" || style === "bluefelt" || style === "greenfelt") {
    // The title on a brass plate; the tickets are pinned below it.
    g.fillStyle = "#b08a46";
    g.fillRect(w * 0.22, 40, w * 0.56, 96);
    g.strokeStyle = "#6e5422";
    g.lineWidth = 4;
    g.strokeRect(w * 0.22, 40, w * 0.56, 96);
    g.fillStyle = fg[style];
    g.textAlign = "center";
    g.font = `800 62px "Big Shoulders", "Arial Narrow", sans-serif`;
    g.fillText(title, w / 2, 110);
    return toTexture(c);
  }
  if (style === "brass") {
    g.fillStyle = fg.brass;
    g.textAlign = "center";
    const f = (n: number) => `800 ${n}px "Big Shoulders", "Arial Narrow", sans-serif`;
    const size = fitSize(
      (n) => ((g.font = f(n)), g.measureText(title).width),
      w - 90,
      Math.min(110, h * 0.5),
      30,
      4,
    );
    g.font = f(size);
    g.fillText(title, w / 2, h / 2 + size * 0.35);
    return toTexture(c);
  }
  if (style === "cork") {
    // Cork speckle, then the title on a pinned white card.
    const r = rng(43);
    for (let i = 0; i < (w * h) / 60; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(90,58,30,0.5)" : "rgba(214,170,118,0.45)";
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
      if ((i + 1) % MARKS_PER_STEP === 0) yield;
    }
    g.strokeStyle = "#5a3f22";
    g.lineWidth = 18;
    g.strokeRect(9, 9, w - 18, h - 18);
    g.save();
    g.translate(w / 2, 92);
    g.rotate(-0.015);
    g.fillStyle = "#f4f1e8";
    g.fillRect(-w * 0.3, -50, w * 0.6, 100);
    g.fillStyle = fg.cork;
    g.textAlign = "center";
    g.font = `800 64px "Big Shoulders", "Arial Narrow", sans-serif`;
    g.fillText(title, 0, 22);
    g.fillStyle = "#b8322a";
    g.beginPath();
    g.arc(0, -36, 9, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return toTexture(c);
  }
  if (style === "enamel") {
    g.strokeStyle = fg.enamel;
    g.lineWidth = 12;
    g.beginPath();
    g.roundRect(14, 14, w - 28, h - 28, 26);
    g.stroke();
    g.fillStyle = fg.enamel;
    g.textAlign = "center";
    const f = (n: number) => `800 ${n}px "Big Shoulders", "Arial Narrow", sans-serif`;
    const size = fitSize(
      (n) => ((g.font = f(n)), g.measureText(title).width),
      w - 100,
      Math.min(120, h * 0.55),
      30,
      4,
    );
    g.font = f(size);
    g.fillText(title, w / 2, h / 2 + size * 0.35);
    return toTexture(c);
  }
  // Frame
  g.strokeStyle = style === "paper" ? "#8a6a2c" : "rgba(242,239,232,0.25)";
  g.lineWidth = 10;
  g.strokeRect(5, 5, w - 10, h - 10);
  if (style === "screen" || style === "crt") {
    // A faint pitch diagram behind the text.
    g.strokeStyle = "rgba(120,200,150,0.18)";
    g.lineWidth = 4;
    g.strokeRect(60, 60, w - 120, h - 120);
    g.beginPath();
    g.moveTo(w / 2, 60);
    g.lineTo(w / 2, h - 60);
    g.stroke();
    g.beginPath();
    g.arc(w / 2, h / 2, 70, 0, Math.PI * 2);
    g.stroke();
  }
  if (style === "led") {
    // LED dot texture.
    g.fillStyle = "rgba(226,162,58,0.06)";
    for (let y = 8; y < h; y += 8) for (let x = 8; x < w; x += 8) g.fillRect(x, y, 3, 3);
  }
  g.fillStyle = fg[style];
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  const pad = 56;
  let size = style === "sign" ? 150 : 84;
  if (style === "timber" || style === "lacquer") g.fillStyle = fg[style];
  const font = (s: number) =>
    style === "led" || style === "screen" || style === "crt"
      ? `600 ${s}px "IBM Plex Mono", ui-monospace, monospace`
      : `800 ${s}px "Big Shoulders", "Arial Narrow", sans-serif`;
  size = fitSize((n) => ((g.font = font(n)), g.measureText(title).width), w - pad * 2, size, 30, 4);
  g.font = font(size);
  if (style === "sign") {
    g.textAlign = "center";
    g.fillText(title, w / 2, h / 2 + size * 0.35);
    return toTexture(c);
  }
  g.fillText(title, pad, pad + size * 0.8);
  let y = pad + size + 40;
  const lineFont = (n: number) => `500 ${n}px "IBM Plex Mono", ui-monospace, monospace`;
  // Shrink until the longest line fits the board (real data varies in length).
  const lineSize = fitSize(
    (n) => ((g.font = lineFont(n)), Math.max(0, ...lines.map((l) => g.measureText(l).width))),
    w - pad * 2,
    Math.min(44, (h - y - 80) / Math.max(1, lines.length) / 1.35),
    16,
    1,
  );
  g.font = lineFont(lineSize);
  for (const line of lines) {
    g.fillText(line, pad, y + lineSize);
    y += lineSize * 1.45;
  }
  if (footer) {
    g.globalAlpha = 0.75;
    g.font = `500 30px "IBM Plex Mono", ui-monospace, monospace`;
    g.fillText(footer, pad, h - pad + 10);
    g.globalAlpha = 1;
  }
  if (style === "crt") {
    g.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
    const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.75)");
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }
  return toTexture(c);
}

/**
 * A manual scoreboard: the title painted on a timber header, then one row per line.
 * A line "LABEL   VALUE" (two or more spaces) shows the label painted and the value on
 * flip plates, one character per plate. Values come from the message catalogue as they are.
 */
function flipBoard(
  c: HTMLCanvasElement,
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  lines: string[],
  footer: string,
) {
  const head = Math.round(h * 0.24);
  const wood = g.createLinearGradient(0, 0, 0, head);
  wood.addColorStop(0, "#6b4a2b");
  wood.addColorStop(1, "#4e341d");
  g.fillStyle = wood;
  g.fillRect(0, 0, w, head);
  g.fillStyle = "#f2efe8";
  g.textAlign = "center";
  g.font = `800 ${Math.round(head * 0.62)}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(title, w / 2, head * 0.74);
  const rowH = Math.min(130, (h - head - 90) / Math.max(1, lines.length));
  lines.forEach((line, i) => {
    const [label, value = ""] = line.split(/\s{2,}/);
    const y = head + 40 + i * rowH;
    g.textAlign = "left";
    g.fillStyle = "#d9d3c4";
    g.font = `700 ${Math.round(rowH * 0.42)}px "Big Shoulders", "Arial Narrow", sans-serif`;
    g.fillText(label, 48, y + rowH * 0.58);
    const plateW = Math.min(58, (w * 0.56) / Math.max(1, value.length));
    let x = w - 48 - plateW * value.length;
    for (const ch of value) {
      g.fillStyle = "#0c0c0c";
      g.fillRect(x + 3, y + 6, plateW - 6, rowH - 18);
      g.fillStyle = "rgba(255,255,255,0.08)";
      g.fillRect(x + 3, y + 6 + (rowH - 18) / 2, plateW - 6, 2);
      g.fillStyle = "#f2efe8";
      g.textAlign = "center";
      g.font = `600 ${Math.round(rowH * 0.46)}px "IBM Plex Mono", ui-monospace, monospace`;
      g.fillText(ch, x + plateW / 2, y + rowH * 0.6);
      x += plateW;
    }
  });
  if (footer) {
    g.textAlign = "left";
    g.fillStyle = "rgba(242,239,232,0.7)";
    g.font = `500 28px "IBM Plex Mono", ui-monospace, monospace`;
    g.fillText(footer, 48, h - 34);
  }
  return toTexture(c);
}

/** A paper match ticket for the match wall. */
export function ticketTexture(label: string, sub: string): THREE.CanvasTexture {
  const [c, g] = canvas(384, 192);
  g.fillStyle = "#efe9da";
  g.fillRect(0, 0, 384, 192);
  g.strokeStyle = "#8a6a2c";
  g.setLineDash([10, 8]);
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(290, 10);
  g.lineTo(290, 182);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#15171a";
  g.font = `800 52px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(label, 24, 84);
  g.font = `500 22px "IBM Plex Mono", ui-monospace, monospace`;
  g.fillStyle = "#50565e";
  g.fillText(sub, 24, 140);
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

// ---------- Dressing-room surfaces (docs/m2/08). No club emblems or marks anywhere. ----------

/** Fills a canvas with fine per-pixel noise around a base colour. */
function noiseFill(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  rgb: [number, number, number],
  amp: number,
  seed: number,
) {
  const img = g.createImageData(w, h);
  const r = rng(seed);
  for (let i = 0; i < w * h; i++) {
    const n = (r() - 0.5) * amp;
    img.data[i * 4] = rgb[0] + n;
    img.data[i * 4 + 1] = rgb[1] + n;
    img.data[i * 4 + 2] = rgb[2] + n;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

/** White glazed wall tiles with grout lines: 4 × 4 tiles per repeat (use 0.6 m per repeat). */
export function tileTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  const r = rng(11);
  g.fillStyle = "#b9b9b2";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const v = 228 + Math.floor((r() - 0.5) * 10);
      const grad = g.createLinearGradient(x * 64, y * 64, x * 64 + 64, y * 64 + 64);
      grad.addColorStop(0, `rgb(${v + 6},${v + 6},${v + 2})`);
      grad.addColorStop(1, `rgb(${v - 8},${v - 7},${v - 10})`);
      g.fillStyle = grad;
      g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      // A soft glaze highlight.
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(x * 64 + 6, y * 64 + 6, 22, 3);
    }
  return toTexture(c, [1, 1]);
}

/**
 * Azulejo-style band: green-and-white tiles with a simple geometric (quatrefoil and
 * diamond) pattern. Traditional Portuguese tile craft, not a club emblem. 2 tiles per repeat.
 */
export function azulejoTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 128);
  const ink = "#2f6b47";
  for (let i = 0; i < 2; i++) {
    const ox = i * 128;
    g.fillStyle = "#ecebe2";
    g.fillRect(ox, 0, 128, 128);
    g.strokeStyle = "#c9c8bd";
    g.lineWidth = 3;
    g.strokeRect(ox + 1.5, 1.5, 125, 125);
    g.fillStyle = ink;
    // Quatrefoil in the centre.
    for (const [dx, dy] of [
      [0, -22],
      [0, 22],
      [-22, 0],
      [22, 0],
    ]) {
      g.beginPath();
      g.arc(ox + 64 + dx, 64 + dy, 20, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#ecebe2";
    g.beginPath();
    g.arc(ox + 64, 64, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink;
    g.beginPath();
    g.arc(ox + 64, 64, 7, 0, Math.PI * 2);
    g.fill();
    // Quarter diamonds in the corners join neighbouring tiles into a lattice.
    for (const [cx, cy] of [
      [0, 0],
      [128, 0],
      [0, 128],
      [128, 128],
    ]) {
      g.beginPath();
      g.moveTo(ox + cx, cy - 18);
      g.lineTo(ox + cx + 18, cy);
      g.lineTo(ox + cx, cy + 18);
      g.lineTo(ox + cx - 18, cy);
      g.closePath();
      g.fill();
    }
  }
  return toTexture(c, [1, 1]);
}

/** Smooth painted plaster (matte). */
export function plasterTexture(
  rgb: [number, number, number] = [214, 212, 204],
): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  noiseFill(g, 128, 128, rgb, 7, 23);
  return toTexture(c, [1, 1]);
}

/** Pale terrazzo: a cement ground with scattered stone chips. */
export function terrazzoTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [196, 192, 182], 10, 31);
  const r = rng(37);
  const chips = ["#8d8a80", "#e9e6dc", "#6f7a70", "#a89a82", "#5d5f5c"];
  for (let i = 0; i < 900; i++) {
    g.fillStyle = chips[Math.floor(r() * chips.length)];
    const x = r() * 256,
      y = r() * 256,
      s = 1.5 + r() * 4;
    g.beginPath();
    g.moveTo(x, y - s);
    g.lineTo(x + s * (0.6 + r()), y);
    g.lineTo(x, y + s);
    g.lineTo(x - s * (0.6 + r()), y + s * 0.2);
    g.closePath();
    g.fill();
  }
  return toTexture(c, [1, 1]);
}

/** A painted timber locker door: vents top and bottom, a latch and a blank brass number plate. */
export function lockerDoorTexture(paint = "#2f5e43"): THREE.CanvasTexture {
  const [c, g] = canvas(128, 512);
  g.fillStyle = paint;
  g.fillRect(0, 0, 128, 512);
  // Brush grain.
  const r = rng(5);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.025 + r() * 0.03})`;
    g.fillRect(r() * 128, 0, 1 + r() * 2, 512);
  }
  // Raised panel edge.
  g.strokeStyle = "rgba(0,0,0,0.35)";
  g.lineWidth = 4;
  g.strokeRect(8, 8, 112, 496);
  g.strokeStyle = "rgba(255,255,255,0.1)";
  g.lineWidth = 2;
  g.strokeRect(12, 12, 104, 488);
  // Vent slots.
  g.fillStyle = "rgba(8,14,10,0.85)";
  for (const top of [34, 430]) for (let i = 0; i < 5; i++) g.fillRect(30, top + i * 10, 68, 5);
  // Blank number plate (numbers stay hidden until verified) and latch.
  g.fillStyle = "#a8843c";
  g.fillRect(40, 96, 48, 26);
  g.strokeStyle = "#6e5422";
  g.lineWidth = 2;
  g.strokeRect(40, 96, 48, 26);
  g.fillStyle = "#b9b2a0";
  g.fillRect(100, 236, 10, 44);
  return toTexture(c);
}

/** Pale timber bench slats, running along the texture's width. */
export function slatTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 64);
  const r = rng(17);
  for (let i = 0; i < 4; i++) {
    const v = 172 + Math.floor((r() - 0.5) * 18);
    g.fillStyle = `rgb(${v},${v - 34},${v - 78})`;
    g.fillRect(0, i * 16, 256, 13);
    for (let k = 0; k < 18; k++) {
      g.fillStyle = `rgba(90,60,30,${0.08 + r() * 0.1})`;
      g.fillRect(0, i * 16 + r() * 13, 256, 1);
    }
    g.fillStyle = "#3a3229";
    g.fillRect(0, i * 16 + 13, 256, 3);
  }
  return toTexture(c, [1, 1]);
}

/** Glass blocks for the clerestory strip: bright, slightly cool, with mortar lines. */
export function glassBlockTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  g.fillStyle = "#9aa3a3";
  g.fillRect(0, 0, 128, 128);
  for (const [x, y] of [
    [0, 0],
    [64, 0],
    [0, 64],
    [64, 64],
  ]) {
    const grad = g.createRadialGradient(x + 32, y + 32, 4, x + 32, y + 32, 34);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.7, "#e4eef0");
    grad.addColorStop(1, "#b9c7ca");
    g.fillStyle = grad;
    g.fillRect(x + 4, y + 4, 56, 56);
    g.strokeStyle = "rgba(255,255,255,0.6)";
    g.lineWidth = 2;
    g.strokeRect(x + 12, y + 12, 40, 40);
  }
  return toTexture(c, [1, 1]);
}

/** Cork pin board. */
export function corkTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [168, 120, 72], 30, 41);
  const r = rng(43);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(90,58,30,0.5)" : "rgba(214,170,118,0.45)";
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5);
  }
  return toTexture(c, [1, 1]);
}

/**
 * A simplified kit in Sporting's colours: green-and-white horizontal hoops and a plain
 * collar. No crest, sponsor, maker mark or number (docs/m2/08 §3).
 */
export function hoopedShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  const hoop = 256 / 9;
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? "#f1f0ea" : "#1f7a4a";
    g.fillRect(0, i * hoop, 256, hoop + 1);
  }
  // Fabric weave.
  const r = rng(61);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
    g.fillRect(r() * 256, r() * 256, 2, 1);
  }
  // Collar at the top centre (texture v = 1 is the top of the shirt).
  g.fillStyle = "#14563a";
  g.beginPath();
  g.moveTo(102, 0);
  g.lineTo(128, 30);
  g.lineTo(154, 0);
  g.closePath();
  g.fill();
  return toTexture(c);
}

/** Dark canvas kit bag (no marks). */
export function canvasBagTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(64, 64);
  noiseFill(g, 64, 64, [40, 44, 42], 12, 71);
  g.fillStyle = "rgba(180,180,170,0.35)";
  g.fillRect(0, 30, 64, 3);
  return toTexture(c, [1, 1]);
}

// ---------- Manchester United, "the Home Room" (docs/m2/08 §5). No club emblems or marks. ----------

/** Red brick in stretcher bond with recessed mortar. 4 courses × 2 bricks per repeat (use 0.5 m). */
export function brickTexture(
  mortar = "#4a3a33",
  base: [number, number, number] = [112, 58, 44],
  vary: [number, number, number] = [34, 16, 12],
): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.fillStyle = mortar;
  g.fillRect(0, 0, 256, 256);
  const r = rng(91);
  const course = 64;
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 ? 64 : 0;
    for (let i = -1; i < 3; i++) {
      const x = i * 128 + offset;
      const v = r();
      const tone = [base[0] + v * vary[0], base[1] + v * vary[1], base[2] + v * vary[2]];
      g.fillStyle = `rgb(${tone[0] | 0},${tone[1] | 0},${tone[2] | 0})`;
      g.fillRect(x + 3, row * course + 3, 122, course - 6);
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,220,200"},${0.04 + r() * 0.06})`;
        g.fillRect(
          x + 3 + r() * 118,
          row * course + 3 + r() * (course - 8),
          2 + r() * 4,
          1 + r() * 3,
        );
      }
    }
  }
  return toTexture(c, [1, 1]);
}

/** Dark oak panelling: tall raised panels with rails (one panel per repeat; use 0.6 m wide). */
export function oakPanelTexture(
  ground = "#5a3a22",
  grain: [string, string] = ["20,10,4", "110,70,40"],
  bevel = "rgba(160,110,60,0.28)",
): THREE.CanvasTexture {
  const [c, g] = canvas(128, 256);
  const r = rng(73);
  g.fillStyle = ground;
  g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? grain[0] : grain[1]},${0.08 + r() * 0.1})`;
    g.fillRect(r() * 128, 0, 1 + r() * 2, 256);
  }
  // Raised panel with a lighter bevel, then the stile (frame) around it.
  g.strokeStyle = "rgba(0,0,0,0.5)";
  g.lineWidth = 6;
  g.strokeRect(14, 16, 100, 224);
  g.strokeStyle = bevel;
  g.lineWidth = 2;
  g.strokeRect(19, 21, 90, 214);
  return toTexture(c, [1, 1]);
}

/** Deep red carpet: dense fibre noise. */
export function carpetTexture(rgb: [number, number, number] = [104, 18, 22]): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  noiseFill(g, 128, 128, rgb, 26, 101);
  return toTexture(c, [1, 1]);
}

/** Charcoal carpet for the border band and the floor inlay. */
export function charcoalCarpetTexture(
  rgb: [number, number, number] = [40, 38, 40],
): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  noiseFill(g, 128, 128, rgb, 18, 103);
  return toTexture(c, [1, 1]);
}

/** Red leather upholstery with buttoned tufting. */
export function leatherTexture(
  rgb: [number, number, number] = [122, 26, 28],
  button = "rgba(20,0,0,0.55)",
): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  noiseFill(g, 128, 128, rgb, 14, 107);
  g.fillStyle = button;
  for (const [x, y] of [
    [32, 32],
    [96, 32],
    [64, 96],
    [0, 96],
    [128, 96],
  ]) {
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
  return toTexture(c, [1, 1]);
}

/** A simplified kit in Manchester United's colours: plain red, a darker collar. Blank back. */
export function redShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [178, 22, 30], 10, 109);
  g.fillStyle = "#7a0e14";
  g.beginPath();
  g.moveTo(102, 0);
  g.lineTo(128, 30);
  g.lineTo(154, 0);
  g.closePath();
  g.fill();
  return toTexture(c);
}

/**
 * An honours board: the title in gold leaf across the top, then one row per line. A line
 * "LABEL   VALUE" (two or more spaces) shows the label on the left and the value on the right,
 * both in gold, joined by a dotted leader.
 */
function honoursBoard(
  c: HTMLCanvasElement,
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  lines: string[],
  footer: string,
) {
  const r = rng(229);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "120,80,45"},${0.05 + r() * 0.06})`;
    g.fillRect(0, r() * h, w, 1 + r() * 2);
  }
  g.strokeStyle = "#b08a46";
  g.lineWidth = 14;
  g.strokeRect(7, 7, w - 14, h - 14);
  g.strokeStyle = "rgba(226,192,104,0.45)";
  g.lineWidth = 2;
  g.strokeRect(26, 26, w - 52, h - 52);
  const gold = "#e2c068";
  g.fillStyle = gold;
  g.textAlign = "center";
  g.font = `800 ${Math.round(h * 0.15)}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(title, w / 2, h * 0.22);
  g.fillRect(w * 0.3, h * 0.27, w * 0.4, 3);
  const rowH = Math.min(110, (h * 0.55) / Math.max(1, lines.length));
  lines.forEach((line, i) => {
    const [label, value = ""] = line.split(/\s{2,}/);
    const y = h * 0.42 + i * rowH;
    g.font = `700 ${Math.round(rowH * 0.5)}px "Big Shoulders", "Arial Narrow", sans-serif`;
    g.textAlign = "left";
    g.fillStyle = gold;
    g.fillText(label, 70, y);
    g.textAlign = "right";
    g.fillText(value, w - 70, y);
    const lw = g.measureText(value).width;
    g.textAlign = "left";
    g.fillStyle = "rgba(226,192,104,0.5)";
    for (let x = 70 + g.measureText(label).width + 20; x < w - 90 - lw; x += 18)
      g.fillRect(x, y - 6, 4, 4);
  });
  if (footer) {
    g.textAlign = "center";
    g.fillStyle = "rgba(226,192,104,0.75)";
    g.font = `500 26px "IBM Plex Mono", ui-monospace, monospace`;
    g.fillText(footer, w / 2, h - 40);
  }
  return toTexture(c);
}

// ---------- Real Madrid, "The Hall" (docs/m2/09 §1). No club emblems or marks. ----------

/** Pale limestone ashlar: large blocks with fine joints (2 courses × 2 blocks per repeat; use 1.2 m). */
export function limestoneTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#cfc8b8";
  g.fillRect(0, 0, 256, 256);
  const r = rng(131);
  for (let row = 0; row < 2; row++) {
    const offset = row % 2 ? 64 : 0;
    for (let i = -1; i < 3; i++) {
      const x = i * 128 + offset;
      const v = 222 + Math.floor((r() - 0.5) * 14);
      g.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
      g.fillRect(x + 2, row * 128 + 2, 124, 124);
      for (let k = 0; k < 120; k++) {
        g.fillStyle = `rgba(${r() < 0.5 ? "150,140,120" : "255,252,240"},${0.05 + r() * 0.08})`;
        g.fillRect(x + 2 + r() * 122, row * 128 + 2 + r() * 122, 1 + r() * 3, 1 + r() * 2);
      }
    }
  }
  return toTexture(c, [1, 1]);
}

/** Polished white marble with soft grey veins. */
export function marbleTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [238, 236, 232], 6, 137);
  const r = rng(139);
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(150,150,155,${0.12 + r() * 0.18})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    let x = r() * 256,
      y = 0;
    g.moveTo(x, y);
    while (y < 256) {
      x += (r() - 0.5) * 30;
      y += 10 + r() * 20;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  return toTexture(c, [1, 1]);
}

/** A white lacquered locker door with a thin gold edge, a gold pull and a blank brass plate. */
export function whiteLockerTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 512);
  const grad = g.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, "#f4f3ef");
  grad.addColorStop(0.5, "#ffffff");
  grad.addColorStop(1, "#ecebe6");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 512);
  g.strokeStyle = "#c2a15a";
  g.lineWidth = 3;
  g.strokeRect(6, 6, 116, 500);
  g.fillStyle = "#c2a15a";
  g.fillRect(104, 210, 6, 90);
  g.fillStyle = "#b08a46";
  g.fillRect(40, 70, 48, 22);
  return toTexture(c);
}

/** A simplified kit in Real Madrid's colours: plain white, a pale grey collar. Blank back. */
export function whiteShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [244, 244, 242], 6, 149);
  g.fillStyle = "#c9c9c6";
  g.beginPath();
  g.moveTo(102, 0);
  g.lineTo(128, 30);
  g.lineTo(154, 0);
  g.closePath();
  g.fill();
  return toTexture(c);
}

/**
 * An LED ribbon board: the title, then every line, joined in one long row of light, with the
 * footer (the evidence status) after it. Sized for a wide, short panel.
 */
function ribbonBoard(
  c: HTMLCanvasElement,
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  title: string,
  lines: string[],
  footer: string,
) {
  g.fillStyle = "rgba(255,255,255,0.05)";
  for (let y = 6; y < h; y += 8) for (let x = 6; x < w; x += 8) g.fillRect(x, y, 3, 3);
  const text = [title, ...lines.map((l) => l.replace(/\s{2,}/g, " ")), footer]
    .filter(Boolean)
    .join("   ·   ");
  const f = (n: number) => `600 ${n}px "IBM Plex Mono", ui-monospace, monospace`;
  const size = fitSize((n) => ((g.font = f(n)), g.measureText(text).width), w - 60, h * 0.5, 18, 1);
  g.font = f(size);
  g.fillStyle = "#f2f6ff";
  g.shadowColor = "rgba(160,190,255,0.8)";
  g.shadowBlur = 12;
  g.textAlign = "center";
  g.fillText(text, w / 2, h / 2 + size * 0.35);
  g.shadowBlur = 0;
  return toTexture(c);
}

/** White leather upholstery with buttoned (capitonné) tufting, for the Hall's benches. */
export function whiteLeatherTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(128, 128);
  noiseFill(g, 128, 128, [240, 238, 232], 8, 163);
  g.strokeStyle = "rgba(150,140,120,0.35)";
  g.lineWidth = 1.5;
  for (const [x, y] of [
    [0, 64],
    [64, 0],
    [64, 128],
    [128, 64],
  ]) {
    g.beginPath();
    g.moveTo(64, 64);
    g.lineTo(x, y);
    g.stroke();
  }
  g.fillStyle = "rgba(120,100,70,0.55)";
  for (const [x, y] of [
    [64, 64],
    [0, 0],
    [128, 0],
    [0, 128],
    [128, 128],
  ]) {
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
  return toTexture(c, [1, 1]);
}

/** A simplified kit in Juventus's colours: black and white vertical stripes, a black collar. Blank back. */
export function stripedShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [238, 237, 233], 8, 113);
  // Seven stripes across the shirt, black on white, with a little fabric noise.
  g.fillStyle = "#18181a";
  for (let i = 0; i < 4; i++) g.fillRect(18 + i * 64, 0, 32, 256);
  const r = rng(117);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.03 + r() * 0.04})`;
    g.fillRect(r() * 256, r() * 256, 2, 2);
  }
  g.fillStyle = "#18181a";
  g.beginPath();
  g.moveTo(102, 0);
  g.lineTo(128, 30);
  g.lineTo(154, 0);
  g.closePath();
  g.fill();
  return toTexture(c);
}

/** A simplified kit in Al Nassr's colours: golden yellow, a royal-blue collar. Blank back. */
export function yellowShirtTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(256, 256);
  noiseFill(g, 256, 256, [238, 196, 38], 10, 127);
  g.fillStyle = "#1f3b8f";
  g.beginPath();
  g.moveTo(98, 0);
  g.lineTo(128, 34);
  g.lineTo(158, 0);
  g.closePath();
  g.fill();
  // Blue cuffs at the sleeve ends (the texture spans the silhouette's box).
  g.fillRect(0, 70, 30, 10);
  g.fillRect(226, 70, 30, 10);
  return toTexture(c);
}
