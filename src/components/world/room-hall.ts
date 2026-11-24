import * as THREE from "three";
import { lightRig, type RigLight } from "./bake";
import { HALL, HALL_VITRINES, ROOMS, roomPoint, type Vec3 } from "./layout";
import { RoomKit, box, lazyTexture, uvMetres, type BuiltRoom } from "./room-kit";
import type { Steps } from "./room-builds";
import { blackMarbleTexture, velvetTexture, walnutTexture } from "./textures-hall";

/**
 * The Hall of Trophies (owner request, 2026-11-24): a hall past the tunnel's end, 16 × 13 m and
 * 6 m high. Black marble floor with gold inlay, dark walnut walls with gold trim, a dark coffered
 * ceiling with a warm glowing cove. Six lit vitrines along the side walls (one per team), the
 * statue's plinth at the centre on a round dais, the awards console on the back wall.
 *
 * Built in room-local coordinates (u into the hall from the door wall, v across it); the gold
 * statue, cups, balls and boots are drawn by hall-gold.tsx in real reflective gold.
 */

const W = 6.5; // half width
const D = 16; // depth
const H = 6; // height
const WAINSCOT = 4.3; // walnut up to here, dark plaster above
const DOOR_W = 4.2; // the tunnel's mouth
const DOOR_H = 3.0;

