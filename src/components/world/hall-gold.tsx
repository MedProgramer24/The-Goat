"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BALLON_DOR, GOLDEN_SHOE, HALL_TEAMS } from "@/content/hall";
import { HALL, HALL_VITRINES, ROOMS, roomPoint, worldAngle } from "./layout";
import { cup } from "./room-portugal";
import { hallGoldMaterial } from "./hall-material";

export { hallGoldMaterial };

/**
 * The Hall of Trophies' gold (owner request, 2026-11-24): the statue in his arms-out celebration,
 * one cup for every team title in its team's vitrine, a golden ball for each Ballon d'Or and a
 * golden boot for each European Golden Shoe on the awards console. Real reflective gold (a
 * metallic material lit by a studio environment), unlike the rooms' baked surfaces. Every shape
 * is a generic form: a stylized figure, not a likeness, and no replica of any trophy's design.
 */

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A tapered limb between two points, with a ball at each end so joints stay smooth. */
function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(rb, ra, len, 18, 1, true);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q).translate(a.x, a.y, a.z);
  const ja = new THREE.SphereGeometry(ra, 18, 12).translate(a.x, a.y, a.z);
  const jb = new THREE.SphereGeometry(rb, 18, 12).translate(b.x, b.y, b.z);
  return [g, ja, jb];
}
/** An ellipsoid (torso volumes, head). */
function blob(c: THREE.Vector3, rx: number, ry: number, rz: number) {
  return new THREE.SphereGeometry(1, 28, 20).scale(rx, ry, rz).translate(c.x, c.y, c.z);
}

/** A solid of revolution round the y axis from a profile of [radius, height] points. */
function lathe(profile: [number, number][], segs = 40) {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segs,
  );
}

/**
 * The statue: a stylized footballer landing from his celebration jump, arms spread wide and
 * down, chest out, head up; shirt, shorts and boots sculpted as one gold form. Feet at y = 0,
 * facing +z. About 1.85 m before scaling (a monument: shown 1.2 times life size).
 */
function statueGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry) => parts.push(g.index ? g.toNonIndexed() : g);
  // Legs: slightly apart, knees a little bent from the landing; calves and thighs with volume.
  for (const s of [-1, 1]) {
    const hip = V3(s * 0.1, 0.92, 0);
    const knee = V3(s * 0.13, 0.5, 0.045);
    const ankle = V3(s * 0.15, 0.1, 0);
    limb(hip, knee, 0.088, 0.058).forEach(add);
    limb(knee, ankle, 0.056, 0.04).forEach(add);
    add(blob(V3(s * 0.118, 0.72, 0.02), 0.088, 0.19, 0.09)); // thigh
    add(blob(V3(s * 0.138, 0.31, -0.018), 0.06, 0.14, 0.064)); // calf
    // Socks to the knee: a slightly fuller sleeve.
    limb(V3(s * 0.142, 0.44, 0.03), V3(s * 0.15, 0.12, 0), 0.054, 0.044).forEach(add);
    // Boot: the golden boot's profile, a little smaller.
    add(
      bootGeometry()
        .scale(0.9, 0.72, 0.9)
        .translate(s * 0.15, 0.0, 0.07),
    );
    // Shorts leg: a flared sleeve round the top of the thigh.
    const leg = lathe([
      [0.11, 0],
      [0.118, 0.06],
      [0.112, 0.2],
      [0.1, 0.24],
    ]);
    add(leg.translate(s * 0.105, 0.68, 0.01));
  }
  // Shorts (hips) and shirt (torso): a V-shaped trunk, flattened front to back, chest out.
  const shorts = lathe([
    [0.001, 0.0],
    [0.19, 0.0],
    [0.205, 0.08],
    [0.19, 0.17],
    [0.17, 0.2],
  ]).scale(1, 1, 0.66);
  add(shorts.translate(0, 0.84, 0.0));
  const shirt = lathe([
    [0.17, 0.0],
    [0.172, 0.05],
    [0.162, 0.16],
    [0.178, 0.28],
    [0.212, 0.4],
    [0.232, 0.5],
    [0.222, 0.56],
    [0.15, 0.62],
    [0.07, 0.64],
  ]).scale(1, 1, 0.6);
  add(shirt.translate(0, 0.99, 0.012));
  add(blob(V3(0, 1.36, 0.06), 0.17, 0.1, 0.07)); // chest
  // Shoulders and arms: wide and down; short sleeves; open hands.
  for (const s of [-1, 1]) {
    const sh = V3(s * 0.22, 1.47, 0.01);
    const el = V3(s * 0.5, 1.33, 0.04);
    const wr = V3(s * 0.75, 1.18, 0.07);
    add(blob(V3(s * 0.205, 1.46, 0.01), 0.088, 0.075, 0.08)); // deltoid
    limb(sh, el, 0.062, 0.048).forEach(add);
    add(blob(V3(s * 0.34, 1.41, 0.02), 0.07, 0.055, 0.06)); // bicep
    limb(el, wr, 0.046, 0.034).forEach(add);
    // Sleeve: a short flared tube round the upper arm.
    const sleeve = new THREE.CylinderGeometry(0.068, 0.08, 0.16, 20, 1, true);
    sleeve.translate(0, 0.08, 0);
    sleeve.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), el.clone().sub(sh).normalize()),
    );
    add(sleeve.translate(sh.x, sh.y, sh.z));
    // Open hand: palm and fingers together, a thumb.
    const dir = wr.clone().sub(el).normalize();
    const palm = blob(V3(0, 0, 0), 0.05, 0.016, 0.042);
    palm.translate(0.05, 0, 0).scale(s, 1, 1);
    palm.rotateZ(Math.atan2(dir.y, Math.abs(dir.x)) * s);
    add(palm.translate(wr.x, wr.y, wr.z));
  }
  // Neck and head (tilted up a little), hair a little fuller on top.
  limb(V3(0, 1.58, 0.005), V3(0, 1.66, 0.0), 0.056, 0.052).forEach(add);
  add(blob(V3(0, 1.75, 0.014), 0.094, 0.115, 0.104));
  add(blob(V3(0, 1.815, -0.004), 0.092, 0.058, 0.098));
  add(blob(V3(0, 1.69, 0.06), 0.062, 0.04, 0.05)); // jaw
  const g = mergeGeometries(parts)!;
  g.computeVertexNormals();
  return g.scale(1.2, 1.2, 1.2);
}

