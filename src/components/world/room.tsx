"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ROOMS, roomPoint, type RoomSpec, type StationKind, type Vec3 } from "./layout";
import { MATCH_SCREEN, PORTUGAL_SCREEN, UNITED_SCREEN } from "./anchors";
import { FACE_OF, faceAngle, type BuiltRoom } from "./room-kit";
import { roomBuilds, type Steps } from "./room-builds";
import { sportingRoomSteps } from "./room-sporting";
import {
  JUVE_THEME,
  NASSR_THEME,
  UNITED_THEME,
  UNITED_WINGS,
  unitedRoomSteps,
  wingCentre,
} from "./room-united";
import { realRoomSteps } from "./room-real";
import { portugalRoomSteps } from "./room-portugal";
import { hallRoomSteps } from "./room-hall";
import { HallGold, hallGoldMaterial } from "./hall-gold";
import { world } from "./store";
import {
  boardTexture,
  boardTextureSteps,
  glowTexture,
  ticketTexture,
  type BoardStyle,
} from "./textures";

/**
 * A club dressing room behind its tunnel door (lazy-loaded chunk). It exists
 * in the same world coordinates as the tunnel: the camera walks in through
 * the doorway. Every station is a 3D object with an HTML panel of its own.
 *
 * Rooms are built incrementally (room-builds.ts): `roomSteps` makes a room's geometry, baked
 * light, textures and boards in small pieces, and the view below only shows a finished room.
 */
export type BoardText = { title: string; lines: string[]; footer?: string };
export type RoomLabels = {
  /** Chapter board text per chapter number (two entries for a two-era room). */
  chapter: Record<number, BoardText>;
  seasons?: BoardText;
  stats?: BoardText;
  matchWall?: { title: string; tickets: { slug: string; label: string; sub: string }[] };
  matchIdle?: BoardText;
  matchOpen?: Record<string, BoardText>;
  exit: string;
  /** The honours vitrine's plate (Portugal). */
  honours?: string;
  /** Real Madrid's title niches: [season, status line] for each, from the sourced record. */
  niches?: [string, string][];
  /** Other stations' plates (the Hall of Trophies: statue, vitrines, awards wall). */
  plates?: Partial<Record<StationKind, BoardText>>;
};

export type RoomHandlers = {
  onStation: (id: StationKind) => void;
  onTicket: (slug: string) => void;
  onExit: () => void;
  canClick: () => boolean;
};

/**
 * One station's board. Its pictures (one per era, or per match on the TV) are drawn when first
 * needed and kept: the room's first pictures while it is built, a match's when it is opened.
 */
