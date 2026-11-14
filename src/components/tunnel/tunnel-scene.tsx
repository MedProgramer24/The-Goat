"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { anim } from "./anim";
import { CORRIDOR, SLICE_DOORS, proximity, railZ, type DoorSpec } from "./layout";
import { recordFrame, recordRenderer } from "./perf";
import { tunnel, type Tier } from "./store";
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

const W = CORRIDOR.width;
const H = CORRIDOR.height;
const LEN = CORRIDOR.zStart - CORRIDOR.zEnd;
const FIXTURE_STEP_NEAR = 4;
const DOOR_W = 1.0;
const DOOR_H = 2.1;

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
const FIXTURES = fixtureZs();

const WHITE = new THREE.Color("#ffffff");
const COOL = new THREE.Color("#c9cdd2");
const WARM = new THREE.Color("#e8b968");

/** Pre-computed ("baked") light at a world point: pools under fixtures, warmer further in. */
function bakedLight(x: number, y: number, z: number, out: THREE.Color) {
  const depth = Math.min(1, Math.max(0, -z / -CORRIDOR.zEnd));
  // Low ambient so the tunnel has dark stretches between pools of light.
  let l = 0.035 + depth * 0.05;
  for (const fz of FIXTURES) {
    const dz = z - fz;
    if (Math.abs(dz) > 5) continue;
    const dy = H - y;
    const dist2 = dz * dz * 1.4 + x * x * 0.3 + dy * dy * 0.45;
    l += 0.95 / (1 + dist2 * 0.9);
  }
  out
    .copy(COOL)
    .lerp(WARM, 0.15 + depth * 0.6)
    .multiplyScalar(Math.min(1.1, l));
  return out;
}

/** Applies baked light as vertex colours to a geometry already placed in world space. */
function bake(geom: THREE.BufferGeometry, scale = 1) {
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    bakedLight(pos.getX(i), pos.getY(i), pos.getZ(i), c);
    colors[i * 3] = c.r * scale;
    colors[i * 3 + 1] = c.g * scale;
    colors[i * 3 + 2] = c.b * scale;
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geom;
}

/** A wall/floor/ceiling panel spanning z0..z1 (z0 > z1), placed and baked in world space. */
function panel(
  kind: "floor" | "ceiling" | "wall",
  side: -1 | 1,
  z0: number,
  z1: number,
  y0 = 0,
  y1 = H,
) {
  const len = z0 - z1;
  const segZ = Math.max(1, Math.ceil(len / 0.5));
  let g: THREE.BufferGeometry;
  if (kind === "wall") {
    g = new THREE.PlaneGeometry(len, y1 - y0, segZ, 4);
    g.rotateY(side === -1 ? Math.PI / 2 : -Math.PI / 2);
    g.translate((side * W) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  } else {
    g = new THREE.PlaneGeometry(W, len, 8, segZ);
    g.rotateX(kind === "floor" ? -Math.PI / 2 : Math.PI / 2);
    g.translate(0, kind === "floor" ? 0 : H, (z0 + z1) / 2);
  }
  // UVs in metres so the concrete tiles at a constant physical scale.
  const uv = g.attributes.uv;
  const pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const u = kind === "wall" ? pos.getZ(i) : pos.getX(i);
    const v = kind === "wall" ? pos.getY(i) : pos.getZ(i);
    uv.setXY(i, u / 2.5, v / 2.5);
  }
  return bake(g, kind === "floor" ? 0.85 : 1);
}

/** Builds wall panels for one side, leaving openings (with headers) where doors are. */
function wallPanels(side: -1 | 1) {
  const doors = SLICE_DOORS.filter((d) => d.side === side).sort((a, b) => b.z - a.z);
  const out: THREE.BufferGeometry[] = [];
  let cursor: number = CORRIDOR.zStart;
  for (const d of doors) {
    const near = d.z + DOOR_W / 2 + 0.06;
    const far = d.z - DOOR_W / 2 - 0.06;
    out.push(panel("wall", side, cursor, near));
    out.push(panel("wall", side, near, far, DOOR_H + 0.06, H));
    cursor = far;
  }
  out.push(panel("wall", side, cursor, CORRIDOR.zEnd));
  return out;
}

