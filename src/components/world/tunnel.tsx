"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { anim } from "./anim";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  COOL,
  FINALE,
  FIXTURES,
  H,
  SPRING,
  W,
  WAINSCOT,
  WARM,
  WHITE,
  bake,
  bakedLight,
  ceilingAt,
  disposeAll,
  metreUVs,
  vaultY,
} from "./bake";
import {
  CORRIDOR,
  DOORS,
  END_DOOR,
  DOOR_H,
  DOOR_W,
  RETURN_MARKER,
  doorBySlug,
  proximity,
  type DoorSpec,
} from "./layout";
import { END_PHOTO } from "@/content/gallery";
import { portalActive } from "./portal-layout";
import { doorGoldMaterial } from "./door-gold";
import { world } from "./store";
import {
  concreteTexture,
  glowTexture,
  markerTexture,
  plateTexture,
  stencilTexture,
  wireGlassTexture,
} from "./textures";

export type DoorLabels = Record<
  string,
  { numerals: string; name: string; plates: [string, string][] }
>;

const LEN = CORRIDOR.zStart - CORRIDOR.zEnd;
const MID = (CORRIDOR.zStart + CORRIDOR.zEnd) / 2;
/** The main vault runs from the entrance to the finale; the finale's from there to the end. */
const MAIN = { z0: CORRIDOR.zStart, z1: FINALE.z0 } as const;
const COVE = new THREE.Color("#c9ae86");

/** A flat wall panel on one side spanning z0..z1 (z0 > z1), from y0 to y1, baked in world space. */
function wallPanel(side: -1 | 1, z0: number, z1: number, y0: number, y1: number) {
  const len = z0 - z1;
  const g = new THREE.PlaneGeometry(len, y1 - y0, Math.max(1, Math.ceil(len / 0.5)), 4);
  g.rotateY(side === -1 ? Math.PI / 2 : -Math.PI / 2);
  g.translate((side * W) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  metreUVs(g, ["z", "y"]);
  return bake(g);
}

/** The floor from z0 to z1 (z0 > z1). */
function floorPanel(z0: number, z1: number) {
  const len = z0 - z1;
  const g = new THREE.PlaneGeometry(W, len, 8, Math.max(1, Math.ceil(len / 0.5)));
  g.rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  metreUVs(g, ["x", "z"]);
  return bake(g, 0.85);
}

/** The vault from z0 to z1: a grid bent to vaultY, facing down. */
function vaultPanel(z0: number, z1: number, spring: number, crown: number) {
  const len = z0 - z1;
  const g = new THREE.PlaneGeometry(W, len, 16, Math.max(1, Math.ceil(len / 0.5)));
  g.rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, vaultY(p.getX(i), spring, crown));
  metreUVs(g, ["x", "z"]);
  return bake(g);
}

/** The tunnel's cross-section (walls to the spring, then the vault) as a 2D outline. */
function sectionPoints(spring: number, crown: number, steps = 24): THREE.Vector2[] {
  const pts = [new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0)];
  for (let i = 0; i <= steps; i++) {
    const x = W / 2 - (i / steps) * W;
    pts.push(new THREE.Vector2(x, vaultY(x, spring, crown)));
  }
  return pts;
}

/** Where the walls run between the doors on one side: [z0, z1] runs (z0 > z1). */
function wallRuns(side: -1 | 1): [number, number][] {
  const doors = DOORS.filter((d) => d.side === side).sort((a, b) => b.z - a.z);
  const runs: [number, number][] = [];
  let cursor: number = CORRIDOR.zStart;
  for (const d of doors) {
    runs.push([cursor, d.z + DOOR_W / 2 + 0.06]);
    cursor = d.z - DOOR_W / 2 - 0.06;
  }
  runs.push([cursor, CORRIDOR.zEnd]);
  return runs;
}

/** Wall panels for one side: dark panelling below the rail, concrete above, headers over doors. */
function wallPanels(side: -1 | 1) {
  const low: THREE.BufferGeometry[] = [];
  const high: THREE.BufferGeometry[] = [];
  for (const [z0, z1] of wallRuns(side)) {
    // A run crossing into the finale is cut there: the finale's walls rise higher.
    const cuts: [number, number][] =
      z0 > FINALE.z0 && z1 < FINALE.z0
        ? [
            [z0, FINALE.z0],
            [FINALE.z0, z1],
          ]
        : [[z0, z1]];
    for (const [a, b] of cuts) {
      const top = a <= FINALE.z0 ? FINALE.spring : SPRING;
      low.push(wallPanel(side, a, b, 0, WAINSCOT));
      high.push(wallPanel(side, a, b, WAINSCOT, top));
    }
  }
  for (const d of DOORS.filter((x) => x.side === side))
    high.push(
      wallPanel(side, d.z + DOOR_W / 2 + 0.06, d.z - DOOR_W / 2 - 0.06, DOOR_H + 0.06, SPRING),
    );
  return { low, high };
}

