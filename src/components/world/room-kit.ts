import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bakeSteps, type LightFn } from "./bake";
import { CORRIDOR, type DoorSpec, type RoomDims, type StationKind, type Vec3 } from "./layout";

/**
 * Shared building kit for the dressing rooms (docs/m2/08). Geometry is written in
 * room-local coordinates (x = u, metres into the room from the door wall; y = height;
 * z = v, along the tunnel axis), mirrored into world space for rooms on the left, then
 * merged per material and lit once with the room's precomputed light rig.
 */

export type Face = "back" | "door" | "vPlus" | "vMinus";

/** Which wall each station's display hangs on. */
export const FACE_OF: Partial<Record<StationKind, Face>> = {
  chapter: "back",
  seasons: "vPlus",
  stats: "vMinus",
  matches: "vMinus",
  match: "vPlus",
  exit: "door",
  // Portugal's vitrine stands in the middle of the room; its station gives its own angle.
  honours: "door",
};

/** World Y rotation that makes a plane (normal +z) face into the room from the given wall. */
export function faceAngle(face: Face, side: -1 | 1) {
  if (face === "back") return (-side * Math.PI) / 2;
  if (face === "door") return (side * Math.PI) / 2;
  return face === "vPlus" ? Math.PI : 0;
}

/** Room-local Y rotation that turns a plane (normal +z) to face into the room from a wall. */
const LOCAL_FACE: Record<Face, number> = {
  back: -Math.PI / 2,
  door: Math.PI / 2,
  vPlus: Math.PI,
  vMinus: 0,
};

/** An axis-aligned box centred at (u, y, v) with sizes along u, y and v. */
export function box(u: number, y: number, v: number, su: number, sy: number, sv: number) {
  return new THREE.BoxGeometry(su, sy, sv).translate(u, y, v);
}

/** Planar UVs from two position axes, in metres per texture repeat (separately per axis). */
export function uvMetres(
  g: THREE.BufferGeometry,
  axes: ["x" | "y" | "z", "x" | "y" | "z"],
  su: number,
  sv = su,
  offset: [number, number] = [0, 0],
) {
  const uv = g.attributes.uv;
  const pos = g.attributes.position;
  const get = (i: number, a: "x" | "y" | "z") =>
    a === "x" ? pos.getX(i) : a === "y" ? pos.getY(i) : pos.getZ(i);
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (get(i, axes[0]) - offset[0]) / su, (get(i, axes[1]) - offset[1]) / sv);
  uv.needsUpdate = true;
  return g;
}

/**
 * A strip of wall: from a0 to a1 along the wall, y0 to y1 high, `off` metres out from it,
 * facing into the room. UVs in metres along the wall and up (su × sv per repeat; the
 * vertical origin is y0 so a band texture starts at the band's bottom edge).
 */
export function wallStrip(
  dims: RoomDims,
  face: Face,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  su: number,
  sv = su,
  off = 0,
) {
  const len = a1 - a0,
    h = y1 - y0;
  const g = new THREE.PlaneGeometry(
    len,
    h,
    Math.max(1, Math.ceil(len / 0.5)),
    Math.max(1, Math.ceil(h / 0.5)),
  );
  g.rotateY(LOCAL_FACE[face]);
  const a = (a0 + a1) / 2,
    yc = (y0 + y1) / 2;
  if (face === "back") g.translate(dims.depth - off, yc, a);
  else if (face === "door") g.translate(off, yc, a);
  else if (face === "vPlus") g.translate(a, yc, dims.halfWidth - off);
  else g.translate(a, yc, -dims.halfWidth + off);
  return uvMetres(g, face === "back" || face === "door" ? ["z", "y"] : ["x", "y"], su, sv, [0, y0]);
}

/** Rotates a plane-like geometry (normal +z) to face into the room from a wall, in local space. */
export function faceLocal(g: THREE.BufferGeometry, face: Face) {
  return g.rotateY(LOCAL_FACE[face]);
}

/**
 * A simplified short-sleeved shirt (front and back faces), collar top-centre at the origin,
 * hanging down -y, facing +z. Its texture spans the silhouette's bounding box.
 */
export function shirtGeometry(scale = 1) {
  const pts: [number, number][] = [
    [-0.07, 0],
    [-0.17, -0.025],
    [-0.3, -0.11],
    [-0.25, -0.25],
    [-0.2, -0.21],
    [-0.2, -0.62],
    [0.2, -0.62],
    [0.2, -0.21],
    [0.25, -0.25],
    [0.3, -0.11],
    [0.17, -0.025],
    [0.07, 0],
    [0, -0.06],
  ];
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * scale, y * scale)));
  const front = new THREE.ShapeGeometry(shape);
  const uv = front.attributes.uv;
  const pos = front.attributes.position;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (pos.getX(i) / scale + 0.3) / 0.6, (pos.getY(i) / scale + 0.62) / 0.62);
  const back = front.clone().rotateY(Math.PI).translate(0, 0, -0.012);
  return mergeGeometries([front, back])!;
}

/**
 * A texture made only when its material is built (incremental construction). The same lazy
 * texture shared by several materials is made once. Its maker may itself yield (a long canvas
 * drawing split into pieces).
 */
export type LazyTexture = {
  get: () => Generator<void, THREE.Texture, void>;
};
export function lazyTexture(
  make: () => THREE.Texture | Generator<void, THREE.Texture, void>,
): LazyTexture {
  let made: THREE.Texture | null = null;
  return {
    *get() {
      if (made) return made;
      const r = make();
      made = r instanceof THREE.Texture ? r : yield* r;
      return made;
    },
  };
}

