"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bake, disposeAll, metreUVs, roomLight } from "./bake";
import {
  CORRIDOR,
  DOOR_H,
  DOOR_W,
  ROOMS,
  roomPoint,
  type RoomSpec,
  type StationKind,
  type Vec3,
} from "./layout";
import { MATCH_SCREEN, PORTUGAL_SCREEN, UNITED_SCREEN } from "./anchors";
import { FACE_OF, faceAngle, type Face } from "./room-kit";
import { buildSportingRoom } from "./room-sporting";
import {
  buildUnitedRoom,
  JUVE_THEME,
  NASSR_THEME,
  UNITED_WINGS,
  wingCentre,
  type HomeTheme,
} from "./room-united";
import { buildRealRoom } from "./room-real";
import { buildPortugalRoom } from "./room-portugal";
import { world } from "./store";
import {
  boardTexture,
  concreteTexture,
  ticketTexture,
  type BoardStyle,
  glowTexture,
} from "./textures";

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
  /** The honours vitrine's plate (Portugal). */
  honours?: string;
  /** Real Madrid's title niches: [season, status line] for each, from the sourced record. */
  niches?: [string, string][];
};

export type RoomHandlers = {
  onStation: (id: StationKind) => void;
  onTicket: (slug: string) => void;
  onExit: () => void;
  canClick: () => boolean;
};

function plane(w: number, h: number, segW = 6, segH = 4) {
  return new THREE.PlaneGeometry(w, h, segW, segH);
}

