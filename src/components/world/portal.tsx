"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { anim } from "./anim";
import { disposeAll } from "./bake";
import { PORTAL } from "./portal-layout";
import { world } from "./store";
import { glowTexture } from "./textures";

/**
 * The arrival chamber: a mechanical airlock that opens onto the career tunnel.
 * Lazy-loaded, shown only for the first tunnel visit of a session, and unmounted
 * (all GPU resources disposed) once the visitor is through.
 *
 * Unlike the baked tunnel, the portal uses physically based metal lit by a few
 * point lights and a generated studio environment, so its gunmetal and brushed
 * surfaces read as real machinery. Glowing strips are unlit and carry soft halos.
 */
const {
  z: PZ,
  cy: CY,
  hole: HOLE,
  door: DOOR,
  outer: OUTER,
  halfW: HW,
  height: CH,
  end: END,
} = PORTAL;
const WARM = new THREE.Color("#ff9d2e");
const COOL = new THREE.Color("#e6eeff");

// ---------- Procedural textures (drawn once, nothing downloaded) ----------

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}
function tex(c: HTMLCanvasElement, repeat?: [number, number], srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

/** Gunmetal plating: seams, rivets, grime and fine scratches. */
function platingTexture(seed: number, base = 58) {
  const S = 512;
  const [c, g] = canvas(S, S);
  const r = rng(seed);
  g.fillStyle = `rgb(${base},${base + 3},${base + 8})`;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const v = base + (r() - 0.5) * 26;
    g.fillStyle = `rgba(${v},${v + 3},${v + 7},0.35)`;
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3);
  }
  // Scratches
  g.strokeStyle = "rgba(170,175,185,0.07)";
  for (let i = 0; i < 90; i++) {
    const x = r() * S,
      y = r() * S,
      a = r() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 40 * r(), y + Math.sin(a) * 40 * r());
    g.stroke();
  }
  // Panel seams and rivets
  for (const p of [0, 256]) {
    g.fillStyle = "rgba(0,0,0,0.55)";
    g.fillRect(p, 0, 3, S);
    g.fillRect(0, p, S, 3);
    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(p + 3, 0, 1, S);
    g.fillRect(0, p + 3, S, 1);
  }
  for (const x of [18, 238, 274, 494])
    for (const y of [18, 238, 274, 494]) {
      g.fillStyle = "rgba(10,10,12,0.8)";
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "rgba(200,205,215,0.25)";
      g.beginPath();
      g.arc(x - 1, y - 1, 3, 0, Math.PI * 2);
      g.fill();
    }
  return c;
}

/** Brushed metal: fine directional streaks. */
function brushedTexture() {
  const [c, g] = canvas(512, 128);
  const r = rng(91);
  g.fillStyle = "#5a5f66";
  g.fillRect(0, 0, 512, 128);
  for (let y = 0; y < 128; y++) {
    const v = 80 + (r() - 0.5) * 50;
    g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.5)`;
    g.fillRect(0, y, 512, 1);
  }
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(255,255,255,${r() * 0.06})`;
    g.fillRect(r() * 512, r() * 128, 30 + r() * 120, 1);
  }
  return c;
}

/** Dark metal floor tiles with grooves (reflective via the environment map). */
function floorTexture() {
  const S = 512;
  const [c, g] = canvas(S, S);
  const r = rng(17);
  g.fillStyle = "#24272b";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 3000; i++) {
    const v = 36 + (r() - 0.5) * 18;
    g.fillStyle = `rgba(${v},${v + 2},${v + 5},0.4)`;
    g.fillRect(r() * S, r() * S, 2, 2);
  }
  g.fillStyle = "#08090a";
  for (const p of [0, 256]) {
    g.fillRect(p, 0, 4, S);
    g.fillRect(0, p, S, 4);
  }
  return c;
}

/**
 * The door face: plating with stepped panel lines and the engraved GOAT wordmark,
 * centred on the seam so it splits as the doors part. Two canvases: colour and
 * an emissive mask for the gold inlay.
 */
