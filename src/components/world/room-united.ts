import * as THREE from "three";
import { UNITED_SCREEN } from "./anchors";
import { lightRig, type RigLight } from "./bake";
import {
  CORRIDOR,
  DOOR_H,
  DOOR_W,
  ROOMS,
  UNITED_APSE,
  roomPoint,
  type StationKind,
} from "./layout";
import {
  box,
  FACE_OF,
  lazyTexture,
  RoomKit,
  shirtGeometry,
  uvMetres,
  wallStrip,
  type MatSpec,
} from "./room-kit";
import {
  brickTexture,
  carpetTexture,
  charcoalCarpetTexture,
  canvasBagTexture,
  leatherTexture,
  oakPanelTexture,
  plasterTexture,
  plateTexture,
  redShirtTexture,
  stripedShirtTexture,
  yellowShirtTexture,
} from "./textures";

/**
 * Manchester United, "the Home Room" (docs/m2/08 §5): an established institution. Red brick by
 * the door, a horseshoe apse panelled in dark oak with open timber cubbies (a red shirt with a
 * blank back in each), one continuous red leather bench, a red carpet with a charcoal border and
 * a plain brass-ringed inlay (no crest), dark timber coffers with warm downlights, a ring light
 * and a painted steel beam. Two era wings: Chapter 2 on the +v side, Chapter 5 on the -v side.
 */

/** Brick by the door up to here (u), then oak panelling and the cubbies. */
const BRICK_TO = 2.35;
const PANEL_TOP = 2.4;
const CUBBY_D = 0.45;
const CUBBY_W = 0.62;
const CUBBY_TOP = 2.06;
/** The chapter board's gap at the apex (half-angle, radians). */
const APEX_GAP = (22 * Math.PI) / 180;
/** Era wings: +v side holds Chapter 2, -v side Chapter 5. */
export const UNITED_WINGS = [
  { chapter: 2, sign: 1 },
  { chapter: 5, sign: -1 },
] as const;

export function wingCentre(sign: 1 | -1): [number, number] {
  const phi = sign * ((53 * Math.PI) / 180);
  return [UNITED_APSE.u + 2.1 * Math.cos(phi), 2.1 * Math.sin(phi)];
}

/** Rotate geometry so its local +z faces the direction (du, dv), then move it to (u, y, v). */
function place(g: THREE.BufferGeometry, u: number, y: number, v: number, du: number, dv: number) {
  g.rotateY(Math.atan2(du, dv));
  return g.translate(u, y, v);
}

/** Reverse triangle winding so a convex surface faces inward (the inside of the apse). */
function inward(g: THREE.BufferGeometry) {
  const idx = g.index!.array as Uint16Array | Uint32Array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = t;
  }
  return g;
}

/**
 * The Home Room's palette: its surfaces and its light. The architecture is shared: Manchester
 * United's room (the default) and Juventus's (owner decision, 2026-11-19: "take the United room as
 * the design, change the colours") are the same building in different materials.
 */
export type HomeTheme = {
  materials: () => Record<string, MatSpec>;
  /** The colour of the downlights, the ring light and the cubby lamps. */
  light: string;
  ambient: [number, number, number];
  /** Multiplies every light in the rig (1 = United). */
  lightScale?: number;
  /** A light strip under each cubby's top shelf, lighting the shirt (Juventus). */
  cubbyLight?: boolean;
};

/** Manchester United: red brick, dark oak, red carpet and leather, warm tungsten. */
export const UNITED_THEME: HomeTheme = {
  materials: () => ({
    carpet: { map: lazyTexture(() => carpetTexture()) },
    border: { map: lazyTexture(() => charcoalCarpetTexture()) },
    ceiling: { map: lazyTexture(() => plasterTexture([62, 52, 44])) },
    upper: { map: lazyTexture(() => plasterTexture([86, 64, 52])) },
    brick: { map: lazyTexture(() => brickTexture()) },
    oak: { map: lazyTexture(() => oakPanelTexture()) },
    oakDark: { color: "#2a190d" },
    cubbyBack: { color: "#2a190d" },
    leather: { map: lazyTexture(() => leatherTexture()) },
    shirt: { map: lazyTexture(() => redShirtTexture()) },
    lamp: { emissive: true, color: "#ffe2b0" },
  }),
  light: "#ffc98a",
  ambient: [0.13, 0.105, 0.09],
};