/** A golden boot: a side profile extruded, with a bevel, sole down and toe +z. */
function bootGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.27, 0);
  s.quadraticCurveTo(0.31, 0.0, 0.31, 0.04);
  s.quadraticCurveTo(0.3, 0.075, 0.2, 0.09);
  s.lineTo(0.1, 0.12);
  s.lineTo(0.08, 0.22);
  s.lineTo(-0.02, 0.22);
  s.quadraticCurveTo(-0.04, 0.1, -0.02, 0.0);
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.07,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.translate(-0.13, 0, -0.035).rotateY(-Math.PI / 2);
  return g;
}

/** Which form a title takes in its vitrine (generic shapes, not replicas). */
function titleShape(competition: string, h: number) {
  const c = competition.toLowerCase();
  if (/champions league|european championship|nations league/.test(c))
    return cup(h * 1.25, h * 0.6);
  if (/super cup|supercopa|supercoppa|supertaça|community shield|supercup/.test(c)) {
    // A plate on a short stand.
    const disc = new THREE.CylinderGeometry(h * 0.32, h * 0.32, 0.02, 40)
      .rotateX(Math.PI / 2)
      .translate(0, h * 0.62, 0);
    const stand = new THREE.CylinderGeometry(0.03, 0.08, h * 0.3, 20).translate(0, h * 0.15, 0);
    return mergeGeometries([disc.toNonIndexed(), stand.toNonIndexed()])!;
  }
  if (/club world cup/.test(c)) {
    // A slender spire on a round foot.
    const p = [
      [0.001, 0],
      [0.3, 0],
      [0.3, 0.06],
      [0.12, 0.12],
      [0.18, 0.6],
      [0.1, 0.85],
      [0.16, 0.92],
      [0.001, 1],
    ].map(([x, y]) => new THREE.Vector2(x * h * 0.45, y * h * 1.05));
    return new THREE.LatheGeometry(p, 32);
  }
  return cup(h, h * 0.48);
}

