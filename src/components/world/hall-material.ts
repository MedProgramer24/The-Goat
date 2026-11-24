import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The Hall of Trophies' gold (statue, cups, door): a metallic material reflecting a soft studio
 * environment, unlike the rooms' baked surfaces. Small on purpose: the tunnel's door uses it too.
 */
let gold: THREE.MeshStandardMaterial | null = null;
let envTarget: THREE.WebGLRenderTarget | null = null;
/** The hall's gold, shared (and kept for the page's lifetime: its shader is compiled once). */
export function hallGoldMaterial(gl: THREE.WebGLRenderer) {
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