function doorTextures() {
  const S = 1024;
  const [c, g] = canvas(S, S);
  g.drawImage(platingTexture(7, 64), 0, 0, S, S);
  g.drawImage(platingTexture(8, 60), 0, 0, S / 2, S / 2);
  // Concentric engraved grooves
  g.strokeStyle = "rgba(0,0,0,0.6)";
  g.lineWidth = 6;
  for (const rr of [0.36, 0.44]) {
    g.beginPath();
    g.arc(S / 2, S / 2, S * rr, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = "rgba(255,255,255,0.08)";
  g.lineWidth = 2;
  for (const rr of [0.362, 0.442]) {
    g.beginPath();
    g.arc(S / 2, S / 2, S * rr, 0, Math.PI * 2);
    g.stroke();
  }
  // Wordmark: engraved (dark recess) + gold inlay mask
  const [m, mg] = canvas(S, S);
  mg.fillStyle = "#000";
  mg.fillRect(0, 0, S, S);
  const font = `800 ${S * 0.12}px "Big Shoulders", "Arial Narrow", sans-serif`;
  for (const ctx of [g, mg]) {
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }
  // Letter-spaced so the seam falls between "GO" and "AT".
  const letters = ["G", "O", "A", "T"];
  const xs = [-0.29, -0.115, 0.115, 0.29].map((k) => S / 2 + k * S);
  // Upper half of the doors: the HUD's progress ring and button sit at the centre and below.
  const ty = S * 0.19;
  letters.forEach((L, i) => {
    g.fillStyle = "rgba(0,0,0,0.65)";
    g.fillText(L, xs[i] + 4, ty + 6);
    g.fillStyle = "#8f6a26";
    g.fillText(L, xs[i], ty);
    mg.fillStyle = "#ffffff";
    mg.fillText(L, xs[i], ty);
  });
  // Thin gold lines framing the wordmark
  for (const y of [S * 0.115]) {
    g.fillStyle = "#8f6a26";
    g.fillRect(S * 0.22, y, S * 0.56, 4);
    mg.fillStyle = "#ffffff";
    mg.fillRect(S * 0.22, y, S * 0.56, 4);
  }
  return { map: c, emissive: m };
}

/** Soft cloud for fog sprites. */
function cloudTexture() {
  const S = 256;
  const [c, g] = canvas(S, S);
  const r = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = S / 2 + (r() - 0.5) * S * 0.45;
    const y = S / 2 + (r() - 0.5) * S * 0.3;
    const rad = S * (0.15 + r() * 0.22);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, "rgba(255,255,255,0.18)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
  }
  return c;
}

// ---------- Geometry helpers ----------

/** An annulus (optionally a segment of one), extruded toward the visitor. */
function ringGeometry(
  r0: number,
  r1: number,
  depth: number,
  a0 = 0,
  a1 = Math.PI * 2,
  bevel = 0.03,
) {
  const s = new THREE.Shape();
  const full = a1 - a0 >= Math.PI * 2 - 1e-6;
  if (full) {
    s.absarc(0, 0, r1, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.absarc(0, 0, r0, 0, Math.PI * 2, true);
    s.holes.push(h);
  } else {
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
    s.closePath();
  }
  return new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: full ? 96 : 24,
  });
}

/** Seam profile shared by both leaves (x of the seam at each height, relative to the centre). */
const SEAM: [number, number][] = [
  [-0.14, -DOOR],
  [-0.14, -0.95],
  [0.24, -0.55],
  [0.24, 0.55],
  [-0.14, 0.95],
  [-0.14, DOOR],
];