type BoardSpec = {
  id: StationKind;
  style: BoardStyle;
  size: [number, number];
  count: number;
  texture: (i: number) => THREE.CanvasTexture;
  /** Every picture drawn so far (disposed with the room). */
  made: Map<number, THREE.CanvasTexture>;
  /** Picks the picture to show this frame. */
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
type Displays = Partial<Record<StationKind, Display>>;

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

/** The Hall of Trophies: gold-leaf plates over the vitrines and the awards, a brass name plate. */
const HALL_DISPLAYS: Displays = {
  statue: { style: "brass", size: [1.0, 0.3], px: [640, 192] },
  "trophies-sporting-cp": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  "trophies-manchester-united": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  "trophies-real-madrid": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  "trophies-juventus": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  "trophies-al-nassr": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  "trophies-portugal": { style: "honours", size: [2.4, 0.95], px: [1024, 405] },
  awards: { style: "honours", size: [3.6, 0.9], px: [1280, 320] },
  exit: { style: "brass", size: [0.74, 0.26], px: [512, 180] },
};

/** The two wing plaques of a single-chapter Home Room: the chapter, and the club and chapter. */
function singleChapterPlaques(labels: RoomLabels) {
  const ch = Object.values(labels.chapter)[0];
  return {
    [UNITED_WINGS[0].chapter]: [ch.title, ch.lines[1] ?? ""],
    // The club and its chapter: no figure here, since every figure painted carries its status.
    [UNITED_WINGS[1].chapter]: [ch.lines[0] ?? "", ch.title],
  } as Record<number, [string, string]>;
}

/** Each room: its architecture, its displays and how its match wall is pinned. */
type RoomKind = {
  steps: (labels: RoomLabels) => Steps<BuiltRoom>;
  displays: Displays;
  pins: boolean;
  pinColor?: string;
  ticketScale?: number;
  /** Manchester United's era wings (a warm pool of light per era). */
  wings?: boolean;
};
const KINDS: Record<string, RoomKind> = {
  // Sporting CP, the Academy Room (docs/m2/08 §4).
  "sporting-cp": { steps: () => sportingRoomSteps(), displays: SPORTING_DISPLAYS, pins: true },
  // Manchester United, the Home Room (docs/m2/08 §5).
  "manchester-united": {
    steps: (labels) =>
      unitedRoomSteps(
        Object.fromEntries(
          UNITED_WINGS.map((w) => [
            w.chapter,
            [labels.chapter[w.chapter].title, labels.chapter[w.chapter].lines[1] ?? ""],
          ]),
        ) as Record<number, [string, string]>,
        UNITED_THEME,
      ),
    displays: UNITED_DISPLAYS,
    pins: true,
    pinColor: "#c9a25a",
    wings: true,
  },
  // Real Madrid, the Hall (docs/m2/09 §1).
  "real-madrid": {
    steps: (labels) => realRoomSteps(labels.niches ?? []),
    displays: REAL_DISPLAYS,
    pins: false,
  },
  // A single-chapter club in the Home Room: Manchester United's architecture in its own materials.
  juventus: {
    steps: (labels) => unitedRoomSteps(singleChapterPlaques(labels), JUVE_THEME, "juventus"),
    displays: JUVE_DISPLAYS,
    pins: true,
    pinColor: "#c9a25a",
  },
  "al-nassr": {
    steps: (labels) => unitedRoomSteps(singleChapterPlaques(labels), NASSR_THEME, "al-nassr"),
    displays: NASSR_DISPLAYS,
    pins: true,
    pinColor: "#c9a25a",
  },
  // The Hall of Trophies (owner request, 2026-11-24), past the tunnel's end.
  hall: { steps: () => hallRoomSteps(), displays: HALL_DISPLAYS, pins: false },
  // Portugal, the Captain's Room (docs/m2/12).
  portugal: {
    steps: () => portugalRoomSteps(),
    displays: PORTUGAL_DISPLAYS,
    pins: true,
    pinColor: "#c49b4c",
    ticketScale: 0.78,
  },
};

/** One board per station, with its pictures from the room labels (first pictures drawn now). */
function* roomBoardSteps(
  spec: RoomSpec,
  labels: RoomLabels,
  displays: Displays,
): Steps<BoardSpec[]> {
  const out: BoardSpec[] = [];
  const args = (id: StationKind, b: BoardText) => {
    const d = displays[id]!;
    return [d.style, b.title, b.lines, b.footer, d.px?.[0] ?? 1024, d.px?.[1] ?? 576] as const;
  };
  const tex = (id: StationKind, b: BoardText) => boardTexture(...args(id, b));
  const sourcesOf = new Map<BoardSpec, BoardText[]>();
  const board = (id: StationKind, sources: BoardText[], pick?: () => number) => {
    const made = new Map<number, THREE.CanvasTexture>();
    const spec: BoardSpec = {
      id,
      style: displays[id]!.style,
      size: displays[id]!.size,
      housing: displays[id]!.housing,
      count: sources.length,
      made,
      texture: (i) => {
        let t = made.get(i);
        if (!t) made.set(i, (t = tex(id, sources[i])));
        return t;
      },
      pick,
    };
    out.push(spec);
    sourcesOf.set(spec, sources);
  };
  const has = (id: StationKind) => spec.stations.some((st) => st.id === id);
  if (has("chapter")) {
    const eras = Object.keys(labels.chapter).map(Number);
    board(
      "chapter",
      eras.map((n) => labels.chapter[n]),
      () => Math.max(0, eras.indexOf(world.get().era ?? eras[0])),
    );
  }
  if (has("seasons") && labels.seasons) board("seasons", [labels.seasons]);
  if (has("stats") && labels.stats) board("stats", [labels.stats]);
  if (has("matches") && labels.matchWall)
    board("matches", [{ title: labels.matchWall.title, lines: [] }]);
  if (has("match") && labels.matchIdle) {
    const open = labels.matchOpen ?? {};
    const slugs = Object.keys(open);
    board("match", [labels.matchIdle, ...slugs.map((m) => open[m])], () => {
      const loc = world.get().location;
      return loc.kind === "room" && loc.match ? slugs.indexOf(loc.match) + 1 : 0;
    });
  }
  board("exit", [{ title: labels.exit, lines: [] }]);
  if (has("honours") && labels.honours && displays.honours)
    board("honours", [{ title: labels.honours, lines: [] }]);
  for (const st of spec.stations) {
    const plate = labels.plates?.[st.id];
    if (plate && displays[st.id]) board(st.id, [plate]);
  }
  // Drawn now, one per step: each board's first picture, and every era of the chapter board.
  // A match's picture on the TV is drawn when that match is opened.
  for (const b of out)
    for (let i = 0; i < (b.id === "chapter" ? b.count : 1); i++) {
      b.made.set(i, yield* boardTextureSteps(...args(b.id, sourcesOf.get(b)![i])));
      yield;
    }
  return out;
}

/** Everything a finished room shows. */
export type RoomAssets = {
  slug: string;
  built: BuiltRoom;
  boards: BoardSpec[];
  /** The match wall's tickets, one picture each. */
  tickets: THREE.CanvasTexture[];
  textures: THREE.Texture[];
  dispose: () => void;
};

/** Builds a room in small pieces (run by the room-builds scheduler). */
export function* roomSteps(slug: string, labels: RoomLabels): Steps<RoomAssets> {
  const kind = KINDS[slug];
  const spec = ROOMS[slug];
  const built = yield* kind.steps(labels);
  const boards = yield* roomBoardSteps(spec, labels, kind.displays);
  const tickets: THREE.CanvasTexture[] = [];
  if (labels.matchWall && spec.stations.some((st) => st.id === "matches"))
    for (const t of labels.matchWall.tickets) {
      tickets.push(ticketTexture(t.label, t.sub));
      yield;
    }
  return {
    slug,
    built,
    boards,
    tickets,
    textures: [...built.textures, ...boards.flatMap((b) => [...b.made.values()]), ...tickets],
    dispose: () => {
      built.dispose();
      for (const b of boards) b.made.forEach((t) => t.dispose());
      tickets.forEach((t) => t.dispose());
    },
  };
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
      mat.current.map = spec.texture(idx);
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
        <meshBasicMaterial ref={mat} map={spec.texture(0)} toneMapped={!glowing} />
      </mesh>
    </group>
  );
}

