"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { exhibitViewZ, exhibits, frameCentreY, frameSize, type Exhibit } from "@/content/gallery";
import { clubs } from "@/content/placeholder";
import { anim } from "./anim";
import { W, bakedLight, disposeAll, vaultY } from "./bake";
import { world, type Tier } from "./store";
import { fitSize, glowTexture } from "./textures";

/**
 * The museum gallery on the tunnel walls: 29 framed placeholders in six draw
 * calls (frames, mats, faces, light washes, ceiling spots, brass rails). Light
 * is baked like the rest of the tunnel; approaching a frame lifts its spotlight.
 * No photograph is shown: every face is a labelled placeholder drawn locally.
 */
export type GalleryLabels = { line1: string; line2: string; chapter: Record<number, string> };
export type GalleryHandlers = { onExhibit: (id: string) => void; canClick: () => boolean };

const DEPTH = 0.045;
const MAT_INSET = 0.025;
const BORDER: Record<Exhibit["size"], number> = { centre: 0.11, standard: 0.065, small: 0.045 };

type Placed = {
  x: Exhibit;
  w: number;
  h: number;
  cy: number;
  rotY: number;
  /** Unit vector from the wall into the corridor. */
  normal: THREE.Vector3;
  /** Unit vector along the wall, to the viewer's right when facing the frame. */
  right: THREE.Vector3;
  /** Point on the wall surface at the frame's centre. */
  wall: THREE.Vector3;
  photo: [number, number];
};

/** The picture area inside the mat: a licensed photo keeps its own aspect ratio (no cropping). */
function fitPhoto(x: Exhibit, maxW: number, maxH: number): [number, number] {
  if (!x.image) return [maxW, maxH];
  const a = x.image.width / x.image.height;
  return a > maxW / maxH ? [maxW, maxW / a] : [maxH * a, maxH];
}

/** Geometry facts for each exhibit, shared by the scene, the camera and hotspots. */
export function placeExhibit(x: Exhibit): Placed {
  const [w, h] = frameSize(x);
  const cy = frameCentreY(x);
  const rotY = (-x.side * Math.PI) / 2;
  const normal = new THREE.Vector3(-x.side, 0, 0);
  const right = new THREE.Vector3(Math.cos(rotY), 0, -Math.sin(rotY));
  const b = BORDER[x.size];
  return {
    x,
    w,
    h,
    cy,
    rotY,
    normal,
    right,
    wall: new THREE.Vector3((x.side * W) / 2, cy, x.z),
    photo: fitPhoto(x, w - 2 * (MAT_INSET + b), h - 2 * (MAT_INSET + b)),
  };
}
const PLACED = exhibits.map(placeExhibit);

const tintOf = (slug: string) => clubs.find((c) => c.slug === slug)?.tint ?? "#5c636b";

