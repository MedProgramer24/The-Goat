"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { MATCH_SCREEN, SCREENS, getAnchors, type Anchor } from "./anchors";
import { PORTAL, portalActive, portalDistance } from "./portal-layout";
import { anim } from "./anim";
import { depthAt } from "./bake";
import { CORRIDOR, DOORS, HALL_DOOR, ROOMS, proximity, railZ, type StationKind } from "./layout";
import { recordFrame, recordRenderer } from "./perf";
import { roomBuilds, roomsWanted } from "./room-builds";
import type { RoomHandlers, RoomLabels } from "./room";
import { setAmbience } from "./sound";
import { world, type Tier } from "./store";
import { Gallery, exhibitView, type GalleryHandlers, type GalleryLabels } from "./gallery";
import { Tunnel, type DoorHandlers, type DoorLabels } from "./tunnel";

/** Rooms are a separate chunk, loaded when the visitor approaches a door with a room. */
const Room = lazy(() => import("./room"));
/** The arrival portal is its own chunk, loaded only for the first tunnel visit of a session. */
const Portal = lazy(() => import("./portal"));

export type SceneLabels = {
  doors: DoorLabels;
  rooms: Record<string, RoomLabels>;
  gallery: GalleryLabels;
};
export type SceneHandlers = DoorHandlers &
  Omit<RoomHandlers, "canClick"> &
  Omit<GalleryHandlers, "canClick"> & {
    onReady: () => void;
    onContextLost: () => void;
    onContextRestored: () => void;
    /** The portal has drawn its first frame (all its assets are on the GPU). */
    onPortalReady: () => void;
    /** The portal could not load or render: fall back to the plain tunnel entry. */
    onPortalFailed: () => void;
  };

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _tPos = new THREE.Vector3();
const _tLook = new THREE.Vector3();
const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

/** Yaw a look target around the camera position (radians, positive = left). */
function yawAround(pos: THREE.Vector3, look: THREE.Vector3, yaw: number) {
  if (!yaw) return look;
  _v.subVectors(look, pos).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
  return look.addVectors(pos, _v);
}

/** Where the camera wants to be for the current location (no flight). */
const _back = new THREE.Vector3();
function targetPose(look: { x: number; y: number }, camera: THREE.PerspectiveCamera) {
  const s = world.get();
  // Arrival portal: in the chamber, facing the airlock, with a little head movement.
  if (s.location.kind === "tunnel" && portalActive(s.portal)) {
    const d = portalDistance(camera.fov, camera.aspect) * anim.portal.dolly;
    _tPos.set(0, CORRIDOR.eye, PORTAL.z + d);
    _tLook.set(0, PORTAL.cy, PORTAL.z);
    yawAround(_tPos, _tLook, THREE.MathUtils.degToRad(-2) * look.x);
    _tLook.y += Math.sin(THREE.MathUtils.degToRad(1.5) * look.y) * d;
    return;
  }
  if (s.location.kind === "room") {
    const room = ROOMS[s.location.club];
    const st = s.station ? room.stations.find((x) => x.id === s.station) : null;
    const pose = st ? st.pose : room.idle;
    _tPos.set(...pose.pos);
    _tLook.set(...pose.look);
    // At the match TV on a narrow screen (tall phones), step back until the whole picture fits
    // across the view: the goal player shows only when the picture is entirely in view.
    if (st?.id === "match") {
      const [sw] = SCREENS[s.location.club] ?? MATCH_SCREEN;
      const vfov = THREE.MathUtils.degToRad(camera.aspect < 0.8 ? 80 : 62);
      const half = Math.atan(Math.tan(vfov / 2) * camera.aspect);
      const need = ((sw / 2) * 1.1) / Math.tan(half);
      _back.subVectors(_tPos, _tLook);
      const d = _back.length();
      if (d > 0 && d < need) _tPos.copy(_tLook).addScaledVector(_back, need / d);
    }
    yawAround(_tPos, _tLook, s.yaw + THREE.MathUtils.degToRad(-5) * look.x);
    _tLook.y += Math.sin(THREE.MathUtils.degToRad(3) * look.y) * 3;
    return;
  }
  // An open exhibit: stand on the rail just before it and face it (no head movement).
  const view = s.exhibit ? exhibitView(s.exhibit) : null;
  if (view) {
    _tPos.set(0, CORRIDOR.eye, Math.min(CORRIDOR.railStart, Math.max(CORRIDOR.railEnd, view.z)));
    _tLook.set(...view.look);
    return;
  }
  const z = railZ(s.progress);
  _tPos.set(0, CORRIDOR.eye, z);
  _tLook.set(0, CORRIDOR.eye - 0.05 + Math.sin(THREE.MathUtils.degToRad(2) * look.y) * 6, z - 6);
  yawAround(_tPos, _tLook, s.yaw + THREE.MathUtils.degToRad(-4) * look.x);
}

