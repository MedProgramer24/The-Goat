import { describe, expect, it } from "vitest";
import {
  FRAME_BUDGET_MS,
  MAX_ROOMS,
  RoomBuilds,
  URGENT_BUDGET_MS,
  drain,
  roomsWanted,
  type RoomAssetsBase,
  type Steps,
} from "@/components/world/room-builds";
import { ROOMS } from "@/components/world/layout";
import type * as THREE from "three";

/** A fake world: a clock that only the work advances, and frames run by hand. */
function setup(pieces = 20, pieceMs = 2) {
  let clock = 0;
  const frames: (() => void)[] = [];
  const disposed: string[] = [];
  const started: string[] = [];
  const uploaded: string[] = [];
  const store = new RoomBuilds<RoomAssetsBase & { slug: string }>(
    () => clock,
    (fn) => frames.push(fn),
    () => {},
  );
  store.setRenderer({ initTexture: (t) => void uploaded.push(String(t.name)) });
  store.setFactory(function* (slug): Steps<RoomAssetsBase & { slug: string }> {
    started.push(slug);
    for (let i = 0; i < pieces; i++) {
      clock += pieceMs;
      yield;
    }
    return {
      slug,
      textures: [{ name: `${slug}-a` }, { name: `${slug}-b` }] as unknown as THREE.Texture[],
      dispose: () => void disposed.push(slug),
    };
  });
  const frame = () => {
    const fn = frames.shift();
    if (fn) fn();
    return !!fn;
  };
  const runAll = (max = 10000) => {
    let n = 0;
    while (frame() && n++ < max);
    return n;
  };
  return { store, frame, runAll, disposed, started, uploaded, tick: (ms: number) => (clock += ms) };
}

describe("incremental room builds", () => {
  it("builds in small pieces within the frame budget, then uploads textures one per step", () => {
    const { store, frame, runAll, uploaded } = setup(20, 2);
    store.want(["juventus"]);
    frame();
    // One frame does about FRAME_BUDGET_MS of work, not the whole room.
    expect(store.isReady("juventus")).toBe(false);
    expect(store.maxStepMs).toBeLessThanOrEqual(2);
    const frames = runAll() + 1;
    expect(store.isReady("juventus")).toBe(true);
    expect(frames).toBeGreaterThanOrEqual(Math.ceil((20 * 2) / FRAME_BUDGET_MS));
    expect(uploaded).toEqual(["juventus-a", "juventus-b"]);
  });

  it("is ready only once its shaders have compiled; a room dropped meanwhile never becomes ready", async () => {
    const { store, runAll, disposed } = setup(4, 1);
    const pending = new Map<string, () => void>();
    store.setPrecompile((slug) => new Promise<void>((res) => pending.set(slug, res)));
    store.want(["juventus", "real-madrid"]);
    runAll();
    expect(store.isReady("juventus")).toBe(false);
    expect([...pending.keys()].sort()).toEqual(["juventus", "real-madrid"]);
    pending.get("juventus")!();
    await Promise.resolve();
    await Promise.resolve();
    expect(store.isReady("juventus")).toBe(true);
    // Released while compiling: disposed, and the late compile result changes nothing.
    store.want(["juventus", "al-nassr"]);
    expect(disposed).toContain("real-madrid");
    pending.get("real-madrid")!();
    await Promise.resolve();
    await Promise.resolve();
    expect(store.isReady("real-madrid")).toBe(false);
    expect(store.held()).not.toContain("real-madrid");
  });

  it("uploads at most one texture per frame, while other rooms keep building", () => {
    const { store, frame, uploaded, started } = setup(30, 1);
    store.want(["juventus", "real-madrid"]);
    const perFrame: number[] = [];
    for (let i = 0; i < 400; i++) {
      const before = uploaded.length;
      if (!frame()) break;
      perFrame.push(uploaded.length - before);
    }
    expect(Math.max(...perFrame)).toBe(1);
    expect(uploaded.sort()).toEqual(["juventus-a", "juventus-b", "real-madrid-a", "real-madrid-b"]);
    expect(started.sort()).toEqual(["juventus", "real-madrid"]);
    expect(store.isReady("juventus") && store.isReady("real-madrid")).toBe(true);
  });

  it("keeps at most two rooms, disposing the one no longer wanted", () => {
    const { store, runAll, disposed } = setup(4, 1);
    store.want(["sporting-cp", "manchester-united"]);
    runAll();
    store.want(["manchester-united", "real-madrid", "juventus"]);
    runAll();
    expect(MAX_ROOMS).toBe(2);
    expect(store.held().sort()).toEqual(["manchester-united", "real-madrid"]);
    expect(disposed).toEqual(["sporting-cp"]);
  });

  it("never disposes a room that is still shown; disposes it once its view has gone", () => {
    const { store, runAll, disposed } = setup(4, 1);
    store.want(["sporting-cp"]);
    runAll();
    store.mounted("sporting-cp");
    store.want(["juventus", "al-nassr"]);
    expect(disposed).toEqual([]);
    store.unmounted("sporting-cp");
    expect(disposed).toEqual(["sporting-cp"]);
  });

  it("holds at most two rooms even while a dropped room is still on screen", () => {
    const { store, runAll, disposed } = setup(4, 1);
    store.want(["sporting-cp", "manchester-united"]);
    runAll();
    store.mounted("sporting-cp");
    // Two new rooms wanted: United goes at once; Sporting stays (still shown) and keeps a slot.
    store.want(["real-madrid", "juventus"]);
    expect(store.held().length).toBeLessThanOrEqual(2);
    expect(store.held().sort()).toEqual(["real-madrid", "sporting-cp"]);
    // Once Sporting has left the scene, its slot goes to the next wanted room.
    store.unmounted("sporting-cp");
    expect(store.held().sort()).toEqual(["juventus", "real-madrid"]);
    expect(disposed.sort()).toEqual(["manchester-united", "sporting-cp"]);
    runAll();
    expect(store.isReady("juventus")).toBe(true);
  });

  it("survives rapid direction changes: no duplicate builds, nothing half-built is kept", () => {
    const { store, frame, runAll, started, disposed } = setup(30, 2);
    for (let i = 0; i < 20; i++) {
      store.want(i % 2 ? ["real-madrid", "juventus"] : ["juventus", "real-madrid"]);
      frame();
    }
    // Same two rooms, only their order changed: each built once.
    expect(started.filter((s) => s === "juventus")).toHaveLength(1);
    expect(started.filter((s) => s === "real-madrid")).toHaveLength(1);
    // A room dropped mid-build is simply abandoned (nothing to dispose yet) ...
    store.want(["al-nassr", "portugal"]);
    expect(store.held().sort()).toEqual(["al-nassr", "portugal"]);
    // ... and wanted again later, it is built afresh and completes.
    store.want(["juventus", "al-nassr"]);
    runAll();
    expect(store.isReady("juventus")).toBe(true);
    expect(started.filter((s) => s === "juventus")).toHaveLength(2);
    expect(disposed).not.toContain("juventus");
  });

  it("builds the room the visitor waits for first, with the larger budget", async () => {
    const { store, frame, runAll } = setup(40, 2);
    store.want(["sporting-cp", "portugal"]);
    store.setUrgent("portugal");
    const ready = store.whenReady("portugal");
    frame();
    // The urgent room gets URGENT_BUDGET_MS of work in one frame.
    frame();
    expect(store.isReady("sporting-cp")).toBe(false);
    runAll();
    await ready;
    expect(store.isReady("portugal")).toBe(true);
    expect(URGENT_BUDGET_MS).toBeGreaterThan(FRAME_BUDGET_MS);
  });

  it("drain runs a step generator to the end", () => {
    function* g(): Steps<number> {
      yield;
      yield;
      return 7;
    }
    expect(drain(g())).toBe(7);
  });
});