/**
 * Juventus: whitewashed brick, black-stained ash, white plaster with black coffers, a black carpet
 * with a white border and inlay, white leather, black-and-white striped shirts (blank backs), gold
 * kept for the brass, and a cooler, neutral white light. No crest, sponsor, maker mark or number.
 */
export const JUVE_THEME: HomeTheme = {
  materials: () => ({
    // Deep charcoal, so the white bench and inlay sit on a floor rather than float over a void.
    carpet: { map: lazyTexture(() => carpetTexture([54, 54, 58])) },
    border: { map: lazyTexture(() => charcoalCarpetTexture([220, 218, 212])) },
    ceiling: { map: lazyTexture(() => plasterTexture([214, 214, 211])) },
    upper: { map: lazyTexture(() => plasterTexture([232, 232, 228])) },
    brick: { map: lazyTexture(() => brickTexture("#b3b1ab", [224, 222, 216], [18, 18, 18])) },
    // Matte charcoal-grey lacquer, a quiet grain: calm walls, so the shirts and gold carry detail.
    oak: {
      map: lazyTexture(() =>
        oakPanelTexture("#47474c", ["58,58,62", "82,82,88"], "rgba(170,170,180,0.35)"),
      ),
    },
    oakDark: { color: "#26262a" },
    // Inside the cubbies: pale grey, so the striped shirts stand out under their lights.
    cubbyBack: { color: "#c9c9c6" },
    leather: { map: lazyTexture(() => leatherTexture([232, 230, 225], "rgba(60,60,64,0.45)")) },
    shirt: { map: lazyTexture(() => stripedShirtTexture()) },
    lamp: { emissive: true, color: "#f6f4ee" },
  }),
  light: "#f4f1e8",
  ambient: [0.2, 0.2, 0.205],
  lightScale: 1.35,
  cubbyLight: true,
};

/**
 * Al Nassr: sand-coloured stone brick (Riyadh's earth tones), deep royal-blue lacquered panelling,
 * a navy carpet with a golden-yellow border and inlay, golden-yellow leather, yellow shirts with
 * blue collars (blank backs) in lit cubbies, warm evening light. No crest, sponsor, mark or number.
 */
export const NASSR_THEME: HomeTheme = {
  materials: () => ({
    carpet: { map: lazyTexture(() => carpetTexture([24, 36, 82])) },
    border: { map: lazyTexture(() => charcoalCarpetTexture([214, 168, 40])) },
    ceiling: { map: lazyTexture(() => plasterTexture([222, 214, 196])) },
    upper: { map: lazyTexture(() => plasterTexture([234, 226, 208])) },
    brick: { map: lazyTexture(() => brickTexture("#a8916a", [206, 178, 128], [24, 20, 16])) },
    oak: {
      map: lazyTexture(() =>
        oakPanelTexture("#1f3270", ["16,26,64", "52,74,140"], "rgba(150,170,230,0.3)"),
      ),
    },
    oakDark: { color: "#141f48" },
    cubbyBack: { color: "#e6dcc4" },
    leather: { map: lazyTexture(() => leatherTexture([222, 176, 40], "rgba(90,60,0,0.45)")) },
    shirt: { map: lazyTexture(() => yellowShirtTexture()) },
    lamp: { emissive: true, color: "#ffe6b8" },
  }),
  light: "#ffdcaa",
  ambient: [0.19, 0.175, 0.16],
  lightScale: 1.3,
  cubbyLight: true,
};