function useShell(slug: string, tint: THREE.Color) {
  const res = useMemo(() => {
    const door = ROOMS[slug].door;
    const s = door.side;
    const { depth: D, halfWidth: HW, height: Hh } = ROOMS[slug].dims;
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
  const { halfWidth: HW, depth: D, height: Hh } = ROOMS[slug].dims;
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
      <mesh position={roomPoint(door, D / 2, Hh - 0.04, 0)}>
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
  housing?: string;
};

/** How a room shows each station: face style, size in metres, texture pixels, housing colour. */
type Display = {
  style: BoardStyle;
  size: [number, number];
  px?: [number, number];
  housing?: string;
};
/** Every room shows the six common stations; only Portugal has the honours vitrine. */
type Displays = Record<Exclude<StationKind, "honours">, Display> & { honours?: Display };

/** The original displays, kept for Manchester United until its own redesign stage. */
const LEGACY_DISPLAYS: Displays = {
  chapter: { style: "paper", size: [2.2, 1.24] },
  seasons: { style: "chalk", size: [1.6, 0.9] },
  stats: { style: "led", size: [1.5, 0.84], housing: "#15171a" },
  matches: { style: "paper", size: [1.7, 1.0] },
  match: { style: "screen", size: [1.6, 0.9], housing: "#101214" },
  exit: { style: "sign", size: [0.74, 0.26], px: [512, 180], housing: "#0c0d0e" },
};

/** Sporting CP's period displays (docs/m2/08 §4); their frames and cases are room geometry. */
const SPORTING_DISPLAYS: Displays = {
  chapter: { style: "paper", size: [2.2, 1.24] },
  seasons: { style: "chalk", size: [1.6, 0.9] },
  stats: { style: "flip", size: [1.5, 0.84] },
  matches: { style: "cork", size: [1.7, 1.0] },
  match: { style: "crt", size: MATCH_SCREEN, px: [768, 576] },
  exit: { style: "enamel", size: [0.74, 0.26], px: [512, 180] },
};

/** Manchester United's displays (docs/m2/08 §5): timber and brass, gold leaf, red baize, a flat screen. */
const UNITED_DISPLAYS: Displays = {
  chapter: { style: "timber", size: [2.2, 1.24] },
  seasons: { style: "timber", size: [1, 1] },
  stats: { style: "honours", size: [1.4, 1.1], px: [1024, 800] },
  matches: { style: "baize", size: [1.7, 1.0] },
  match: { style: "screen", size: UNITED_SCREEN },
  exit: { style: "brass", size: [0.74, 0.26], px: [512, 180] },
};

/** Real Madrid's displays (docs/m2/09 §1): marble and gold, an LED ribbon, backlit glass, stone. */
const REAL_DISPLAYS: Displays = {
  chapter: { style: "marble", size: [2.2, 1.24] },
  seasons: { style: "marble", size: [1, 1] },
  stats: { style: "ribbon", size: [3.4, 0.5], px: [2048, 300] },
  matches: { style: "glass", size: [1.9, 1.1] },
  match: { style: "screen", size: UNITED_SCREEN },
  exit: { style: "stone", size: [0.74, 0.26], px: [512, 180] },
};

/** Juventus's displays: the Home Room's, in blackened steel, black felt and brass. */
const JUVE_DISPLAYS: Displays = {
  chapter: { style: "steel", size: [2.2, 1.24] },
  seasons: { style: "steel", size: [1, 1] },
  stats: { style: "steel", size: [1.4, 1.1], px: [1024, 800] },
  matches: { style: "felt", size: [1.7, 1.0] },
  match: { style: "screen", size: UNITED_SCREEN },
  exit: { style: "brass", size: [0.74, 0.26], px: [512, 180] },
};

/** Al Nassr's displays: the Home Room's, in navy timber, brass and deep blue felt. */
const NASSR_DISPLAYS: Displays = {
  chapter: { style: "timber", size: [2.2, 1.24] },
  seasons: { style: "timber", size: [1, 1] },
  stats: { style: "honours", size: [1.4, 1.1], px: [1024, 800] },
  matches: { style: "bluefelt", size: [1.7, 1.0] },
  match: { style: "screen", size: UNITED_SCREEN },
  exit: { style: "brass", size: [0.74, 0.26], px: [512, 180] },
};

/** One board per station, with its texture(s) drawn from the room labels. */
function roomBoards(spec: RoomSpec, labels: RoomLabels, displays: Displays): BoardSpec[] {
  const out: BoardSpec[] = [];
  const tex = (id: StationKind, b: BoardText) => {
    const d = displays[id]!;
    return boardTexture(d.style, b.title, b.lines, b.footer, d.px?.[0] ?? 1024, d.px?.[1] ?? 576);
  };
  const board = (id: StationKind, textures: THREE.CanvasTexture[], pick?: () => number) =>
    out.push({
      id,
      style: displays[id]!.style,
      size: displays[id]!.size,
      housing: displays[id]!.housing,
      textures,
      pick,
    });
  const has = (id: StationKind) => spec.stations.some((st) => st.id === id);
  if (has("chapter")) {
    const eras = Object.keys(labels.chapter).map(Number);
    board(
      "chapter",
      eras.map((n) => tex("chapter", labels.chapter[n])),
      () => Math.max(0, eras.indexOf(world.get().era ?? eras[0])),
    );
  }
  if (has("seasons") && labels.seasons) board("seasons", [tex("seasons", labels.seasons)]);
  if (has("stats")) board("stats", [tex("stats", labels.stats)]);
  if (has("matches") && labels.matchWall)
    board("matches", [tex("matches", { title: labels.matchWall.title, lines: [] })]);
  if (has("match") && labels.matchIdle) {
    const open = labels.matchOpen ?? {};
    const slugs = Object.keys(open);
    board(
      "match",
      [tex("match", labels.matchIdle), ...slugs.map((m) => tex("match", open[m]))],
      () => {
        const loc = world.get().location;
        return loc.kind === "room" && loc.match ? slugs.indexOf(loc.match) + 1 : 0;
      },
    );
  }
  board("exit", [tex("exit", { title: labels.exit, lines: [] })]);
  if (has("honours") && labels.honours && displays.honours)
    board("honours", [tex("honours", { title: labels.honours, lines: [] })]);
  return out;
}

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
  const glowing =
    spec.style === "led" ||
    spec.style === "screen" ||
    spec.style === "sign" ||
    spec.style === "crt";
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
  pins = false,
  pinColor = "#b8322a",
  scale = 1,
}: {
  wall: NonNullable<RoomLabels["matchWall"]>;
  pos: Vec3;
  angle: number;
  handlers: RoomHandlers;
  pins?: boolean;
  pinColor?: string;
  /** Smaller tickets for a narrower board (Portugal's niche). */
  scale?: number;
}) {
  const cols = wall.tickets.length > 6 ? 4 : 3;
  const spacing = (cols === 4 ? 0.4 : 0.5) * scale;
  const tw = (cols === 4 ? 0.38 : 0.44) * scale;
  const tx = (i: number) => (-(cols - 1) / 2 + (i % cols)) * spacing;
  const ty = (i: number) => (0.12 - Math.floor(i / cols) * 0.32) * scale;
  const tex = useMemo(() => wall.tickets.map((t) => ticketTexture(t.label, t.sub)), [wall]);
  useEffect(() => () => disposeAll(tex), [tex]);
  return (
    <group position={pos} rotation={[0, angle, 0]}>
      {wall.tickets.map((t, i) => (
        <mesh
          key={t.slug}
          position={[tx(i), ty(i), 0.012]}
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
          <planeGeometry args={[tw, tw / 2]} />
          <meshBasicMaterial map={tex[i]} />
        </mesh>
      ))}
      {pins &&
        wall.tickets.map((t, i) => (
          <mesh key={`pin-${t.slug}`} position={[tx(i), ty(i) + 0.09 * scale, 0.03]}>
            <sphereGeometry args={[0.018 * scale, 10, 8]} />
            <meshBasicMaterial color={pinColor} />
          </mesh>
        ))}
    </group>
  );
}