export function* hallRoomSteps(): Steps<BuiltRoom> {
  const spec = ROOMS.hall;
  const { door, dims } = spec;
  const kit = new RoomKit(door, dims);
  const L = (mat: string, g: THREE.BufferGeometry) => kit.local(mat, g);
  // A wall slab facing into the room: x across, y up, at a plane.
  const tiled = (g: THREE.BufferGeometry, axes: ["x" | "y" | "z", "x" | "y" | "z"], m: number) => {
    uvMetres(g, axes, m);
    return g;
  };

  yield;
  // ---------- Floor: black marble, gold inlay border and a ring round the dais ----------
  L(
    "marble",
    tiled(
      new THREE.PlaneGeometry(D, 2 * W).rotateX(-Math.PI / 2).translate(D / 2, 0, 0),
      ["x", "z"],
      2.2,
    ),
  );
  for (const v of [-W + 0.6, W - 0.6]) L("gold", box(D / 2, 0.003, v, D - 1.2, 0.006, 0.05));
  for (const u of [0.6, D - 0.6]) L("gold", box(u, 0.003, 0, 0.05, 0.006, 2 * W - 1.2));
  L(
    "gold",
    new THREE.RingGeometry(2.15, 2.22, 96).rotateX(-Math.PI / 2).translate(HALL.statueU, 0.004, 0),
  );
  L(
    "gold",
    new THREE.RingGeometry(2.32, 2.35, 96).rotateX(-Math.PI / 2).translate(HALL.statueU, 0.004, 0),
  );

  yield;
  // ---------- Walls: walnut wainscot, gold cornice, dark plaster; the door wall's opening ----------
  // Side walls (v = ±W).
  for (const s of [-1, 1]) {
    const v = s * W;
    const wood = new THREE.PlaneGeometry(D, WAINSCOT).translate(D / 2, WAINSCOT / 2, 0);
    if (s > 0) wood.rotateY(Math.PI);
    L("walnut", tiled(wood.translate(0, 0, v), ["x", "y"], 1.1));
    const up = new THREE.PlaneGeometry(D, H - WAINSCOT).translate(D / 2, (WAINSCOT + H) / 2, 0);
    if (s > 0) up.rotateY(Math.PI);
    L("plaster", up.translate(0, 0, v));
    L("gold", box(D / 2, WAINSCOT, v - s * 0.04, D, 0.12, 0.08));
    L("gold", box(D / 2, 0.06, v - s * 0.02, D, 0.12, 0.04));
  }
  // Back wall (u = D).
  {
    const wood = new THREE.PlaneGeometry(2 * W, WAINSCOT)
      .rotateY(-Math.PI / 2)
      .translate(D, WAINSCOT / 2, 0);
    L("walnut", tiled(wood, ["z", "y"], 1.1));
    L(
      "plaster",
      new THREE.PlaneGeometry(2 * W, H - WAINSCOT)
        .rotateY(-Math.PI / 2)
        .translate(D, (WAINSCOT + H) / 2, 0),
    );
    L("gold", box(D - 0.04, WAINSCOT, 0, 0.08, 0.12, 2 * W));
  }
  // Door wall (u = 0), around the opening.
  {
    const side = (W - DOOR_W / 2) / 2 + DOOR_W / 2;
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(W - DOOR_W / 2, H)
        .rotateY(Math.PI / 2)
        .translate(0, H / 2, s * side);
      L("walnut", tiled(g, ["z", "y"], 1.1));
    }
    L(
      "plaster",
      new THREE.PlaneGeometry(DOOR_W, H - DOOR_H)
        .rotateY(Math.PI / 2)
        .translate(0, (DOOR_H + H) / 2, 0),
    );
    // A gold architrave round the doorway.
    for (const s of [-1, 1])
      L("gold", box(0.05, DOOR_H / 2, s * (DOOR_W / 2 + 0.08), 0.1, DOOR_H, 0.16));
    L("gold", box(0.05, DOOR_H + 0.08, 0, 0.1, 0.16, DOOR_W + 0.32));
  }

  yield;
  // ---------- Ceiling: dark coffers with gold ribs, a glowing cove round the edge ----------
  L("ceiling", new THREE.PlaneGeometry(D, 2 * W).rotateX(Math.PI / 2).translate(D / 2, H, 0));
  for (let i = 1; i < 8; i++) L("gold", box((i * D) / 8, H - 0.05, 0, 0.06, 0.1, 2 * W));
  for (let j = 1; j < 6; j++) L("gold", box(D / 2, H - 0.05, -W + (j * 2 * W) / 6, D, 0.1, 0.06));
  for (const s of [-1, 1]) L("cove", box(D / 2, H - 0.32, s * (W - 0.12), D - 0.4, 0.06, 0.06));
  for (const u of [0.12, D - 0.12]) L("cove", box(u, H - 0.32, 0, 0.06, 0.06, 2 * W - 0.4));

  yield;
  // ---------- The six vitrines: walnut cases, velvet backs, glass fronts, lit from above ----------
  const V = HALL.vitrine;
  for (const [, [s, i]] of Object.entries(HALL_VITRINES)) {
    const u = HALL.vitrineU[i];
    const wall = s * W;
    const front = s * (W - V.depth);
    const mid = (wall + front) / 2;
    const top = V.base + V.h;
    // Base (black marble), sides and crown (walnut), gold edges.
    L("marbleBox", box(u, V.base / 2, mid, V.w + 0.1, V.base, V.depth));
    for (const e of [-1, 1])
      L("walnutBox", box(u + e * (V.w / 2 + 0.03), top / 2, mid, 0.08, top, V.depth));
    L("walnutBox", box(u, top + 0.09, mid, V.w + 0.16, 0.18, V.depth));
    L("gold", box(u, V.base, front, V.w + 0.1, 0.03, 0.03));
    L("gold", box(u, top, front, V.w + 0.16, 0.03, 0.03));
    // Velvet back and a glass shelf halfway up, gold-edged.
    const back = new THREE.PlaneGeometry(V.w, V.h).translate(0, V.base + V.h / 2, 0);
    if (s > 0) back.rotateY(Math.PI);
    back.translate(u, 0, wall - s * 0.02);
    L("velvet", tiled(back, s > 0 ? ["x", "y"] : ["x", "y"], 0.5));
    L("glassShelf", box(u, V.base + 1.02, mid, V.w, 0.02, V.depth - 0.06));
    L("gold", box(u, V.base + 1.02, front - s * 0.03, V.w, 0.025, 0.02));
    // The glass front, and the lamp strip under the crown.
    const glass = new THREE.PlaneGeometry(V.w, V.h).translate(0, V.base + V.h / 2, 0);
    if (s > 0) glass.rotateY(Math.PI);
    L("glass", glass.translate(u, 0, front));
    L("strip", box(u, top - 0.04, mid, V.w - 0.1, 0.02, 0.05));
    // The plate's walnut backing board above the case.
    L("walnutBox", box(u, HALL.plateY, wall - s * 0.04, 2.6, 1.12, 0.06));
    yield;
  }

  // ---------- Gold pilasters between the vitrines ----------
  for (const s of [-1, 1])
    for (const u of [1.6, 6.15, 10.65, 15.1])
      L("gold", box(u, WAINSCOT / 2, s * (W - 0.03), 0.12, WAINSCOT, 0.06));

  yield;
  // ---------- The statue's dais and plinth ----------
  {
    const U = HALL.statueU;
    L(
      "marble",
      tiled(new THREE.CylinderGeometry(1.6, 1.65, 0.14, 72).translate(U, 0.07, 0), ["x", "z"], 1.2),
    );
    L(
      "gold",
      new THREE.TorusGeometry(1.62, 0.018, 6, 96).rotateX(Math.PI / 2).translate(U, 0.14, 0),
    );
    L("marbleBox", box(U, 0.14 + (HALL.plinth - 0.14) / 2, 0, 1.28, HALL.plinth - 0.14, 1.28));
    L("gold", box(U, HALL.plinth - 0.03, 0, 1.36, 0.06, 1.36));
    L("gold", box(U, 0.2, 0, 1.34, 0.05, 1.34));
  }

  yield;
  // ---------- The awards console on the back wall, before a velvet panel framed in gold ----------
  {
    const u = D - 0.38;
    L("marbleBox", box(u, 0.5, 0, 0.7, 1.0, 9.2));
    L("gold", box(u - 0.35, 1.0, 0, 0.03, 0.03, 9.2));
    const panel = new THREE.PlaneGeometry(9.2, 2.1)
      .rotateY(-Math.PI / 2)
      .translate(D - 0.02, 2.05, 0);
    L("velvet", tiled(panel, ["z", "y"], 0.5));
    for (const y of [1.0, 3.1]) L("gold", box(D - 0.05, y, 0, 0.06, 0.06, 9.3));
    for (const v of [-4.65, 4.65]) L("gold", box(D - 0.05, 2.05, v, 0.06, 2.16, 0.06));
    // The plate's walnut backing board above.
    L("walnutBox", box(D - 0.03, 3.55, 0, 0.05, 1.05, 3.85));
  }

  // ---------- Light: a spot on the statue, the vitrines' lamps, the cove, a wash on the awards ----------
  const P = (u: number, y: number, v: number): Vec3 => roomPoint(door, u, y, v);
  const warm = new THREE.Color("#ffd9a8");
  const white = new THREE.Color("#fff1dc");
  const lights: RigLight[] = [
    { p: P(HALL.statueU, 5.2, 0), color: white, power: 0.9, reach: 2.6 },
    { p: P(HALL.statueU - 2.5, 3.5, 0), color: warm, power: 0.25, reach: 3.0 },
    { p: P(D - 1.2, 3.2, 0), color: warm, power: 0.55, reach: 3.2 },
    { p: P(2.0, 4.6, 0), color: warm, power: 0.3, reach: 3.0 },
  ];
  for (const [, [s, i]] of Object.entries(HALL_VITRINES)) {
    const u = HALL.vitrineU[i];
    lights.push({ p: P(u, 2.4, s * (W - V.depth / 2)), color: white, power: 0.55, reach: 0.9 });
    lights.push({ p: P(u, 3.6, s * (W - 1.4)), color: warm, power: 0.2, reach: 1.6 });
  }
  // A warm wash along the walls, above the vitrines.
  for (let k = 0; k < 5; k++)
    for (const s of [-1, 1])
      lights.push({
        p: P(1.6 + k * 3.2, 4.0, s * (W - 0.8)),
        color: warm,
        power: 0.22,
        reach: 2.2,
      });
  for (let k = 0; k < 8; k++)
    for (const s of [-1, 1])
      lights.push({
        p: P(1 + k * 2, H - 0.4, s * (W - 0.4)),
        color: warm,
        power: 0.12,
        reach: 1.4,
      });
  const shade = (x: number, y: number, z: number) => {
    const u = door.z - z;
    const v = x;
    let k = 1;
    // Darker toward the walls' feet and the ceiling's middle; the cove lifts the ceiling's edge.
    const edge = Math.min(W - Math.abs(v), u, D - u);
    if (y < 0.4 && edge < 0.6) k *= 0.7;
    if (y > H - 0.02) k *= 0.55 + 0.45 * Math.exp(-edge / 0.8);
    return k;
  };
  const light = lightRig(new THREE.Color(0.3, 0.275, 0.25), lights, shade, 1.2);

  const marble = lazyTexture(() => blackMarbleTexture());
  const walnut = lazyTexture(() => walnutTexture());
  return yield* kit.buildSteps(
    {
      marble: { map: marble },
      marbleBox: { map: marble },
      walnut: { map: walnut },
      walnutBox: { color: "#3a2416" },
      plaster: { color: "#3b322c" },
      ceiling: { color: "#1b1715" },
      gold: { color: "#c9a24e" },
      velvet: { map: lazyTexture(() => velvetTexture()), double: true },
      glass: { color: "#e8f0f4", opacity: 0.1, double: true },
      glassShelf: { color: "#d8e6ec", opacity: 0.25 },
      strip: { emissive: true, color: "#fff0d2" },
      cove: { emissive: true, color: "#ffcf8a" },
    },
    light,
  );
}
