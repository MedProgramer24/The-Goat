import { gsap } from "gsap";
import { CORRIDOR, DOORS, END_DOOR, ROOMS, doorBySlug, doorwayPath, type Vec3 } from "./layout";
import { world } from "./store";

/**
 * Animated values read by the scene every frame. GSAP tweens these plain
 * objects; each update requests a frame (frameloop="demand").
 */
export const anim = {
  doors: Object.fromEntries(
    [...DOORS, END_DOOR].map((d) => [d.club.slug, { hinge: 0, flood: 0 }]),
  ) as Record<string, { hinge: number; flood: number }>,
  /** Camera flight through a doorway. While active, the director follows it exactly. */
  flight: { active: false, t: 0, path: [] as Vec3[], look: [] as Vec3[] },
  /** The camera's current pose, written by the director every frame (flights start here). */
  camera: { pos: [0, CORRIDOR.eye, 0] as Vec3, look: [0, CORRIDOR.eye, -6] as Vec3 },
  intro: { lights: 1 },
  /** The arrival portal (see portal.tsx). All 0..1 except ringTurn (radians) and dolly (× distance). */
  portal: {
    /** Camera distance as a multiple of the fitted distance (arrival dolly 1.3 → 1). */
    dolly: 1,
    /** Light strips and chamber lights switching on, ring by ring. */
    lights: 0,
    /** Locking pins retracting, leaves pulling back. */
    unlock: 0,
    /** Door leaves sliding apart. */
    open: 0,
    /** Middle ring rotation. */
    ringTurn: 0,
    /** Light flooding through the doorway. */
    glow: 0,
    /** Fog pushed aside by the opening. */
    fogPush: 0,
  },
};

// GSAP's lag smoothing would slow every animation to a crawl when frames take
// longer than half a second (slow devices): keep all timelines on wall-clock time,
// so the portal opening always completes in its intended few seconds.
gsap.ticker.lagSmoothing(0);

let current: gsap.core.Timeline | null = null;
const tick = () => world.invalidate();

function doorCentre(slug: string): Vec3 {
  const d = doorBySlug(slug)!;
  return [d.side * (CORRIDOR.width / 2), 1.25, d.z];
}
/** A point inside the room, just past the door (where the camera turns to look). */
function pastDoor(door: NonNullable<ReturnType<typeof doorBySlug>>): Vec3 {
  return [door.side * (CORRIDOR.width / 2 + 3), 1.5, door.z];
}

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function start(path: Vec3[], look: Vec3[]) {
  anim.flight = { active: true, t: 0, path, look };
}

/**
 * Walk from wherever the camera is in the tunnel through a door into its room:
 * the door swings open, light floods, the camera passes the threshold and the
 * door closes behind. ~1.8 s near the door; a little longer from far away.
 */
export function flyIntoRoom(slug: string, onDone: () => void) {
  current?.kill();
  const door = doorBySlug(slug)!;
  const room = ROOMS[slug];
  const d = anim.doors[slug];
  const way = doorwayPath(door);
  const c = doorCentre(slug);
  const from = anim.camera.pos;
  const approach = dist(from, way[0]);
  // Far away: walk the rail first, then turn into the doorway.
  const path: Vec3[] = approach > 1 ? [[...from], ...way] : [[...from], ...way.slice(1)];
  const look: Vec3[] =
    approach > 1
      ? [[...anim.camera.look], c, c, pastDoor(door), room.idle.look]
      : [[...anim.camera.look], c, pastDoor(door), room.idle.look];
  start(path, look);
  world.set({ travelling: true, station: null, yaw: 0 });
  const done = () => {
    anim.flight.active = false;
    world.set({ travelling: false });
    onDone();
  };
  if (world.get().motion === "reduced") {
    anim.flight.t = 1;
    d.hinge = 0;
    d.flood = 0;
    tick();
    done();
    return;
  }
  const lead = Math.min(1.6, approach / 14);
  current = gsap
    .timeline({ onUpdate: tick, onComplete: done })
    .to(anim.flight, { t: 1, duration: 1.7 + lead, ease: "power2.inOut" }, 0)
    .to(d, { hinge: 1, duration: 0.55, ease: "power3.out" }, 0.1 + lead * 0.8)
    .to(d, { flood: 1, duration: 0.5, ease: "power1.in" }, 0.25 + lead * 0.8)
    .to(d, { flood: 0, duration: 0.5 }, 1.2 + lead)
    .to(d, { hinge: 0, duration: 0.6, ease: "power2.inOut" }, 1.3 + lead);
}

/** Walk back out of a room into the tunnel, ending on the rail facing down the corridor. */
export function flyOutOfRoom(slug: string, onDone: () => void) {
  current?.kill();
  const door = doorBySlug(slug)!;
  const d = anim.doors[slug];
  const way = [...doorwayPath(door)].reverse();
  way[0] = [...anim.camera.pos];
  const c = doorCentre(slug);
  const end = way[way.length - 1];
  const ahead: Vec3 = [0, CORRIDOR.eye - 0.05, end[2] - 6];
  start(way, [[...anim.camera.look], c, [-door.side * 1.2, 1.5, door.z - 2], ahead]);
  world.set({ travelling: true, station: null });
  const done = () => {
    anim.flight.active = false;
    world.set({ travelling: false });
    onDone();
  };
  if (world.get().motion === "reduced") {
    anim.flight.t = 1;
    tick();
    done();
    return;
  }
  current = gsap
    .timeline({ onUpdate: tick, onComplete: done })
    .to(d, { hinge: 1, duration: 0.5, ease: "power3.out" }, 0)
    .to(anim.flight, { t: 1, duration: 1.6, ease: "power2.inOut" }, 0.15)
    .to(d, { hinge: 0, duration: 0.6, ease: "power2.inOut" }, 1.25);
}

