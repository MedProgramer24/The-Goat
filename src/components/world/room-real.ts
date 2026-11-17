import * as THREE from "three";
import { UNITED_SCREEN } from "./anchors";
import { lightRig, type RigLight } from "./bake";
import { CORRIDOR, DOOR_H, DOOR_W, REAL_HALL, ROOMS, roomPoint, type StationKind } from "./layout";
import { box, faceLocal, FACE_OF, RoomKit, shirtGeometry, uvMetres, wallStrip } from "./room-kit";
import {
  limestoneTexture,
  marbleTexture,
  plasterTexture,
  plateTexture,
  whiteLockerTexture,
  whiteShirtTexture,
} from "./textures";

/**
 * Real Madrid, "The Hall" (docs/m2/09 §1): grandeur and ceremony. A white limestone nave under a
 * segmental barrel vault with cove light along both springing lines; polished white marble with
 * one gold inlay line to a two-step dais; tall white lacquered lockers with gold edges, lit from
 * below; white leather benches on gold frames. On the dais, the chapter slab, flanked by four lit
 * niches: one per Champions League title season of the chapter (from the sourced record, with
 * its evidence status). No crest, sponsor, maker mark or number.
 */

const LOCKER_D = 0.5;
const LOCKER_TOP = 2.4;
const PLINTH = 0.08;
const REVEAL_Y = 1.0;

/** Segmental vault over the nave: springing at REAL_HALL.spring, crown at the room height. */
function vault(depth: number, halfWidth: number, spring: number, crown: number) {
  const rise = crown - spring;
  const R = (halfWidth * halfWidth + rise * rise) / (2 * rise);
  const half = Math.asin(halfWidth / R);
  const g = new THREE.CylinderGeometry(R, R, depth, 48, 1, true, Math.PI / 2 - half, 2 * half);
  // Cylinder axis (y) → along the room (x); radial (x) → up (y). Faces inward (seen from below).
  g.rotateZ(Math.PI / 2);
  const idx = g.index!.array as Uint16Array | Uint32Array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = t;
  }
  g.translate(depth / 2, crown - R, 0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * 2 * half * R) / 1.5, (uv.getY(i) * depth) / 1.5);
  return { g, R, cy: crown - R };
}

/** The half-moon of wall under the vault at one end (lunette), facing into the room. */
function lunette(halfWidth: number, spring: number, R: number, cy: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth, spring);
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const v = -halfWidth + (2 * halfWidth * i) / steps;
    shape.lineTo(v, cy + Math.sqrt(R * R - v * v));
  }
  shape.lineTo(halfWidth, spring);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 12);
}

