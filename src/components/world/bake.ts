import * as THREE from "three";
import { CORRIDOR, type Vec3 } from "./layout";

/**
 * "Baked" lighting: light is computed once per vertex on the CPU and stored as
 * vertex colours, so every material is an unlit MeshBasicMaterial (cheap on
 * the HD 520 and on phones). No real-time lights or shadows anywhere.
 */
export const W = CORRIDOR.width;
export const H = CORRIDOR.height;
export const WHITE = new THREE.Color("#ffffff");
export const COOL = new THREE.Color("#c9cdd2");
export const WARM = new THREE.Color("#e8b968");

/**
 * The tunnel's section (owner-approved redesign, 2026-11-25): walls rise to SPRING, then a
 * shallow elliptical vault reaches the crown H (3.8 m). The last stretch, the finale before the
 * end door, opens taller.
 */
export const SPRING = 3.25;
/** Height of the lower wall panelling and its brass rail. */
export const WAINSCOT = 1.1;
/** The finale: from z0 to the end door, walls to its spring, a higher vault to its crown. */
export const FINALE = { z0: -89.6, spring: 4.2, crown: 5.0 } as const;
/** The vault's height at x across the tunnel (elliptical, vertical at the walls). */
export function vaultY(x: number, spring: number = SPRING, crown: number = H) {
  const t = Math.min(1, Math.abs(x) / (W / 2));
  return spring + (crown - spring) * Math.sqrt(1 - t * t);
}
/** The ceiling height above a point (the finale's vault past FINALE.z0). */
export const ceilingAt = (x: number, z: number) =>
  z < FINALE.z0 ? vaultY(x, FINALE.spring, FINALE.crown) : vaultY(x);

const FIXTURE_STEP_NEAR = 4;

/** Ceiling fixture positions: spacing tightens toward the far end ("earned light"). */
function fixtureZs(): number[] {
  const zs: number[] = [];
  let z = -1;
  while (z > CORRIDOR.zEnd + 2) {
    zs.push(z);
    const depth = Math.min(1, -z / -CORRIDOR.zEnd);
    z -= FIXTURE_STEP_NEAR - depth * 1.6;
  }
  return zs;
}
export const FIXTURES = fixtureZs();

export const depthAt = (z: number) => Math.min(1, Math.max(0, -z / -CORRIDOR.zEnd));

/** Tunnel light at a world point: pools under fixtures, warmer toward the pitch. */
export function bakedLight(x: number, y: number, z: number, out: THREE.Color) {
  const depth = depthAt(z);
  // Low ambient so the tunnel has dark stretches between pools of light.
  let l = 0.03 + depth * 0.04;
  for (const fz of FIXTURES) {
    const dz = z - fz;
    if (Math.abs(dz) > 5) continue;
    const dy = H - y;
    const dist2 = dz * dz * 1.4 + x * x * 0.3 + dy * dy * 0.42;
    l += 1.05 / (1 + dist2 * 0.85);
  }
  // The cove light along both springs: a soft wash on the upper walls and the vault's edge.
  const fromWall = W / 2 - Math.abs(x);
  const spring = z < FINALE.z0 ? FINALE.spring : SPRING;
  l += 0.16 * Math.exp(-((y - spring) ** 2) / 0.35) * Math.exp(-fromWall / 0.9);
  // The finale: warm light gathering toward the end door.
  const toEnd = z - CORRIDOR.zEnd;
  if (toEnd < 10) l += (1 - toEnd / 10) * 0.42;
  // Painted shadows: the floor's edges and the wall's foot, the vault's edge, between the ribs.
  if (y < 0.3 && fromWall < 0.35) l *= 0.7 + 0.3 * (fromWall / 0.35);
  if (y > spring - 0.05) {
    const rib = Math.abs((((z % 2) + 2) % 2) - 1); // 1 on a rib (every 2 m), 0 between
    l *= 0.86 + 0.14 * rib;
  }
  out
    .copy(COOL)
    .lerp(WARM, 0.2 + depth * 0.55)
    .multiplyScalar(Math.min(1.1, l));
  return out;
}

export type LightFn = (x: number, y: number, z: number, out: THREE.Color) => THREE.Color;

/** Writes baked light into a geometry already placed in world space. */
export function bake(geom: THREE.BufferGeometry, scale = 1, light: LightFn = bakedLight) {
  const steps = bakeSteps(geom, scale, light, Infinity);
  while (!steps.next().done);
  return geom;
}

/** The same, yielding every `chunk` vertices (incremental room construction). */
export function* bakeSteps(
  geom: THREE.BufferGeometry,
  scale = 1,
  light: LightFn = bakedLight,
  chunk = 2500,
): Generator<void, THREE.BufferGeometry, void> {
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    light(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    colors[i * 3] = c.r * scale;
    colors[i * 3 + 1] = c.g * scale;
    colors[i * 3 + 2] = c.b * scale;
    if ((i + 1) % chunk === 0) yield;
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geom;
}

/** A dressing room's light: one warm ceiling lamp plus a tint bounce from the walls. */
export function roomLight(lamp: Vec3, tint: THREE.Color): LightFn {
  const base = new THREE.Color("#f1e3c8");
  return (x, y, z, out) => {
    const dx = x - lamp[0],
      dy = y - lamp[1],
      dz = z - lamp[2];
    const d2 = dx * dx * 0.5 + dy * dy * 0.6 + dz * dz * 0.5;
    const l = 0.12 + 1.05 / (1 + d2 * 0.35);
    return out.copy(base).lerp(tint, 0.35).multiplyScalar(Math.min(1.15, l));
  };
}

export type RigLight = { p: Vec3; color: THREE.Color; power: number; reach: number };

/**
 * A precomputed multi-light rig for a room (docs/m2/08): an ambient colour plus point
 * lights with a soft falloff, then a shading term (corner and under-bench darkening).
 * Still evaluated once per vertex; nothing is lit in real time.
 */
export function lightRig(
  ambient: THREE.Color,
  lights: RigLight[],
  shade?: (x: number, y: number, z: number) => number,
  max = 1.12,
): LightFn {
  return (x, y, z, out) => {
    let r = ambient.r,
      g = ambient.g,
      b = ambient.b;
    for (const L of lights) {
      const dx = x - L.p[0],
        dy = y - L.p[1],
        dz = z - L.p[2];
      const k = L.power / (1 + (dx * dx + dy * dy + dz * dz) / (L.reach * L.reach));
      r += L.color.r * k;
      g += L.color.g * k;
      b += L.color.b * k;
    }
    const s = shade ? shade(x, y, z) : 1;
    return out.setRGB(Math.min(max, r * s), Math.min(max, g * s), Math.min(max, b * s));
  };
}

/** Planar UVs in metres, so textures tile at a constant physical scale. */
export function metreUVs(
  geom: THREE.BufferGeometry,
  axes: ["x" | "y" | "z", "x" | "y" | "z"],
  scale = 2.5,
) {
  const uv = geom.attributes.uv;
  const pos = geom.attributes.position;
  const get = (i: number, a: "x" | "y" | "z") =>
    a === "x" ? pos.getX(i) : a === "y" ? pos.getY(i) : pos.getZ(i);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, get(i, axes[0]) / scale, get(i, axes[1]) / scale);
  return geom;
}

/** Disposes GPU resources created outside JSX (R3F only disposes what JSX declared). */
export function disposeAll(items: Iterable<{ dispose: () => void } | null | undefined>) {
  for (const it of items) it?.dispose();
}