/**
 * The end door (owner request, 2026-11-25): its leaves swing open, light floods in, and the camera
 * walks through, from wherever it is on the rail to just past the threshold. Then onThrough runs
 * (the journey starts again from the entrance), and the door is left closed behind.
 */
export function throughEndDoor(onThrough: () => void) {
  current?.kill();
  const d = anim.doors.end;
  const from: Vec3 = [...anim.camera.pos];
  const z = END_DOOR.z;
  start(
    // Up to the open doorway; the entrance door of the arrival chamber comes next.
    [from, [0, CORRIDOR.eye, z + 2.4], [0, CORRIDOR.eye, z + 0.6]],
    [[...anim.camera.look], [0, 1.5, z], [0, 1.5, z - 4]],
  );
  world.set({ travelling: true, station: null, yaw: 0 });
  const done = () => {
    anim.flight.active = false;
    d.hinge = 0;
    d.flood = 0;
    world.set({ travelling: false });
    onThrough();
  };
  if (world.get().motion === "reduced") {
    done();
    return;
  }
  current = gsap
    .timeline({ onUpdate: tick, onComplete: done })
    .to(d, { hinge: 1, duration: 0.8, ease: "power3.out" }, 0)
    .to(anim.flight, { t: 1, duration: 1.3, ease: "power2.inOut" }, 0.25);
}

/** A tunnel door without a built room: it rattles slightly instead of opening. */
export function rattleDoor(slug: string) {
  const d = anim.doors[slug];
  if (!d || world.get().motion === "reduced") return;
  gsap
    .timeline({ onUpdate: tick })
    .to(d, { hinge: 0.03, duration: 0.08 })
    .to(d, { hinge: 0, duration: 0.25, ease: "elastic.out(1, 0.4)" });
}

// ---------- Arrival portal ----------

let portalTl: gsap.core.Timeline | null = null;

/** Phase 1 · Arrival: the camera approaches while the portal's lights come on ring by ring. */
export function playPortalArrival() {
  const p = anim.portal;
  portalTl?.kill();
  Object.assign(p, { dolly: 1.3, lights: 0, unlock: 0, open: 0, ringTurn: 0, glow: 0, fogPush: 0 });
  if (world.get().motion === "reduced") {
    Object.assign(p, { dolly: 1, lights: 1 });
    tick();
    return;
  }
  portalTl = gsap
    .timeline({ onUpdate: tick })
    .to(p, { dolly: 1, duration: 4.2, ease: "power2.out" }, 0)
    .to(p, { lights: 1, duration: 2.8, ease: "power1.inOut" }, 0.5);
}

/**
 * Phase 3 · Opening and Phase 4 · Transition: pins retract, the middle ring turns,
 * the leaves slide apart, light floods through, then the camera flies through the
 * doorway onto the tunnel's starting pose (progress 0). onThrough runs on arrival.
 */
export function openPortal(onThrough: () => void, onDoorsOpen?: () => void) {
  const p = anim.portal;
  portalTl?.kill();
  if (world.get().motion === "reduced") {
    Object.assign(p, { dolly: 1, lights: 1, unlock: 1, open: 1, glow: 1, fogPush: 1 });
    tick();
    onDoorsOpen?.();
    onThrough();
    return;
  }
  portalTl = gsap
    .timeline({ onUpdate: tick })
    .to(p, { lights: 1, dolly: 1, duration: 0.4 }, 0)
    .to(p, { unlock: 1, duration: 0.5, ease: "power2.in" }, 0)
    .to(p, { glow: 0.35, duration: 0.5, ease: "power1.in" }, 0.1)
    .to(p, { ringTurn: 0.55, duration: 1.4, ease: "power2.inOut" }, 0.35)
    .to(p, { open: 1, duration: 1.7, ease: "power3.inOut" }, 0.65)
    .to(p, { glow: 1, duration: 1.2, ease: "power2.out" }, 0.9)
    .to(p, { fogPush: 1, duration: 2.2, ease: "power2.out" }, 0.7)
    .call(() => onDoorsOpen?.(), [], 1.0)
    .call(() => flyThroughPortal(onThrough), [], 1.7);
}

/** Camera flight from the chamber through the doorway, ending exactly on the tunnel rail start. */
function flyThroughPortal(onDone: () => void) {
  current?.kill();
  const from = anim.camera.pos;
  const eye = CORRIDOR.eye;
  const z0 = CORRIDOR.zStart;
  anim.flight = {
    active: true,
    t: 0,
    path: [[...from], [0, eye, z0 + 2.2], [0, eye, z0 - 0.6], [0, eye, CORRIDOR.railStart]],
    look: [
      [...anim.camera.look],
      [0, eye + 0.05, z0 - 3],
      [0, eye - 0.03, -5],
      [0, eye - 0.05, -6],
    ],
  };
  world.set({ travelling: true });
  current = gsap
    .timeline({
      onUpdate: tick,
      onComplete: () => {
        anim.flight.active = false;
        world.set({ travelling: false });
        onDone();
      },
    })
    .to(anim.flight, { t: 1, duration: 2.6, ease: "power2.inOut" });
}

/** First-visit intro: ceiling lights switch on from near to far (≤ 2.4 s). Skippable. */
let introTl: gsap.core.Timeline | null = null;
export function playIntro(onDone: () => void) {
  anim.intro.lights = 0;
  introTl?.kill();
  introTl = gsap
    .timeline({ onUpdate: tick, onComplete: onDone })
    .to(anim.intro, { lights: 1, duration: 2.4, ease: "power1.inOut" });
}

export function skipIntro() {
  if (anim.intro.lights < 1) introTl?.progress(1);
}