/** Draws every placeholder face into one atlas. Returns the texture and each face's UV rect. */
function buildAtlas(labels: GalleryLabels, tier: Tier) {
  const [AW, AH] = tier === "low" ? [1024, 512] : [2048, 1024];
  const cols = 8;
  const cell = AW / cols;
  const c = document.createElement("canvas");
  c.width = AW;
  c.height = AH;
  const g = c.getContext("2d")!;
  g.fillStyle = "#16181b";
  g.fillRect(0, 0, AW, AH);
  const uvs: [number, number, number, number][] = [];
  PLACED.forEach((p, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const pad = cell * 0.04;
    const maxW = cell - 2 * pad;
    const aspect = p.photo[0] / p.photo[1];
    const fw = aspect >= 1 ? maxW : maxW * aspect;
    const fh = aspect >= 1 ? maxW / aspect : maxW;
    const x0 = col * cell + (cell - fw) / 2;
    const y0 = row * cell + (cell - fh) / 2;
    // A neutral card, faintly tinted with the club light — never a depiction.
    g.fillStyle = "#24272b";
    g.fillRect(x0, y0, fw, fh);
    g.globalAlpha = 0.22;
    g.fillStyle = tintOf(p.x.club);
    g.fillRect(x0, y0, fw, fh);
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(242,239,232,0.35)";
    g.lineWidth = Math.max(1, cell / 128);
    const inset = Math.min(fw, fh) * 0.07;
    g.strokeRect(x0 + inset, y0 + inset, fw - 2 * inset, fh - 2 * inset);
    g.fillStyle = "rgba(242,239,232,0.82)";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const cx = x0 + fw / 2;
    const cyy = y0 + fh / 2;
    const fit = (text: string, weight: string, family: string, size: number, maxWidth: number) => {
      const font = (n: number) => `${weight} ${n}px ${family}`;
      const s = fitSize(
        (n) => ((g.font = font(n)), g.measureText(text).width),
        maxWidth,
        size,
        6,
        1,
      );
      g.font = font(s);
      return s;
    };
    const tw = fw - 2 * inset - cell * 0.04;
    const display = `"Big Shoulders", "Arial Narrow", sans-serif`;
    const mono = `"IBM Plex Mono", ui-monospace, monospace`;
    if (p.x.image) {
      // Licensed photograph: a plain card shows only until the photo has loaded.
      uvs.push([x0 / AW, 1 - (y0 + fh) / AH, (x0 + fw) / AW, 1 - y0 / AH]);
      return;
    }
    const s1 = fit(labels.line1, "800", display, cell * 0.11, tw);
    g.fillText(labels.line1, cx, cyy - s1 * 0.75);
    fit(labels.line2, "800", display, s1, tw);
    g.fillText(labels.line2, cx, cyy + s1 * 0.3);
    g.fillStyle = "rgba(242,239,232,0.6)";
    fit(labels.chapter[p.x.chapter] ?? "", "500", mono, cell * 0.045, tw);
    g.fillText(labels.chapter[p.x.chapter] ?? "", cx, cyy + s1 * 1.3);
    uvs.push([x0 / AW, 1 - (y0 + fh) / AH, (x0 + fw) / AW, 1 - y0 / AH]);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, uvs };
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();
const SPOT = new THREE.Color("#ffe3b8");

export function Gallery({
  labels,
  handlers,
}: {
  labels: GalleryLabels;
  handlers: GalleryHandlers;
}) {
  const frames = useRef<THREE.InstancedMesh>(null);
  const mats = useRef<THREE.InstancedMesh>(null);
  const washes = useRef<THREE.InstancedMesh>(null);
  const spots = useRef<THREE.InstancedMesh>(null);
  const rails = useRef<THREE.InstancedMesh>(null);
  const faceMesh = useRef<THREE.Mesh>(null);
  const centres = useMemo(() => PLACED.filter((p) => p.x.size === "centre"), []);

  const res = useMemo(() => {
    const { tex, uvs } = buildAtlas(labels, world.get().tier);
    // Placeholder faces: one merged mesh, two triangles per exhibit (face index → exhibit).
    const pos = new Float32Array(PLACED.length * 4 * 3);
    const uv = new Float32Array(PLACED.length * 4 * 2);
    const col = new Float32Array(PLACED.length * 4 * 3);
    const idx: number[] = [];
    PLACED.forEach((p, i) => {
      const c = p.wall.clone().addScaledVector(p.normal, DEPTH + 0.004);
      const hw = p.photo[0] / 2;
      const hh = p.photo[1] / 2;
      const corners = [
        [-hw, -hh, 0, 0],
        [hw, -hh, 1, 0],
        [hw, hh, 1, 1],
        [-hw, hh, 0, 1],
      ];
      const [u0, v0, u1, v1] = uvs[i];
      corners.forEach(([dx, dy, a, b], k) => {
        const v = c.clone().addScaledVector(p.right, dx);
        v.y += dy;
        pos.set([v.x, v.y, v.z], (i * 4 + k) * 3);
        uv.set([a ? u1 : u0, b ? v1 : v0], (i * 4 + k) * 2);
      });
      const o = i * 4;
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const faces = new THREE.BufferGeometry();
    faces.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    faces.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    faces.setAttribute("color", new THREE.BufferAttribute(col, 3));
    faces.setIndex(idx);
    faces.computeBoundingSphere();
    return {
      tex,
      faces,
      faceMat: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true }),
      glow: glowTexture(),
    };
  }, [labels]);
  useEffect(() => () => disposeAll([res.tex, res.faces, res.faceMat, res.glow]), [res]);

  // Static instance transforms and baked colours.
  useEffect(() => {
    const light = (p: Placed, k: number, base: string) =>
      _c.set(base).multiply(bakedLight(p.wall.x, p.cy, p.x.z, new THREE.Color()).multiplyScalar(k));
    PLACED.forEach((p, i) => {
      _q.setFromEuler(_e.set(0, p.rotY, 0));
      // Frame
      _p.copy(p.wall).addScaledVector(p.normal, DEPTH / 2);
      frames.current!.setMatrixAt(i, _m.compose(_p, _q, _s.set(p.w, p.h, DEPTH)));
      frames.current!.setColorAt(i, light(p, 2.2, "#2a2c30"));
      // Mat (passe-partout)
      _p.copy(p.wall).addScaledVector(p.normal, DEPTH + 0.002);
      mats.current!.setMatrixAt(
        i,
        _m.compose(_p, _q, _s.set(p.w - 2 * MAT_INSET, p.h - 2 * MAT_INSET, 1)),
      );
      mats.current!.setColorAt(i, light(p, 1.9, "#e4ddcd"));
      // Light wash on the wall, centred a little above the frame
      _p.copy(p.wall).addScaledVector(p.normal, 0.004);
      _p.y += 0.14;
      // Kept tight to limit blended overdraw on integrated GPUs.
      washes.current!.setMatrixAt(i, _m.compose(_p, _q, _s.set(p.w * 1.6, p.h * 1.6, 1)));
      // Ceiling spot above the frame
      // Ceiling spot above the frame, on the vault.
      _p.set(p.x.side * (W / 2 - 0.45), vaultY(W / 2 - 0.45) - 0.07, p.x.z);
      spots.current!.setMatrixAt(i, _m.compose(_p, _q.identity(), _s.set(1, 1, 1)));
    });
    centres.forEach((p, i) => {
      _q.setFromEuler(_e.set(0, p.rotY, 0));
      _p.copy(p.wall).addScaledVector(p.normal, 0.015);
      _p.y = p.cy - p.h / 2 - 0.12;
      rails.current!.setMatrixAt(i, _m.compose(_p, _q, _s.set(p.w * 0.7, 0.018, 0.03)));
    });
    for (const m of [frames, mats, washes, spots, rails])
      m.current!.instanceMatrix.needsUpdate = true;
    frames.current!.instanceColor!.needsUpdate = true;
    mats.current!.instanceColor!.needsUpdate = true;
    world.invalidate();
  }, [centres]);

  // Approach and selection lift a frame's spotlight; written only when something changed.
  const last = useRef({ z: Infinity, ex: "", lights: -1 });
  useFrame(({ camera }) => {
    const s = world.get();
    const z = camera.position.z;
    const ex = s.exhibit ?? "";
    const L = anim.intro.lights;
    const l = last.current;
    // Spotlights change slowly with distance: refresh every 12 cm of walking, not every frame.
    if (Math.abs(z - l.z) < 0.12 && ex === l.ex && L === l.lights) return;
    l.z = z;
    l.ex = ex;
    l.lights = L;
    if (!faceMesh.current || !washes.current) return;
    const colors = faceMesh.current.geometry.attributes.color as THREE.BufferAttribute;
    const base = new THREE.Color();
    PLACED.forEach((p, i) => {
      const near = Math.max(0, 1 - Math.abs(z - p.x.z) / 3.5);
      const b = (p.x.id === ex ? 1.1 : 0.7 + 0.3 * near) * L;
      washes.current!.setColorAt(i, _c.copy(SPOT).multiplyScalar(0.38 * b));
      bakedLight(p.wall.x, p.cy, p.x.z, base).multiplyScalar(1.6 * (0.75 + 0.25 * b));
      for (let k = 0; k < 4; k++) colors.setXYZ(i * 4 + k, base.r, base.g, base.b);
    });
    washes.current!.instanceColor!.needsUpdate = true;
    colors.needsUpdate = true;
  });

  const click = (i: number | undefined) => {
    if (i === undefined || i < 0 || !handlers.canClick()) return;
    handlers.onExhibit(PLACED[i].x.id);
  };
  const over = () => {
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    document.body.style.cursor = "";
  };
  const n = PLACED.length;

  return (
    <group>
      <instancedMesh ref={frames} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <instancedMesh
        ref={mats}
        args={[undefined, undefined, n]}
        frustumCulled={false}
        onClick={(e) => {
          e.stopPropagation();
          click(e.instanceId);
        }}
        onPointerOver={over}
        onPointerOut={out}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
      <mesh
        ref={faceMesh}
        geometry={res.faces}
        material={res.faceMat}
        onClick={(e) => {
          e.stopPropagation();
          click(e.faceIndex == null ? undefined : Math.floor(e.faceIndex / 2));
        }}
        onPointerOver={over}
        onPointerOut={out}
      />
      <Photos handlers={handlers} />
      <instancedMesh ref={washes} args={[undefined, undefined, n]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={res.glow}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
      <instancedMesh ref={spots} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry args={[0.12, 0.08, 0.12]} />
        <meshBasicMaterial color="#25282c" />
      </instancedMesh>
      <instancedMesh
        ref={rails}
        args={[undefined, undefined, centres.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#9c7a3a" />
      </instancedMesh>
    </group>
  );
}

const PHOTOS = PLACED.filter((p) => p.x.image);
/** Load photographs within this distance (m) of the camera; release them beyond RELEASE. */
const LOAD = 22;
const RELEASE = 34;

/**
 * Approved photographs, one plane each, loaded only near the camera (progressive,
 * chapter by chapter) and released when far.
 *
 * Primary path: KTX2 / Basis Universal (UASTC) display copies in /gallery/ktx2/,
 * transcoded in a web worker to the GPU's own compressed format (BC7 on the Intel
 * HD 520, ASTC or ETC2 on phones). They upload as compressed blocks with their
 * mipmaps already built: about a quarter of the GPU memory and far less upload
 * work than RGBA. The transcoder (/basis/) is fetched only when the first photo
 * is needed. If KTX2 fails, the photo falls back to its JPEG (decoded and downsized
 * off the main thread). Uploads are queued: at most one per frame.
 */
type Slot = { tex: THREE.Texture | null; loading: boolean; failed: boolean; ktx: boolean };
let ktx2: Promise<import("three/examples/jsm/loaders/KTX2Loader.js").KTX2Loader> | null = null;
function ktx2Loader(gl: THREE.WebGLRenderer) {
  ktx2 ??= import("three/examples/jsm/loaders/KTX2Loader.js").then(({ KTX2Loader }) =>
    new KTX2Loader().setTranscoderPath("/basis/").setWorkerLimit(1).detectSupport(gl),
  );
  return ktx2;
}
/** Display copy of an approved photo: same id, compressed (the licensed original is unchanged). */
const ktxUrl = (id: string) => `/gallery/ktx2/${id}.ktx2`;

function Photos({ handlers }: { handlers: GalleryHandlers }) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const slots = useRef<Slot[]>(
    PHOTOS.map(() => ({ tex: null, loading: false, failed: false, ktx: true })),
  );
  const geoms = useMemo(
    () =>
      PHOTOS.map((p) => {
        const g = new THREE.PlaneGeometry(p.photo[0], p.photo[1]);
        g.rotateY(p.rotY);
        const c = p.wall.clone().addScaledVector(p.normal, DEPTH + 0.007);
        g.translate(c.x, c.y, c.z);
        return g;
      }),
    [],
  );
  /** Loaded textures waiting for upload: at most one goes to the GPU per frame (no spikes). */
  const ready = useRef<{ i: number; tex: THREE.Texture }[]>([]);
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const all = slots.current;
    const queued = ready.current;
    return () => {
      disposeAll(geoms);
      for (const sl of all) disposeAll([sl.tex]);
      for (const q of queued) q.tex.dispose();
    };
  }, [geoms]);

  /** JPEG fallback: decoded and downsized off the main thread, as before. */
  const loadJpeg = (p: Placed, i: number) => {
    const img = p.x.image!;
    const long = Math.min(p.x.size === "centre" ? 1024 : 768, Math.max(img.width, img.height));
    const k = long / Math.max(img.width, img.height);
    const l = new THREE.ImageBitmapLoader();
    l.setOptions({
      imageOrientation: "flipY",
      resizeWidth: Math.round(img.width * k),
      resizeHeight: Math.round(img.height * k),
      resizeQuality: "high",
    });
    l.load(
      img.src,
      (bitmap) => {
        const t = new THREE.Texture(bitmap);
        t.flipY = false;
        ready.current.push({ i, tex: t });
        world.invalidate();
      },
      undefined,
      () => {
        slots.current[i].loading = false;
        slots.current[i].failed = true; // the plain card stays
      },
    );
  };
  const load = (p: Placed, i: number) => {
    const sl = slots.current[i];
    sl.loading = true;
    if (!sl.ktx) return loadJpeg(p, i);
    ktx2Loader(gl)
      .then((loader) => loader.loadAsync(ktxUrl(p.x.id)))
      .then((t) => {
        // KTX2 rows are stored top-first and compressed data cannot be flipped on upload.
        t.repeat.set(1, -1);
        t.offset.set(0, 1);
        ready.current.push({ i, tex: t });
        world.invalidate();
      })
      .catch(() => {
        sl.ktx = false;
        loadJpeg(p, i);
      });
  };

  const lastZ = useRef(Infinity);
  useFrame(({ camera }) => {
    // Upload at most one loaded photo this frame.
    const next = ready.current.shift();
    if (next) {
      const sl = slots.current[next.i];
      const mesh = meshes.current[next.i];
      if (mesh && sl.loading) {
        const t = next.tex;
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.needsUpdate = true;
        gl.initTexture(t);
        sl.tex = t;
        sl.loading = false;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.map = t;
        mat.needsUpdate = true;
        mesh.visible = true;
      } else next.tex.dispose();
      world.invalidate();
    }
    const z = camera.position.z;
    const s = world.get();
    const moved = Math.abs(z - lastZ.current) >= 0.12;
    if (moved) lastZ.current = z;
    PHOTOS.forEach((p, i) => {
      const sl = slots.current[i];
      const mesh = meshes.current[i];
      if (!mesh) return;
      const d = Math.abs(z - p.x.z);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if ((d < LOAD || s.exhibit === p.x.id) && !sl.tex && !sl.loading && !sl.failed) load(p, i);
      else if (d > RELEASE && sl.tex && s.exhibit !== p.x.id) {
        mesh.visible = false;
        mat.map = null;
        mat.needsUpdate = true;
        const img = sl.tex.image as ImageBitmap | undefined;
        sl.tex.dispose();
        if (img && typeof img.close === "function") img.close();
        sl.tex = null;
      }
      if (moved || s.exhibit === p.x.id) {
        const near = Math.max(0, 1 - d / 3.5);
        const b = p.x.id === s.exhibit ? 1.08 : 0.86 + 0.14 * near;
        bakedLight(p.wall.x, p.cy, p.x.z, _c).multiplyScalar(1.7 * b * anim.intro.lights);
        mat.color.setRGB(Math.min(1.1, _c.r), Math.min(1.1, _c.g), Math.min(1.1, _c.b));
      }
    });
    // Measurement hook (?perf=1): resident photo textures and their approximate GPU bytes.
    if (typeof window !== "undefined" && window.__goatPerf) {
      let n = 0;
      let bytes = 0;
      for (const sl of slots.current) {
        if (!sl.tex) continue;
        n++;
        const im = sl.tex.image as { width: number; height: number };
        // Compressed (BC7/ASTC 4x4): 1 byte per pixel; RGBA8: 4. Mipmaps add a third.
        bytes +=
          (im.width * im.height * (sl.tex instanceof THREE.CompressedTexture ? 1 : 4) * 4) / 3;
      }
      window.__goatPerf.gallery = { photos: n, bytes: Math.round(bytes) };
    }
  });

  return (
    <>
      {PHOTOS.map((p, i) => (
        <mesh
          key={p.x.id}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geoms[i]}
          visible={false}
          onClick={(e) => {
            e.stopPropagation();
            if (handlers.canClick()) handlers.onExhibit(p.x.id);
          }}
          onPointerOver={() => {
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

/** Where the camera stands (on the rail) and looks when an exhibit is open. */
export function exhibitView(id: string) {
  const p = PLACED.find((q) => q.x.id === id);
  if (!p) return null;
  return {
    z: exhibitViewZ(p.x),
    look: [p.wall.x - p.x.side * 0.02, p.cy, p.x.z] as [number, number, number],
  };
}
