import { useSyncExternalStore } from "react";
import type * as THREE from "three";
import { ROOMS } from "./layout";

/**
 * Incremental room construction (performance, 2026-11-21). Building a room (geometry, baked
 * light, procedural textures, board text) used to run in one block on the main thread the
 * moment the camera neared its door, freezing the walk for 0.3–2 s. Now each room is built by a
 * generator that yields between small pieces of work, and a scheduler runs those pieces in a
 * few milliseconds per animation frame, so walking stays smooth.
 *
 * The store keeps at most MAX_ROOMS rooms (built or being built). A room that is shown in the
 * scene is never disposed until it has been removed from the scene.
 */

/** A unit of incremental work: yields between pieces, returns its result. */
export type Steps<T> = Generator<void, T, void>;

/** Runs a step generator to completion in one go (tests, and anything that must be synchronous). */
export function drain<T>(steps: Steps<T>): T {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}

/** What a finished room hands to the scene: its own disposal and the textures to upload early. */
export type RoomAssetsBase = { dispose: () => void; textures: THREE.Texture[] };

type Entry<A extends RoomAssetsBase> = {
  slug: string;
  state: "building" | "uploading" | "compiling" | "ready";
  steps: Steps<A> | null;
  assets: A | null;
  uploads: THREE.Texture[];
  /** Mounted views; disposal waits until the last one has unmounted. */
  views: number;
  released: boolean;
  /** Higher runs first. */
  priority: number;
};

/** Rooms kept in memory at once (built, building or shown). */
export const MAX_ROOMS = 2;
/** Main-thread time given to room construction per frame (ms). */
export const FRAME_BUDGET_MS = 6;
/**
 * The budget while the visitor is waiting for that room (the loading screen, or a door that was
 * entered before its room was ready): the camera is still, so a longer share costs nothing.
 */
export const URGENT_BUDGET_MS = 40;

export class RoomBuilds<A extends RoomAssetsBase> {
  private entries = new Map<string, Entry<A>>();
  private listeners = new Set<() => void>();
  private raf = 0;
  private renderer: { initTexture: (t: THREE.Texture) => void } | null = null;
  private precompile: ((slug: string, assets: A) => Promise<unknown>) | null = null;
  private factory: ((slug: string) => Steps<A>) | null = null;
  private urgent: string | null = null;
  /** The rooms last asked for (to fill a slot freed when a shown room finally leaves). */
  private desired: string[] = [];
  /** Longest single step so far (ms), for measurement. */
  maxStepMs = 0;
  /**
   * What happened to rooms, in order (created, released, ready, disposed), for measurement. Off
   * unless the page was opened with ?perf=1: normal visits record nothing (callers check
   * `recording` first, so not even the message text is built).
   */
  recording = false;
  events: string[] = [];
  note(what: string) {
    if (this.events.length > 300) this.events.shift();
    this.events.push(`${Math.round(this.now())} ${what}`);
  }
  /** Steps over 40 ms (room, phase, ms), for measurement. */
  slowSteps: { slug: string; phase: string; ms: number }[] = [];

  constructor(
    private now: () => number = () => performance.now(),
    private schedule: (fn: () => void) => number = (fn) => requestAnimationFrame(fn),
    private cancelSchedule: (id: number) => void = (id) => cancelAnimationFrame(id),
  ) {}

  /** The scene's renderer, so finished textures can be uploaded in their own small steps. */
  setRenderer(r: { initTexture: (t: THREE.Texture) => void } | null) {
    this.renderer = r;
  }

  /**
   * Compiles a finished room's shaders in the background (the GPU driver links them off the main
   * thread). The room counts as ready only once they are done, so its first frame never waits.
   */
  setPrecompile(f: ((slug: string, assets: A) => Promise<unknown>) | null) {
    this.precompile = f;
  }

  /** How to build a room (registered by the room module once it has loaded). */
  setFactory(f: (slug: string) => Steps<A>) {
    this.factory = f;
  }

  hasFactory() {
    return this.factory !== null;
  }