/** The band between the main vault and the finale's taller one: the finale arch, facing the visitor. */
function archGeometry() {
  const outer: THREE.Vector2[] = [
    new THREE.Vector2(-W / 2, SPRING),
    new THREE.Vector2(-W / 2, FINALE.spring),
  ];
  for (let i = 0; i <= 24; i++) {
    const x = -W / 2 + (i / 24) * W;
    outer.push(new THREE.Vector2(x, vaultY(x, FINALE.spring, FINALE.crown)));
  }
  outer.push(new THREE.Vector2(W / 2, SPRING));
  for (let i = 1; i < 24; i++) {
    const x = W / 2 - (i / 24) * W;
    outer.push(new THREE.Vector2(x, vaultY(x)));
  }
  return new THREE.ShapeGeometry(new THREE.Shape(outer)).translate(0, 0, FINALE.z0);
}

function Corridor() {
  const res = useMemo(() => {
    const concrete = concreteTexture(7, 118);
    const panelling = concreteTexture(31, 58);
    const floorTex = concreteTexture(23, 74);
    // The entrance wall: the tunnel's section, facing down the tunnel.
    const back = new THREE.ShapeGeometry(new THREE.Shape(sectionPoints(SPRING, H)));
    back.translate(0, 0, CORRIDOR.zStart);
    const left = wallPanels(-1);
    const right = wallPanels(1);
    return {
      concrete,
      panelling,
      floorTex,
      floor: floorPanel(CORRIDOR.zStart, CORRIDOR.zEnd),
      vaults: [
        vaultPanel(MAIN.z0, MAIN.z1, SPRING, H),
        vaultPanel(FINALE.z0, CORRIDOR.zEnd, FINALE.spring, FINALE.crown),
      ],
      high: [...left.high, ...right.high],
      low: [...left.low, ...right.low],
      back: bake(back, 0.6),
      arch: bake(archGeometry(), 0.7),
      wallMat: new THREE.MeshBasicMaterial({ map: concrete, vertexColors: true }),
      lowMat: new THREE.MeshBasicMaterial({ map: panelling, vertexColors: true }),
      floorMat: new THREE.MeshBasicMaterial({ map: floorTex, vertexColors: true }),
    };
  }, []);
  useEffect(
    () => () =>
      disposeAll([
        res.concrete,
        res.panelling,
        res.floorTex,
        res.floor,
        res.back,
        res.arch,
        ...res.vaults,
        ...res.high,
        ...res.low,
        res.wallMat,
        res.lowMat,
        res.floorMat,
      ]),
    [res],
  );
  // The entrance wall is hidden while the arrival portal stands in its place.
  const backWall = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (backWall.current) backWall.current.visible = !portalActive(world.get().portal);
  });
  return (
    <group>
      <mesh geometry={res.floor} material={res.floorMat} />
      {res.vaults.map((g, i) => (
        <mesh key={`v${i}`} geometry={g} material={res.wallMat} />
      ))}
      <mesh ref={backWall} geometry={res.back} material={res.wallMat} />
      <mesh geometry={res.arch} material={res.wallMat} />
      {res.high.map((g, i) => (
        <mesh key={`h${i}`} geometry={g} material={res.wallMat} />
      ))}
      {res.low.map((g, i) => (
        <mesh key={`l${i}`} geometry={g} material={res.lowMat} />
      ))}
      <Details />
    </group>
  );
}