export type MatSpec = {
  map?: THREE.Texture | LazyTexture;
  color?: string;
  /** Emissive surfaces (lamps, glass blocks) are not lit by the rig and skip tone mapping. */
  emissive?: boolean;
  /** Seen from both sides (thin surfaces such as arch reveals). */
  double?: boolean;
  /** Below 1: a transparent surface (glass), drawn after the opaque ones. */
  opacity?: number;
};

export type BuiltRoom = {
  meshes: { geometry: THREE.BufferGeometry; material: THREE.Material }[];
  /** Every texture the room's materials use (uploaded ahead of first sight). */
  textures: THREE.Texture[];
  dispose: () => void;
};

export class RoomKit {
  private groups = new Map<string, THREE.BufferGeometry[]>();
  private readonly toWorld: THREE.Matrix4;
  constructor(
    readonly door: DoorSpec,
    readonly dims: RoomDims,
  ) {
    // The end door (Hall of Trophies): a quarter turn, so u runs on along the tunnel (−z).
    this.toWorld = door.end
      ? new THREE.Matrix4()
          .makeTranslation(0, 0, door.z)
          .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))
      : new THREE.Matrix4()
          .makeTranslation(door.side * (CORRIDOR.width / 2), 0, door.z)
          .multiply(new THREE.Matrix4().makeScale(door.side, 1, 1));
  }

  private push(mat: string, g: THREE.BufferGeometry) {
    const list = this.groups.get(mat) ?? [];
    // Merge needs one attribute layout: drop BoxGeometry's material groups.
    g.clearGroups();
    list.push(g);
    this.groups.set(mat, list);
  }

  /** Adds geometry written in room-local coordinates. */
  local(mat: string, g: THREE.BufferGeometry) {
    g.applyMatrix4(this.toWorld);
    // A mirrored room (door on the left) reverses triangle winding: restore it.
    if (this.door.side < 0 && !this.door.end && g.index) {
      const idx = g.index.array as Uint16Array | Uint32Array;
      for (let i = 0; i < idx.length; i += 3) {
        const t = idx[i + 1];
        idx[i + 1] = idx[i + 2];
        idx[i + 2] = t;
      }
      g.index.needsUpdate = true;
    }
    this.push(mat, g);
  }

  /** Adds geometry already in world space (displays placed by their station anchor). */
  world(mat: string, g: THREE.BufferGeometry) {
    this.push(mat, g);
  }

  /** Places display-local geometry (x right, y up, z out of the wall) at a station's face. */
  atStation(mat: string, g: THREE.BufferGeometry, anchor: Vec3, face: Face) {
    this.atAngle(mat, g, anchor, faceAngle(face, this.door.side));
  }

  /** The same, for a display turned to a world Y angle (a station's `angle`). */
  atAngle(mat: string, g: THREE.BufferGeometry, anchor: Vec3, angle: number) {
    g.rotateY(angle);
    g.translate(anchor[0], anchor[1], anchor[2]);
    this.world(mat, g);
  }

  build(materials: Record<string, MatSpec>, light: LightFn): BuiltRoom {
    const steps = this.buildSteps(materials, light);
    for (;;) {
      const r = steps.next();
      if (r.done) return r.value;
    }
  }

  /**
   * The same build in small pieces (incremental construction): it yields after each material's
   * merge, during its light bake (every few thousand vertices) and around each texture it makes.
   */
  *buildSteps(
    materials: Record<string, MatSpec>,
    light: LightFn,
  ): Generator<void, BuiltRoom, void> {
    const meshes: BuiltRoom["meshes"] = [];
    const textures = new Set<THREE.Texture>();
    for (const [key, list] of this.groups) {
      const spec = materials[key];
      if (!spec) throw new Error(`room kit: no material "${key}"`);
      let map: THREE.Texture | null = null;
      if (spec.map instanceof THREE.Texture) map = spec.map;
      else if (spec.map) {
        map = yield* spec.map.get();
        yield;
      }
      if (map) textures.add(map);
      // Merging needs one layout: if any part is non-indexed (extrusions), expand the rest too.
      const mixed = list.some((g) => !g.index) && list.some((g) => g.index);
      const parts = mixed ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list;
      const geometry = mergeGeometries(parts, false)!;
      if (!geometry) throw new Error(`room kit: could not merge "${key}"`);
      list.forEach((g) => g.dispose());
      if (mixed) parts.forEach((g) => g.dispose());
      yield;
      if (!spec.emissive) yield* bakeSteps(geometry, 1, light);
      const material = new THREE.MeshBasicMaterial({
        map,
        color: spec.color ?? "#ffffff",
        vertexColors: !spec.emissive,
        toneMapped: !spec.emissive,
        side: spec.double || spec.opacity !== undefined ? THREE.DoubleSide : THREE.FrontSide,
        ...(spec.opacity !== undefined
          ? { transparent: true, opacity: spec.opacity, depthWrite: false }
          : {}),
      });
      meshes.push({ geometry, material });
      yield;
    }
    // Textures given directly (not lazily) belong to the room too, used or not, as before.
    for (const m of Object.values(materials))
      if (m.map instanceof THREE.Texture) textures.add(m.map);
    return {
      meshes,
      textures: [...textures],
      dispose: () => {
        for (const m of meshes) {
          m.geometry.dispose();
          m.material.dispose();
        }
        textures.forEach((t) => t.dispose());
      },
    };
  }
}
