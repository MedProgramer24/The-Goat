"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bake, disposeAll, metreUVs, roomLight } from "./bake";
import {
  CORRIDOR,
  DOOR_H,
  DOOR_W,
  ROOM,
  ROOMS,
  roomPoint,
  type StationKind,
  type Vec3,
} from "./layout";
import { world } from "./store";
import { boardTexture, concreteTexture, ticketTexture, type BoardStyle } from "./textures";

/**
 * A club dressing room behind its tunnel door (lazy-loaded chunk). It exists
 * in the same world coordinates as the tunnel: the camera walks in through
 * the doorway. Every station is a 3D object with an HTML panel of its own.
 */
export type BoardText = { title: string; lines: string[]; footer?: string };
export type RoomLabels = {
  /** Chapter board text per chapter number (two entries for a two-era room). */
  chapter: Record<number, BoardText>;
  seasons?: BoardText;
  stats: BoardText;
  matchWall?: { title: string; tickets: { slug: string; label: string; sub: string }[] };
  matchIdle?: BoardText;
  matchOpen?: Record<string, BoardText>;
  exit: string;
};

export type RoomHandlers = {
  onStation: (id: StationKind) => void;
  onTicket: (slug: string) => void;
  onExit: () => void;
  canClick: () => boolean;
};

type Face = "back" | "door" | "vPlus" | "vMinus";
const FACE_OF: Record<StationKind, Face> = {
  chapter: "back",
  seasons: "vPlus",
  stats: "vMinus",
  matches: "vMinus",
  match: "vPlus",
  exit: "door",
};
/** Y rotation that makes a plane face into the room from the given wall. */
function faceAngle(face: Face, side: -1 | 1) {
  if (face === "back") return (-side * Math.PI) / 2;
  if (face === "door") return (side * Math.PI) / 2;
  return face === "vPlus" ? Math.PI : 0;
}

function plane(w: number, h: number, segW = 6, segH = 4) {
  return new THREE.PlaneGeometry(w, h, segW, segH);
}

function useShell(slug: string, tint: THREE.Color) {
  const res = useMemo(() => {
    const door = ROOMS[slug].door;
    const s = door.side;
    const D = ROOM.depth;
    const HW = ROOM.halfWidth;
    const Hh = ROOM.height;
    const lamp = roomPoint(door, D / 2, Hh - 0.1, 0);
    const light = roomLight(lamp, tint);
    const at = (g: THREE.BufferGeometry, face: Face, u: number, y: number, v: number) => {
      g.rotateY(faceAngle(face, s));
      const p = roomPoint(door, u, y, v);
      g.translate(p[0], p[1], p[2]);
      return g;
    };
    const geoms = {
      floor: (() => {
        const g = plane(D, 2 * HW, 14, 10);
        g.rotateX(-Math.PI / 2);
        const c = roomPoint(door, D / 2, 0, 0);
        g.translate(c[0], 0, c[2]);
        return bake(metreUVs(g, ["x", "z"], 1.2), 0.7, light);
      })(),
      ceiling: (() => {
        const g = plane(D, 2 * HW, 14, 10);
        g.rotateX(Math.PI / 2);
        const c = roomPoint(door, D / 2, Hh, 0);
        g.translate(c[0], Hh, c[2]);
        return bake(metreUVs(g, ["x", "z"]), 0.8, light);
      })(),
      walls: [
        bake(metreUVs(at(plane(2 * HW, Hh, 10, 6), "back", D, Hh / 2, 0), ["z", "y"]), 1, light),
        bake(metreUVs(at(plane(D, Hh, 14, 6), "vPlus", D / 2, Hh / 2, HW), ["x", "y"]), 1, light),
        bake(metreUVs(at(plane(D, Hh, 14, 6), "vMinus", D / 2, Hh / 2, -HW), ["x", "y"]), 1, light),
        // Door wall, around the opening.
        ...[-1, 1].map((k) => {
          const w = HW - DOOR_W / 2 - 0.06;
          return bake(
            metreUVs(
              at(plane(w, Hh, 4, 6), "door", 0.001, Hh / 2, k * (DOOR_W / 2 + 0.06 + w / 2)),
              ["z", "y"],
            ),
            1,
            light,
          );
        }),
        bake(
          metreUVs(
            at(
              plane(DOOR_W + 0.12, Hh - DOOR_H - 0.06, 2, 2),
              "door",
              0.001,
              (Hh + DOOR_H + 0.06) / 2,
              0,
            ),
            ["z", "y"],
          ),
          1,
          light,
        ),
      ],
    };
    const wallTex = concreteTexture(41, 150);
    const floorTex = concreteTexture(53, 70);
    return {
      door,
      lamp,
      light,
      geoms,
      wallTex,
      floorTex,
      wallMat: new THREE.MeshBasicMaterial({ map: wallTex, vertexColors: true }),
      floorMat: new THREE.MeshBasicMaterial({ map: floorTex, vertexColors: true }),
    };
  }, [slug, tint]);
  useEffect(
    () => () =>
      disposeAll([
        res.geoms.floor,
        res.geoms.ceiling,
        ...res.geoms.walls,
        res.wallTex,
        res.floorTex,
        res.wallMat,
        res.floorMat,
      ]),
    [res],
  );
  return res;
}