/** Shared station layer: one board per station plus the ticket wall. */
function Stations({
  spec,
  labels,
  handlers,
  displays,
  pins,
  pinColor,
  ticketScale,
}: {
  spec: RoomSpec;
  labels: RoomLabels;
  handlers: RoomHandlers;
  displays: Displays;
  pins: boolean;
  pinColor?: string;
  ticketScale?: number;
}) {
  const boards = useMemo(() => roomBoards(spec, labels, displays), [spec, labels, displays]);
  useEffect(() => () => disposeAll(boards.flatMap((b) => b.textures)), [boards]);
  const s = spec.door.side;
  const station = (id: StationKind) => spec.stations.find((st) => st.id === id)!;
  return (
    <>
      {boards.map((b) => (
        <Board
          key={b.id}
          spec={b}
          pos={station(b.id).anchor}
          angle={station(b.id).angle ?? faceAngle(FACE_OF[b.id], s)}
          handlers={handlers}
          housing={b.housing}
        />
      ))}
      {labels.matchWall && spec.stations.some((st) => st.id === "matches") && (
        <Tickets
          wall={labels.matchWall}
          pos={(() => {
            const st = station("matches");
            const a = st.anchor;
            // Just in front of the board, along its facing (+z on the vMinus wall).
            const ang = st.angle ?? faceAngle("vMinus", s);
            return [a[0] + Math.sin(ang) * 0.01, a[1] - 0.05, a[2] + Math.cos(ang) * 0.01] as Vec3;
          })()}
          angle={station("matches").angle ?? faceAngle("vMinus", s)}
          handlers={handlers}
          pins={pins}
          pinColor={pinColor}
          scale={ticketScale}
        />
      )}
    </>
  );
}