export function buildRealRoom(niches: [string, string][]) {
  const spec = ROOMS["real-madrid"];
  const { door, dims } = spec;
  const { depth: D, halfWidth: HW, height: H } = dims;
  const { spring: S, daisFrom, daisHeight } = REAL_HALL;
  const kit = new RoomKit(door, dims);
  const L = (mat: string, g: THREE.BufferGeometry) => kit.local(mat, g);

  // ---------- Floor: polished white marble, one gold inlay line to the dais ----------
  L(
    "marble",
    uvMetres(
      new THREE.PlaneGeometry(D, 2 * HW, 20, 12).rotateX(-Math.PI / 2).translate(D / 2, 0, 0),
      ["x", "z"],
      1.4,
    ),
  );
  L(
    "gold",
    new THREE.PlaneGeometry(daisFrom - 0.4, 0.05)
      .rotateX(-Math.PI / 2)
      .translate((daisFrom + 0.4) / 2, 0.003, 0),
  );
  // The dais: two marble steps with gold nosings.
  L(
    "marble",
    uvMetres(
      box((daisFrom + D) / 2, daisHeight / 4, 0, D - daisFrom, daisHeight / 2, 2 * HW),
      ["x", "z"],
      1.4,
    ),
  );
  L(
    "marble",
    uvMetres(
      box(
        (daisFrom + 0.35 + D) / 2,
        (daisHeight * 3) / 4,
        0,
        D - daisFrom - 0.35,
        daisHeight / 2,
        2 * HW,
      ),
      ["x", "z"],
      1.4,
    ),
  );
  L("gold", box(daisFrom + 0.01, daisHeight / 2 - 0.01, 0, 0.02, 0.02, 2 * HW));
  L("gold", box(daisFrom + 0.36, daisHeight - 0.01, 0, 0.02, 0.02, 2 * HW));

  // ---------- Walls: limestone to the springing, a gold reveal at the dado ----------
  const jamb = DOOR_W / 2 + 0.06;
  L("stone", wallStrip(dims, "door", -HW, -jamb, 0, S, 1.2));
  L("stone", wallStrip(dims, "door", jamb, HW, 0, S, 1.2));
  L("stone", wallStrip(dims, "door", -jamb, jamb, DOOR_H + 0.06, S, 1.2));
  L("stone", wallStrip(dims, "back", -HW, HW, 0, S, 1.2));
  for (const face of ["vPlus", "vMinus"] as const) {
    L("stone", wallStrip(dims, face, 0, D, 0, S, 1.2));
    const s = face === "vPlus" ? 1 : -1;
    L("gold", box(D / 2, REVEAL_Y, s * (HW - 0.01), D, 0.025, 0.02));
    // Cove light along the springing line.
    L("cove", box(D / 2, S - 0.03, s * (HW - 0.07), D, 0.05, 0.12));
    L("gold", box(D / 2, S + 0.01, s * (HW - 0.05), D, 0.03, 0.16));
  }
  L("gold", box(D - 0.01, REVEAL_Y, 0, 0.02, 0.025, 2 * HW));
  // Vault and the two lunettes.
  const { g: vaultG, R, cy } = vault(D, HW, S, H);
  L("vault", vaultG);
  const lun = (u: number, facing: "door" | "back") => {
    const g = lunette(HW, S, R, cy);
    uvMetres(g, ["x", "y"], 1.5);
    faceLocal(g, facing);
    L("vault", g.translate(u, 0, 0));
  };
  lun(0.001, "door");
  lun(D - 0.001, "back");
  // Door architrave in gold.
  L("gold", box(0.05, DOOR_H / 2 + 0.03, -jamb + 0.03, 0.04, DOOR_H + 0.06, 0.04));
  L("gold", box(0.05, DOOR_H / 2 + 0.03, jamb - 0.03, 0.04, DOOR_H + 0.06, 0.04));
  L("gold", box(0.05, DOOR_H + 0.08, 0, 0.04, 0.04, 2 * jamb));

  // ---------- White lockers with gold edges, lit from below ----------
  const locker = (s: 1 | -1, u: number, w: number) => {
    const v = s * (HW - LOCKER_D / 2);
    L(
      "lacquer",
      box(u, PLINTH + (LOCKER_TOP - PLINTH) / 2, v, w - 0.012, LOCKER_TOP - PLINTH, LOCKER_D),
    );
    L("goldDark", box(u, PLINTH / 2, v - s * 0.03, w, PLINTH, LOCKER_D - 0.06));
    const front = faceLocal(
      new THREE.PlaneGeometry(w - 0.03, LOCKER_TOP - PLINTH - 0.03),
      s > 0 ? "vPlus" : "vMinus",
    );
    L("lockerDoor", front.translate(u, (LOCKER_TOP + PLINTH) / 2, s * (HW - LOCKER_D - 0.002)));
    // The light line under each locker.
    L(
      "underglow",
      new THREE.PlaneGeometry(w - 0.02, 0.14)
        .rotateX(-Math.PI / 2)
        .translate(u, 0.004, s * (HW - LOCKER_D - 0.08)),
    );
  };
  const run = (s: 1 | -1, u0: number, u1: number) => {
    const n = Math.max(1, Math.round((u1 - u0) / 0.6));
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) locker(s, u0 + w * (i + 0.5), w);
  };
  const lastU = daisFrom - 0.1;
  // -v side: the glass match wall bay near the door; +v side: the recessed screen bay.
  run(-1, 0.7, 1.85);
  run(-1, 3.95, lastU);
  run(1, 0.7, 3.0);
  run(1, 5.2, lastU - 0.6);
  // The open locker at the dais end of the +v side, with a white shirt (blank back).
  {
    const s = 1;
    const w = 0.6;
    const u = lastU - 0.3;
    const v = s * (HW - LOCKER_D / 2);
    const tall = LOCKER_TOP - PLINTH;
    const yMid = PLINTH + tall / 2;
    L("lockerInside", box(u, yMid, s * (HW - 0.015), w, tall, 0.03));
    L("lacquer", box(u - w / 2 + 0.01, yMid, v, 0.02, tall, LOCKER_D));
    L("lacquer", box(u + w / 2 - 0.01, yMid, v, 0.02, tall, LOCKER_D));
    L("lacquer", box(u, LOCKER_TOP - 0.01, v, w, 0.02, LOCKER_D));
    L("lockerInside", box(u, PLINTH + 0.01, v, w, 0.02, LOCKER_D));
    L(
      "gold",
      new THREE.CylinderGeometry(0.01, 0.01, w - 0.04, 6)
        .rotateZ(Math.PI / 2)
        .translate(u, 2.05, s * (HW - 0.25)),
    );
    L("shirt", faceLocal(shirtGeometry(1.05), "vPlus").translate(u, 2.0, s * (HW - 0.27)));
    L("goldDark", box(u, PLINTH / 2, v - s * 0.03, w, PLINTH, LOCKER_D - 0.06));
    // The door swung open toward the door end.
    const hinge = new THREE.Matrix4()
      .makeTranslation(u - w / 2, 0, s * (HW - LOCKER_D))
      .multiply(new THREE.Matrix4().makeRotationY(Math.PI - (100 * Math.PI) / 180));
    L(
      "lacquer",
      box(-(w - 0.02) / 2, yMid, 0.012, w - 0.02, tall - 0.02, 0.024).applyMatrix4(hinge),
    );
  }

  // ---------- White leather benches on gold frames ----------
  for (const s of [1, -1] as const) {
    const v = s * (HW - LOCKER_D - 0.3);
    const u0 = 0.9,
      u1 = lastU - 0.1;
    L("leather", box((u0 + u1) / 2, 0.44, v, u1 - u0, 0.09, 0.42));
    for (let u = u0 + 0.2; u < u1; u += 1.6) L("gold", box(u, 0.2, v, 0.05, 0.4, 0.36));
    L("gold", box((u0 + u1) / 2, 0.39, v, u1 - u0, 0.02, 0.38));
  }

  // ---------- The four title niches beside the chapter slab ----------
  const nicheV = [-2.35, -1.62, 1.62, 2.35];
  niches.slice(0, 4).forEach((_, i) => {
    const v = nicheV[i];
    const y0 = daisHeight + 1.2;
    L(
      "nicheGlow",
      faceLocal(new THREE.PlaneGeometry(0.48, 0.9), "back").translate(D - 0.004, y0 + 0.45, v),
    );
    for (const [dv, dy, sw, sh] of [
      [0, 0.92, 0.56, 0.04],
      [0, -0.02, 0.56, 0.04],
      [-0.27, 0.45, 0.04, 0.96],
      [0.27, 0.45, 0.04, 0.96],
    ])
      L("gold", box(D - 0.02, y0 + dy, v + dv, 0.04, sh, sw));
    L(
      `plaque${i}`,
      faceLocal(new THREE.PlaneGeometry(0.56, 0.175), "back").translate(D - 0.006, y0 - 0.2, v),
    );
  });

  // ---------- Station furniture ----------
  const st = (id: StationKind) => spec.stations.find((x) => x.id === id)!;
  const at = (id: StationKind, mat: string, g: THREE.BufferGeometry) =>
    kit.atStation(mat, g, st(id).anchor, FACE_OF[id]);
  // The chapter slab: a standing block of marble on the dais, with a fine gold edge.
  {
    const a = st("chapter").anchor;
    const h = a[1] - daisHeight;
    at(
      "chapter",
      "marble",
      uvMetres(box(0, -h / 2 + 0.55, -0.09, 2.7, h + 1.1, 0.16), ["x", "y"], 1.4),
    );
    at("chapter", "gold", box(0, 0.68, -0.005, 2.36, 0.025, 0.01));
    at("chapter", "gold", box(0, -0.68, -0.005, 2.36, 0.025, 0.01));
  }
  at("stats", "screenBody", box(0, 0, -0.05, 3.55, 0.62, 0.08));
  at("matches", "steel", box(0, 0, -0.035, 1.98, 1.18, 0.04));
  {
    const [pw, ph] = UNITED_SCREEN;
    at("match", "marble", uvMetres(box(0, 0, -0.06, pw + 0.34, ph + 0.34, 0.1), ["x", "y"], 1.4));
    at("match", "screenBody", box(0, 0, -0.012, pw + 0.04, ph + 0.04, 0.02));
  }
  at("exit", "gold", box(0, 0, -0.012, 0.86, 0.36, 0.02));

  // ---------- Light: bright cool cove light, a soft glow on the dais ----------
  const P = (u: number, y: number, v: number) => roomPoint(door, u, y, v);
  const cool = new THREE.Color("#eef3ff");
  const warmWhite = new THREE.Color("#fff3dc");
  const lights: RigLight[] = [];
  for (const s of [1, -1])
    for (let u = 0.5; u < D; u += 1.0)
      lights.push({ p: P(u, S - 0.1, s * (HW - 0.2)), color: cool, power: 0.09, reach: 1.8 });
  for (let u = 1; u < D; u += 2)
    lights.push({ p: P(u, H - 0.4, 0), color: cool, power: 0.07, reach: 2.4 });
  for (const v of nicheV)
    lights.push({ p: P(D - 0.4, daisHeight + 1.65, v), color: warmWhite, power: 0.1, reach: 0.9 });
  lights.push({ p: P(D - 1.4, 3.2, 0), color: warmWhite, power: 0.16, reach: 1.6 });
  const shade = (x: number, y: number, z: number) => {
    const u = door.side * x - CORRIDOR.width / 2;
    const v = z - door.z;
    const dWall = Math.min(u, D - u, HW - Math.abs(v));
    const corner = Math.exp(-Math.max(0, dWall) / 0.3) * Math.exp(-y / 0.5);
    let k = 1 - 0.28 * Math.min(1, corner);
    if (y < 0.4 && Math.abs(v) > HW - LOCKER_D - 0.5 && Math.abs(v) < HW - LOCKER_D && u < daisFrom)
      k *= 0.7;
    return k;
  };
  const light = lightRig(new THREE.Color(0.4, 0.41, 0.44), lights, shade, 1.05);

  const marble = marbleTexture();
  return kit.build(
    {
      marble: { map: marble },
      stone: { map: limestoneTexture() },
      vault: { map: plasterTexture([236, 234, 228]) },
      gold: { color: "#c2a15a" },
      goldDark: { color: "#7a6232" },
      cove: { emissive: true, color: "#f2f6ff" },
      underglow: { emissive: true, color: "#fff4e0" },
      nicheGlow: { emissive: true, color: "#fff1d6" },
      lacquer: { color: "#f2f1ec" },
      lockerDoor: { map: whiteLockerTexture() },
      lockerInside: { color: "#d8d5cc" },
      shirt: { map: whiteShirtTexture() },
      leather: { color: "#f4f2ec" },
      steel: { color: "#8a9099" },
      screenBody: { color: "#0b0c0e" },
      ...Object.fromEntries(
        niches.slice(0, 4).map((n, i) => [`plaque${i}`, { map: plateTexture(...n) }]),
      ),
    },
    light,
  );
}
