import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lightRig, type RigLight } from "./bake";
import {
  CORRIDOR,
  DOOR_H,
  DOOR_W,
  PORTUGAL_BAYS,
  PORTUGAL_CENTRE,
  PORTUGAL_ROTUNDA as PR,
  ROOMS,
  bayFace,
  bayPoint,
  roomPoint,
  type StationKind,
} from "./layout";
import {
  box,
  faceLocal,
  lazyTexture,
  RoomKit,
  shirtGeometry,
  uvMetres,
  wallStrip,
} from "./room-kit";
import {
  calcadaTextureSteps,
  corkTexture,
  domeTexture,
  lacquerTexture,
  liozTexture,
  oxbloodTexture,
  portugalShirtTexture,
  silverTexture,
} from "./textures-portugal";

/**
 * Portugal, "The Captain's Room" (docs/m2/12; studies approved by the owner, 2026-11-19).
 * Compression, then release: a low lioz vestibule with a green lacquer coffered ceiling opens
 * through an arch into a round room of 14 arched bays (lioz pilasters, a green lacquer dado with
 * a gold fillet) under a coffered saucer dome with a glazed oculus. Calçada portuguesa underfoot,
 * its wave band ringing the honours vitrine at the centre. Nine cubbies with cork backs hold red
 * shirts with blank backs; an oxblood leather bench follows the ring. The chapter board stands in
 * the captain's niche on the axis. No crest, sponsor, maker mark or number.
 *
 * Geometry is written in room-local terms (x = u into the room, z = v along the tunnel) and lit
 * once by a precomputed rig (daylight from the oculus, warm cove light washing the dome).
 */

const SIDES = PR.sides;
const R = PR.r;
/** Distance from the centre to a corner of the 14-sided plan. */
const RC = R / Math.cos(Math.PI / SIDES);
const SIDE_W = 2 * R * Math.tan(Math.PI / SIDES);
const DADO = 1.1;
const BAY_ANGLE = (2 * Math.PI) / SIDES;
const UC = PORTUGAL_CENTRE;
const VEST = PR.vestibule;
/** The arch reveal of the entry: the rotunda wall's thickness at the way in. */
const ENTRY_DEPTH = 0.35;

type BayKind = "entry" | "captain" | "station" | "cubby";
type Bay = { kind: BayKind; w: number; sill: number; spring: number; depth: number };
const BAYS: Bay[] = Array.from({ length: SIDES }, (_, k) => {
  if (k === 0) return { kind: "entry", w: 1.6, sill: 0, spring: VEST.h - 0.8, depth: ENTRY_DEPTH };
  if (k === PORTUGAL_BAYS.chapter)
    return { kind: "captain", w: 1.5, sill: 0, spring: 2.65, depth: PR.captain };
  if (Object.values(PORTUGAL_BAYS).includes(k as never))
    return { kind: "station", w: 1.5, sill: 0, spring: 2.4, depth: PR.niche };
  return { kind: "cubby", w: 1.1, sill: 0.48, spring: 1.95, depth: PR.niche };
});
/** Bench runs (bay ranges): along the cubbies, broken at the station bays and the way in. */
const BENCH_RUNS: [number, number][] = [
  [1, 2],
  [4, 6],
  [8, 9],
  [12, 13],
];

/** Moves bay-local geometry (x along the wall, y up, z toward the centre) onto bay k's wall. */
function atBay(g: THREE.BufferGeometry, k: number, r = R) {
  const [u, v] = bayPoint(k, r);
  return g.rotateY(bayFace(k)).translate(u, 0, v);
}

/** The same at any angle around the centre (t = 0 toward the entry), e.g. for the pilasters. */
function atAround(g: THREE.BufferGeometry, t: number, r: number) {
  return g
    .rotateY(Math.atan2(Math.cos(t), Math.sin(t)))
    .translate(UC - r * Math.cos(t), 0, -r * Math.sin(t));
}