function Tickets({
  wall,
  textures,
  pos,
  angle,
  handlers,
  pins = false,
  pinColor = "#b8322a",
  scale = 1,
}: {
  wall: NonNullable<RoomLabels["matchWall"]>;
  textures: THREE.CanvasTexture[];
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
          <meshBasicMaterial map={textures[i]} />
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
  assets,
  labels,
  handlers,
  kind,
}: {
  spec: RoomSpec;
  assets: RoomAssets;
  labels: RoomLabels;
  handlers: RoomHandlers;
  kind: RoomKind;
}) {
  const s = spec.door.side;
  const station = (id: StationKind) => spec.stations.find((st) => st.id === id)!;
  return (
    <>
      {assets.boards.map((b) => (
        <Board
          key={b.id}
          spec={b}
          pos={station(b.id).anchor}
          angle={station(b.id).angle ?? faceAngle(FACE_OF[b.id] ?? "back", s)}
          handlers={handlers}
          housing={b.housing}
        />
      ))}
      {labels.matchWall && spec.stations.some((st) => st.id === "matches") && (
        <Tickets
          wall={labels.matchWall}
          textures={assets.tickets}
          pos={(() => {
            const st = station("matches");
            const a = st.anchor;
            // Just in front of the board, along its facing (+z on the vMinus wall).
            const ang = st.angle ?? faceAngle("vMinus", s);
            return [a[0] + Math.sin(ang) * 0.01, a[1] - 0.05, a[2] + Math.cos(ang) * 0.01] as Vec3;
          })()}
          angle={station("matches").angle ?? faceAngle("vMinus", s)}
          handlers={handlers}
          pins={kind.pins}
          pinColor={kind.pinColor}
          scale={kind.ticketScale}
        />
      )}
    </>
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

/**
 * Stand-ins for the kinds of material the stations create (plain colour; picture; picture not
 * tone-mapped; glowing see-through picture), so their shaders are compiled with the room's.
 * Kept for the page's lifetime: they hold their compiled shaders, which rooms then share.
 */
let stationKinds: THREE.Mesh[] | null = null;
function stationKindMeshes() {
  if (stationKinds) return stationKinds;
  const pixel = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  pixel.colorSpace = THREE.SRGBColorSpace;
  pixel.needsUpdate = true;
  const plane = new THREE.PlaneGeometry(1, 1);
  stationKinds = [
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    new THREE.MeshBasicMaterial({ map: pixel }),
    new THREE.MeshBasicMaterial({ map: pixel, toneMapped: false }),
    new THREE.MeshBasicMaterial({
      map: pixel,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  ].map((m) => new THREE.Mesh(plane, m));
  return stationKinds;
}

/**
 * Compiles a built room's shaders in the background, before it is shown: otherwise its first
 * frame waits (up to 1.5 s here) for the GPU driver to finish linking them.
 */
export function precompileRoom(
  gl: THREE.WebGLRenderer,
  camera: THREE.Camera,
  scene: THREE.Scene,
  assets: RoomAssets,
): Promise<void> {
  const group = new THREE.Group();
  for (const m of assets.built.meshes) group.add(new THREE.Mesh(m.geometry, m.material));
  for (const m of stationKindMeshes()) group.add(m);
  // The Hall of Trophies' reflective gold (its own shader).
  if (assets.slug === "hall") group.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), hallGoldMaterial(gl)));
  return gl
    .compileAsync(group, camera, scene)
    .then(() => undefined)
    .finally(() => group.clear());
}

/**
 * A finished room in the scene. Its resources belong to the room-builds store, which disposes
 * them only after this view has left the scene. Shaders compile in the background on entry.
 */
export default function Room({
  slug,
  labels,
  handlers,
}: {
  slug: string;
  labels: RoomLabels;
  handlers: RoomHandlers;
}) {
  const ref = useRef<THREE.Group>(null);
  const { gl, camera, scene, invalidate } = useThree();
  const assets = roomBuilds.assets(slug) as RoomAssets | null;
  useEffect(() => {
    roomBuilds.mounted(slug);
    return () => roomBuilds.unmounted(slug);
  }, [slug]);
  useEffect(() => {
    if (!ref.current) return;
    let live = true;
    gl.compileAsync(ref.current, camera, scene)
      .then(() => live && invalidate())
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [gl, camera, scene, invalidate, slug, assets]);
  if (!assets) return null;
  const kind = KINDS[slug];
  return (
    <group ref={ref}>
      {assets.built.meshes.map((m, i) => (
        <mesh key={i} geometry={m.geometry} material={m.material} />
      ))}
      {kind.wings && <EraWings slug={slug} />}
      {slug === "hall" && <HallGold />}
      <Stations
        spec={ROOMS[slug]}
        assets={assets}
        labels={labels}
        handlers={handlers}
        kind={kind}
      />
    </group>
  );
}