/** Samples a flight: Catmull-Rom through the path, piecewise-linear look. */
const curves = new WeakMap<object, THREE.CatmullRomCurve3>();
function flightPose(out: { pos: THREE.Vector3; look: THREE.Vector3 }) {
  const f = anim.flight;
  let curve = curves.get(f.path);
  if (!curve) {
    curve = new THREE.CatmullRomCurve3(
      f.path.map((p) => new THREE.Vector3(...p)),
      false,
      "centripetal",
    );
    curves.set(f.path, curve);
  }
  curve.getPoint(Math.min(1, f.t), out.pos);
  const n = f.look.length - 1;
  const x = Math.min(0.9999, f.t) * n;
  const i = Math.floor(x);
  const k = x - i;
  const e = k * k * (3 - 2 * k);
  _a.set(...f.look[i]);
  _b.set(...f.look[Math.min(n, i + 1)]);
  out.look.lerpVectors(_a, _b, e);
}

/** Camera director + hotspot projector + proximity + ambience, once per rendered frame. */
function Director() {
  const size = useThree((s) => s.size);
  const look = useRef({ x: 0, y: 0 });
  const snap = useRef(-1);
  const flightOut = useRef({ pos: new THREE.Vector3(), look: new THREE.Vector3() });
  const inset = useRef({ x: 0, y: 0 });
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";

  useFrame((state, dt) => {
    // The frame state's camera (not a hook value): the director owns its pose.
    const camera = state.camera as THREE.PerspectiveCamera;
    const s = world.get();
    const reduced = s.motion === "reduced";
    const tx = reduced ? 0 : s.pointer.x;
    const ty = reduced ? 0 : s.pointer.y;
    const kl = 1 - Math.exp(-dt * 4);
    look.current.x += (tx - look.current.x) * kl;
    look.current.y += (ty - look.current.y) * kl;

    let moving = Math.abs(tx - look.current.x) > 0.002 || Math.abs(ty - look.current.y) > 0.002;
    if (anim.flight.active) {
      flightPose(flightOut.current);
      _pos.copy(flightOut.current.pos);
      _look.copy(flightOut.current.look);
      moving = true;
    } else {
      targetPose(look.current, camera);
      if (snap.current !== s.snap || reduced) {
        snap.current = s.snap;
        _pos.copy(_tPos);
        _look.copy(_tLook);
      } else {
        const k = 1 - Math.exp(-dt * (s.location.kind === "room" ? 4.5 : 6));
        moving ||= _pos.distanceToSquared(_tPos) > 1e-5 || _look.distanceToSquared(_tLook) > 1e-5;
        _pos.lerp(_tPos, k);
        _look.lerp(_tLook, k);
      }
    }
    // Portrait screens get a wider lens, so a room still reads at a glance.
    const fov = camera.aspect < 0.8 ? 80 : 62;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(_pos);
    camera.lookAt(_look);
    anim.camera.pos = [_pos.x, _pos.y, _pos.z];
    anim.camera.look = [_look.x, _look.y, _look.z];

    // Keep the scene centred beside an open panel.
    const ix = s.inset.x,
      iy = s.inset.y;
    if (ix !== inset.current.x || iy !== inset.current.y) {
      const dx = ix - inset.current.x,
        dy = iy - inset.current.y;
      inset.current.x += Math.abs(dx) < 1 || reduced ? dx : dx * (1 - Math.exp(-dt * 6));
      inset.current.y += Math.abs(dy) < 1 || reduced ? dy : dy * (1 - Math.exp(-dt * 6));
      moving = true;
    }
    if (inset.current.x || inset.current.y) {
      const sx = rtl ? -inset.current.x : inset.current.x;
      camera.setViewOffset(
        size.width,
        size.height,
        sx / 2,
        inset.current.y / 2,
        size.width,
        size.height,
      );
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
    camera.updateMatrixWorld();

    // Nearest door (tunnel only) → HUD/announcements (coarse updates).
    let near: string | null = null;
    if (s.location.kind === "tunnel" && !s.travelling) {
      let best = 0.35;
      for (const d of [...DOORS, HALL_DOOR]) {
        const p = proximity(_pos.z, d);
        if (p > best) {
          best = p;
          near = d.club.slug;
        }
      }
    }
    if (near !== s.nearDoor) world.set({ nearDoor: near });

    project(camera, size.width, size.height, rtl);
    setAmbience(depthAt(_pos.z), s.location.kind === "room");

    if (moving) world.invalidate();
    recordFrame(dt);
  });
  return null;
}

const _p = new THREE.Vector3();
const _cam = new THREE.Vector3();
type Placed = {
  a: Anchor;
  x: number;
  y: number;
  opacity: number;
  edge: "" | "l" | "r";
  dist: number;
};
const placed: Placed[] = [];

const _corner = new THREE.Vector3();

/**
 * Lays a "screen" element (the goal video player) exactly over the match display's picture:
 * the bounding box of its four projected corners. Shown only while that display is open.
 * The picture hangs on a side wall, so it spans the world x axis and y, unless the anchor
 * gives its own angle (a screen in a round room): then it spans that direction.
 */
/** Height of the goal choice row below the TV picture on phones (world.css), with its gap. */
const CHOICE_ROW_PX = 32;

function placeScreen(a: Anchor, camera: THREE.Camera, w: number, h: number, rtl: boolean) {
  const s = world.get();
  const [sw, sh] = a.size ?? [0, 0];
  // The picture's horizontal axis in world space (a plane's +x after its Y rotation).
  const ax = a.angle === undefined ? 1 : Math.cos(a.angle);
  const az = a.angle === undefined ? 0 : -Math.sin(a.angle);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  _cam.set(...a.point).applyMatrix4(camera.matrixWorldInverse);
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    _corner
      .set(
        a.point[0] + (dx * sw * ax) / 2,
        a.point[1] + (dy * sh) / 2,
        a.point[2] + (dx * sw * az) / 2,
      )
      .project(camera);
    const x = (_corner.x * 0.5 + 0.5) * w;
    const y = (-_corner.y * 0.5 + 0.5) * h;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const atMatch = s.location.kind === "room" && s.station === "match" && !s.travelling;
  // The open match panel (a side panel, or a bottom sheet on phones held upright) must not cover
  // the picture: the camera centres the display in the free area, and the player shows there.
  const freeX0 = rtl ? s.inset.x : 0;
  const freeX1 = w - (rtl ? 0 : s.inset.x);
  const inView =
    _cam.z < -0.05 &&
    x0 >= freeX0 - 2 &&
    x1 <= freeX1 + 2 &&
    y0 >= -2 &&
    // Above a bottom sheet, the goal choice row (below the picture) must fit as well.
    y1 + (s.inset.y > 0 ? CHOICE_ROW_PX : 0) <= h - s.inset.y + 2;
  const shown = atMatch && inView;
  const width = Math.round(x1 - x0);
  const height = Math.round(y1 - y0);
  const tf = `translate3d(${Math.round(rtl ? x0 + width - w : x0)}px, ${Math.round(y0)}px, 0)`;
  if (shown) {
    if (a.el.style.transform !== tf) a.el.style.transform = tf;
    if (a.el.style.width !== `${width}px`) a.el.style.width = `${width}px`;
    if (a.el.style.height !== `${height}px`) a.el.style.height = `${height}px`;
  }
  if ((a.el.dataset.hidden === "1") === shown) {
    if (shown) delete a.el.dataset.hidden;
    else a.el.dataset.hidden = "1";
  }
  const o = shown ? "1" : "";
  if (a.el.style.opacity !== o) a.el.style.opacity = o;
}

/** Pins registered HTML hotspots to their 3D points. Writes styles only when they change. */
function project(camera: THREE.Camera, w: number, h: number, rtl: boolean) {
  const s = world.get();
  const inRoom = s.location.kind === "room";
  // Edge pins keep clear of the HUD, the room heading (overview only) and the footer.
  const mx = 96,
    myTop = inRoom && !s.station ? 300 : 120,
    myBottom = 80;
  // Right-hand pins stay clear of an open side panel.
  const rightX = w - mx - (rtl ? 0 : s.inset.x);
  const leftX = mx + (rtl ? s.inset.x : 0);
  placed.length = 0;
  for (const a of getAnchors()) {
    if (a.kind === "screen") {
      placeScreen(a, camera, w, h, rtl);
      continue;
    }
    // Gallery captions only matter within a few metres; skip the projection maths otherwise.
    if (a.kind === "exhibit" && Math.abs(a.point[2] - camera.position.z) > 8 && !s.exhibit) {
      placed.push({ a, x: 0, y: 0, opacity: 0, edge: "", dist: Infinity });
      continue;
    }
    _p.set(...a.point);
    const dist = _p.distanceTo(camera.position);
    _cam.copy(_p).applyMatrix4(camera.matrixWorldInverse);
    const behind = _cam.z > -0.05;
    _p.project(camera);
    let x = (_p.x * 0.5 + 0.5) * w;
    let y = (-_p.y * 0.5 + 0.5) * h;
    let opacity = 0;
    let edge: Placed["edge"] = "";
    if (!s.travelling) {
      if (a.kind === "door" && !inRoom && !behind)
        // The hall's door closes the tunnel's end, past where the walk stops: seen from further.
        opacity = Math.min(1, Math.max(0, ((a.key === "door:hall" ? 22 : 12) - dist) / 4));
      else if (
        a.kind === "exhibit" &&
        s.location.kind === "tunnel" &&
        !s.location.info &&
        !behind
      ) {
        // Captions are quieter than door labels: close range only, and only the open one while reading.
        opacity = s.exhibit
          ? a.key === `exhibit:${s.exhibit}`
            ? 1
            : 0
          : Math.min(1, Math.max(0, (5.5 - dist) / 1.5));
      } else if (a.kind === "label" && !inRoom && !behind)
        opacity = Math.min(1, Math.max(0, (16 - dist) / 6));
      else if (a.kind === "station" && inRoom && !(s.station && (s.inset.y > 0 || w < 900))) {
        // (On phones an open station's panel takes much of the screen; the others wait, so
        // their labels never pile up over the open display.)
        opacity = s.station ? 0.6 : 1;
        // Stations beside or behind the view stay reachable: pinned to the nearest screen edge.
        if (behind || x < leftX || x > rightX || y < myTop || y > h - myBottom - s.inset.y) {
          edge = (behind ? _cam.x < 0 : x < w / 2) ? "l" : "r";
          x = edge === "l" ? leftX : rightX;
          const bottom = h - myBottom - s.inset.y;
          y = behind ? bottom - 40 : Math.min(bottom, Math.max(myTop, y));
        }
      }
    }
    placed.push({ a, x, y, opacity, edge, dist });
  }
  // Gallery captions never overlap: the nearest wins, the others fade (still reachable by Tab).
  const kept: Placed[] = [];
  for (const c of placed
    .filter((q) => q.a.kind === "exhibit" && q.opacity > 0.02)
    .sort((q, r) => q.dist - r.dist)) {
    if (kept.some((k) => Math.abs(k.x - c.x) < 170 && Math.abs(k.y - c.y) < 44)) c.opacity = 0;
    else kept.push(c);
  }
  // Pins on the same edge never overlap.
  for (const side of ["l", "r"] as const) {
    const pins = placed.filter((p) => p.edge === side).sort((p, q) => p.y - q.y);
    for (let i = 1; i < pins.length; i++) pins[i].y = Math.max(pins[i].y, pins[i - 1].y + 56);
    const over = pins.length ? pins[pins.length - 1].y - (h - myBottom) : 0;
    if (over > 0) for (const p of pins) p.y = Math.max(myTop, p.y - over);
  }
  for (const { a, x, y, opacity, edge } of placed) {
    const hidden = opacity <= 0.02;
    if (!hidden) {
      // Captions hang below their point; every other label sits above it.
      const ty = a.kind === "exhibit" ? "0" : "-100%";
      const tf = `translate3d(${Math.round(rtl ? x - w : x)}px, ${Math.round(y)}px, 0) translate(${rtl ? "50%" : "-50%"}, ${ty})`;
      if (a.el.style.transform !== tf) a.el.style.transform = tf;
    }
    if ((a.el.dataset.hidden === "1") !== hidden) {
      if (hidden) a.el.dataset.hidden = "1";
      else delete a.el.dataset.hidden;
    }
    const o = hidden ? "" : opacity.toFixed(2);
    if (a.el.style.opacity !== o) a.el.style.opacity = o;
    if ((a.el.dataset.edge ?? "") !== edge) {
      if (edge) a.el.dataset.edge = edge;
      else delete a.el.dataset.edge;
    }
    if (a.kind === "door") {
      const isNear = a.key === `door:${s.nearDoor}`;
      if ((a.el.dataset.near === "1") !== isNear) {
        if (isNear) a.el.dataset.near = "1";
        else delete a.el.dataset.near;
      }
    }
  }
}

/**
 * Pixels rendered per CSS pixel at each quality step. Phones and tablets have 2-3 device pixels
 * per CSS pixel: below ~1.5 the scene looks blurred there, so touch screens get their own steps.
 */
const DPR: Record<"desktop" | "touch", Record<Tier, number>> = {
  desktop: { high: 1.5, medium: 1, low: 0.75 },
  touch: { high: 2, medium: 1.5, low: 1 },
};
const dprFor = (tier: Tier) => DPR[world.get().touch ? "touch" : "desktop"][tier];

/** Steps the pixel ratio down if p95 frame time stays above 33 ms (never steps up). */
function QualityGovernor() {
  const setDpr = useThree((s) => s.setDpr);
  const samples = useRef<number[]>([]);
  const strikes = useRef(0);
  useFrame((_, dt) => {
    if (dt > 0.25) return; // gap between demand frames, not a real frame cost
    // One-off costs (a room's first frame, the intro) are not a steady load.
    const s = world.get();
    if (s.travelling || s.intro) return;
    samples.current.push(dt * 1000);
    if (samples.current.length < 90) return;
    const sorted = [...samples.current].sort((a, b) => a - b);
    samples.current = [];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const tier = world.get().tier;
    // Two slow windows in a row before stepping down.
    strikes.current = p95 > 33 ? strikes.current + 1 : 0;
    if (strikes.current >= 2 && tier !== "low") {
      strikes.current = 0;
      const next: Tier = tier === "high" ? "medium" : "low";
      world.set({ tier: next });
      setDpr(Math.min(window.devicePixelRatio, dprFor(next)));
    }
  });
  return null;
}

function Bridge({ handlers }: { handlers: SceneHandlers }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const ready = useRef(false);
  useEffect(() => {
    world.setInvalidator(invalidate);
    recordRenderer(gl);
    const lost = (e: Event) => {
      e.preventDefault();
      handlers.onContextLost();
    };
    const restored = () => {
      invalidate();
      handlers.onContextRestored();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    gl.domElement.addEventListener("webglcontextrestored", restored);
    invalidate();
    return () => {
      world.setInvalidator(null);
      gl.domElement.removeEventListener("webglcontextlost", lost);
      gl.domElement.removeEventListener("webglcontextrestored", restored);
    };
  }, [invalidate, gl, handlers]);
  useFrame(() => {
    if (ready.current) return;
    ready.current = true;
    // After the first real frame has been drawn.
    requestAnimationFrame(() => handlers.onReady());
  });
  return null;
}

/** Contains a portal failure so the rest of the world keeps running. */
class PortalBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Mounts the arrival chamber while it is in use; unmounting disposes all its GPU resources. */
function PortalSlot({ handlers }: { handlers: SceneHandlers }) {
  const [on, setOn] = useState(() => portalActive(world.get().portal));
  useFrame(() => {
    const want = portalActive(world.get().portal);
    if (want !== on) setOn(want);
  });
  if (!on) return null;
  return (
    <PortalBoundary onError={handlers.onPortalFailed}>
      <Suspense fallback={null}>
        <Portal onReady={handlers.onPortalReady} />
      </Suspense>
    </PortalBoundary>
  );
}

/**
 * Rooms are built ahead of the visitor in small pieces (room-builds.ts) and shown only once
 * finished: the room being visited or entered, else the room behind the nearest door (within
 * 14 m). Building never blocks the walk; at most two rooms are kept.
 */
function RoomSlots({ labels, handlers }: { labels: SceneLabels; handlers: RoomHandlers }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const getThree = useThree((s) => s.get);
  const [shown, setShown] = useState<string | null>(null);
  const shownRef = useRef<string | null>(null);
  const wantKey = useRef("");
  const lastWant = useRef<string[]>([]);
  // The latest labels, read when a room starts building. (Reading them through a ref keeps a new
  // labels object on navigation from resetting the store and throwing away built rooms.)
  const labelsRef = useRef(labels);
  useEffect(() => {
    labelsRef.current = labels;
  }, [labels]);
  useEffect(() => {
    roomBuilds.setRenderer(gl);
    let live = true;
    import("./room")
      .then((m) => {
        if (!live) return;
        roomBuilds.setFactory((slug) => m.roomSteps(slug, labelsRef.current.rooms[slug]));
        roomBuilds.setPrecompile((_slug, assets) => {
          const { camera, scene } = getThree();
          return m.precompileRoom(gl, camera, scene, assets as import("./room").RoomAssets);
        });
        wantKey.current = ""; // re-evaluate now that rooms can be built
        invalidate();
      })
      .catch(() => {});
    // A room finishing needs a frame to be shown, even when nothing else moves.
    const off = roomBuilds.subscribe(() => invalidate());
    // Measurement/test hook (?perf=1 only): which rooms are held, and the longest build step.
    if (new URLSearchParams(window.location.search).get("perf") === "1") {
      roomBuilds.recording = true;
      (window as unknown as { __goatRooms: () => object }).__goatRooms = () => ({
        held: roomBuilds.held(),
        ready: roomBuilds.held().filter((s) => roomBuilds.isReady(s)),
        maxStepMs: +roomBuilds.maxStepMs.toFixed(1),
        slowSteps: roomBuilds.slowSteps,
        events: roomBuilds.events,
      });
    }
    return () => {
      live = false;
      off();
      roomBuilds.clear();
      roomBuilds.setRenderer(null);
      roomBuilds.setPrecompile(null);
    };
  }, [gl, invalidate, getThree]);
  useFrame(() => {
    const s = world.get();
    const z = anim.camera.pos[2];
    const inRoom = s.location.kind === "room" ? s.location.club : null;
    const want = roomsWanted(z, inRoom, lastWant.current);
    lastWant.current = want;
    const key = want.join();
    if (key !== wantKey.current && roomBuilds.hasFactory()) {
      wantKey.current = key;
      if (roomBuilds.recording)
        roomBuilds.note(
          `want [${key}] location=${s.location.kind}${inRoom ? ":" + inRoom : ""} z=${z.toFixed(1)}`,
        );
      roomBuilds.want(want);
    }
    const nearest = inRoom ? null : want[0];
    const target = inRoom ?? (nearest && Math.abs(z - ROOMS[nearest].door.z) < 14 ? nearest : null);
    const next = target && roomBuilds.isReady(target) ? target : null;
    if (next !== shownRef.current) {
      shownRef.current = next;
      setShown(next);
    }
  });
  return shown ? (
    <Suspense key={shown} fallback={null}>
      <Room slug={shown} labels={labels.rooms[shown]} handlers={handlers} />
    </Suspense>
  ) : null;
}

export default function WorldScene({
  labels,
  handlers,
  canClick,
}: {
  labels: SceneLabels;
  handlers: SceneHandlers;
  canClick: () => boolean;
}) {
  const tier = world.get().tier;
  const [doorHandlers] = useState<DoorHandlers>(() => ({
    onDoor: (slug) => handlers.onDoor(slug),
    canClick,
  }));
  const [roomHandlers] = useState<RoomHandlers>(() => ({
    onStation: (id: StationKind) => handlers.onStation(id),
    onTicket: (slug) => handlers.onTicket(slug),
    onExit: () => handlers.onExit(),
    canClick,
  }));
  const [galleryHandlers] = useState<GalleryHandlers>(() => ({
    onExhibit: (id) => handlers.onExhibit(id),
    canClick,
  }));
  return (
    <Canvas
      className="world-canvas"
      frameloop="demand"
      dpr={[
        0.75,
        Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, dprFor(tier)),
      ]}
      gl={{ antialias: tier !== "low", powerPreference: "high-performance", alpha: false }}
      camera={{ fov: 62, near: 0.1, far: 90, position: [0, CORRIDOR.eye, 0] }}
      onCreated={({ gl, scene }) => {
        // Checking each shader for errors makes the browser wait for it to compile (up to ~2 s
        // per room on integrated graphics). Kept in development, where errors need reporting.
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
        scene.background = new THREE.Color("#0b0c0d");
        scene.fog = new THREE.Fog("#120f0b", 5, 40);
      }}
      aria-hidden="true"
    >
      <Bridge handlers={handlers} />
      <Director />
      <QualityGovernor />
      <Tunnel labels={labels.doors} handlers={doorHandlers} />
      <Gallery labels={labels.gallery} handlers={galleryHandlers} />
      <RoomSlots labels={labels} handlers={roomHandlers} />
      <PortalSlot handlers={handlers} />
    </Canvas>
  );
}
