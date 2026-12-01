// The two places of "The Spike That Fit the Wound", each a closed group in LOCAL coordinates (floor y = 0);
// world.ts shows the template of the current shot's place at PLACE.
//   plain : Late Jurassic floodplain (kit/jurassic.ts). Action area x -12..12, z -6..6, river along z +6..+14.
//   desk  : tabletop x -1.2..1.2, z -0.7..0.9 (top y = 0), cork board 0.5 x 0.35 lying flat at the origin (top y = 0.03).
import * as THREE from "three";
import { Batch, V, lam, boxGeo } from "./build";
import { ctex, rep, planks, rng } from "../kit/paint";
import { floodplain, fernClump, cycad, horsetail, conifer, log } from "../kit/jurassic";
import { Place, PLACE } from "./story";

const cork = () => ctex("cork", 512, 512, (g, r) => {
  g.fillStyle = "#c99a62"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = ["#b07c46", "#dcb27a", "#9c6b3a", "#e4c08c"][Math.floor(r() * 4)];
    const x = r() * 512, y = r() * 512, s = 2 + r() * 5;
    g.beginPath(); g.ellipse(x, y, s, s * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill();
  }
});
const room = () => ctex("roomWall", 1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#efe2cf"); gr.addColorStop(1, "#d9c3a6");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 14; i++) { // soft out-of-focus shapes: shelves, a lamp, frames
    const x = r() * 1024, y = 60 + r() * 380, s = 40 + r() * 90, rg = g.createRadialGradient(x, y, 0, x, y, s);
    const c = ["255,236,200", "200,170,140", "170,190,200", "230,200,160"][i % 4];
    rg.addColorStop(0, `rgba(${c},.55)`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
});
const buildPlain = () => {
  const g = new THREE.Group(), b = new Batch(), r = rng(21);
  floodplain(b, 11);
  for (let i = 0; i < 170; i++) fernClump(b, -14 + 28 * r(), -6 + 10.5 * r(), 1000 + i, 0.9 + 0.5 * r()); // ground cover over the action area
  for (const [x, z, s] of [[6.0, -6.4, 17], [7.6, -6.9, 20], [10.8, -6.2, 18], [-18, -8, 19], [18, -9, 21]]) conifer(b, x, z, 40 + x, s); // Allosaurus peeks between the first three
  cycad(b, -13, -3.5, 51, 1.3); cycad(b, 12.5, -5, 52, 1.1); cycad(b, -7, -7, 53, 1.4); cycad(b, 15, 1, 54, 1);
  log(b, -9, -4.6, 71, 4.5, 0.42, 0.2); log(b, 6.5, -4.8, 72, 3.6, 0.36, -0.15); log(b, -15, 2.5, 73, 4, 0.4, 1.2);
  b.build(g);
  return g;
};
const buildDesk = () => {
  const g = new THREE.Group(), b = new Batch();
  const wood = rep(planks(), 3, 2), wallT = room();
  b.add(boxGeo(V(-1.2, -0.06, -0.7), V(1.2, 0, 0.9), 0, false), lam("deskWood", () => ({ map: wood })));
  b.add(boxGeo(V(-0.25, 0, -0.175), V(0.25, 0.03, 0.175), 0, false), lam("corkTop", () => ({ map: rep(cork(), 1, 0.7) })));
  const fr = lam("corkFrame", () => ({ color: "#7b4f2f" }));
  for (const [x0, x1, z0, z1] of [[-0.27, 0.27, -0.195, -0.175], [-0.27, 0.27, 0.175, 0.195], [-0.27, -0.25, -0.175, 0.175], [0.25, 0.27, -0.175, 0.175]])
    b.add(boxGeo(V(x0, 0, z0), V(x1, 0.036, z1), 0, false), fr);
  const wall = new THREE.PlaneGeometry(8, 5); wall.translate(0, 1.6, -1.1);
  b.add(wall, lam("roomWallM", () => ({ map: wallT })));
  b.build(g, true);
  return g;
};

export type SetGroups = Record<Place, THREE.Group>;
/** every geometry/material owned by the templates: World.dispose() leaves these alone */
export const SHARED = new Set<unknown>();
let SETS: SetGroups | null = null;
/** build the templates once (rays unused: the plain is open) */
export const sets = (_rays?: unknown): SetGroups => {
  if (SETS) return SETS;
  SETS = { plain: buildPlain(), desk: buildDesk() };
  for (const k of Object.keys(SETS) as Place[]) {
    SETS[k].position.set(...PLACE[k]);
    SETS[k].traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) SHARED.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x) SHARED.add(x);
    });
  }
  return SETS;
};
export { PLACE };