/** Sporting CP, the Academy Room (docs/m2/08 §4). */
function SportingRoom({ labels, handlers }: { labels: RoomLabels; handlers: RoomHandlers }) {
  const built = useMemo(() => buildSportingRoom(), []);
  useEffect(() => () => built.dispose(), [built]);
  return (
    <group>
      {built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      <Stations
        spec={ROOMS["sporting-cp"]}
        labels={labels}
        handlers={handlers}
        displays={SPORTING_DISPLAYS}
        pins
      />
    </group>
  );
}

/**
 * The era wings: a warm pool of light on the carpet in front of the wing of the chosen era
 * (Chapter 2 on one side of the horseshoe, Chapter 5 on the other). Additive, no real-time light.
 */
function EraWings({ slug }: { slug: string }) {
  const door = ROOMS[slug].door;
  const tex = useMemo(() => glowTexture(), []);
  useEffect(() => () => tex.dispose(), [tex]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const level = useRef(UNITED_WINGS.map(() => 0));
  useFrame((_, dt) => {
    const era = world.get().era ?? UNITED_WINGS[0].chapter;
    let moving = false;
    UNITED_WINGS.forEach((w, i) => {
      const target = w.chapter === era ? 0.55 : 0.1;
      const cur = level.current[i];
      const next =
        Math.abs(target - cur) < 0.005 ? target : cur + (target - cur) * (1 - Math.exp(-dt * 5));
      if (next !== target) moving = true;
      level.current[i] = next;
      const m = mats.current[i];
      if (m) m.opacity = next;
    });
    if (moving) world.invalidate();
  });
  return (
    <>
      {UNITED_WINGS.map((w, i) => {
        const [u, v] = wingCentre(w.sign);
        return (
          <mesh
            key={w.chapter}
            position={roomPoint(door, u, 0.012, v)}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[2.6, 2.6]} />
            <meshBasicMaterial
              ref={(m) => {
                mats.current[i] = m;
              }}
              map={tex}
              color="#ffb766"
              transparent
              opacity={0.1}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </>
  );
}

/** Manchester United, the Home Room (docs/m2/08 §5). */
function UnitedRoom({ labels, handlers }: { labels: RoomLabels; handlers: RoomHandlers }) {
  const plaques = useMemo(
    () =>
      Object.fromEntries(
        UNITED_WINGS.map((w) => [
          w.chapter,
          [labels.chapter[w.chapter].title, labels.chapter[w.chapter].lines[1] ?? ""],
        ]),
      ) as Record<number, [string, string]>,
    [labels],
  );
  const built = useMemo(() => buildUnitedRoom(plaques), [plaques]);
  useEffect(() => () => built.dispose(), [built]);
  return (
    <group>
      {built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      <EraWings slug="manchester-united" />
      <Stations
        spec={ROOMS["manchester-united"]}
        labels={labels}
        handlers={handlers}
        displays={UNITED_DISPLAYS}
        pins
        pinColor="#c9a25a"
      />
    </group>
  );
}

/** Real Madrid, the Hall (docs/m2/09 §1). */
function RealRoom({ labels, handlers }: { labels: RoomLabels; handlers: RoomHandlers }) {
  const built = useMemo(() => buildRealRoom(labels.niches ?? []), [labels]);
  useEffect(() => () => built.dispose(), [built]);
  return (
    <group>
      {built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      <Stations
        spec={ROOMS["real-madrid"]}
        labels={labels}
        handlers={handlers}
        displays={REAL_DISPLAYS}
        pins={false}
      />
    </group>
  );
}

/**
 * A single-chapter club (Juventus, Al Nassr) in the Home Room: Manchester United's architecture in the
 * club's own materials. The two wing plaques name the chapter and the club instead of two eras.
 */
function SingleChapterHomeRoom({
  slug,
  theme,
  displays,
  labels,
  handlers,
}: {
  slug: string;
  theme: HomeTheme;
  displays: Displays;
  labels: RoomLabels;
  handlers: RoomHandlers;
}) {
  const plaques = useMemo(() => {
    const ch = Object.values(labels.chapter)[0];
    return {
      [UNITED_WINGS[0].chapter]: [ch.title, ch.lines[1] ?? ""],
      // The club and its chapter: no figure here, since every figure painted carries its status.
      [UNITED_WINGS[1].chapter]: [ch.lines[0] ?? "", ch.title],
    } as Record<number, [string, string]>;
  }, [labels]);
  const built = useMemo(() => buildUnitedRoom(plaques, theme, slug), [plaques, theme, slug]);
  useEffect(() => () => built.dispose(), [built]);
  return (
    <group>
      {built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      <Stations
        spec={ROOMS[slug]}
        labels={labels}
        handlers={handlers}
        displays={displays}
        pins
        pinColor="#c9a25a"
      />
    </group>
  );
}

/** Portugal's displays: green lacquer and gold, green felt for the match wall, brass plates. */
const PORTUGAL_DISPLAYS: Displays = {
  chapter: { style: "lacquer", size: [1.3, 0.96], px: [1024, 756] },
  seasons: { style: "lacquer", size: [1, 1] },
  stats: { style: "lacquer", size: [1.18, 0.98], px: [1024, 850] },
  matches: { style: "greenfelt", size: [1.35, 1.25], px: [1024, 948] },
  match: { style: "screen", size: PORTUGAL_SCREEN },
  exit: { style: "brass", size: [0.74, 0.26], px: [512, 180] },
  honours: { style: "brass", size: [0.5, 0.16], px: [512, 164] },
};

/** Portugal, the Captain's Room (docs/m2/12). */
function PortugalRoom({ labels, handlers }: { labels: RoomLabels; handlers: RoomHandlers }) {
  const built = useMemo(() => buildPortugalRoom(), []);
  useEffect(() => () => built.dispose(), [built]);
  return (
    <group>
      {built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      <Stations
        spec={ROOMS.portugal}
        labels={labels}
        handlers={handlers}
        displays={PORTUGAL_DISPLAYS}
        pins
        pinColor="#c49b4c"
        ticketScale={0.78}
      />
    </group>
  );
}

/** The original room (kept for clubs whose room is not built yet). */
function LegacyRoom({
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
  return (
    <group>
      <mesh geometry={shell.geoms.floor} material={shell.floorMat} />
      <mesh geometry={shell.geoms.ceiling} material={shell.wallMat} />
      {shell.geoms.walls.map((g, i) => (
        <mesh key={i} geometry={g} material={shell.wallMat} />
      ))}
      <Furniture slug={slug} light={shell.light} tint={tint} />
      <Stations
        spec={spec}
        labels={labels}
        handlers={handlers}
        displays={LEGACY_DISPLAYS}
        pins={false}
      />
    </group>
  );
}

/**
 * A room mounts while the visitor is still in the tunnel (within 14 m of its door), but its
 * shaders would only compile when it first comes into view, stalling the walk-in. Compiling
 * them in the background as soon as it mounts moves that work off the critical moment.
 */
export default function Room(props: { slug: string; labels: RoomLabels; handlers: RoomHandlers }) {
  const ref = useRef<THREE.Group>(null);
  const { gl, camera, scene, invalidate } = useThree();
  useEffect(() => {
    if (!ref.current) return;
    let live = true;
    gl.compileAsync(ref.current, camera, scene)
      .then(() => live && invalidate())
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [gl, camera, scene, invalidate, props.slug]);
  return (
    <group ref={ref}>
      <RoomBody {...props} />
    </group>
  );
}

function RoomBody({
  slug,
  labels,
  handlers,
}: {
  slug: string;
  labels: RoomLabels;
  handlers: RoomHandlers;
}) {
  if (slug === "sporting-cp") return <SportingRoom labels={labels} handlers={handlers} />;
  if (slug === "manchester-united") return <UnitedRoom labels={labels} handlers={handlers} />;
  if (slug === "real-madrid") return <RealRoom labels={labels} handlers={handlers} />;
  if (slug === "juventus")
    return (
      <SingleChapterHomeRoom
        slug={slug}
        theme={JUVE_THEME}
        displays={JUVE_DISPLAYS}
        labels={labels}
        handlers={handlers}
      />
    );
  if (slug === "al-nassr")
    return (
      <SingleChapterHomeRoom
        slug={slug}
        theme={NASSR_THEME}
        displays={NASSR_DISPLAYS}
        labels={labels}
        handlers={handlers}
      />
    );
  if (slug === "portugal") return <PortugalRoom labels={labels} handlers={handlers} />;
  return <LegacyRoom slug={slug} labels={labels} handlers={handlers} />;
}

export const ROOM_EYE = CORRIDOR.eye;