/** An arc following the vault from wall to wall (a rib, or the finale arch's trim). */
function arcGeometry(spring: number, crown: number, radius: number) {
  const pts: THREE.Vector3[] = [new THREE.Vector3(-W / 2 + radius, spring - 0.08, 0)];
  for (let i = 0; i <= 32; i++) {
    const x = -W / 2 + radius + (i / 32) * (W - 2 * radius);
    pts.push(new THREE.Vector3(x, vaultY(x, spring, crown) - radius, 0));
  }
  pts.push(new THREE.Vector3(W / 2 - radius, spring - 0.08, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, radius, 6, false);
}

const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

/**
 * Ribs every 2 m under the vault, crown lamps, the cove light along both springs, the brass
 * rail and skirting, kerb lines, the brass timeline with its marks, and soft floor reflections.
 */
function Details() {
  const ribRef = useRef<THREE.InstancedMesh>(null);
  const fribRef = useRef<THREE.InstancedMesh>(null);
  const fixRef = useRef<THREE.InstancedMesh>(null);
  const tickRef = useRef<THREE.InstancedMesh>(null);
  const glintRef = useRef<THREE.InstancedMesh>(null);
  const coveMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const glintMat = useRef<THREE.MeshBasicMaterial>(null);
  const ribZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = 0; z > FINALE.z0; z -= 2) zs.push(z);
    return zs;
  }, []);
  const fribZs = useMemo(() => [FINALE.z0 - 1.6, FINALE.z0 - 3.6, FINALE.z0 - 5.6], []);
  const tickZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = -1; z > CORRIDOR.zEnd + 1; z -= 2) zs.push(z);
    return zs;
  }, []);
  const res = useMemo(() => {
    // The brass rail on the panelling, broken at every door's portal.
    const rails: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1] as const)
      for (const [z0, z1] of wallRuns(side)) {
        const a = z0 - (z0 === CORRIDOR.zStart ? 0 : 0.2);
        const b = z1 + (z1 === CORRIDOR.zEnd ? 0 : 0.2);
        if (a - b < 0.1) continue;
        rails.push(
          new THREE.BoxGeometry(0.035, 0.03, a - b).translate(
            (side * W) / 2 - side * 0.018,
            WAINSCOT,
            (a + b) / 2,
          ),
        );
      }
    return {
      rib: arcGeometry(SPRING, H, 0.07),
      frib: arcGeometry(FINALE.spring, FINALE.crown, 0.07),
      trim: arcGeometry(SPRING, H, 0.035).translate(0, 0, FINALE.z0 + 0.04),
      rail: mergeGeometries(rails)!,
      glow: glowTexture(),
    };
  }, []);
  useEffect(() => () => disposeAll([res.rib, res.frib, res.trim, res.rail, res.glow]), [res]);
  const fixColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    ribZs.forEach((z, i) => {
      m.makeTranslation(0, 0, z);
      ribRef.current!.setMatrixAt(i, m);
      // Ribs are dark concrete catching a little light, never brighter than the lamps.
      bakedLight(0, H - 0.6, z, c).multiplyScalar(0.17);
      ribRef.current!.setColorAt(i, c);
    });
    fribZs.forEach((z, i) => {
      m.makeTranslation(0, 0, z);
      fribRef.current!.setMatrixAt(i, m);
      bakedLight(0, FINALE.crown - 0.8, z, c).multiplyScalar(0.17);
      fribRef.current!.setColorAt(i, c);
    });
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3(1.1, 2.6, 1);
    FIXTURES.forEach((z, i) => {
      m.makeTranslation(0, ceilingAt(0, z) - 0.03, z);
      fixRef.current!.setMatrixAt(i, m);
      // The lamp's soft reflection on the polished floor beneath it.
      glintRef.current!.setMatrixAt(i, m.compose(v.set(0, 0.006, z), FLAT, sc));
    });
    const one = new THREE.Vector3(1, 1, 1);
    tickZs.forEach((z, i) =>
      tickRef.current!.setMatrixAt(i, m.compose(v.set(0, 0.0045, z), FLAT, one)),
    );
    for (const r of [ribRef, fribRef, fixRef, tickRef, glintRef])
      r.current!.instanceMatrix.needsUpdate = true;
    ribRef.current!.instanceColor!.needsUpdate = true;
    fribRef.current!.instanceColor!.needsUpdate = true;
  }, [ribZs, fribZs, tickZs]);

  // Intro: the lamps switch on from near to far as anim.intro.lights goes 0 → 1; the cove light
  // and the floor's reflections follow.
  const lastLights = useRef(-1);
  useFrame(() => {
    const L = anim.intro.lights;
    if (L === lastLights.current || !fixRef.current) return;
    lastLights.current = L;
    FIXTURES.forEach((z, i) => {
      const order = i / FIXTURES.length;
      const on = L >= 1 ? 1 : Math.min(1, Math.max(0, (L * 1.25 - order) * 6));
      const depth = Math.min(1, -z / -CORRIDOR.zEnd);
      fixColor
        .copy(COOL)
        .lerp(WARM, 0.2 + depth * 0.55)
        .multiplyScalar(0.12 + on * 1.3);
      fixRef.current!.setColorAt(i, fixColor);
    });
    fixRef.current.instanceColor!.needsUpdate = true;
    for (const mat of coveMats.current) mat?.color.copy(COVE).multiplyScalar(0.08 + L * 0.46);
    if (glintMat.current) glintMat.current.opacity = 0.14 * L;
  });

  const coves: [number, number, number][] = [
    [MAIN.z0, MAIN.z1, SPRING],
    [FINALE.z0, CORRIDOR.zEnd, FINALE.spring],
  ];
  return (
    <group>
      <instancedMesh ref={ribRef} args={[res.rib, undefined, ribZs.length]}>
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={fribRef} args={[res.frib, undefined, fribZs.length]}>
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      {/* The finale arch's thin brass edge. */}
      <mesh geometry={res.trim}>
        <meshBasicMaterial color="#5e4a24" />
      </mesh>
      <instancedMesh ref={fixRef} args={[undefined, undefined, FIXTURES.length]}>
        <boxGeometry args={[1.2, 0.04, 0.14]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={glintRef} args={[undefined, undefined, FIXTURES.length]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={glintMat}
          map={res.glow}
          color="#f0d3a0"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
      {/* The cove light along both springs (main tunnel and finale). */}
      {([-1, 1] as const).flatMap((s, si) =>
        coves.map(([z0, z1, y], k) => (
          <mesh key={`cove${s}${k}`} position={[s * (W / 2 - 0.05), y - 0.05, (z0 + z1) / 2]}>
            <boxGeometry args={[0.03, 0.018, z0 - z1]} />
            <meshBasicMaterial
              ref={(mat) => {
                coveMats.current[si * 2 + k] = mat;
              }}
              color="#d9b27a"
              toneMapped={false}
            />
          </mesh>
        )),
      )}
      {/* Brass rail on the panelling; dark skirting; kerb lines. */}
      <mesh geometry={res.rail}>
        <meshBasicMaterial color="#4e3d20" />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <mesh position={[(s * W) / 2 - s * 0.02, 0.09, MID]}>
            <boxGeometry args={[0.04, 0.18, LEN]} />
            <meshBasicMaterial color="#0e0f10" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[s * (W / 2 - 0.28), 0.003, MID]}>
            <planeGeometry args={[0.05, LEN]} />
            <meshBasicMaterial color="#6e5426" />
          </mesh>
        </group>
      ))}
      {/* Brass timeline inlay along the centre of the floor, with a mark every 2 m. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, MID]}>
        <planeGeometry args={[0.05, LEN]} />
        <meshBasicMaterial color="#a8843c" />
      </mesh>
      <instancedMesh ref={tickRef} args={[undefined, undefined, tickZs.length]}>
        <planeGeometry args={[0.26, 0.02]} />
        <meshBasicMaterial color="#8a6a30" />
      </instancedMesh>
    </group>
  );
}

/** Floor marker plate on the timeline for a chapter. */
function ChapterMarker({ z, label, sub }: { z: number; label: string; sub?: string }) {
  const tex = useMemo(() => markerTexture(label, sub), [label, sub]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, z]}>
      <planeGeometry args={[0.9, 0.9]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

export type DoorHandlers = {
  onDoor: (slug: string) => void;
  /** False right after a drag-walk, so releasing the mouse over a door does not open it. */
  canClick: () => boolean;
};

/**
 * Each chapter's entrance (owner-approved redesign, 2026-11-25): one portal design for all six
 * (deep jambs and a lintel carrying a title band), each in its own room's materials. No crests,
 * sponsors or numbers: the club's name and the chapter's years only.
 */
type PortalStyle = { frame: string; trim: string; band: string; ink: string };
const PORTAL_STYLES: Record<string, PortalStyle> = {
  // The Academy Room: bottle-green tile and cream.
  "sporting-cp": { frame: "#244a37", trim: "#d9d3c2", band: "#1c3a2b", ink: "#eee7d5" },
  // The Home Room: brick red and brass.
  "manchester-united": { frame: "#5b261f", trim: "#a8843c", band: "#3d1914", ink: "#e9cf94" },
  // The Hall: white marble and gold.
  "real-madrid": { frame: "#d9d4ca", trim: "#b8923f", band: "#efeae0", ink: "#7a5c22" },
  // Blackened steel and silver.
  juventus: { frame: "#1d1e20", trim: "#9a9ca1", band: "#121314", ink: "#dcdde0" },
  // Navy and yellow brass.
  "al-nassr": { frame: "#1b2742", trim: "#c9a634", band: "#131c31", ink: "#ecd27a" },
  // The Captain's Room: green lacquer and gold.
  portugal: { frame: "#123b2a", trim: "#b8923f", band: "#0d2c1f", ink: "#e6c77e" },
};
const PORTAL = { jamb: 0.24, depth: 0.12, lintel: 0.38 } as const;

/** The title band over a door: the club's name, and the chapter's years beneath it. */
function bandTexture(style: PortalStyle, name: string, years: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = style.band;
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = style.trim;
  g.lineWidth = 6;
  g.strokeRect(14, 14, 996, 228);
  g.fillStyle = style.ink;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 92px "Big Shoulders", "Arial Narrow", sans-serif`;
  g.fillText(name, 512, 104, 940);
  g.font = `500 46px "IBM Plex Mono", monospace`;
  g.fillText(years, 512, 188, 900);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A door's portal: two jambs, the lintel with its title band, thin trim lines; lit like the wall. */
function DoorPortal({ spec, name, years }: { spec: DoorSpec; name: string; years: string }) {
  const style = PORTAL_STYLES[spec.club.slug] ?? PORTAL_STYLES["sporting-cp"];
  const band = useMemo(() => bandTexture(style, name, years), [style, name, years]);
  useEffect(() => () => band.dispose(), [band]);
  // The portal takes the tunnel's baked light at the door (no flat, glowing colours).
  const lit = useMemo(() => {
    const c = bakedLight((spec.side * W) / 2, 1.4, spec.z, new THREE.Color());
    const k = Math.min(1.25, 0.55 + Math.max(c.r, c.g, c.b) * 0.9);
    return (hex: string) => new THREE.Color(hex).multiplyScalar(k);
  }, [spec.side, spec.z]);
  const J = PORTAL.jamb;
  const top = DOOR_H + PORTAL.lintel;
  const outer = DOOR_W / 2 + J;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * (DOOR_W / 2 + J / 2), top / 2, PORTAL.depth / 2]}>
            <boxGeometry args={[J, top, PORTAL.depth]} />
            <meshBasicMaterial color={lit(style.frame)} />
          </mesh>
          {/* Trim: an inner line along the opening and an outer line at the jamb's edge. */}
          <mesh position={[s * (DOOR_W / 2 + 0.015), DOOR_H / 2, PORTAL.depth + 0.004]}>
            <boxGeometry args={[0.024, DOOR_H, 0.01]} />
            <meshBasicMaterial color={lit(style.trim)} />
          </mesh>
          <mesh position={[s * (outer - 0.02), top / 2, PORTAL.depth + 0.004]}>
            <boxGeometry args={[0.024, top, 0.01]} />
            <meshBasicMaterial color={lit(style.trim)} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, DOOR_H + PORTAL.lintel / 2, PORTAL.depth / 2]}>
        <boxGeometry args={[DOOR_W, PORTAL.lintel, PORTAL.depth]} />
        <meshBasicMaterial color={lit(style.frame)} />
      </mesh>
      {/* The title band: softly lit from within (a museum label), not glowing. */}
      <mesh position={[0, DOOR_H + PORTAL.lintel / 2, PORTAL.depth + 0.006]}>
        <planeGeometry args={[DOOR_W + 2 * J - 0.1, PORTAL.lintel - 0.06]} />
        <meshBasicMaterial map={band} color={lit("#ffffff")} toneMapped={false} />
      </mesh>
      <mesh position={[0, top + 0.012, PORTAL.depth / 2]}>
        <boxGeometry args={[2 * outer, 0.024, PORTAL.depth + 0.02]} />
        <meshBasicMaterial color={lit(style.trim)} />
      </mesh>
    </group>
  );
}

function Door({
  spec,
  labels,
  roomBuilt,
  handlers,
}: {
  spec: DoorSpec;
  labels: DoorLabels[string];
  /** A real room exists behind the door (otherwise a shallow, dim recess). */
  roomBuilt: boolean;
  handlers: DoorHandlers;
}) {
  const slug = spec.club.slug;
  const hovered = useRef(false);
  const tint = useMemo(() => new THREE.Color(spec.club.tint), [spec.club.tint]);
  const tex = useMemo(
    () => ({
      stencil: stencilTexture(labels.numerals, labels.name),
      plates: labels.plates.map(([a, b]) => plateTexture(a, b)),
      wire: wireGlassTexture(),
      glow: glowTexture(),
    }),
    [labels],
  );
  useEffect(() => () => disposeAll([tex.stencil, tex.wire, tex.glow, ...tex.plates]), [tex]);
  const hingeLeft = spec.side === -1; // hinge on the entrance side of the door
  const pivot = useRef<THREE.Group>(null);
  const floorGlow = useRef<THREE.MeshBasicMaterial>(null);
  const gap = useRef<THREE.MeshBasicMaterial>(null);
  const panelMat = useRef<THREE.MeshBasicMaterial>(null);
  const roomGlow = useRef<THREE.MeshBasicMaterial>(null);
  const roomBox = useRef<THREE.MeshBasicMaterial>(null);
  const plateMats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const camera = useThree((s) => s.camera);

  useFrame(() => {
    const a = anim.doors[slug];
    const inTunnel = world.get().location.kind === "tunnel" || world.get().travelling;
    const prox = inTunnel
      ? Math.min(1, proximity(camera.position.z, spec) + (hovered.current ? 0.45 : 0))
      : 0;
    const lights = anim.intro.lights;
    if (pivot.current) {
      pivot.current.rotation.y = (hingeLeft ? 1 : -1) * a.hinge * THREE.MathUtils.degToRad(100);
    }
    const glow = (0.12 + prox * 0.55 + a.flood * 1.2) * lights;
    if (floorGlow.current) floorGlow.current.opacity = Math.min(1, glow);
    if (gap.current)
      gap.current.color.copy(tint).multiplyScalar((0.4 + prox * 1.6 + a.flood * 2) * lights);
    if (panelMat.current)
      panelMat.current.color
        .copy(tint)
        .lerp(WHITE, 0.25)
        .multiplyScalar((0.35 + prox * 1.1 + a.flood) * lights);
    if (roomGlow.current)
      roomGlow.current.color
        .copy(tint)
        .lerp(WHITE, a.flood * 0.55)
        .multiplyScalar(0.35 + a.flood * 1.6);
    if (roomBox.current) roomBox.current.color.copy(tint).multiplyScalar(0.12 + a.flood * 0.6);
    for (const m of plateMats.current) if (m) m.color.setScalar(0.45 + prox * 0.75);
  });

  const hx = hingeLeft ? -DOOR_W / 2 : DOOR_W / 2;
  const sx = hingeLeft ? DOOR_W / 2 : -DOOR_W / 2; // slab centre relative to hinge
  const plateYs = labels.plates.length > 1 ? [0.98, 0.8] : [0.92];

  return (
    <group
      position={[(spec.side * W) / 2, 0, spec.z]}
      rotation={[0, spec.side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
    >
      {!roomBuilt && (
        <>
          {/* Room in preparation: a shallow recess, dimly lit in the club tint. */}
          <mesh position={[0, DOOR_H / 2, -0.9]}>
            <boxGeometry args={[DOOR_W + 0.1, DOOR_H + 0.1, 1.8]} />
            <meshBasicMaterial ref={roomBox} side={THREE.BackSide} fog={false} />
          </mesh>
          <mesh position={[0, DOOR_H / 2, -1.7]}>
            <planeGeometry args={[DOOR_W * 2.4, DOOR_H * 1.5]} />
            <meshBasicMaterial
              ref={roomGlow}
              map={tex.glow}
              transparent
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </mesh>
        </>
      )}
      {/* The chapter's portal: one design, each in its own room's materials. */}
      <DoorPortal
        spec={spec}
        name={labels.name}
        years={labels.plates.map((p) => p[0]).join(" · ")}
      />
      {/* Light under the door */}
      <mesh position={[0, 0.012, 0.01]}>
        <planeGeometry args={[DOOR_W - 0.04, 0.02]} />
        <meshBasicMaterial ref={gap} toneMapped={false} />
      </mesh>
      {/* Club-tinted light pool on the corridor floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0.75]}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial
          ref={floorGlow}
          map={tex.glow}
          color={tint}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Hinged slab (hover + click; the HTML hotspot offers the same action) */}
      <group
        ref={pivot}
        position={[hx, 0, 0.02]}
        onClick={(e) => {
          e.stopPropagation();
          if (handlers.canClick()) handlers.onDoor(slug);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
          world.invalidate();
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "";
          world.invalidate();
        }}
      >
        <group position={[sx, 0, 0]}>
          <mesh position={[0, DOOR_H / 2, 0]}>
            <boxGeometry args={[DOOR_W - 0.02, DOOR_H - 0.02, 0.05]} />
            <meshBasicMaterial color="#2a2e33" />
          </mesh>
          <mesh position={[0, 1.45, 0.027]}>
            <planeGeometry args={[0.34, 0.24]} />
            <meshBasicMaterial ref={panelMat} map={tex.wire} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.45, 0.029]}>
            <planeGeometry args={[DOOR_W * 0.9, 1.2]} />
            <meshBasicMaterial map={tex.stencil} transparent depthWrite={false} />
          </mesh>
          {tex.plates.map((p, i) => (
            <mesh key={i} position={[0, plateYs[i], 0.03]}>
              <planeGeometry args={[0.46, 0.14]} />
              <meshBasicMaterial
                ref={(m) => {
                  plateMats.current[i] = m;
                }}
                map={p}
              />
            </mesh>
          ))}
          <mesh position={[0, 0.13, 0.028]}>
            <boxGeometry args={[DOOR_W * 0.88, 0.24, 0.006]} />
            <meshBasicMaterial color="#4a5058" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** Chapter 5 (the return): a light trace from its floor marker back to the United door. */
function ReturnTrace() {
  const door = doorBySlug(RETURN_MARKER.toDoor)!;
  const tint = useMemo(() => new THREE.Color(door.club.tint).lerp(WHITE, 0.2), [door.club.tint]);
  const x = door.side * (W / 2 - 0.5);
  const z0 = RETURN_MARKER.z + 1.2; // where the diagonal meets the side line
  const z1 = door.z - 0.9;
  const diag = Math.hypot(x, 1.2);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.005, (z0 + z1) / 2]}>
        <planeGeometry args={[0.035, z0 - z1]} />
        <meshBasicMaterial color={tint} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, Math.atan2(x, 1.2)]}
        position={[x / 2, 0.005, RETURN_MARKER.z + 0.6]}
      >
        <planeGeometry args={[0.035, diag]} />
        <meshBasicMaterial color={tint} transparent opacity={0.55} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The end wall: the finale's section in black stone, with the doorway cut out of it. */
function endWallGeometry(doorW: number, doorH: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0)];
  for (let i = 0; i <= 24; i++) {
    const x = W / 2 - (i / 24) * W;
    pts.push(new THREE.Vector2(x, vaultY(x, FINALE.spring, FINALE.crown)));
  }
  const shape = new THREE.Shape(pts);
  shape.holes.push(
    new THREE.Path([
      new THREE.Vector2(-doorW / 2, 0),
      new THREE.Vector2(-doorW / 2, doorH),
      new THREE.Vector2(doorW / 2, doorH),
      new THREE.Vector2(doorW / 2, 0),
    ]),
  );
  return new THREE.ShapeGeometry(shape);
}

/** The photograph over the end door: its size and height (the Ballon d'Or, END_PHOTO). */
const END_PHOTO_SIZE: [number, number] = [2.1, 1.4];
const END_PHOTO_Y = 3.72;
/** Load the photograph once the camera is this close to the end (m). */
const END_PHOTO_LOAD = 45;

/**
 * The CR7 Ballon d'Or photograph (END_PHOTO, licensed and credited on its label) hung over the end
 * door in a thin gold frame, with a soft picture light. Loaded as the visitor nears the end,
 * decoded off the main thread; shown whole, not cropped.
 */
function EndPhoto({ z }: { z: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const asked = useRef(false);
  const invalidate = useThree((st) => st.invalidate);
  useFrame(() => {
    if (asked.current || anim.camera.pos[2] > CORRIDOR.zEnd + END_PHOTO_LOAD) return;
    asked.current = true;
    const l = new THREE.ImageBitmapLoader();
    l.setOptions({ imageOrientation: "flipY" });
    l.load(END_PHOTO.src, (bitmap) => {
      const t = new THREE.Texture(bitmap);
      t.flipY = false;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      t.needsUpdate = true;
      setTex(t);
      invalidate();
    });
  });
  useEffect(() => () => tex?.dispose(), [tex]);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const [pw, ph] = END_PHOTO_SIZE;
  return (
    <group position={[0, END_PHOTO_Y, z + 0.04]}>
      {/* Picture light: a soft wash on the stone above and around the frame. */}
      <mesh position={[0, 0.2, -0.01]}>
        <planeGeometry args={[pw * 1.9, ph * 1.9]} />
        <meshBasicMaterial
          map={glow}
          color="#6b5a40"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[pw + 0.12, ph + 0.12]} />
        <meshBasicMaterial color="#7d6232" />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[pw + 0.04, ph + 0.04]} />
        <meshBasicMaterial color="#0d0c0b" />
      </mesh>
      {tex && (
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[pw, ph]} />
          <meshBasicMaterial map={tex} color="#e9e4da" />
        </mesh>
      )}
    </group>
  );
}

const WARM_LIGHT = new THREE.Color("#fff0d2");

/** The end door's sign: gold capitals on black marble. */
function endSignTexture(text: string) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#121112";
  g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = "#c9a24e";
  g.lineWidth = 6;
  g.strokeRect(10, 10, 1004, 140);
  g.fillStyle = "#e3bf68";
  g.font = "600 84px Georgia, 'Times New Roman', serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 512, 84, 960);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * The end door (owner request, 2026-11-25): a gold double door closing the tunnel's end, set in
 * black marble under its sign. Scrolling on at the end of the walk opens it: the visitor goes
 * through and the journey starts again from the entrance.
 */
function EndDoor({ handlers }: { handlers: DoorHandlers }) {
  const gl = useThree((st) => st.gl);
  const camera = useThree((st) => st.camera);
  const gold = useMemo(() => doorGoldMaterial(gl), [gl]);
  const sign = useMemo(() => endSignTexture("START AGAIN"), []);
  useEffect(() => () => sign.dispose(), [sign]);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const beyond = useRef<THREE.MeshBasicMaterial>(null);
  const hovered = useRef(false);
  const z = END_DOOR.z;
  const LW = 1.15; // leaf width
  const LH = 2.6;
  const endWall = useMemo(() => endWallGeometry(2 * LW, LH), []);
  useEffect(() => () => endWall.dispose(), [endWall]);
  useFrame(() => {
    const a = anim.doors.end;
    const open = a.hinge * THREE.MathUtils.degToRad(95);
    if (left.current) left.current.rotation.y = open;
    if (right.current) right.current.rotation.y = -open;
    // Beyond the door: warm light that brightens as it opens (the visitor walks into it).
    if (beyond.current) beyond.current.color.copy(WARM_LIGHT).multiplyScalar(0.08 + a.flood * 1.6);
    if (glow.current) {
      const prox = Math.min(
        1,
        proximity(camera.position.z, END_DOOR) + (hovered.current ? 0.4 : 0),
      );
      glow.current.opacity = Math.min(1, 0.25 + prox * 0.35 + a.flood);
    }
  });
  const leaf = (sx: number) => (
    <>
      <mesh position={[(sx * LW) / 2, LH / 2, 0]} material={gold}>
        <boxGeometry args={[LW, LH, 0.08]} />
      </mesh>
      {/* Raised panels on the face. */}
      {[0.62, 1.72].map((y) => (
        <mesh key={y} position={[(sx * LW) / 2, y, 0.05]} material={gold}>
          <boxGeometry args={[LW * 0.68, y < 1 ? 0.8 : 1.1, 0.03]} />
        </mesh>
      ))}
      <mesh position={[sx * 0.1, 1.3, 0.08]} material={gold}>
        <cylinderGeometry args={[0.025, 0.025, 0.5, 12]} />
      </mesh>
    </>
  );
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (handlers.canClick()) handlers.onDoor("end");
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        hovered.current = true;
        document.body.style.cursor = "pointer";
        world.invalidate();
      }}
      onPointerOut={() => {
        hovered.current = false;
        document.body.style.cursor = "";
        world.invalidate();
      }}
    >
      {/* The end wall in black stone, the finale's full height, the doorway cut out. */}
      <mesh geometry={endWall} position={[0, 0, z]}>
        <meshBasicMaterial color="#17130f" side={THREE.DoubleSide} />
      </mesh>
      <EndPhoto z={z} />
      {/* Gold architrave and the name above. */}
      {[-1, 1].map((sx) => (
        <mesh key={`a${sx}`} position={[sx * (LW + 0.07), LH / 2, z + 0.03]} material={gold}>
          <boxGeometry args={[0.12, LH + 0.1, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, LH + 0.08, z + 0.03]} material={gold}>
        <boxGeometry args={[2 * LW + 0.26, 0.12, 0.06]} />
      </mesh>
      <mesh position={[0, LH + 0.24, z + 0.02]}>
        <planeGeometry args={[1.7, 0.27]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      {/* The leaves, hinged at the jambs, swinging away from the visitor (−z). */}
      <group ref={left} position={[-LW, 0, z]}>
        {leaf(1)}
      </group>
      <group ref={right} position={[LW, 0, z]}>
        {leaf(-1)}
      </group>
      {/* Behind the door: a wall of warm light, dark while the door is shut. */}
      <mesh position={[0, H / 2, z - 2.2]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial ref={beyond} color="#fff0d2" toneMapped={false} fog={false} />
      </mesh>
      {/* Warm light on the floor before the door. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, z + 1.2]}>
        <planeGeometry args={[3.2, 2.2]} />
        <meshBasicMaterial
          ref={glow}
          color="#ffcf7a"
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** The complete tunnel: every chapter door, the return trace and the pitch. */
export function Tunnel({ labels, handlers }: { labels: DoorLabels; handlers: DoorHandlers }) {
  return (
    <group>
      <Corridor />
      {DOORS.map((d) => (
        <group key={d.club.slug}>
          <Door spec={d} labels={labels[d.club.slug]} roomBuilt={d.hasRoom} handlers={handlers} />
          <ChapterMarker
            z={d.z}
            label={String(d.club.chapters[0])}
            sub={labels[d.club.slug]?.plates[0]?.[0]}
          />
        </group>
      ))}
      <ChapterMarker z={RETURN_MARKER.z} label={String(RETURN_MARKER.chapter)} />
      <ReturnTrace />
      <EndDoor handlers={handlers} />
    </group>
  );
}
