import { gsap } from "gsap";
import { CORRIDOR, DOORS, ROOMS, doorBySlug, doorwayPath, type Vec3 } from "./layout";
import { world } from "./store";

/**
 * Animated values read by the scene every frame. GSAP tweens these plain
 * objects; each update requests a frame (frameloop="demand").
 */
export const anim = {
  doors: Object.fromEntries(DOORS.map((d) => [d.club.slug, { hinge: 0, flood: 0 }])) as Record<
    string,
    { hinge: number; flood: number }
  >,
  /** Camera flight through a doorway. While active, the director follows it exactly. */
  flight: { active: false, t: 0, path: [] as Vec3[], look: [] as Vec3[] },
  /** The camera's current pose, written by the director every frame (flights start here). */
  camera: { pos: [0, CORRIDOR.eye, 0] as Vec3, look: [0, CORRIDOR.eye, -6] as Vec3 },
  intro: { lights: 1 },
};

let current: gsap.core.Timeline | null = null;
const tick = () => world.invalidate();

function doorCentre(slug: string): Vec3 {
  const d = doorBySlug(slug)!;
  return [d.side * (CORRIDOR.width / 2), 1.25, d.z];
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
      ? [
          [...anim.camera.look],
          c,
          c,
          [door.side * (CORRIDOR.width / 2 + 3), 1.5, door.z],
          room.idle.look,
        ]
      : [
          [...anim.camera.look],
          c,
          [door.side * (CORRIDOR.width / 2 + 3), 1.5, door.z],
          room.idle.look,
        ];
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

/** A tunnel door without a built room: it rattles slightly instead of opening. */
export function rattleDoor(slug: string) {
  const d = anim.doors[slug];
  if (!d || world.get().motion === "reduced") return;
  gsap
    .timeline({ onUpdate: tick })
    .to(d, { hinge: 0.03, duration: 0.08 })
    .to(d, { hinge: 0, duration: 0.25, ease: "elastic.out(1, 0.4)" });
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