  /** The visitor is waiting for this room (or for none): its build gets the larger budget. */
  setUrgent(slug: string | null) {
    this.urgent = slug;
    this.kick();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  isReady(slug: string) {
    return this.entries.get(slug)?.state === "ready";
  }

  assets(slug: string): A | null {
    const e = this.entries.get(slug);
    return e && e.state === "ready" ? e.assets : null;
  }

  /** Slugs currently held (any state), for tests and measurement. */
  held() {
    return [...this.entries.keys()];
  }

  /**
   * The rooms wanted now, most important first (at most MAX_ROOMS are kept). Starts building
   * the ones not yet held and releases the rest. Calling it again with the same list is free.
   */
  want(slugs: string[]) {
    const keep = [...new Set(slugs)].slice(0, MAX_ROOMS);
    this.desired = keep;
    let changed = false;
    // Release first, so a freed slot can take a new room straight away.
    for (const e of [...this.entries.values()])
      if (!keep.includes(e.slug) && !e.released) {
        this.release(e);
        changed = true;
      }
    keep.forEach((slug, i) => {
      const e = this.entries.get(slug);
      const priority = keep.length - i;
      if (e) {
        e.priority = priority;
        if (e.released) {
          // Wanted again before its view unmounted: keep it.
          e.released = false;
          changed = true;
        }
        return;
      }
      // Never more than MAX_ROOMS held: a released room still on screen keeps its slot until it
      // leaves the scene (then `unmounted` fills the slot).
      if (!this.factory || this.entries.size >= MAX_ROOMS) return;
      if (this.recording) this.note(`create ${slug}`);
      this.entries.set(slug, {
        slug,
        state: "building",
        steps: this.factory(slug),
        assets: null,
        uploads: [],
        views: 0,
        released: false,
        priority,
      });
      changed = true;
    });
    if (changed) this.emit();
    this.kick();
  }

  /** A view of this room entered the scene (its resources must stay alive). */
  mounted(slug: string) {
    const e = this.entries.get(slug);
    if (e) e.views++;
  }

  /** A view left the scene: a released room is disposed once no view shows it. */
  unmounted(slug: string) {
    const e = this.entries.get(slug);
    if (!e) return;
    e.views = Math.max(0, e.views - 1);
    if (e.released && e.views === 0) {
      this.dispose(e);
      this.want(this.desired);
    }
  }

  /** Resolves when the room is ready (or immediately, if it already is). */
  whenReady(slug: string): Promise<void> {
    if (this.isReady(slug)) return Promise.resolve();
    return new Promise((resolve) => {
      const off = this.subscribe(() => {
        if (this.isReady(slug)) {
          off();
          resolve();
        }
      });
    });
  }

  private release(e: Entry<A>) {
    if (this.recording) this.note(`release ${e.slug} (views ${e.views})`);
    e.released = true;
    // Unfinished work is simply dropped: nothing reaches the GPU before the upload steps.
    if (e.steps) {
      e.steps.return(undefined as never);
      e.steps = null;
    }
    if (e.views === 0) this.dispose(e);
  }

  private dispose(e: Entry<A>) {
    if (this.recording) this.note(`dispose ${e.slug}`);
    e.assets?.dispose();
    e.assets = null;
    this.entries.delete(e.slug);
  }

  /** The most important room with work left (`noUploads`: skip rooms waiting to upload). */
  private next(noUploads = false): Entry<A> | undefined {
    let best: Entry<A> | undefined;
    for (const e of this.entries.values()) {
      if (e.released || e.state === "ready" || e.state === "compiling") continue;
      if (noUploads && e.state === "uploading") continue;
      const rank = (x: Entry<A>) => (x.slug === this.urgent ? 100 : 0) + x.priority;
      if (!best || rank(e) > rank(best)) best = e;
    }
    return best;
  }

  private kick() {
    if (!this.raf && this.next()) this.raf = this.schedule(this.run);
  }

  /** One frame's share of work: small steps until the budget is spent. */
  run = () => {
    this.raf = 0;
    const start = this.now();
    let finished = false;
    // At most one texture upload per frame, whatever the budget: handing a texture to WebGL
    // costs almost nothing here, but the GPU process then does the real upload before the next
    // frame, and ~25 in one frame held it up for 0.2-0.75 s. Building steps go on meanwhile.
    let uploaded = false;
    for (;;) {
      const e = this.next(uploaded);
      if (!e) break;
      const budget = e.slug === this.urgent ? URGENT_BUDGET_MS : FRAME_BUDGET_MS;
      if (this.now() - start >= budget) break;
      const t0 = this.now();
      const phase = e.state;
      if (e.state === "building" && e.steps) {
        const r = e.steps.next();
        if (r.done) {
          e.steps = null;
          e.assets = r.value;
          e.uploads = [...r.value.textures];
          e.state = "uploading";
        }
      } else if (e.state === "uploading") {
        // One texture per step: the upload happens now, not on the first frame it is seen.
        const t = e.uploads.shift();
        if (t && this.renderer) this.renderer.initTexture(t);
        uploaded = true;
        if (!e.uploads.length) {
          if (this.precompile && e.assets) {
            e.state = "compiling";
            if (this.recording) this.note(`compile ${e.slug}`);
            const done = () => {
              // Dropped meanwhile (released, or the store cleared): nothing to do.
              if (this.entries.get(e.slug) !== e || e.released) return;
              if (this.recording) this.note(`ready ${e.slug}`);
              e.state = "ready";
              this.emit();
            };
            this.precompile(e.slug, e.assets).then(done, done);
          } else {
            if (this.recording) this.note(`ready ${e.slug}`);
            e.state = "ready";
            finished = true;
          }
        }
      }
      const ms = this.now() - t0;
      this.maxStepMs = Math.max(this.maxStepMs, ms);
      if (ms > 40 && this.slowSteps.length < 30)
        this.slowSteps.push({ slug: e.slug, phase, ms: Math.round(ms) });
    }
    if (finished) this.emit();
    this.kick();
  };

  /** Drops everything (the scene is going away). */
  clear() {
    if (this.recording) this.note("clear");
    if (this.raf) this.cancelSchedule(this.raf);
    this.raf = 0;
    for (const e of [...this.entries.values()]) {
      e.steps?.return(undefined as never);
      e.assets?.dispose();
    }
    this.entries.clear();
    this.emit();
  }
}

/** The scene's one store of room builds (rooms are a lazy chunk: it registers the factory). */
export const roomBuilds = new RoomBuilds<RoomAssetsBase>();

/** How much closer (m) another door must be before it replaces the second room kept. */
export const SWAP_MARGIN_M = 3;

/**
 * The rooms to prepare, most important first: the room the visitor is in (if any), then the two
 * nearest doors. Two nearest, not "the next one in the direction of travel": it depends only on
 * where the camera is, so zig-zagging never makes rooms be dropped and rebuilt. Walking on, the
 * next door becomes one of the two nearest as the visitor passes the current one, well before
 * the midpoint between them.
 *
 * Doors are evenly spaced, so standing at a door its two neighbours are almost exactly as far
 * away: the second room changes only when another door is clearly closer (`previous` is the
 * last answer), so tiny camera movements never swap rooms back and forth.
 */
export function roomsWanted(z: number, inRoom: string | null, previous: string[] = []): string[] {
  const dist = (s: string) => Math.abs(z - ROOMS[s].door.z);
  const byDist = Object.keys(ROOMS).sort((x, y) => dist(x) - dist(y));
  const first = inRoom ?? byDist[0];
  let second = byDist.find((s) => s !== first)!;
  const kept = previous.find((s) => s !== first && s !== second);
  if (kept && ROOMS[kept] && previous.includes(kept) && dist(kept) <= dist(second) + SWAP_MARGIN_M)
    second = kept;
  return [first, second];
}

/** Whether a room is built (true when no room is asked for), as React state. */
export function useRoomReady(slug: string | null): boolean {
  return useSyncExternalStore(
    (fn) => roomBuilds.subscribe(fn),
    () => !slug || roomBuilds.isReady(slug),
    () => !slug,
  );
}
