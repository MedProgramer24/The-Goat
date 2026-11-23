"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { anim } from "./anim";
import { COOL, FIXTURES, H, W, WARM, WHITE, bake, bakedLight, disposeAll, metreUVs } from "./bake";
import {
  CORRIDOR,
  DOORS,
  DOOR_H,
  DOOR_W,
  RETURN_MARKER,
  doorBySlug,
  proximity,
  type DoorSpec,
} from "./layout";
import { END_PHOTO } from "@/content/gallery";
import { portalActive } from "./portal-layout";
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
    metreUVs(g, ["z", "y"]);
  } else {
    g = new THREE.PlaneGeometry(W, len, 8, segZ);
    g.rotateX(kind === "floor" ? -Math.PI / 2 : Math.PI / 2);
    g.translate(0, kind === "floor" ? 0 : H, (z0 + z1) / 2);
    metreUVs(g, ["x", "z"]);
  }
  return bake(g, kind === "floor" ? 0.85 : 1);
}

/** Wall panels for one side, leaving openings (with headers) at every door. */
function wallPanels(side: -1 | 1) {
  const doors = DOORS.filter((d) => d.side === side).sort((a, b) => b.z - a.z);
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
  const res = useMemo(() => {
    const concrete = concreteTexture(7, 118);
    const floorTex = concreteTexture(23, 96);
    const back = new THREE.PlaneGeometry(W, H, 4, 4);
    back.translate(0, H / 2, CORRIDOR.zStart);
    back.rotateY(0);
    return {
      concrete,
      floorTex,
      floor: panel("floor", 1, CORRIDOR.zStart, CORRIDOR.zEnd),
      ceiling: panel("ceiling", 1, CORRIDOR.zStart, CORRIDOR.zEnd),
      walls: [...wallPanels(-1), ...wallPanels(1)],
      back: bake(back, 0.6),
      wallMat: new THREE.MeshBasicMaterial({ map: concrete, vertexColors: true }),
      floorMat: new THREE.MeshBasicMaterial({ map: floorTex, vertexColors: true }),
    };
  }, []);
  useEffect(
    () => () =>
      disposeAll([
        res.concrete,
        res.floorTex,
        res.floor,
        res.ceiling,
        res.back,
        ...res.walls,
        res.wallMat,
        res.floorMat,
      ]),
    [res],
  );
  // The entrance wall is hidden while the arrival portal stands in its place.
  const backWall = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (backWall.current) backWall.current.visible = !portalActive(world.get().portal);
  });
  // The entrance wall faces down the tunnel (towards -z).
  return (
    <group>
      <mesh geometry={res.floor} material={res.floorMat} />
      <mesh geometry={res.ceiling} material={res.wallMat} />
      <mesh ref={backWall} geometry={res.back} material={res.wallMat} />
      {res.walls.map((g, i) => (
        <mesh key={i} geometry={g} material={res.wallMat} />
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
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          <mesh position={[(s * W) / 2 - s * 0.02, 0.09, MID]}>
            <boxGeometry args={[0.04, 0.18, LEN]} />
            <meshBasicMaterial color="#121416" />
          </mesh>
          <mesh position={[(s * W) / 2 - s * 0.16, H - 0.32, MID]}>
            <boxGeometry args={[0.28, 0.05, LEN]} />
            <meshBasicMaterial color="#202326" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[s * (W / 2 - 0.28), 0.003, MID]}>
            <planeGeometry args={[0.05, LEN]} />
            <meshBasicMaterial color="#6e5426" />
          </mesh>
        </group>
      ))}
      {/* Brass timeline inlay along the centre of the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, MID]}>
        <planeGeometry args={[0.05, LEN]} />
        <meshBasicMaterial color="#a8843c" />
      </mesh>
    </group>
  );
}

/** Floor marker plate on the timeline for a chapter. */
function ChapterMarker({ z, label }: { z: number; label: string }) {
  const tex = useMemo(() => markerTexture(label), [label]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, z]}>
      <planeGeometry args={[0.55, 0.55]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

export type DoorHandlers = {
  onDoor: (slug: string) => void;
  /** False right after a drag-walk, so releasing the mouse over a door does not open it. */
  canClick: () => boolean;
};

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

function pitchTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#3f6b3a" : "#4a7a43";
    g.fillRect(0, i * 32, 64, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}

/** Load the end photograph once the camera is this close to the tunnel mouth (m). */
const END_PHOTO_LOAD = 45;

/**
 * The photograph filling the tunnel mouth past the last door (END_PHOTO, licensed and credited
 * on its label). Loaded only as the visitor nears the end, decoded off the main thread; until
 * then the floodlit opening shows as before. Shown whole (not cropped) on a dark backing.
 */
function EndPhoto() {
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
  // The opening between the mouth frame's posts and under its lintel.
  const openW = W - 0.6;
  const openH = H - 0.4;
  const pw = openW - 0.16;
  const ph = (pw * END_PHOTO.height) / END_PHOTO.width;
  const z = CORRIDOR.zEnd + 0.05;
  if (!tex) return null;
  return (
    <group>
      <mesh position={[0, openH / 2, z - 0.01]}>
        <planeGeometry args={[openW, openH]} />
        <meshBasicMaterial color="#0b0c0d" fog={false} />
      </mesh>
      <mesh position={[0, openH / 2, z]}>
        <planeGeometry args={[pw, ph]} />
        <meshBasicMaterial map={tex} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The floodlit pitch beyond the tunnel mouth. */
function PitchPortal() {
  const res = useMemo(() => ({ glow: glowTexture(), grass: pitchTexture() }), []);
  useEffect(() => () => disposeAll([res.glow, res.grass]), [res]);
  const z = CORRIDOR.zEnd;
  return (
    <group>
      {/* Mouth frame */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - 0.15), H / 2, z + 0.3]}>
          <boxGeometry args={[0.3, H, 0.6]} />
          <meshBasicMaterial color="#1a1c1e" />
        </mesh>
      ))}
      <mesh position={[0, H - 0.2, z + 0.3]}>
        <boxGeometry args={[W, 0.4, 0.6]} />
        <meshBasicMaterial color="#1a1c1e" />
      </mesh>
      {/* Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, z - 14]}>
        <planeGeometry args={[40, 28]} />
        <meshBasicMaterial map={res.grass} color="#cfd8c4" fog={false} />
      </mesh>
      {/* Floodlight haze */}
      <mesh position={[0, 3.5, z - 18]}>
        <planeGeometry args={[46, 20]} />
        <meshBasicMaterial color="#e9e4d2" fog={false} />
      </mesh>
      <mesh position={[0, H / 2, z - 0.5]}>
        <planeGeometry args={[W * 2.4, H * 2]} />
        <meshBasicMaterial
          map={res.glow}
          color="#fff1d6"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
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
          <ChapterMarker z={d.z} label={String(d.club.chapters[0])} />
        </group>
      ))}
      <ChapterMarker z={RETURN_MARKER.z} label={String(RETURN_MARKER.chapter)} />
      <ReturnTrace />
      <PitchPortal />
      <EndPhoto />
    </group>
  );
}