/** The cups of one vitrine: every title its own, across the base and the glass shelf. */
function vitrineGeometry(slug: string) {
  const team = HALL_TEAMS.find((t) => t.slug === slug);
  if (!team) return null;
  const titles = team.titles.flatMap((t) => t.years.map(() => t.competition));
  const levels =
    titles.length > 4
      ? [titles.slice(0, Math.ceil(titles.length / 2)), titles.slice(Math.ceil(titles.length / 2))]
      : [titles];
  const parts: THREE.BufferGeometry[] = [];
  const V = HALL.vitrine;
  levels.forEach((row, li) => {
    const y = V.base + (li === 0 ? 0 : 1.03);
    const n = row.length;
    const span = V.w - 0.4;
    const h = Math.min(0.5, 0.34 + 0.6 / n);
    row.forEach((comp, i) => {
      const x = n === 1 ? 0 : -span / 2 + (i * span) / (n - 1);
      const g = titleShape(comp, h);
      parts.push((g.index ? g.toNonIndexed() : g).translate(x, y, 0));
    });
  });
  return mergeGeometries(parts)!;
}

/** The awards console: five golden balls on the left, four golden boots on the right. */
function awardsGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const top = 1.0;
  BALLON_DOR.years.forEach((_, i) => {
    const x = -4.0 + i * 0.75;
    parts.push(new THREE.SphereGeometry(0.13, 40, 28).translate(x, top + 0.24, 0).toNonIndexed());
    parts.push(
      new THREE.CylinderGeometry(0.05, 0.09, 0.11, 24).translate(x, top + 0.055, 0).toNonIndexed(),
    );
  });
  GOLDEN_SHOE.years.forEach((_, i) => {
    const x = 1.2 + i * 0.85;
    // Turned three-quarters to the visitor, so the boot's shape reads.
    parts.push(
      bootGeometry()
        .rotateY(-0.75)
        .translate(x, top + 0.09, 0)
        .toNonIndexed(),
    );
    parts.push(new THREE.BoxGeometry(0.3, 0.08, 0.16).translate(x, top + 0.04, 0).toNonIndexed());
  });
  return mergeGeometries(parts)!;
}

/** The hall's gold pieces, placed in world space from room-local positions. */
export function HallGold() {
  const gl = useThree((s) => s.gl);
  const mat = useMemo(() => hallGoldMaterial(gl), [gl]);
  const door = ROOMS.hall.door;
  const items = useMemo(() => {
    const out: { geometry: THREE.BufferGeometry; pos: THREE.Vector3; rot: number }[] = [];
    const at = (u: number, y: number, v: number) => V3(...roomPoint(door, u, y, v));
    // The statue on its plinth, facing the door.
    out.push({
      geometry: statueGeometry(),
      pos: at(HALL.statueU, HALL.plinth, 0),
      rot: worldAngle(door, -Math.PI / 2),
    });
    for (const [slug, [s, i]] of Object.entries(HALL_VITRINES)) {
      const g = vitrineGeometry(slug);
      if (!g) continue;
      const v = s * (6.5 - HALL.vitrine.depth / 2);
      // Facing into the hall: across the vitrine is along u.
      out.push({
        geometry: g,
        pos: at(HALL.vitrineU[i], 0, v),
        rot: worldAngle(door, s < 0 ? 0 : Math.PI),
      });
    }
    out.push({
      geometry: awardsGeometry(),
      pos: at(16 - 0.42, 0, 0),
      rot: worldAngle(door, -Math.PI / 2),
    });
    return out;
  }, [door]);
  useEffect(() => () => items.forEach((x) => x.geometry.dispose()), [items]);
  // A soft beam of light falling on the statue (additive, no real-time light).
  const beam = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.5, 1.5, 4.6, 40, 1, true);
    return g;
  }, []);
  useEffect(() => () => beam.dispose(), [beam]);
  const beamPos = roomPoint(door, HALL.statueU, 6 - 2.3, 0);
  return (
    <group>
      {items.map((x, i) => (
        <mesh
          key={i}
          geometry={x.geometry}
          material={mat}
          position={x.pos}
          rotation={[0, x.rot, 0]}
        />
      ))}
      <mesh geometry={beam} position={beamPos}>
        <meshBasicMaterial
          color="#ffe6b8"
          transparent
          opacity={0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