describe("which rooms to prepare", () => {
  const z = (slug: string) => ROOMS[slug].door.z;
  it("prepares the two nearest doors: the next room before the midpoint", () => {
    // Just past the Sporting door, walking on: United is prepared long before the midpoint.
    expect(roomsWanted(z("sporting-cp") - 1, null)).toEqual(["sporting-cp", "manchester-united"]);
    const mid = (z("manchester-united") + z("real-madrid")) / 2;
    // Before the United/Real Madrid midpoint, Real Madrid is already wanted.
    expect(roomsWanted(z("manchester-united") - 1, null)).toContain("real-madrid");
    expect(z("manchester-united") - 1).toBeGreaterThan(mid);
  });

  it("keeps the same pair while zig-zagging around a midpoint", () => {
    const mid = (z("real-madrid") + z("juventus")) / 2;
    const sets = [-2, -0.5, 0.5, 2, -1, 1].map((d) =>
      [...roomsWanted(mid + d, null)].sort().join(),
    );
    expect(new Set(sets).size).toBe(1);
  });

  it("standing at a door, tiny movements never swap the second room back and forth", () => {
    const at = z("juventus");
    let want = roomsWanted(at, null);
    const second = want[1];
    for (const d of [0.2, -0.2, 0.4, -0.4, 0.1, -0.1, 0.3, -0.3]) {
      want = roomsWanted(at + d, null, want);
      expect(want).toEqual(["juventus", second]);
    }
    // Walking on clearly towards the other neighbour does swap it.
    const other = second === "real-madrid" ? "al-nassr" : "real-madrid";
    want = roomsWanted((at + z(other)) / 2 + (z(other) - at) * 0.3, null, want);
    expect(want).toContain(other);
  });

  it("always keeps the room the visitor is in", () => {
    expect(roomsWanted(z("portugal"), "portugal")[0]).toBe("portugal");
    expect(roomsWanted(0, "portugal")).toEqual(["portugal", "sporting-cp"]);
  });
});