export function* unitedRoomSteps(
  plaques: Record<number, [string, string]>,
  theme: HomeTheme = UNITED_THEME,
  slug = "manchester-united",
) {
  const spec = ROOMS[slug];
  const { door, dims } = spec;
  const { depth: D, halfWidth: HW, height: H } = dims;
  const { u: AU, r: AR } = UNITED_APSE;
  const kit = new RoomKit(door, dims);
  const L = (mat: string, g: THREE.BufferGeometry) => kit.local(mat, g);

  yield;
  // ---------- Floor: red carpet, charcoal border, a plain brass-ringed inlay ----------
  L(
    "carpet",
    uvMetres(
      new THREE.PlaneGeometry(AU, 2 * HW, 11, 14).rotateX(-Math.PI / 2).translate(AU / 2, 0, 0),
      ["x", "z"],
      0.8,
    ),
  );
  L(
    "carpet",
    uvMetres(
      new THREE.CircleGeometry(AR, 36, -Math.PI / 2, Math.PI)
        .rotateX(-Math.PI / 2)
        .translate(AU, 0, 0),
      ["x", "z"],
      0.8,
    ),
  );
  for (const s of [1, -1])
    L(
      "border",
      uvMetres(
        new THREE.PlaneGeometry(AU, 0.28)
          .rotateX(-Math.PI / 2)
          .translate(AU / 2, 0.003, s * (HW - 0.14)),
        ["x", "z"],
        0.8,
      ),
    );
  L(
    "border",
    uvMetres(
      new THREE.PlaneGeometry(0.28, 2 * HW).rotateX(-Math.PI / 2).translate(0.14, 0.003, 0),
      ["x", "z"],
      0.8,
    ),
  );
  L(
    "border",
    uvMetres(
      new THREE.RingGeometry(AR - 0.28, AR, 36, 1, -Math.PI / 2, Math.PI)
        .rotateX(-Math.PI / 2)
        .translate(AU, 0.003, 0),
      ["x", "z"],
      0.8,
    ),
  );
  L(
    "border",
    uvMetres(
      new THREE.CircleGeometry(1.05, 48).rotateX(-Math.PI / 2).translate(AU, 0.004, 0),
      ["x", "z"],
      0.8,
    ),
  );
  L("brass", new THREE.RingGeometry(1.05, 1.17, 64).rotateX(-Math.PI / 2).translate(AU, 0.005, 0));

  yield;
  // ---------- Ceiling: dark plaster, timber coffers, a painted steel beam ----------
  L(
    "ceiling",
    uvMetres(
      new THREE.PlaneGeometry(AU, 2 * HW, 11, 14).rotateX(Math.PI / 2).translate(AU / 2, H, 0),
      ["x", "z"],
      1.5,
    ),
  );
  L(
    "ceiling",
    uvMetres(
      new THREE.CircleGeometry(AR, 36, -Math.PI / 2, Math.PI)
        .rotateX(Math.PI / 2)
        .translate(AU, H, 0),
      ["x", "z"],
      1.5,
    ),
  );
  for (let u = 1.2; u < AU; u += 1.2) L("oakDark", box(u, H - 0.09, 0, 0.12, 0.18, 2 * HW));
  for (const v of [-1.2, 1.2]) L("oakDark", box(AU / 2, H - 0.09, v, AU, 0.18, 0.12));
  L("steel", box(BRICK_TO, H - 0.17, 0, 0.24, 0.34, 2 * HW));
  L("steel", box(BRICK_TO, H - 0.33, 0, 0.3, 0.03, 2 * HW));

  yield;
  // ---------- Walls: brick by the door, then oak panelling around the horseshoe ----------
  const jamb = DOOR_W / 2 + 0.06;
  L("brick", wallStrip(dims, "door", -HW, -jamb, 0, H, 0.5));
  L("brick", wallStrip(dims, "door", jamb, HW, 0, H, 0.5));
  L("brick", wallStrip(dims, "door", -jamb, jamb, DOOR_H + 0.06, H, 0.5));
  for (const face of ["vPlus", "vMinus"] as const) {
    L("brick", wallStrip(dims, face, 0, BRICK_TO, 0, H, 0.5));
    L("oak", wallStrip(dims, face, BRICK_TO, AU, 0, PANEL_TOP, 0.6, PANEL_TOP));
    L("upper", wallStrip(dims, face, BRICK_TO, AU, PANEL_TOP, H, 1.5));
    const s = face === "vPlus" ? 1 : -1;
    // A brick pier where the brick meets the oak, and the dado rail along the panelling.
    L("brick", uvMetres(box(BRICK_TO, H / 2, s * (HW - 0.06), 0.22, H, 0.12), ["x", "y"], 0.5));
    L(
      "oakDark",
      box((BRICK_TO + AU) / 2, PANEL_TOP + 0.03, s * (HW - 0.025), AU - BRICK_TO, 0.06, 0.05),
    );
  }
  // The apse: an inward-facing half cylinder, oak to the dado, dark plaster above.
  const apse = (y0: number, y1: number, mat: string, su: number) => {
    const g = inward(new THREE.CylinderGeometry(AR, AR, y1 - y0, 48, 2, true, 0, Math.PI));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (uv.getX(i) * Math.PI * AR) / su,
        (uv.getY(i) * (y1 - y0)) / (mat === "oak" ? PANEL_TOP : 1.5),
      );
    L(mat, g.translate(AU, (y0 + y1) / 2, 0));
  };
  apse(0, PANEL_TOP, "oak", 0.6);
  apse(PANEL_TOP, H, "upper", 1.5);
  L(
    "oakDark",
    inward(
      new THREE.CylinderGeometry(AR - 0.025, AR - 0.025, 0.06, 48, 1, true, 0, Math.PI),
    ).translate(AU, PANEL_TOP + 0.03, 0),
  );
  // Door architrave in dark oak.
  L("oakDark", box(0.06, DOOR_H / 2 + 0.03, -jamb + 0.03, 0.06, DOOR_H + 0.06, 0.06));
  L("oakDark", box(0.06, DOOR_H / 2 + 0.03, jamb - 0.03, 0.06, DOOR_H + 0.06, 0.06));
  L("oakDark", box(0.06, DOOR_H + 0.09, 0, 0.06, 0.06, 2 * jamb));

  yield;
  // ---------- Open cubbies with red shirts (blank backs), in two era wings ----------
  const shirt = (g: THREE.BufferGeometry) => L("shirt", g);
  const cubby = (u: number, v: number, du: number, dv: number, bag: boolean) => {
    const parts: [string, THREE.BufferGeometry][] = [
      ["cubbyBack", box(0, 1.09, -CUBBY_D + 0.015, CUBBY_W, 1.94, 0.03)],
      ["oak", box(-CUBBY_W / 2 + 0.015, 1.09, -CUBBY_D / 2, 0.03, 1.94, CUBBY_D)],
      ["oak", box(CUBBY_W / 2 - 0.015, 1.09, -CUBBY_D / 2, 0.03, 1.94, CUBBY_D)],
      ["oak", box(0, CUBBY_TOP, -CUBBY_D / 2, CUBBY_W, 0.05, CUBBY_D)],
      ["oak", box(0, 1.92, -CUBBY_D / 2 - 0.02, CUBBY_W - 0.06, 0.03, CUBBY_D - 0.06)],
      ["oakDark", box(0, 0.06, -CUBBY_D / 2, CUBBY_W, 0.12, CUBBY_D)],
      ["oakDark", box(0, CUBBY_TOP + 0.07, 0.005, CUBBY_W, 0.09, 0.03)],
      // A blank brass nameplate (names and numbers only once verified).
      ["brass", box(0, CUBBY_TOP + 0.07, 0.025, 0.22, 0.05, 0.01)],
      ["brass", box(0, 1.76, -0.3, 0.02, 0.06, 0.08)],
      ["boot", box(-0.08, 0.17, -0.22, 0.1, 0.1, 0.28)],
      ["boot", box(0.08, 0.17, -0.22, 0.1, 0.1, 0.28)],
    ];
    if (bag) parts.push(["bag", box(0, 2.0, -0.24, CUBBY_W * 0.7, 0.14, 0.3)]);
    for (const [mat, g] of parts) L(mat, place(g, u, 0, v, du, dv));
    shirt(place(shirtGeometry(0.98).translate(0, 1.74, -0.24), u, 0, v, du, dv));
    if (theme.cubbyLight) {
      // A slim light strip just under the top shelf, at the front, washing down over the shirt.
      L(
        "lamp",
        place(box(0, CUBBY_TOP - 0.04, -0.06, CUBBY_W - 0.1, 0.015, 0.03), u, 0, v, du, dv),
      );
      cubbyLamps.push([u - du * 0.25, v - dv * 0.25]);
    }
  };
  const cubbyLamps: [number, number][] = [];
  const step = CUBBY_W / (AR - 0.02);
  let k = 0;
  for (const sign of [1, -1]) {
    for (let phi = APEX_GAP + step / 2; phi < Math.PI / 2 - step / 3; phi += step) {
      const a = sign * phi;
      const r = AR - 0.005;
      cubby(AU + r * Math.cos(a), r * Math.sin(a), -Math.cos(a), -Math.sin(a), k++ % 3 === 0);
    }
    // Two more along the straight wall, completing the wing.
    for (const u of [AU - 0.35, AU - 0.35 - CUBBY_W]) cubby(u, sign * HW, 0, -sign, k++ % 3 === 0);
  }

  yield;
  // ---------- One continuous red leather bench following the horseshoe ----------
  const seat = (u: number, v: number, du: number, dv: number, len: number) => {
    L("leather", place(box(0, 0.44, 0, len, 0.12, 0.44), u, 0, v, du, dv));
    L("oakDark", place(box(0, 0.19, 0.02, len, 0.38, 0.36), u, 0, v, du, dv));
  };
  const br = AR - CUBBY_D - 0.26;
  const segs = 30;
  for (let i = 0; i < segs; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / segs) * Math.PI;
    seat(
      AU + br * Math.cos(a),
      br * Math.sin(a),
      -Math.cos(a),
      -Math.sin(a),
      (Math.PI * br) / segs + 0.02,
    );
  }
  for (const sign of [1, -1]) seat(AU - 0.66, sign * br, 0, -sign, 1.3);

  yield;
  // ---------- Era plaques above each wing ----------
  for (const w of UNITED_WINGS) {
    const a = w.sign * ((53 * Math.PI) / 180);
    const r = AR - 0.04;
    // A room behind a left-hand door is the mirror image of this layout: flip the plaque's
    // texture across so its lettering still reads left to right.
    const plate = new THREE.PlaneGeometry(1.0, 0.31);
    if (door.side < 0) {
      const uv = plate.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    }
    L(
      `plaque${w.chapter}`,
      place(plate, AU + r * Math.cos(a), 2.5, r * Math.sin(a), -Math.cos(a), -Math.sin(a)),
    );
  }

  yield;
  // ---------- Ring light over the inlay; downlights ----------
  L(
    "lamp",
    new THREE.TorusGeometry(1.1, 0.035, 8, 64).rotateX(Math.PI / 2).translate(AU, H - 0.5, 0),
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    L("steel", box(AU + 1.1 * Math.cos(a), H - 0.25, 1.1 * Math.sin(a), 0.015, 0.5, 0.015));
  }
  const downlights: [number, number][] = [];
  for (let u = 0.6; u < AU; u += 1.2) for (const v of [-2.4, 0, 2.4]) downlights.push([u, v]);
  for (const [u, v] of downlights)
    L("lamp", new THREE.CircleGeometry(0.07, 16).rotateX(Math.PI / 2).translate(u, H - 0.004, v));

  yield;
  // ---------- Station furniture: timber pier and brass frame, cases, the flat screen ----------
  const st = (id: StationKind) => spec.stations.find((x) => x.id === id)!;
  const at = (id: StationKind, mat: string, g: THREE.BufferGeometry) =>
    kit.atStation(mat, g, st(id).anchor, FACE_OF[id]!);
  at("chapter", "oakDark", box(0, 0.25, -0.1, 2.75, 2.6, 0.12));
  for (const [x, y, sw, sh] of [
    [0, 0.68, 2.36, 0.06],
    [0, -0.68, 2.36, 0.06],
    [-1.15, 0, 0.06, 1.42],
    [1.15, 0, 0.06, 1.42],
  ])
    at("chapter", "brass", box(x, y, -0.01, sw, sh, 0.03));
  at("stats", "oakDark", box(0, 0, -0.04, 1.56, 1.26, 0.06));
  at("matches", "brass", box(0, 0, -0.03, 1.8, 1.1, 0.04));
  {
    const [pw, ph] = UNITED_SCREEN;
    at("match", "screenBody", box(0, 0, -0.04, pw + 0.08, ph + 0.08, 0.06));
    at("match", "steel", box(0, 0, -0.09, pw * 0.4, ph * 0.4, 0.05));
  }
  at("exit", "oakDark", box(0, 0, -0.012, 0.86, 0.36, 0.02));

  yield;
  // ---------- Light: warm tungsten pools, the ring light, darker corners ----------
  const P = (u: number, y: number, v: number) => roomPoint(door, u, y, v);
  const warm = new THREE.Color(theme.light);
  const lights: RigLight[] = [];
  for (const [u, v] of downlights)
    lights.push({ p: P(u, H - 0.15, v), color: warm, power: 0.11, reach: 1.2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    lights.push({
      p: P(AU + 1.1 * Math.cos(a), H - 0.55, 1.1 * Math.sin(a)),
      color: warm,
      power: 0.09,
      reach: 1.5,
    });
  }
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / 10) * Math.PI;
    lights.push({
      p: P(AU + 2.8 * Math.cos(a), 2.6, 2.8 * Math.sin(a)),
      color: warm,
      power: 0.2,
      reach: 1.25,
    });
  }
  lights.push({ p: P(D - 1.2, 2.8, 0), color: warm, power: 0.2, reach: 1.4 });
  for (const sgn of [1, -1])
    for (const u of [AU - 0.35, AU - 0.35 - CUBBY_W])
      lights.push({ p: P(u, 2.6, sgn * (HW - 0.4)), color: warm, power: 0.18, reach: 1.1 });
  const shade = (x: number, y: number, z: number) => {
    const u = door.side * x - CORRIDOR.width / 2;
    const v = z - door.z;
    const dWall = u > AU ? AR - Math.hypot(u - AU, v) : Math.min(u, HW - Math.abs(v));
    const corner =
      Math.exp(-Math.max(0, dWall) / 0.35) * (Math.exp(-y / 0.45) + Math.exp(-(H - y) / 0.4));
    let k = 1 - 0.45 * Math.min(1, corner);
    // Inside the cubbies and under the bench.
    if (dWall < CUBBY_D && u > AU - 1.6 && y < CUBBY_TOP) k *= 0.8;
    if (y < 0.38 && Math.abs(dWall - (CUBBY_D + 0.26)) < 0.25 && u > AU - 1.4) k *= 0.5;
    return k;
  };
  for (const [u, v] of cubbyLamps)
    lights.push({ p: P(u, CUBBY_TOP - 0.25, v), color: warm, power: 0.16, reach: 0.65 });
  const scale = theme.lightScale ?? 1;
  for (const l of lights) l.power *= scale;
  const light = lightRig(new THREE.Color(...theme.ambient), lights, shade, 1.0);

  return yield* kit.buildSteps(
    {
      ...theme.materials(),
      brass: { color: "#b08a46" },
      steel: { color: "#3a3d42" },
      boot: { color: "#141414" },
      bag: { map: lazyTexture(() => canvasBagTexture()) },
      screenBody: { color: "#0d0e10" },
      plaque2: { map: lazyTexture(() => plateTexture(...plaques[2])) },
      plaque5: { map: lazyTexture(() => plateTexture(...plaques[5])) },
    },
    light,
  );
}