/** The opening's outline, bottom-left, up, over the arch, down to bottom-right. */
function archOutline(b: Bay, steps = 20): THREE.Vector2[] {
  const h = b.w / 2;
  const pts = [new THREE.Vector2(-h, b.sill)];
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    pts.push(new THREE.Vector2(Math.cos(a) * h, b.spring + Math.sin(a) * h));
  }
  pts.push(new THREE.Vector2(h, b.sill));
  return pts;
}

/** The inner faces of an opening cut `depth` deep into the wall (UVs in metres). */
function reveal(outline: THREE.Vector2[], depth: number) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  let run = 0;
  outline.forEach((p, i) => {
    if (i) run += p.distanceTo(outline[i - 1]);
    pos.push(p.x, p.y, 0, p.x, p.y, -depth);
    uv.push(run, 0, run, depth);
    if (i) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A wall rectangle in bay-local space (facing the centre), UVs in metres. */
function rect(x0: number, x1: number, y0: number, y1: number, z = 0) {
  const g = new THREE.PlaneGeometry(
    x1 - x0,
    y1 - y0,
    Math.max(1, Math.ceil((x1 - x0) / 0.4)),
    Math.max(1, Math.ceil((y1 - y0) / 0.4)),
  ).translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  return uvMetres(g, ["x", "y"], 1);
}

/** A sector of a ring in plan (around the centre), extruded up from y0 by h. */
function sector(r0: number, r1: number, t0: number, t1: number, y0: number, h: number, bevel = 0) {
  const s = new THREE.Shape();
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const t = t0 + ((t1 - t0) * i) / N;
    if (i) s.lineTo(-r1 * Math.cos(t), r1 * Math.sin(t));
    else s.moveTo(-r1 * Math.cos(t), r1 * Math.sin(t));
  }
  for (let i = N; i >= 0; i--) {
    const t = t0 + ((t1 - t0) * i) / N;
    s.lineTo(-r0 * Math.cos(t), r0 * Math.sin(t));
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: h,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 4,
  });
  // Shape (x, y) → plan (u − centre, −v); extrusion (+z) → up.
  return g.rotateX(-Math.PI / 2).translate(UC, y0 + bevel, 0);
}

/** A generic cup (not a replica of any trophy): foot, knop, slender bowl, lid and two handles. */
export function cup(h: number, w: number) {
  const p = [
    [0.001, 0],
    [0.42, 0],
    [0.42, 0.035],
    [0.3, 0.06],
    [0.12, 0.12],
    [0.07, 0.2],
    [0.13, 0.24],
    [0.07, 0.28],
    [0.08, 0.36],
    [0.22, 0.42],
    [0.34, 0.55],
    [0.38, 0.7],
    [0.36, 0.8],
    [0.4, 0.82],
    [0.3, 0.86],
    [0.14, 0.9],
    [0.05, 0.93],
    [0.07, 0.97],
    [0.001, 1],
  ].map(([x, y]) => new THREE.Vector2(x * w, y * h));
  const parts: THREE.BufferGeometry[] = [new THREE.LatheGeometry(p, 40)];
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(
      [
        [0.34, 0.76],
        [0.56, 0.8],
        [0.66, 0.66],
        [0.5, 0.5],
        [0.3, 0.44],
      ].map(([x, y]) => new THREE.Vector3(s * w * x, h * y, 0)),
    );
    parts.push(new THREE.TubeGeometry(curve, 24, w * 0.028, 6, false));
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}