function leafGeometry(side: -1 | 1) {
  const s = new THREE.Shape();
  const top = Math.atan2(DOOR, SEAM[5][0]);
  const bottom = Math.atan2(-DOOR, SEAM[0][0]);
  s.moveTo(SEAM[0][0], SEAM[0][1]);
  for (const [x, y] of SEAM.slice(1)) s.lineTo(x, y);
  if (side === -1) s.absarc(0, 0, DOOR, top, bottom + Math.PI * 2, false);
  else s.absarc(0, 0, DOOR, top, bottom, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 64,
  });
  // UVs from metres → the shared door texture (centred, 2·DOOR across).
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) / (2 * DOOR) + 0.5, uv.getY(i) / (2 * DOOR) + 0.5);
  return g;
}

/** Bulkhead wall around the portal (the tunnel entrance plane) with the doorway cut out. */
function bulkheadGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-HW, -1.5 - CY);
  s.lineTo(HW, -1.5 - CY);
  s.lineTo(HW, CH - CY);
  s.lineTo(-HW, CH - CY);
  s.closePath();
  const h = new THREE.Path();
  h.absarc(0, 0, HOLE - 0.02, 0, Math.PI * 2, true);
  s.holes.push(h);
  const g = new THREE.ShapeGeometry(s, 96);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.5, uv.getY(i) / 2.5);
  return g;
}

// ---------- The chamber ----------

type Strip = { angle: number; warm: boolean; len: number };
/** Light strips around the frame (none below the floor), alternating gold and white. */
const STRIPS: Strip[] = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2 + Math.PI / 20;
  return { angle, warm: i % 3 !== 1, len: 0.7 };
}).filter((s) => Math.sin(s.angle) * (OUTER - 0.33) + CY > 0.35);

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();

