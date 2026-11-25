import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The end door's gold: a metallic material reflecting a soft studio environment, unlike the
 * tunnel's baked surfaces.
 */
let gold: THREE.MeshStandardMaterial | null = null;
let envTarget: THREE.WebGLRenderTarget | null = null;
/** The door's gold, shared (and kept for the page's lifetime: its shader is compiled once). */
export function doorGoldMaterial(gl: THREE.WebGLRenderer) {
  if (gold) return gold;
  const pmrem = new THREE.PMREMGenerator(gl);
  envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  gold = new THREE.MeshStandardMaterial({
    color: "#e0b450",
    metalness: 1,
    roughness: 0.24,
    envMap: envTarget.texture,
    envMapIntensity: 1.15,
  });
  return gold;
}