export function* portugalRoomSteps() {
  const spec = ROOMS.portugal;
  const { door, dims } = spec;
  const kit = new RoomKit(door, dims);
  const L = (mat: string, g: THREE.BufferGeometry) => kit.local(mat, g);

  yield;
  // ---------- Floor: calçada portuguesa, the wave band ringing the vitrine ----------
  {
    const rF = RC + 0.05;
    const g = new THREE.RingGeometry(0.001, rF, 112, 26).rotateX(-Math.PI / 2).translate(UC, 0, 0);
    // RingGeometry's UVs span its diameter: the calçada texture is drawn for the same disc.
    L("floor", g);
  }

  yield;
  // ---------- The 14 bays: walls, openings, niches ----------
  for (const [k, b] of BAYS.entries()) {
    const h = b.w / 2;
    const top = b.spring + h;
    const at = (mat: string, g: THREE.BufferGeometry, r = R) => L(mat, atBay(g, k, r));
    // Piers either side of the opening: green lacquer dado with a gold fillet, lioz above.
    for (const [x0, x1] of [
      [-SIDE_W / 2, -h],
      [h, SIDE_W / 2],
    ]) {
      at("lacquer", rect(x0, x1, 0, DADO));
      at("lioz", rect(x0, x1, DADO, PR.wall));
      at("gold", box((x0 + x1) / 2, DADO, 0.008, x1 - x0, 0.014, 0.016));
    }
    if (b.sill > 0) {
      at("lacquer", rect(-h, h, 0, b.sill));
      at("gold", box(0, b.sill + 0.006, 0.008, b.w, 0.012, 0.016));
    }
    // Spandrel over the arch, up to the cornice.
    {
      const s = new THREE.Shape();
      s.moveTo(-h, PR.wall);
      s.lineTo(-h, b.spring);
      s.absarc(0, b.spring, h, Math.PI, 0, true);
      s.lineTo(h, PR.wall);
      s.closePath();
      at("lioz", uvMetres(new THREE.ShapeGeometry(s, 16), ["x", "y"], 1));
    }
    // Archivolt: a lioz moulding round the arch and a gold hairline beyond it.
    at(
      "lioz",
      new THREE.TorusGeometry(h + 0.06, 0.035, 6, 32, Math.PI).translate(0, b.spring, 0.02),
    );
    at(
      "gold",
      new THREE.TorusGeometry(h + 0.11, 0.008, 4, 32, Math.PI).translate(0, b.spring, 0.03),
    );
    // The opening's reveal and the niche's back.
    const outline = archOutline(b);
    at(b.kind === "cubby" ? "lacquerDouble" : "liozDouble", reveal(outline, b.depth));
    if (b.kind !== "entry") {
      const back = new THREE.ShapeGeometry(new THREE.Shape(outline), 16).translate(0, 0, -b.depth);
      at(b.kind === "cubby" ? "cork" : "lioz", uvMetres(back, ["x", "y"], 1));
    }
    if (b.sill === 0 && b.kind !== "entry")
      at(
        "lioz",
        uvMetres(
          new THREE.PlaneGeometry(b.w, b.depth)
            .rotateX(-Math.PI / 2)
            .translate(0, 0.004, -b.depth / 2),
          ["x", "z"],
          1,
        ),
      );
    if (b.kind === "cubby") {
      // Shelf, hanging rail, a red shirt with a blank back, and a warm strip under the crown.
      at("lacquer", box(0, b.sill + 0.02, -b.depth / 2, b.w, 0.04, b.depth));
      at(
        "gold",
        new THREE.CylinderGeometry(0.009, 0.009, b.w - 0.06, 6)
          .rotateZ(Math.PI / 2)
          .translate(0, b.sill + 1.42, -0.27),
      );
      at("shirt", shirtGeometry(1.22).translate(0, b.sill + 1.4, -0.29));
      at("strip", box(0, top - 0.07, -0.12, 0.42, 0.016, 0.03));
    }
    if (b.kind === "captain") {
      // The keystone carries the captain's armband: a red band, nothing written on it.
      at("lioz", uvMetres(box(0, top + 0.19, 0.04, 0.26, 0.34, 0.1), ["x", "y"], 1));
      at(
        "red",
        new THREE.CylinderGeometry(0.075, 0.075, 0.11, 24, 1, true)
          .rotateZ(Math.PI / 2)
          .translate(0, top + 0.19, 0.13),
      );
      at("strip", box(0, top - 0.06, -0.2, 0.6, 0.016, 0.03));
    }
    if (b.kind === "station") at("strip", box(0, top - 0.07, -0.15, 0.6, 0.016, 0.03));
    yield;
  }

  yield;
  // ---------- Pilasters at the corners, with base and capital ----------
  for (let k = 0; k < SIDES; k++) {
    const t = (k + 0.5) * BAY_ANGLE;
    const r = RC - 0.03;
    const parts = [
      uvMetres(box(0, (PR.wall - 0.5) / 2 + 0.22, 0, 0.34, PR.wall - 0.5, 0.12), ["x", "y"], 1),
      box(0, 0.11, 0, 0.42, 0.22, 0.18),
      box(0, PR.wall - 0.34, 0, 0.44, 0.16, 0.2),
    ];
    for (const g of parts) L("lioz", atAround(g, t, r));
  }

  yield;
  // ---------- Cornice (hiding the cove light), dome, ribs and oculus ----------
  L(
    "liozPlain",
    new THREE.LatheGeometry(
      [
        [RC + 0.02, PR.wall - 0.28],
        [R - 0.02, PR.wall - 0.26],
        [R - 0.12, PR.wall - 0.12],
        [R - 0.2, PR.wall - 0.08],
        [R - 0.32, PR.wall],
        [R - 0.32, PR.wall + 0.12],
        [R - 0.25, PR.wall + 0.12],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      112,
    ).translate(UC, 0, 0),
  );
  const RINGS = 5;
  const COLS = 24;
  const Rs = (RC * RC + PR.rise * PR.rise) / (2 * PR.rise);
  const cy = PR.wall + PR.rise - Rs;
  const th0 = Math.asin(PR.oculus / Rs),
    th1 = Math.asin(RC / Rs);
  {
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 60; i++) {
      const th = th1 - (i / 60) * (th1 - th0);
      prof.push(new THREE.Vector2(Math.sin(th) * Rs, cy + Math.cos(th) * Rs));
    }
    L("dome", new THREE.LatheGeometry(prof, 112).translate(UC, 0, 0));
    for (let i = 0; i <= RINGS; i++) {
      const th = th1 - (i / RINGS) * (th1 - th0);
      L(
        "rib",
        new THREE.TorusGeometry(Math.sin(th) * Rs - 0.03, 0.045, 5, 112)
          .rotateX(Math.PI / 2)
          .translate(UC, cy + Math.cos(th) * Rs - 0.03, 0),
      );
    }
    for (let k = 0; k < COLS; k++) {
      const phi = (k / COLS) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 16; s++) {
        const th = th0 + (s / 16) * (th1 - th0);
        const rr = Math.sin(th) * Rs - 0.03;
        pts.push(
          new THREE.Vector3(
            UC + Math.sin(phi) * rr,
            cy + Math.cos(th) * Rs - 0.03,
            Math.cos(phi) * rr,
          ),
        );
      }
      L("rib", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.035, 5, false));
    }
  }
  const oy = cy + Math.cos(th0) * Rs;
  L(
    "gold",
    new THREE.TorusGeometry(PR.oculus, 0.06, 8, 64).rotateX(Math.PI / 2).translate(UC, oy, 0),
  );
  L(
    "liozDouble",
    new THREE.CylinderGeometry(PR.oculus, PR.oculus, 0.5, 48, 1, true).translate(UC, oy + 0.25, 0),
  );
  L(
    "sky",
    new THREE.CircleGeometry(PR.oculus * 1.05, 48).rotateX(Math.PI / 2).translate(UC, oy + 0.5, 0),
  );
  for (const rot of [0, Math.PI / 2])
    L(
      "gold",
      box(0, 0, 0, PR.oculus * 2, 0.03, 0.03)
        .rotateY(rot)
        .translate(UC, oy + 0.46, 0),
    );
  L(
    "gold",
    new THREE.TorusGeometry(PR.oculus * 0.55, 0.015, 4, 48)
      .rotateX(Math.PI / 2)
      .translate(UC, oy + 0.46, 0),
  );

  yield;
  // ---------- The vestibule: low, darker, a green lacquer coffered ceiling ----------
  const vEnd = VEST.len - ENTRY_DEPTH;
  const hw = VEST.w / 2;
  for (const s of [1, -1] as const) {
    const face = s > 0 ? "vPlus" : "vMinus";
    const wall = (y0: number, y1: number) =>
      uvMetres(
        faceLocal(new THREE.PlaneGeometry(vEnd, y1 - y0, 6, 4), face).translate(
          vEnd / 2,
          (y0 + y1) / 2,
          s * hw,
        ),
        ["x", "y"],
        1,
      );
    L("lacquer", wall(0, DADO));
    L("lioz", wall(DADO, VEST.h));
    L("gold", box(vEnd / 2, DADO, s * (hw - 0.008), vEnd, 0.014, 0.016));
  }
  // The end wall around the arch (the vestibule side of the rotunda wall).
  {
    const b = BAYS[0];
    const s = new THREE.Shape();
    s.moveTo(-hw, 0);
    s.lineTo(-b.w / 2, 0);
    s.lineTo(-b.w / 2, b.spring);
    s.absarc(0, b.spring, b.w / 2, Math.PI, 0, true);
    s.lineTo(b.w / 2, 0);
    s.lineTo(hw, 0);
    s.lineTo(hw, VEST.h);
    s.lineTo(-hw, VEST.h);
    s.closePath();
    // Built facing +z, then turned to face the door (−u) at the vestibule's end.
    const g = uvMetres(new THREE.ShapeGeometry(s, 16), ["x", "y"], 1)
      .rotateY(-Math.PI / 2)
      .translate(vEnd, 0, 0);
    L("lioz", g);
  }
  // Door wall around the tunnel door.
  const jamb = DOOR_W / 2 + 0.06;
  const vdims = { depth: vEnd, halfWidth: hw, height: VEST.h };
  L("lioz", wallStrip(vdims, "door", -hw, -jamb, 0, VEST.h, 1));
  L("lioz", wallStrip(vdims, "door", jamb, hw, 0, VEST.h, 1));
  L("lioz", wallStrip(vdims, "door", -jamb, jamb, DOOR_H + 0.06, VEST.h, 1));
  L("gold", box(0.05, DOOR_H / 2 + 0.03, -jamb + 0.03, 0.04, DOOR_H + 0.06, 0.04));
  L("gold", box(0.05, DOOR_H / 2 + 0.03, jamb - 0.03, 0.04, DOOR_H + 0.06, 0.04));
  L("gold", box(0.05, DOOR_H + 0.08, 0, 0.04, 0.04, 2 * jamb));
  // Floor (lioz slabs) and the coffered ceiling.
  L(
    "liozFloor",
    uvMetres(
      new THREE.PlaneGeometry(VEST.len, VEST.w, 6, 6)
        .rotateX(-Math.PI / 2)
        .translate(VEST.len / 2, 0.002, 0),
      ["x", "z"],
      1,
    ),
  );
  L(
    "lacquer",
    uvMetres(
      new THREE.PlaneGeometry(vEnd, VEST.w, 6, 6)
        .rotateX(Math.PI / 2)
        .translate(vEnd / 2, VEST.h, 0),
      ["x", "z"],
      1,
    ),
  );
  for (let i = 1; i < 3; i++) {
    L("lacquer", box((vEnd * i) / 3, VEST.h - 0.06, 0, 0.12, 0.12, VEST.w));
    L("lacquer", box(vEnd / 2, VEST.h - 0.06, -hw + (VEST.w * i) / 3, vEnd, 0.12, 0.12));
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const u = (vEnd * (i + 0.5)) / 3,
        v = -hw + (VEST.w * (j + 0.5)) / 3;
      const s = Math.min(vEnd, VEST.w) / 3 - 0.3;
      for (const [du, dv, su, sv] of [
        [0, -s / 2, s, 0.012],
        [0, s / 2, s, 0.012],
        [-s / 2, 0, 0.012, s],
        [s / 2, 0, 0.012, s],
      ])
        L("gold", box(u + du, VEST.h - 0.004, v + dv, su, 0.006, sv));
    }
  L("gold", box(VEST.len - 0.01, 0.004, 0, 0.05, 0.008, BAYS[0].w));

  yield;
  // ---------- The bench: oxblood leather on a green plinth, following the ring ----------
  for (const [a, b] of BENCH_RUNS) {
    const t0 = a * BAY_ANGLE - BAY_ANGLE * 0.42,
      t1 = b * BAY_ANGLE + BAY_ANGLE * 0.42;
    L("lacquer", sector(3.72, 4.18, t0, t1, 0, 0.3));
    L("leather", sector(3.7, 4.2, t0, t1, 0.3, 0.08, 0.035));
    L("gold", sector(3.706, 3.72, t0, t1, 0.282, 0.014));
  }

  yield;
  // ---------- The honours vitrine ----------
  {
    const cyl = (r0: number, r1: number, hgt: number, y: number, open = false) =>
      new THREE.CylinderGeometry(r0, r1, hgt, 64, 2, open).translate(UC, y, 0);
    L("lacquerDouble", cyl(0.9, 0.92, 0.2, 0.1));
    L("gold", cyl(0.905, 0.905, 0.012, 0.2, true));
    L("liozPlain", cyl(0.8, 0.8, 0.72, 0.56));
    L("gold", cyl(0.815, 0.815, 0.035, 0.88, true));
    L("liozPlain", cyl(0.84, 0.84, 0.05, 0.945));
    L("glass", cyl(0.7, 0.7, 1.1, 0.97 + 0.55, true));
    L("glass", new THREE.CircleGeometry(0.7, 48).rotateX(-Math.PI / 2).translate(UC, 2.07, 0));
    L(
      "gold",
      new THREE.TorusGeometry(0.705, 0.02, 8, 64).rotateX(Math.PI / 2).translate(UC, 2.07, 0),
    );
    // Three generic cups on stepped lioz pedestals, the 2016 title raised at the back centre.
    const pedestal = (du: number, dv: number, hgt: number) => {
      L("liozPlain", box(UC + du, 0.97 + hgt / 2, dv, 0.34, hgt, 0.34));
      L("gold", box(UC + du - 0.173, 0.97 + hgt / 2, dv, 0.006, 0.06, 0.2));
      return 0.97 + hgt;
    };
    const place = (du: number, dv: number, hgt: number, h: number, w: number) => {
      const y = pedestal(du, dv, hgt);
      // Handles to the visitor's left and right as seen from the way in.
      L(
        "silver",
        cup(h, w)
          .rotateY(Math.PI / 2)
          .translate(UC + du, y, dv),
      );
    };
    place(0.12, 0, 0.2, 0.66, 0.34);
    place(-0.18, -0.34, 0.08, 0.5, 0.27);
    place(-0.18, 0.34, 0.08, 0.5, 0.27);
  }

  yield;
  // ---------- Station furniture: gold frames behind the displays ----------
  const st = (id: StationKind) => spec.stations.find((x) => x.id === id)!;
  const at = (id: StationKind, mat: string, g: THREE.BufferGeometry) =>
    kit.atAngle(mat, g, st(id).anchor, st(id).angle ?? 0);
  at("chapter", "gold", box(0, 0, -0.012, 1.4, 1.06, 0.02));
  at("stats", "gold", box(0, 0, -0.012, 1.28, 1.08, 0.02));
  at("matches", "gold", box(0, 0, -0.012, 1.43, 1.33, 0.02));
  at("match", "gold", box(0, 0, -0.03, 1.42, 0.86, 0.03));
  at("match", "screenBody", box(0, 0, -0.012, 1.32, 0.76, 0.02));
  at("exit", "gold", box(0, 0, -0.012, 0.86, 0.36, 0.02));
  at("honours", "gold", box(0, 0, -0.008, 0.56, 0.2, 0.012));

  yield;
  // ---------- Light: daylight through the oculus, warm cove light on the dome ----------
  const P = (u: number, y: number, v: number) => roomPoint(door, u, y, v);
  const day = new THREE.Color("#eef3ff");
  const warm = new THREE.Color("#ffcf94");
  const warmWhite = new THREE.Color("#ffe6c2");
  const lights: RigLight[] = [
    { p: P(UC, 2.6, 0), color: day, power: 0.55, reach: 2.2 },
    { p: P(UC, oy - 0.6, 0), color: day, power: 0.45, reach: 1.9 },
    { p: P(UC, 1.75, 0), color: warmWhite, power: 0.32, reach: 0.5 },
    { p: P(0.8, 2.5, 0), color: warm, power: 0.12, reach: 0.9 },
    { p: P(1.7, 2.5, 0), color: warm, power: 0.12, reach: 0.9 },
  ];
  for (let k = 0; k < SIDES; k++) {
    const t = (k + 0.5) * BAY_ANGLE;
    lights.push({
      p: P(UC - 4.0 * Math.cos(t), PR.wall + 0.25, -4.0 * Math.sin(t)),
      color: warm,
      power: 0.34,
      reach: 1.3,
    });
  }
  for (let k = 0; k < 7; k++) {
    const t = (k / 7) * Math.PI * 2 + 0.45;
    lights.push({
      p: P(UC - 2.2 * Math.cos(t), 2.6, -2.2 * Math.sin(t)),
      color: warmWhite,
      power: 0.14,
      reach: 2.0,
    });
  }
  BAYS.forEach((b, k) => {
    if (b.kind === "entry") return;
    const [u, v] = bayPoint(k, R + (b.kind === "cubby" ? 0.15 : -0.35));
    const top = b.spring + b.w / 2;
    lights.push({
      p: P(u, b.kind === "cubby" ? top - 0.15 : 2.7, v),
      color: warmWhite,
      power: b.kind === "cubby" ? 0.3 : b.kind === "captain" ? 0.36 : 0.26,
      reach: b.kind === "cubby" ? 0.6 : 1.1,
    });
  });
  const shade = (x: number, y: number, z: number) => {
    const u = door.side * x - CORRIDOR.width / 2;
    const v = z - door.z;
    let k = 1;
    if (u < VEST.len) return 0.82;
    const d = Math.hypot(u - UC, v);
    // Inside a niche: a little darker toward its back (its own strip light lifts it again).
    if (d > R + 0.02 && y < PR.wall) k *= 0.86 - 0.2 * Math.min(1, (d - R) / 0.7);
    // Floor and dado near the wall.
    if (d > R - 0.6 && d <= R + 0.02) k *= 1 - 0.28 * Math.exp(-y / 0.45);
    // Under the bench.
    if (y < 0.3 && d > 3.6 && d < 4.3) k *= 0.62;
    // The dome: brighter at its base (the cove) and at the oculus, softer in between.
    if (y > PR.wall) {
      const f = (y - PR.wall) / PR.rise;
      k *= 1 - 0.22 * Math.sin(Math.PI * Math.min(1, f));
    }
    return k;
  };
  const light = lightRig(new THREE.Color(0.25, 0.24, 0.225), lights, shade, 1.1);

  const tiled = (t: THREE.Texture, metres: number) => {
    t.repeat.set(1 / metres, 1 / metres);
    return t;
  };
  const lioz = lazyTexture(() => tiled(liozTexture(), 1.8));
  const liozPlain = lazyTexture(() => tiled(liozTexture(false), 1.8));
  const lacquer = lazyTexture(() => tiled(lacquerTexture(), 1));
  return yield* kit.buildSteps(
    {
      floor: { map: lazyTexture(() => calcadaTextureSteps(RC + 0.05, SIDES)) },
      lioz: { map: lioz },
      liozDouble: { map: lioz, double: true },
      liozPlain: { map: liozPlain, double: true },
      liozFloor: { map: lazyTexture(() => tiled(liozTexture(true), 1.2)), color: "#f2ece0" },
      lacquer: { map: lacquer },
      lacquerDouble: { map: lacquer, double: true },
      gold: { color: "#c49b4c" },
      cork: { map: lazyTexture(() => tiled(corkTexture(), 0.6)) },
      leather: { map: lazyTexture(() => tiled(oxbloodTexture(), 0.4)) },
      dome: { map: lazyTexture(() => domeTexture(COLS, RINGS)), double: true },
      rib: { color: "#f4efe5" },
      silver: { map: lazyTexture(() => silverTexture()) },
      shirt: { map: lazyTexture(() => portugalShirtTexture()), double: true },
      red: { color: "#a3142a", double: true },
      glass: { color: "#e3eef3", opacity: 0.13 },
      sky: { emissive: true, color: "#f6f9ff" },
      strip: { emissive: true, color: "#ffe2b0" },
      screenBody: { color: "#0b0c0e" },
    },
    light,
  );
}