/** A lit colour for furniture: base colour × the room's light at that point. */
function litColor(light: ReturnType<typeof roomLight>, p: Vec3, base: string, k = 1) {
  const c = light(p[0], p[1], p[2], new THREE.Color());
  return new THREE.Color(base).multiply(c).multiplyScalar(k);
}

function Furniture({
  slug,
  light,
  tint,
}: {
  slug: string;
  light: ReturnType<typeof roomLight>;
  tint: THREE.Color;
}) {
  const door = ROOMS[slug].door;
  const s = door.side;
  const HW = ROOM.halfWidth;
  const D = ROOM.depth;
  const items = useMemo(() => {
    const out: { pos: Vec3; size: Vec3; color: THREE.Color }[] = [];
    const tintHex = "#" + tint.getHexString();
    for (const v of [HW - 0.24, -HW + 0.24]) {
      // Bench seat and its plinth along each side wall.
      const seat = roomPoint(door, D / 2 + 0.4, 0.45, v);
      out.push({
        pos: seat,
        size: [D - 2.2, 0.06, 0.42],
        color: litColor(light, seat, "#8a6f4e", 1.1),
      });
      const base = roomPoint(door, D / 2 + 0.4, 0.21, v + Math.sign(v) * 0.08);
      out.push({ pos: base, size: [D - 2.4, 0.42, 0.22], color: litColor(light, base, "#2a2d31") });
      // Hook rail above the boards.
      const rail = roomPoint(door, D / 2 + 0.4, 2.55, v + Math.sign(v) * 0.2);
      out.push({
        pos: rail,
        size: [D - 2.2, 0.04, 0.03],
        color: litColor(light, rail, "#b08a46", 1.2),
      });
    }
    // Lockers flanking the chapter board.
    for (const v of [1.85, -1.85]) {
      const p = roomPoint(door, D - 0.25, 1.05, v);
      out.push({ pos: p, size: [0.5, 2.1, 0.62], color: litColor(light, p, tintHex, 0.9) });
    }
    // Floor stripe in the club tint, from the door to the chapter board.
    const stripe = roomPoint(door, D / 2, 0.004, 0);
    out.push({
      pos: stripe,
      size: [D - 0.6, 0.004, 0.08],
      color: litColor(light, stripe, tintHex, 1.4),
    });
    return out;
  }, [door, light, tint, D, HW]);

  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} position={it.pos} rotation={[0, 0, 0]}>
          {/* Sizes are given along the room's depth (x), height (y) and width (z). */}
          <boxGeometry args={[it.size[0], it.size[1], it.size[2]]} />
          <meshBasicMaterial color={it.color} />
        </mesh>
      ))}
      {/* Ceiling lamp */}
      <mesh position={roomPoint(door, D / 2, ROOM.height - 0.04, 0)}>
        <boxGeometry args={[1.6, 0.05, 0.3]} />
        <meshBasicMaterial color="#fff4dc" toneMapped={false} />
      </mesh>
      {/* Door frame on the room side */}
      <mesh
        position={roomPoint(door, 0.03, DOOR_H + 0.05, 0)}
        rotation={[0, faceAngle("door", s), 0]}
      >
        <boxGeometry args={[DOOR_W + 0.2, 0.1, 0.06]} />
        <meshBasicMaterial color="#3a3f45" />
      </mesh>
    </group>
  );
}

type BoardSpec = {
  id: StationKind;
  style: BoardStyle;
  size: [number, number];
  textures: THREE.CanvasTexture[];
  /** Picks the texture to show this frame. */
  pick?: () => number;
};