export default function Portal({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const res = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    pmrem.dispose();
    const env = envRT.texture;
    const plating = tex(platingTexture(3), [1, 1]);
    const wallPlating = tex(platingTexture(11, 46), [1, 1]);
    const brushed = tex(brushedTexture(), [1, 1]);
    const floor = tex(floorTexture(), [3, 6]);
    const door = doorTextures();
    const doorMap = tex(door.map);
    const doorGlow = tex(door.emissive, undefined, false);
    const glow = glowTexture();
    const cloud = tex(cloudTexture());
    const metal = (map: THREE.Texture, color: string, rough: number, metalness = 0.9, envI = 0.7) =>
      new THREE.MeshStandardMaterial({
        map,
        color,
        roughness: rough,
        metalness,
        envMap: env,
        envMapIntensity: envI,
      });
    const mats = {
      gunmetal: metal(plating, "#9aa0a8", 0.42),
      wall: metal(wallPlating, "#7c828a", 0.55, 0.85, 0.45),
      brushed: metal(brushed, "#c3c8cf", 0.28, 0.95, 0.9),
      dark: metal(plating, "#4a4f56", 0.5, 0.85, 0.5),
      floor: metal(floor, "#9aa0a8", 0.24, 0.85, 1.0),
      door: new THREE.MeshStandardMaterial({
        map: doorMap,
        color: "#b8bec6",
        roughness: 0.36,
        metalness: 0.9,
        envMap: env,
        envMapIntensity: 0.8,
        emissive: new THREE.Color("#ffb54a"),
        emissiveMap: doorGlow,
        emissiveIntensity: 0,
      }),
      stripWarm: new THREE.MeshBasicMaterial({ color: WARM, toneMapped: false }),
      stripCool: new THREE.MeshBasicMaterial({ color: COOL, toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({
        map: glow,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      innerLight: new THREE.MeshBasicMaterial({ color: WARM, toneMapped: false }),
      through: new THREE.MeshBasicMaterial({
        map: glow,
        color: "#fff1d6",
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        opacity: 0,
      }),
      fog: new THREE.MeshBasicMaterial({
        map: cloud,
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
        color: "#d9d2c6",
      }),
      streak: new THREE.MeshBasicMaterial({
        map: glow,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    };
    const geo = {
      bulkhead: bulkheadGeometry(),
      outer: ringGeometry(OUTER - 0.7, OUTER, 0.5, 0, Math.PI * 2, 0.05),
      inner: ringGeometry(HOLE - 0.03, HOLE + 0.27, 0.42, 0, Math.PI * 2, 0.03),
      midSegs: Array.from({ length: 12 }, (_, i) =>
        ringGeometry(
          2.47,
          2.86,
          0.32,
          (i / 12) * Math.PI * 2 + 0.03,
          ((i + 1) / 12) * Math.PI * 2 - 0.03,
          0.02,
        ),
      ),
      leafL: leafGeometry(-1),
      leafR: leafGeometry(1),
      strip: new THREE.BoxGeometry(0.13, 1, 0.05),
      plane: new THREE.PlaneGeometry(1, 1),
      box: new THREE.BoxGeometry(1, 1, 1),
      bolt: new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12).rotateX(Math.PI / 2),
      pin: new THREE.CylinderGeometry(0.05, 0.05, 0.5, 16).rotateZ(Math.PI / 2),
      innerLight: new THREE.TorusGeometry(HOLE + 0.31, 0.018, 8, 160),
    };
    return {
      env,
      envRT,
      textures: [plating, wallPlating, brushed, floor, doorMap, doorGlow, glow, cloud],
      mats,
      geo,
    };
  }, [gl]);
  useEffect(
    () => () => {
      res.envRT.dispose();
      disposeAll(res.textures);
      disposeAll(Object.values(res.mats));
      const { midSegs, ...rest } = res.geo;
      disposeAll([...midSegs, ...Object.values(rest)]);
    },
    [res],
  );

  // Refs animated every frame
  const leafL = useRef<THREE.Mesh>(null);
  const leafR = useRef<THREE.Mesh>(null);
  const mid = useRef<THREE.Group>(null);
  const pins = useRef<THREE.Group>(null);
  const stripsWarm = useRef<THREE.InstancedMesh>(null);
  const stripsCool = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const fog = useRef<THREE.InstancedMesh>(null);
  const keyLight = useRef<THREE.PointLight>(null);
  const throughLight = useRef<THREE.PointLight>(null);
  const sideL = useRef<THREE.PointLight>(null);
  const sideR = useRef<THREE.PointLight>(null);
  const wallStrips = useRef<THREE.InstancedMesh>(null);

  const warmStrips = STRIPS.filter((s) => s.warm);
  const coolStrips = STRIPS.filter((s) => !s.warm);

  // Side-wall machinery: ribs and horizontal light strips along the chamber.
  const ribs = useMemo(() => {
    const out: { pos: [number, number, number]; size: [number, number, number] }[] = [];
    for (let z = PZ + 1.6; z < END - 1; z += 2.6)
      for (const sx of [-1, 1]) {
        out.push({ pos: [sx * (HW - 0.25), CH / 2, z], size: [0.5, CH, 0.55] });
        out.push({ pos: [sx * (HW - 0.45), 2.4, z + 1.3], size: [0.35, 1.6, 1.4] });
      }
    return out;
  }, []);
  const wallLights = useMemo(() => {
    const out: { pos: [number, number, number]; len: number }[] = [];
    for (let z = PZ + 2.9; z < END - 1; z += 2.6)
      for (const sx of [-1, 1])
        for (const y of [1.05, 3.6]) out.push({ pos: [sx * (HW - 0.66), y, z], len: 1.3 });
    return out;
  }, []);

  // Fog sprites around the base of the portal.
  const fogSeeds = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: 34 }, () => ({
      x: (r() - 0.5) * 2 * (HW - 0.6),
      y: 0.1 + r() * 0.9,
      z: PZ + 0.5 + r() * 6.5,
      s: 1.2 + r() * 1.8,
      speed: 0.03 + r() * 0.07,
      phase: r() * Math.PI * 2,
      shade: r(),
    }));
  }, []);

  // Static instance transforms.
  useEffect(() => {
    const place = (mesh: THREE.InstancedMesh | null, list: Strip[], offset = 0) => {
      if (!mesh) return;
      list.forEach((s, i) => {
        const rr = OUTER - 0.33;
        _v.set(Math.cos(s.angle) * rr, Math.sin(s.angle) * rr + CY, PZ + 0.56);
        _q.setFromEuler(_e.set(0, 0, s.angle));
        mesh.setMatrixAt(i + offset, _m.compose(_v, _q, _s.set(1, s.len, 1)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(stripsWarm.current, warmStrips);
    place(stripsCool.current, coolStrips);
    // Halos: one per strip, slightly larger, in front of it.
    STRIPS.forEach((s, i) => {
      const rr = OUTER - 0.33;
      _v.set(Math.cos(s.angle) * rr, Math.sin(s.angle) * rr + CY, PZ + 0.62);
      _q.setFromEuler(_e.set(0, 0, s.angle));
      halos.current!.setMatrixAt(i, _m.compose(_v, _q, _s.set(0.9, s.len * 1.9, 1)));
      halos.current!.setColorAt(i, s.warm ? WARM : COOL);
    });
    halos.current!.instanceMatrix.needsUpdate = true;
    wallLights.forEach((w, i) => {
      _v.set(...w.pos);
      wallStrips.current!.setMatrixAt(i, _m.compose(_v, _q.identity(), _s.set(0.05, 0.07, w.len)));
    });
    wallStrips.current!.instanceMatrix.needsUpdate = true;
    world.invalidate();
  }, [warmStrips, coolStrips, wallLights]);

  const ready = useRef(false);
  const t0 = useRef(-1);
  // Materials are animated every frame through a ref (not the memoised value itself).
  const live = useRef(res);
  useEffect(() => {
    live.current = res;
  }, [res]);
  useFrame(({ camera, clock }) => {
    const p = anim.portal;
    const mats = live.current.mats;
    const reduced = world.get().motion === "reduced";
    if (t0.current < 0) t0.current = clock.elapsedTime;
    const t = reduced ? 0 : clock.elapsedTime - t0.current;

    // Doors: unlock (pull back), then slide apart into the frame.
    const slide = p.open * (DOOR + 0.55);
    // Leaves sit just behind the bulkhead plate and slide into pockets inside the wall.
    const lz = PZ - 0.27 - p.unlock * 0.06;
    if (leafL.current) leafL.current.position.set(-slide, CY, lz);
    if (leafR.current) leafR.current.position.set(slide, CY, lz);
    if (pins.current) {
      pins.current.position.z = PZ - 0.02 - p.unlock * 0.3;
      pins.current.visible = p.open < 0.01;
    }
    if (mid.current) mid.current.rotation.z = p.ringTurn + (reduced ? 0 : t * 0.015);
    mats.door.emissiveIntensity = 0.15 + p.lights * 0.55 + p.glow * 0.4;

    // Strips switch on one after another (arrival), then brighten as the doors open.
    const L = p.lights;
    const order = (i: number, n: number) => Math.min(1, Math.max(0, L * 1.4 * n - i));
    const pulse = reduced ? 1 : 0.94 + 0.06 * Math.sin(t * 1.6);
    const boost = 1 + p.glow * 0.8;
    const setStrips = (mesh: THREE.InstancedMesh | null, list: Strip[], base: THREE.Color) => {
      if (!mesh) return;
      list.forEach((_, i) => {
        const k = order(i, list.length) * pulse * boost;
        mesh.setColorAt(i, _c.copy(base).multiplyScalar(0.04 + (base === WARM ? 1.05 : 1.25) * k));
      });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    setStrips(stripsWarm.current, warmStrips, WARM);
    setStrips(stripsCool.current, coolStrips, COOL);
    mats.halo.opacity = Math.min(1, 0.15 + L * 0.65 * boost);
    mats.innerLight.color.copy(WARM).multiplyScalar(0.1 + L * 1.0 * boost);
    mats.through.opacity = p.glow * 0.45;
    mats.streak.opacity = 0.1 + L * 0.35 * boost;
    if (wallStrips.current) {
      const mat = wallStrips.current.material as THREE.MeshBasicMaterial;
      mat.color.copy(WARM).multiplyScalar(0.05 + L * 1.0);
    }
    if (keyLight.current) keyLight.current.intensity = 6 + L * 34 + p.glow * 20;
    if (sideL.current) sideL.current.intensity = L * 22;
    if (sideR.current) sideR.current.intensity = L * 22;
    if (throughLight.current) throughLight.current.intensity = p.glow * 45;

    // Fog: slow drift, always facing the camera; pushed aside as the doors open.
    if (fog.current) {
      fogSeeds.forEach((f, i) => {
        const drift = reduced ? 0 : Math.sin(t * f.speed * 2 + f.phase) * 0.6;
        const push = 1 + p.fogPush * 0.7;
        _v.set(f.x * push + drift, f.y + p.fogPush * 0.2, f.z + p.fogPush * 1.2);
        mesh(fog.current!, i, _v, camera.quaternion, f.s * (1 + p.fogPush * 0.3));
        fog.current!.setColorAt(i, _c.set(f.shade > 0.6 ? "#e8dccb" : "#c9cdd6"));
      });
      fog.current.instanceMatrix.needsUpdate = true;
      if (fog.current.instanceColor) fog.current.instanceColor.needsUpdate = true;
      mats.fog.opacity = (0.14 + L * 0.1) * (1 - p.fogPush * 0.5);
    }

    // The chamber is alive while it is on screen: keep frames coming.
    if (!reduced) world.invalidate();
    if (!ready.current) {
      ready.current = true;
      requestAnimationFrame(() => onReady());
    }
  });

  return (
    <group>
      {/* Lights for the physically based metal (the baked tunnel ignores them). */}
      <hemisphereLight args={["#2a2e36", "#0c0c0e", 0.35]} />
      <pointLight
        ref={keyLight}
        position={[0, CY + 0.4, PZ + 4.5]}
        distance={18}
        decay={2}
        color="#ffd9a0"
      />
      <pointLight
        ref={sideL}
        position={[-3.6, CY + 2.6, PZ + 6.5]}
        distance={14}
        decay={2}
        color="#dfe8ff"
      />
      <pointLight
        ref={sideR}
        position={[3.6, CY + 2.6, PZ + 6.5]}
        distance={14}
        decay={2}
        color="#dfe8ff"
      />
      <pointLight
        ref={throughLight}
        position={[0, CY - 0.2, PZ - 1.2]}
        distance={14}
        decay={2}
        color="#ffe3b0"
      />

      {/* Bulkhead (the tunnel entrance plane) */}
      <mesh geometry={res.geo.bulkhead} material={res.mats.wall} position={[0, CY, PZ]} />
      {/* Outer frame, segmented middle ring, inner ring */}
      <mesh geometry={res.geo.outer} material={res.mats.gunmetal} position={[0, CY, PZ + 0.02]} />
      <group ref={mid} position={[0, CY, PZ + 0.04]}>
        {res.geo.midSegs.map((g, i) => (
          <mesh key={i} geometry={g} material={i % 2 ? res.mats.brushed : res.mats.dark} />
        ))}
      </group>
      <mesh geometry={res.geo.inner} material={res.mats.brushed} position={[0, CY, PZ + 0.03]} />
      <mesh
        geometry={res.geo.innerLight}
        material={res.mats.innerLight}
        position={[0, CY, PZ + 0.5]}
      />
      {/* Bolts around the inner ring */}
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return (
          <mesh
            key={i}
            geometry={res.geo.bolt}
            material={res.mats.dark}
            position={[Math.cos(a) * (HOLE + 0.15), CY + Math.sin(a) * (HOLE + 0.15), PZ + 0.48]}
          />
        );
      })}

      {/* Door leaves and locking pins */}
      <mesh ref={leafL} geometry={res.geo.leafL} material={res.mats.door} />
      <mesh ref={leafR} geometry={res.geo.leafR} material={res.mats.door} />
      <group ref={pins} position={[0, CY, PZ - 0.02]}>
        {[-1.5, -0.25, 0.25, 1.5].map((y) => (
          <mesh
            key={y}
            geometry={res.geo.pin}
            material={res.mats.brushed}
            position={[y > -0.5 && y < 0.5 ? 0.24 : -0.14, y, 0]}
          />
        ))}
      </group>

      {/* Light behind the doors: only visible through the opening gap */}
      <mesh
        geometry={res.geo.plane}
        material={res.mats.through}
        position={[0, CY - 0.2, PZ - 0.3]}
        scale={[5, 4.2, 1]}
      />

      {/* Light strips and their halos */}
      <instancedMesh
        ref={stripsWarm}
        args={[res.geo.strip, res.mats.stripWarm, warmStrips.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stripsCool}
        args={[res.geo.strip, res.mats.stripCool, coolStrips.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={halos}
        args={[res.geo.plane, res.mats.halo, STRIPS.length]}
        frustumCulled={false}
      />

      {/* Chamber: floor, walls, ceiling, back wall */}
      <mesh
        geometry={res.geo.plane}
        material={res.mats.floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, (PZ + END) / 2]}
        scale={[2 * HW, END - PZ, 1]}
      />
      {/* Brass timeline inlay, continuing the tunnel's */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, (PZ + END) / 2]}
        scale={[0.05, END - PZ, 1]}
        geometry={res.geo.plane}
      >
        <meshBasicMaterial color="#a8843c" />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh
          key={sx}
          geometry={res.geo.plane}
          material={res.mats.wall}
          rotation={[0, (-sx * Math.PI) / 2, 0]}
          position={[sx * HW, CH / 2, (PZ + END) / 2]}
          scale={[END - PZ, CH, 1]}
        />
      ))}
      <mesh
        geometry={res.geo.plane}
        material={res.mats.wall}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, CH, (PZ + END) / 2]}
        scale={[2 * HW, END - PZ, 1]}
      />
      <mesh
        geometry={res.geo.plane}
        material={res.mats.dark}
        rotation={[0, Math.PI, 0]}
        position={[0, CH / 2, END]}
        scale={[2 * HW, CH, 1]}
      />
      {ribs.map((r, i) => (
        <mesh
          key={i}
          geometry={res.geo.box}
          material={i % 2 ? res.mats.dark : res.mats.gunmetal}
          position={r.pos}
          scale={r.size}
        />
      ))}
      <instancedMesh
        ref={wallStrips}
        args={[res.geo.box, undefined, wallLights.length]}
        frustumCulled={false}
      >
        <meshBasicMaterial color={WARM} toneMapped={false} />
      </instancedMesh>
      {/* Ceiling light rails */}
      {[-1.6, 1.6].map((x) => (
        <mesh
          key={x}
          geometry={res.geo.box}
          material={res.mats.stripCool}
          position={[x, CH - 0.04, (PZ + 2 + END) / 2]}
          scale={[0.08, 0.04, END - PZ - 3]}
        />
      ))}

      {/* Light streaks reflected on the polished floor */}
      {[-3.1, -2.3, 2.3, 3.1, -0.9, 0.9].map((x, i) => (
        <mesh
          key={i}
          geometry={res.geo.plane}
          material={res.mats.streak}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[x, 0.01, PZ + 2.6]}
          scale={[0.45, 4.2, 1]}
        />
      ))}

      {/* Fog */}
      <instancedMesh
        ref={fog}
        args={[res.geo.plane, res.mats.fog, fogSeeds.length]}
        frustumCulled={false}
      />
    </group>
  );
}

function mesh(
  m: THREE.InstancedMesh,
  i: number,
  pos: THREE.Vector3,
  q: THREE.Quaternion,
  s: number,
) {
  m.setMatrixAt(i, _m.compose(pos, q, _s.set(s, s * 0.6, 1)));
}
