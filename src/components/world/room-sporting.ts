import * as THREE from "three";
import { lightRig, type RigLight } from "./bake";
import {
  CORRIDOR,
  DOOR_H,
  DOOR_W,
  ROOMS,
  SPORTING_BAYS,
  roomPoint,
  type StationKind,
} from "./layout";
import { MATCH_SCREEN } from "./anchors";
import {
  box,
  faceLocal,
  FACE_OF,
  lazyTexture,
  RoomKit,
  shirtGeometry,
  uvMetres,
  wallStrip,
} from "./room-kit";
import {
  azulejoTexture,
  canvasBagTexture,
  glassBlockTexture,
  hoopedShirtTexture,
  lockerDoorTexture,
  plasterTexture,
  slatTexture,
  terrazzoTexture,
  tileTexture,
} from "./textures";

/**
 * Sporting CP, "the Academy Room" (docs/m2/08 §4): white glazed tile and terrazzo, an
 * azulejo-style band, green-painted timber lockers, slatted benches, a glass-block
 * clerestory and fluorescent tubes. One open locker on the back wall holds a hooped
 * shirt with a blank back. No crest, sponsor, maker mark or number anywhere.
 */

/** Wall bands (metres): glazed tile, a tiled skirting at its foot, the azulejo band, plaster. */
const SKIRT = 0.12;
const TILE_TOP = 2.05;
const BAND_TOP = 2.3;
/** Locker run geometry. */
const LOCKER_D = 0.5;
const LOCKER_TOP = 2.0;
const PLINTH = 0.1;
/** Display bays in the side locker runs (centre ± half width, along u). */
const BAY_HALF = { near: 0.95, far: 1.05 };
/** Back-wall lockers: the open, featured locker is the wide one nearest the board on +v. */
const BACK_LOCKERS: [number, number][] = [
  [1.4, 2.1],
  [2.1, 2.55],
  [2.55, 3.0],
];