function Board({
  spec,
  pos,
  angle,
  handlers,
  housing,
}: {
  spec: BoardSpec;
  pos: Vec3;
  angle: number;
  handlers: RoomHandlers;
  housing?: string;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const hovered = useRef(false);
  const lastPick = useRef(-1);
  const glowing = spec.style === "led" || spec.style === "screen" || spec.style === "sign";
  useFrame(() => {
    if (!mat.current) return;
    const idx = spec.pick ? spec.pick() : 0;
    if (idx !== lastPick.current) {
      lastPick.current = idx;
      mat.current.map = spec.textures[idx];
      mat.current.needsUpdate = true;
    }
    const st = world.get().station;
    const active = st === spec.id || hovered.current;
    const base = glowing ? 1 : 0.82;
    mat.current.color.setScalar(active ? Math.min(1.15, base + 0.2) : base);
  });
  const [w, h] = spec.size;
  return (
    <group position={pos} rotation={[0, angle, 0]}>
      {housing && (
        <mesh position={[0, 0, -0.055]}>
          <boxGeometry args={[w + 0.12, h + 0.12, 0.08]} />
          <meshBasicMaterial color={housing} />
        </mesh>
      )}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          if (!handlers.canClick()) return;
          if (spec.id === "exit") handlers.onExit();
          else handlers.onStation(spec.id);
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
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial ref={mat} map={spec.textures[0]} toneMapped={!glowing} />
      </mesh>
    </group>
  );
}

function Tickets({
  wall,
  pos,
  angle,
  handlers,
}: {
  wall: NonNullable<RoomLabels["matchWall"]>;
  pos: Vec3;
  angle: number;
  handlers: RoomHandlers;
}) {
  const tex = useMemo(() => wall.tickets.map((t) => ticketTexture(t.label, t.sub)), [wall]);
  useEffect(() => () => disposeAll(tex), [tex]);
  return (
    <group position={pos} rotation={[0, angle, 0]}>
      {wall.tickets.map((t, i) => (
        <mesh
          key={t.slug}
          position={[-0.42 + (i % 3) * 0.5, 0.12 - Math.floor(i / 3) * 0.32, 0.012]}
          rotation={[0, 0, (i % 2 ? -1 : 1) * 0.05]}
          onClick={(e) => {
            e.stopPropagation();
            if (handlers.canClick()) handlers.onTicket(t.slug);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <planeGeometry args={[0.44, 0.22]} />
          <meshBasicMaterial map={tex[i]} />
        </mesh>
      ))}
    </group>
  );
}

export default function Room({
  slug,
  labels,
  handlers,
}: {
  slug: string;
  labels: RoomLabels;
  handlers: RoomHandlers;
}) {
  const spec = ROOMS[slug];
  const tint = useMemo(() => new THREE.Color(spec.door.club.tint), [spec.door.club.tint]);
  const shell = useShell(slug, tint);
  const s = spec.door.side;

  const boards = useMemo(() => {
    const out: BoardSpec[] = [];
    const tex = (style: BoardStyle, b: BoardText, w = 1024, h = 576) =>
      boardTexture(style, b.title, b.lines, b.footer, w, h);
    const has = (id: StationKind) => spec.stations.some((st) => st.id === id);
    if (has("chapter")) {
      const eras = Object.keys(labels.chapter).map(Number);
      out.push({
        id: "chapter",
        style: "paper",
        size: [2.2, 1.24],
        textures: eras.map((n) => tex("paper", labels.chapter[n])),
        pick: () => {
          const era = world.get().era;
          return Math.max(0, eras.indexOf(era ?? eras[0]));
        },
      });
    }
    if (has("seasons") && labels.seasons)
      out.push({
        id: "seasons",
        style: "chalk",
        size: [1.6, 0.9],
        textures: [tex("chalk", labels.seasons)],
      });
    if (has("stats"))
      out.push({
        id: "stats",
        style: "led",
        size: [1.5, 0.84],
        textures: [tex("led", labels.stats)],
      });
    if (has("matches") && labels.matchWall)
      out.push({
        id: "matches",
        style: "paper",
        size: [1.7, 1.0],
        textures: [tex("paper", { title: labels.matchWall.title, lines: [] })],
      });
    if (has("match") && labels.matchIdle) {
      const open = labels.matchOpen ?? {};
      const slugs = Object.keys(open);
      out.push({
        id: "match",
        style: "screen",
        size: [1.6, 0.9],
        textures: [tex("screen", labels.matchIdle), ...slugs.map((m) => tex("screen", open[m]))],
        pick: () => {
          const loc = world.get().location;
          return loc.kind === "room" && loc.match ? slugs.indexOf(loc.match) + 1 : 0;
        },
      });
    }
    out.push({
      id: "exit",
      style: "sign",
      size: [0.74, 0.26],
      textures: [boardTexture("sign", labels.exit, [], "", 512, 180)],
    });
    return out;
  }, [labels, spec]);
  useEffect(() => () => disposeAll(boards.flatMap((b) => b.textures)), [boards]);

  const station = (id: StationKind) => spec.stations.find((st) => st.id === id)!;
  const housing: Partial<Record<StationKind, string>> = {
    stats: "#15171a",
    match: "#101214",
    exit: "#0c0d0e",
  };

  return (
    <group>
      <mesh geometry={shell.geoms.floor} material={shell.floorMat} />
      <mesh geometry={shell.geoms.ceiling} material={shell.wallMat} />
      {shell.geoms.walls.map((g, i) => (
        <mesh key={i} geometry={g} material={shell.wallMat} />
      ))}
      <Furniture slug={slug} light={shell.light} tint={tint} />
      {boards.map((b) => (
        <Board
          key={b.id}
          spec={b}
          pos={station(b.id).anchor}
          angle={faceAngle(FACE_OF[b.id], s)}
          handlers={handlers}
          housing={housing[b.id]}
        />
      ))}
      {labels.matchWall && spec.stations.some((st) => st.id === "matches") && (
        <Tickets
          wall={labels.matchWall}
          pos={(() => {
            const a = station("matches").anchor;
            // Just in front of the board (the board faces +z on this wall).
            return [a[0], a[1] - 0.05, a[2] + 0.01] as Vec3;
          })()}
          angle={faceAngle("vMinus", s)}
          handlers={handlers}
        />
      )}
    </group>
  );
}

export const ROOM_EYE = CORRIDOR.eye;