function Corridor() {
  const concrete = useMemo(() => concreteTexture(7, 118), []);
  const floorTex = useMemo(() => concreteTexture(23, 96), []);
  const geoms = useMemo(
    () => ({
      floor: panel("floor", 1, CORRIDOR.zStart, CORRIDOR.zEnd),
      ceiling: panel("ceiling", 1, CORRIDOR.zStart, CORRIDOR.zEnd),
      walls: [...wallPanels(-1), ...wallPanels(1)],
      back: (() => {
        const g = new THREE.PlaneGeometry(W, H, 4, 4);
        g.translate(0, H / 2, CORRIDOR.zStart);
        return bake(g, 0.6);
      })(),
    }),
    [],
  );
  const wallMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: concrete, vertexColors: true }),
    [concrete],
  );
  const floorMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: floorTex, vertexColors: true }),
    [floorTex],
  );

  return (
    <group>
      <mesh geometry={geoms.floor} material={floorMat} />
      <mesh geometry={geoms.ceiling} material={wallMat} />
      <mesh geometry={geoms.back} material={wallMat} />
      {geoms.walls.map((g, i) => (
        <mesh key={i} geometry={g} material={wallMat} />
      ))}
      <Details />
    </group>
  );
}

/** Ribs, fixtures, skirting, cable trays, kerb lines and the brass timeline inlay. */
function Details() {
  const ribRef = useRef<THREE.InstancedMesh>(null);
  const fixRef = useRef<THREE.InstancedMesh>(null);
  const ribZs = useMemo(() => {
    const zs: number[] = [];
    for (let z = 0; z > CORRIDOR.zEnd; z -= 2) zs.push(z);
    return zs;
  }, []);
  const fixColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    ribZs.forEach((z, i) => {
      m.makeTranslation(0, H - 0.09, z);
      ribRef.current!.setMatrixAt(i, m);
      // Ribs are dark concrete catching a little light, never brighter than the fixtures.
      bakedLight(0, H - 0.6, z, c).multiplyScalar(0.14);
      ribRef.current!.setColorAt(i, c);
    });
    ribRef.current!.instanceMatrix.needsUpdate = true;
    ribRef.current!.instanceColor!.needsUpdate = true;
    FIXTURES.forEach((z, i) => {
      m.makeTranslation(0, H - 0.03, z);
      fixRef.current!.setMatrixAt(i, m);
    });
    fixRef.current!.instanceMatrix.needsUpdate = true;
  }, [ribZs]);

  // Intro: fixtures switch on from near to far as anim.intro.lights goes 0 → 1.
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
        .lerp(WARM, 0.2 + depth * 0.6)
        .multiplyScalar(0.12 + on * 1.4);
      fixRef.current!.setColorAt(i, fixColor);
    });
    fixRef.current.instanceColor!.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={ribRef} args={[undefined, undefined, ribZs.length]}>
        <boxGeometry args={[W, 0.18, 0.22]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh ref={fixRef} args={[undefined, undefined, FIXTURES.length]}>
        <boxGeometry args={[1.3, 0.04, 0.14]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>
      {/* Skirting and cable trays, both walls */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <mesh position={[(s * W) / 2 - s * 0.02, 0.09, (CORRIDOR.zStart + CORRIDOR.zEnd) / 2]}>
            <boxGeometry args={[0.04, 0.18, LEN]} />
            <meshBasicMaterial color="#121416" />
          </mesh>
          <mesh
            position={[(s * W) / 2 - s * 0.16, H - 0.32, (CORRIDOR.zStart + CORRIDOR.zEnd) / 2]}
          >
            <boxGeometry args={[0.28, 0.05, LEN]} />
            <meshBasicMaterial color="#202326" />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[s * (W / 2 - 0.28), 0.003, (CORRIDOR.zStart + CORRIDOR.zEnd) / 2]}
          >
            <planeGeometry args={[0.05, LEN]} />
            <meshBasicMaterial color="#6e5426" />
          </mesh>
        </group>
      ))}
      {/* Brass timeline inlay along the centre of the floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, (CORRIDOR.zStart + CORRIDOR.zEnd) / 2]}
      >
        <planeGeometry args={[0.05, LEN]} />
        <meshBasicMaterial color="#a8843c" />
      </mesh>
    </group>
  );
}

/** Floor marker plate on the timeline at each chapter's door. */
function ChapterMarker({ z, label }: { z: number; label: string }) {
  const tex = useMemo(() => markerTexture(label), [label]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, z]}>
      <planeGeometry args={[0.55, 0.55]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Door({
  spec,
  labels,
  onClick,
}: {
  spec: DoorSpec;
  labels: DoorLabels[string];
  onClick: (slug: string) => void;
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
    const prox = Math.min(1, proximity(camera.position.z, spec) + (hovered.current ? 0.45 : 0));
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
    if (roomGlow.current) {
      // Tint → warm white as the light floods out.
      roomGlow.current.color
        .copy(tint)
        .lerp(WHITE, a.flood * 0.55)
        .multiplyScalar(0.35 + a.flood * 1.6);
    }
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
      {/* Room recess behind the opening */}
      {/* Room interior: dimly lit in the club tint; brightens as the door floods with light. */}
      <mesh position={[0, DOOR_H / 2, -0.9]}>
        <boxGeometry args={[DOOR_W + 0.1, DOOR_H + 0.1, 1.8]} />
        <meshBasicMaterial ref={roomBox} side={THREE.BackSide} fog={false} />
      </mesh>
      {/* Soft light filling the doorway (additive, no hard edges) */}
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
      {/* Frame */}
      <mesh position={[-DOOR_W / 2 - 0.05, DOOR_H / 2, 0.03]}>
        <boxGeometry args={[0.1, DOOR_H + 0.1, 0.12]} />
        <meshBasicMaterial color="#3a3f45" />
      </mesh>
      <mesh position={[DOOR_W / 2 + 0.05, DOOR_H / 2, 0.03]}>
        <boxGeometry args={[0.1, DOOR_H + 0.1, 0.12]} />
        <meshBasicMaterial color="#3a3f45" />
      </mesh>
      <mesh position={[0, DOOR_H + 0.05, 0.03]}>
        <boxGeometry args={[DOOR_W + 0.2, 0.1, 0.12]} />
        <meshBasicMaterial color="#3a3f45" />
      </mesh>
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
      {/* Hinged slab (hover + click; the HTML overlay offers the same actions) */}
      <group
        ref={pivot}
        position={[hx, 0, 0.02]}
        onClick={(e) => {
          e.stopPropagation();
          onClick(slug);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
          tunnel.invalidate();
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "";
          tunnel.invalidate();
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

/** The floodlit pitch at the far end of the built stretch (seen through fog). */
function EndGlow() {
  const tex = useMemo(() => glowTexture(), []);
  return (
    <mesh position={[0, H / 2, CORRIDOR.zEnd + 0.5]}>
      <planeGeometry args={[W * 2.2, H * 2]} />
      <meshBasicMaterial
        map={tex}
        color="#fff1d6"
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

const _look = new THREE.Vector3();
const _rail = new THREE.Vector3();
const _front = new THREE.Vector3();
const _target = new THREE.Vector3();
const _railLook = new THREE.Vector3();

/** Camera on the rail; damped follow, subtle head movement, door focus blend. */
function CameraRig() {
  const camera = useThree((s) => s.camera);
  const z = useRef(railZ(tunnel.get().progress));
  const look = useRef({ x: 0, y: 0 });

  useFrame((_, dt) => {
    const s = tunnel.get();
    const reduced = s.motion === "reduced";
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    const targetZ = railZ(s.progress);
    z.current += (targetZ - z.current) * k;
    const tx = reduced ? 0 : s.pointer.x;
    const ty = reduced ? 0 : s.pointer.y;
    look.current.x += (tx - look.current.x) * (1 - Math.exp(-dt * 4));
    look.current.y += (ty - look.current.y) * (1 - Math.exp(-dt * 4));

    _rail.set(0, CORRIDOR.eye, z.current);
    const yaw = THREE.MathUtils.degToRad(-4) * look.current.x;
    const pitch = THREE.MathUtils.degToRad(2) * look.current.y;
    _railLook.set(
      _rail.x + Math.sin(yaw) * 6,
      _rail.y + Math.sin(pitch) * 6 - 0.05,
      _rail.z - Math.cos(yaw) * 6,
    );

    const ft = anim.focus.t;
    const door =
      ft > 0 && anim.focus.door ? SLICE_DOORS.find((d) => d.club.slug === anim.focus.door) : null;
    if (door) {
      const e = ft;
      _front.set((door.side * W) / 2 - door.side * 1.25, CORRIDOR.eye - 0.05, door.z);
      _target.set((door.side * W) / 2, 1.25, door.z);
      camera.position.lerpVectors(_rail, _front, e);
      _look.lerpVectors(_railLook, _target, e);
    } else {
      camera.position.copy(_rail);
      _look.copy(_railLook);
    }
    camera.lookAt(_look);

    // Proximity → overlay (coarse updates only).
    let near: string | null = null;
    let best = 0.35;
    for (const d of SLICE_DOORS) {
      const p = proximity(z.current, d);
      if (p > best) {
        best = p;
        near = d.club.slug;
      }
    }
    if (near !== s.nearDoor) tunnel.set({ nearDoor: near });

    // Keep rendering while still converging (frameloop="demand").
    const moving =
      Math.abs(targetZ - z.current) > 0.002 ||
      Math.abs(tx - look.current.x) > 0.002 ||
      Math.abs(ty - look.current.y) > 0.002;
    if (moving) tunnel.invalidate();
    recordFrame(dt);
  });
  return null;
}

const DPR: Record<Tier, number> = { high: 1.5, medium: 1, low: 0.75 };

/** Steps the pixel ratio down if p95 frame time stays above 33 ms (never steps up). */
function QualityGovernor() {
  const setDpr = useThree((s) => s.setDpr);
  const samples = useRef<number[]>([]);
  useFrame((_, dt) => {
    if (dt > 0.25) return; // gap between demand frames, not a real frame cost
    samples.current.push(dt * 1000);
    if (samples.current.length < 90) return;
    const sorted = [...samples.current].sort((a, b) => a - b);
    samples.current = [];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const tier = tunnel.get().tier;
    if (p95 > 33 && tier !== "low") {
      const next: Tier = tier === "high" ? "medium" : "low";
      tunnel.set({ tier: next });
      setDpr(Math.min(window.devicePixelRatio, DPR[next]));
    }
  });
  return null;
}

function Bridge() {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    tunnel.setInvalidator(invalidate);
    recordRenderer(gl);
    invalidate();
    return () => tunnel.setInvalidator(null);
  }, [invalidate, gl]);
  return null;
}

export default function TunnelScene({
  labels,
  onContextLost,
  onDoorClick,
}: {
  labels: DoorLabels;
  onContextLost: () => void;
  onDoorClick: (slug: string) => void;
}) {
  const tier = tunnel.get().tier;
  return (
    <Canvas
      className="tunnel-canvas"
      frameloop="demand"
      dpr={[0.75, Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, DPR[tier])]}
      gl={{ antialias: tier !== "low", powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 62, near: 0.1, far: 90, position: [0, CORRIDOR.eye, 0] }}
      onCreated={({ scene, gl }) => {
        scene.background = new THREE.Color("#0b0c0d");
        scene.fog = new THREE.Fog("#120f0b", 5, 40);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost();
        });
      }}
      aria-hidden="true"
    >
      <Bridge />
      <CameraRig />
      <QualityGovernor />
      <Corridor />
      {SLICE_DOORS.map((d) => (
        <group key={d.club.slug}>
          <Door spec={d} labels={labels[d.club.slug]} onClick={onDoorClick} />
          <ChapterMarker z={d.z} label={labels[d.club.slug].numerals.replace(/ /g, "")} />
        </group>
      ))}
      <EndGlow />
    </Canvas>
  );
}