export function* sportingRoomSteps() {
  const spec = ROOMS["sporting-cp"];
  const { door, dims } = spec;
  const { depth: D, halfWidth: HW, height: H } = dims;
  const kit = new RoomKit(door, dims);
  const L = (mat: string, g: THREE.BufferGeometry) => kit.local(mat, g);

  yield;
  // ---------- Shell ----------
  const floor = new THREE.PlaneGeometry(D, 2 * HW, 15, 12)
    .rotateX(-Math.PI / 2)
    .translate(D / 2, 0, 0);
  L("terrazzo", uvMetres(floor, ["x", "z"], 1.2));
  const ceiling = new THREE.PlaneGeometry(D, 2 * HW, 15, 12)
    .rotateX(Math.PI / 2)
    .translate(D / 2, H, 0);
  L("ceilingPlaster", uvMetres(ceiling, ["x", "z"], 1.5));

  /** One wall run from a0 to a1 with every band. `from` lets a strip start above a door. */
  const bands = (face: "back" | "door" | "vPlus" | "vMinus", a0: number, a1: number, from = 0) => {
    if (from < SKIRT) L("skirt", wallStrip(dims, face, a0, a1, 0, SKIRT, 0.6, 0.6));
    if (from < TILE_TOP)
      L("tile", wallStrip(dims, face, a0, a1, Math.max(SKIRT, from), TILE_TOP, 0.6));
    L("azulejo", wallStrip(dims, face, a0, a1, Math.max(TILE_TOP, from), BAND_TOP, 0.5, 0.25));
    L("plaster", wallStrip(dims, face, a0, a1, BAND_TOP, H, 1.5));
  };
  bands("back", -HW, HW);
  bands("vPlus", 0, D);
  bands("vMinus", 0, D);
  const jamb = DOOR_W / 2 + 0.06;
  bands("door", -HW, -jamb);
  bands("door", jamb, HW);
  bands("door", -jamb, jamb, DOOR_H + 0.06);

  // Door architrave on the room side, painted green.
  L("paint", box(0.06, DOOR_H / 2 + 0.03, -jamb + 0.03, 0.06, DOOR_H + 0.06, 0.06));
  L("paint", box(0.06, DOOR_H / 2 + 0.03, jamb - 0.03, 0.06, DOOR_H + 0.06, 0.06));
  L("paint", box(0.06, DOOR_H + 0.09, 0, 0.06, 0.06, 2 * jamb));

  yield;
  // ---------- Shower arch (an alcove: tiled reveal, dark beyond; not enterable) ----------
  const arch = { v: -2.0, w: 0.9, h: 2.0 };
  L(
    "dark",
    faceLocal(new THREE.PlaneGeometry(arch.w, arch.h), "door").translate(0.04, arch.h / 2, arch.v),
  );
  const reveal = (g: THREE.BufferGeometry) => L("tileDim", uvMetres(g, ["z", "y"], 0.6));
  // Kept clear of the wall's plane, which the tunnel shares: flush, they showed through it as
  // a second door beside the Sporting door (owner report, 2026-11-25).
  reveal(box(0.12, arch.h / 2, arch.v - arch.w / 2 - 0.04, 0.16, arch.h, 0.08));
  reveal(box(0.12, arch.h / 2, arch.v + arch.w / 2 + 0.04, 0.16, arch.h, 0.08));
  reveal(box(0.12, arch.h + 0.04, arch.v, 0.16, 0.08, arch.w + 0.16));
  // Drain channel from the arch into the room.
  L("steel", box(0.7, 0.003, arch.v, 1.3, 0.004, 0.12));

  yield;
  // ---------- Clerestory: a strip of glass blocks high on the back wall ----------
  const glass = wallStrip(dims, "back", -2.7, 2.7, 2.45, 2.85, 0.38, 0.38, 0.006);
  L("glass", glass);
  L("steel", box(D - 0.04, 2.43, 0, 0.08, 0.04, 5.5));

  yield;
  // ---------- Fluorescent fittings and an exposed pipe ----------
  for (const v of [-1.3, 1.3])
    for (const u of [1.9, 3.9, 5.9]) {
      L("steel", box(u, H - 0.035, v, 1.3, 0.05, 0.2));
      L("tube", new THREE.PlaneGeometry(1.2, 0.12).rotateX(Math.PI / 2).translate(u, H - 0.062, v));
    }
  L(
    "pipe",
    new THREE.CylinderGeometry(0.05, 0.05, D, 10)
      .rotateZ(Math.PI / 2)
      .translate(D / 2, H - 0.16, -HW + 0.14),
  );
  for (const u of [0.8, 3.0, 5.2, 7.2]) L("steel", box(u, H - 0.08, -HW + 0.14, 0.04, 0.16, 0.12));

  yield;
  // ---------- Lockers ----------
  /** A closed locker against a side wall (s = +1 for vPlus) centred at u, width w. */
  const sideLocker = (s: 1 | -1, u: number, w: number, bag: boolean) => {
    const v = s * (HW - LOCKER_D / 2);
    L(
      "locker",
      box(u, PLINTH + (LOCKER_TOP - PLINTH) / 2, v, w - 0.012, LOCKER_TOP - PLINTH, LOCKER_D),
    );
    L("plinth", box(u, PLINTH / 2, v - s * 0.02, w, PLINTH, LOCKER_D - 0.04));
    const front = faceLocal(
      new THREE.PlaneGeometry(w - 0.04, LOCKER_TOP - PLINTH - 0.04),
      s > 0 ? "vPlus" : "vMinus",
    );
    L("lockerDoor", front.translate(u, (LOCKER_TOP + PLINTH) / 2, s * (HW - LOCKER_D - 0.002)));
    if (bag) L("bag", box(u, LOCKER_TOP + 0.11, v + s * 0.02, w * 0.78, 0.22, 0.36));
  };
  const run = (s: 1 | -1, u0: number, u1: number, seed: number) => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.5));
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) sideLocker(s, u0 + w * (i + 0.5), w, (i + seed) % 3 === 0);
  };
  const near = [SPORTING_BAYS.near - BAY_HALF.near, SPORTING_BAYS.near + BAY_HALF.near];
  const far = [SPORTING_BAYS.far - BAY_HALF.far, SPORTING_BAYS.far + BAY_HALF.far];
  const lastU = D - LOCKER_D;
  for (const s of [1, -1] as const) {
    run(s, 0.85, near[0], s > 0 ? 0 : 1);
    if (far[0] - near[1] >= 0.4) run(s, near[1], far[0], 2);
    if (lastU - far[1] >= 0.4) run(s, far[1], lastU, s > 0 ? 1 : 0);
  }

  // Back wall: closed lockers on -v, the featured open locker and two closed ones on +v.
  for (const [k, [a, b]] of BACK_LOCKERS.entries())
    for (const s of [1, -1] as const) {
      const featured = s > 0 && k === 0;
      const v = s * ((a + b) / 2),
        w = b - a;
      L("plinth", box(D - LOCKER_D / 2 + 0.02, PLINTH / 2, v, LOCKER_D - 0.04, PLINTH, w));
      if (featured) continue;
      L(
        "locker",
        box(
          D - LOCKER_D / 2,
          PLINTH + (LOCKER_TOP - PLINTH) / 2,
          v,
          LOCKER_D,
          LOCKER_TOP - PLINTH,
          w - 0.012,
        ),
      );
      const front = faceLocal(
        new THREE.PlaneGeometry(w - 0.04, LOCKER_TOP - PLINTH - 0.04),
        "back",
      );
      L("lockerDoor", front.translate(D - LOCKER_D - 0.002, (LOCKER_TOP + PLINTH) / 2, v));
      if (k === 2) L("bag", box(D - LOCKER_D / 2, LOCKER_TOP + 0.11, v, 0.36, 0.22, w * 0.78));
    }

  // The featured locker: open carcass, door swung out, a hooped shirt on a hanger, boots.
  {
    const [a, b] = BACK_LOCKERS[0];
    const v = (a + b) / 2,
      w = b - a;
    const u0 = D - LOCKER_D;
    const yMid = PLINTH + (LOCKER_TOP - PLINTH) / 2;
    const tall = LOCKER_TOP - PLINTH;
    L("lockerInside", box(D - 0.015, yMid, v, 0.03, tall, w));
    L("locker", box(D - LOCKER_D / 2, yMid, a + 0.01, LOCKER_D, tall, 0.02));
    L("locker", box(D - LOCKER_D / 2, yMid, b - 0.01, LOCKER_D, tall, 0.02));
    L("locker", box(D - LOCKER_D / 2, LOCKER_TOP - 0.01, v, LOCKER_D, 0.02, w));
    L("lockerInside", box(D - LOCKER_D / 2, PLINTH + 0.01, v, LOCKER_D, 0.02, w));
    L("lockerInside", box(D - LOCKER_D / 2 + 0.02, 1.8, v, LOCKER_D - 0.06, 0.02, w - 0.04));
    L("bag", box(D - 0.26, 1.9, v, 0.3, 0.18, w * 0.7));
    // Hanging rail, hanger and the shirt facing the room.
    L(
      "brass",
      new THREE.CylinderGeometry(0.01, 0.01, w - 0.04, 6)
        .rotateX(Math.PI / 2)
        .translate(D - 0.25, 1.74, v),
    );
    L("hanger", box(D - 0.25, 1.68, v, 0.02, 0.02, 0.4));
    const shirt = faceLocal(shirtGeometry(1.05), "back").translate(D - 0.26, 1.67, v);
    L("shirt", shirt);
    for (const dv of [-0.08, 0.08]) L("boot", box(D - 0.2, PLINTH + 0.07, v + dv, 0.28, 0.1, 0.1));
    // The door, hinged on its +v edge and swung ~100° out into the room.
    const hinge = new THREE.Matrix4()
      .makeTranslation(u0, 0, b)
      .multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2 + (100 * Math.PI) / 180));
    const leaf = box(-(w - 0.02) / 2, yMid, -0.012, w - 0.02, tall - 0.02, 0.024).applyMatrix4(
      hinge,
    );
    L("locker", leaf);
    const face = new THREE.PlaneGeometry(w - 0.06, tall - 0.06)
      .translate(-(w - 0.02) / 2, yMid, 0.001)
      .applyMatrix4(hinge);
    L("lockerDoor", face);
  }

  yield;
  // ---------- Benches, kit and shirts ----------
  for (const s of [1, -1] as const) {
    const v = s * (HW - LOCKER_D - 0.25);
    const u0 = 0.95,
      u1 = lastU - 0.05;
    L("slat", box((u0 + u1) / 2, 0.44, v, u1 - u0, 0.04, 0.4));
    for (let u = u0 + 0.15; u < u1; u += 1.45) {
      L("steel", box(u, 0.21, v, 0.04, 0.42, 0.34));
      L("steel", box(u, 0.06, v, 0.05, 0.03, 0.38));
    }
    L("steel", box((u0 + u1) / 2, 0.12, v, u1 - u0, 0.03, 0.03));
    // Boots under the bench, a folded shirt and a towel on it.
    for (const u of [1.6, 4.9]) {
      const bu = u + (s > 0 ? 0 : 0.6);
      L("boot", box(bu, 0.05, v + s * 0.05, 0.28, 0.1, 0.1));
      L("boot", box(bu + 0.05, 0.05, v - s * 0.08, 0.28, 0.1, 0.1));
    }
    L("shirtFolded", box(s > 0 ? 2.0 : 6.1, 0.49, v, 0.3, 0.05, 0.26));
    L("towel", box(s > 0 ? 6.3 : 1.3, 0.465, v, 0.42, 0.012, 0.42));
    L("towel", box(s > 0 ? 6.3 : 1.3, 0.3, v + s * 0.21, 0.42, 0.33, 0.012));
  }
  // Two shirts hung on locker doors near the entrance, facing into the room.
  for (const s of [1, -1] as const) {
    const u = s > 0 ? 1.55 : 1.1;
    const vFace = s * (HW - LOCKER_D - 0.035);
    L("brass", box(u, 1.9, s * (HW - LOCKER_D - 0.012), 0.03, 0.05, 0.03));
    L(
      "shirt",
      faceLocal(shirtGeometry(0.95), s > 0 ? "vPlus" : "vMinus").translate(u, 1.88, vFace),
    );
  }

  yield;
  // ---------- Props by the door: a kit hamper with balls, a stack of cones ----------
  L("wicker", box(0.45, 0.24, HW - 0.42, 0.55, 0.48, 0.42));
  for (const [du, dv] of [
    [-0.12, -0.05],
    [0.13, 0.06],
  ])
    L("ball", new THREE.SphereGeometry(0.11, 12, 8).translate(0.45 + du, 0.56, HW - 0.42 + dv));
  for (let i = 0; i < 3; i++)
    L(
      "cone",
      new THREE.ConeGeometry(0.11, 0.2, 12, 1, true).translate(0.4, 0.1 + i * 0.045, HW - 1.05),
    );

  yield;
  // ---------- Station furniture (frames, cases, the CRT and its bracket) ----------
  const st = (id: StationKind) => spec.stations.find((x) => x.id === id)!;
  const at = (id: StationKind, mat: string, g: THREE.BufferGeometry) =>
    kit.atStation(mat, g, st(id).anchor, FACE_OF[id]!);
  // Chapter board: a frame of green glazed tile around the board.
  {
    const [w, h, t] = [2.2 + 0.28, 1.24 + 0.28, 0.14];
    for (const [x, y, sw, sh] of [
      [0, h / 2 - t / 2, w, t],
      [0, -h / 2 + t / 2, w, t],
      [-w / 2 + t / 2, 0, t, h - 2 * t],
      [w / 2 - t / 2, 0, t, h - 2 * t],
    ])
      at("chapter", "frameTile", uvMetres(box(x, y, -0.03, sw, sh, 0.05), ["x", "y"], 0.15));
  }
  at("seasons", "timber", box(0, 0, -0.04, 1.72, 1.02, 0.05));
  at("seasons", "timber", box(0, -0.5, 0.03, 1.5, 0.03, 0.08));
  at("stats", "timberDark", box(0, 0, -0.07, 1.68, 1.02, 0.12));
  at("matches", "timberDark", box(0, 0, -0.03, 1.78, 1.08, 0.04));
  // CRT: body, front bezel, shelf, arms back to the wall and a wall plate.
  {
    // Distance from the screen face back to the +v wall.
    const depth = HW - (st("match").anchor[2] - door.z);
    const [pw, ph] = MATCH_SCREEN;
    const bw = pw + 0.22,
      bh = ph + 0.2;
    at("match", "crt", box(0, -0.02, -0.33, bw, bh, 0.62));
    at("match", "crtBezel", box(0, -0.02, -0.012, bw, bh, 0.02));
    at("match", "steel", box(0, -bh / 2 - 0.04, -0.36, bw - 0.12, 0.04, 0.68));
    for (const x of [-bw * 0.35, bw * 0.35])
      at("match", "steel", box(x, -bh / 2 - 0.08, -depth / 2, 0.05, 0.05, depth));
    at("match", "steel", box(0, -bh / 2 - 0.14, -depth + 0.01, bw * 0.8, 0.3, 0.02));
  }
  at("exit", "paint", box(0, 0, -0.012, 0.84, 0.34, 0.02));

  yield;
  // ---------- Light: tubes, clerestory daylight, a green floor bounce, soft corners ----------
  const P = (u: number, y: number, v: number) => roomPoint(door, u, y, v);
  const tube = new THREE.Color("#e3eef2");
  const day = new THREE.Color("#d8e6f4");
  const green = new THREE.Color("#5f9a72");
  const lights: RigLight[] = [];
  for (const v of [-1.3, 1.3])
    for (const u of [1.9, 3.9, 5.9])
      for (const du of [-0.45, 0, 0.45])
        lights.push({ p: P(u + du, H - 0.1, v), color: tube, power: 0.12, reach: 1.5 });
  for (const v of [-2.2, -1.1, 0, 1.1, 2.2])
    lights.push({ p: P(D - 0.35, 2.6, v), color: day, power: 0.15, reach: 1.9 });
  for (const v of [-1.2, 1.2])
    lights.push({ p: P(D / 2, 0.05, v), color: green, power: 0.05, reach: 2.2 });
  const shade = (x: number, y: number, z: number) => {
    const u = door.side * x - CORRIDOR.width / 2;
    const v = z - door.z;
    const dWall = Math.min(u, D - u, HW - Math.abs(v));
    const corner =
      Math.exp(-Math.max(0, dWall) / 0.35) * (Math.exp(-y / 0.45) + Math.exp(-(H - y) / 0.35));
    let k = 1 - 0.42 * Math.min(1, corner);
    // Under the benches.
    if (
      y < 0.43 &&
      Math.abs(v) > HW - LOCKER_D - 0.47 &&
      Math.abs(v) < HW - LOCKER_D + 0.01 &&
      u > 0.9 &&
      u < lastU
    )
      k *= 0.5;
    // Inside the open locker.
    if (
      u > D - LOCKER_D + 0.01 &&
      v > BACK_LOCKERS[0][0] &&
      v < BACK_LOCKERS[0][1] &&
      y > PLINTH &&
      y < LOCKER_TOP
    )
      k *= 0.62;
    return k;
  };
  const light = lightRig(new THREE.Color(0.15, 0.16, 0.16), lights, shade, 1.0);

  const tile = lazyTexture(() => tileTexture());
  const plaster = lazyTexture(() => plasterTexture());
  const lockerDoor = lazyTexture(() => lockerDoorTexture());
  const hoops = lazyTexture(() => hoopedShirtTexture());
  return yield* kit.buildSteps(
    {
      terrazzo: { map: lazyTexture(() => terrazzoTexture()) },
      plaster: { map: plaster },
      ceilingPlaster: { map: plaster, color: "#bdbbb4" },
      tile: { map: tile },
      tileDim: { map: tile, color: "#8a8c88" },
      skirt: { map: tile, color: "#4f8f66" },
      frameTile: { map: tile, color: "#3f845a" },
      azulejo: { map: lazyTexture(() => azulejoTexture()) },
      paint: { color: "#2f5e43" },
      dark: { color: "#0e1210" },
      steel: { color: "#4a5056" },
      pipe: { color: "#d8d3c4" },
      glass: { map: lazyTexture(() => glassBlockTexture()), emissive: true, color: "#e8eef2" },
      tube: { emissive: true, color: "#f4fbff" },
      locker: { color: "#2f5e43" },
      lockerDoor: { map: lockerDoor },
      lockerInside: { color: "#22362b" },
      plinth: { color: "#1c211e" },
      bag: { map: lazyTexture(() => canvasBagTexture()) },
      brass: { color: "#b08a46" },
      hanger: { color: "#7a5a32" },
      shirt: { map: hoops },
      shirtFolded: { map: hoops },
      boot: { color: "#151515" },
      towel: { color: "#ece9e0" },
      slat: { map: lazyTexture(() => slatTexture()) },
      wicker: { color: "#8a6a3e" },
      ball: { color: "#eeeeea" },
      cone: { color: "#d9762b" },
      timber: { color: "#7a5432" },
      timberDark: { color: "#3a2a1c" },
      crt: { color: "#2b2c2e" },
      crtBezel: { color: "#1b1c1d" },
    },
    light,
  );
}
