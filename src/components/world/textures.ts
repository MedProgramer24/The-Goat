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
  | "enamel";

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
  };
  g.fillStyle = bg[style];
  g.fillRect(0, 0, w, h);
  if (style === "flip") return flipBoard(c, g, w, h, title, lines, footer);
  if (style === "cork") {
    // Cork speckle, then the title on a pinned white card.
    const r = rng(43);
    for (let i = 0; i < (w * h) / 60; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(90,58,30,0.5)" : "rgba(214,170,118,0.45)";
      g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3);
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
    let size = Math.min(120, h * 0.55);
    const f = (n: number) => `800 ${n}px "Big Shoulders", "Arial Narrow", sans-serif`;
    g.font = f(size);
    while (g.measureText(title).width > w - 100 && size > 30) g.font = f((size -= 4));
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
  const font = (s: number) =>
    style === "led" || style === "screen" || style === "crt"
      ? `600 ${s}px "IBM Plex Mono", ui-monospace, monospace`
      : `800 ${s}px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.font = font(size);
  while (g.measureText(title).width > w - pad * 2 && size > 30) g.font = font((size -= 4));
  if (style === "sign") {
    g.textAlign = "center";
    g.fillText(title, w / 2, h / 2 + size * 0.35);
    return toTexture(c);
  }
  g.fillText(title, pad, pad + size * 0.8);
  let y = pad + size + 40;
  let lineSize = Math.min(44, (h - y - 80) / Math.max(1, lines.length) / 1.35);
  const lineFont = (n: number) => `500 ${n}px "IBM Plex Mono", ui-monospace, monospace`;
  g.font = lineFont(lineSize);
  // Shrink until the longest line fits the board (real data varies in length).
  const widest = () => Math.max(0, ...lines.map((l) => g.measureText(l).width));
  while (widest() > w - pad * 2 && lineSize > 16) g.font = lineFont((lineSize -= 1));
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
