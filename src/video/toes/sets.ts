// The three places of "Down to the Toes", each a closed group in LOCAL coordinates (floor y = 0); world.ts shows the
// template of the current shot's place at PLACE.
//   plain   : the ep05 Morrison floodplain in DRY SEASON (kit/jurassic.ts dryScope): low narrow channel, pale cracked mud flats,
//             browner plants, a bleached sauropod ribcage at (-25, -18) and a bone pile at (18, -10); 7 m clear around CARCASS.
//   kitchen : night kitchen corner, fridge front face at z = 0 (x -0.4..0.4, 1.8 m, door hinged left, group "fridgeDoor"), counter
//             to the right, tiled wall at z = -0.7. Interior is emissive: world.ts drives it with setGlow(k) / the "spill" quad.
//   table   : lab tabletop, top y = 0.75: two rows of 10 fossil bones, grooved marks on row 1 bones 2, 5, 8 ("toothMarks" /
//             "fossilMk" materials, animated by world.ts), hero toe claw on a stand at (0.6, 0.75, 0).
import * as THREE from "three";
import { Batch, V, lam, boxGeo } from "./build";
import { ctex, rep, rng } from "../kit/paint";
import { NOINK } from "../kit/ink";
import { floodplain, fernClump, cycad, conifer, log, dryScope, riverZ, riverHW } from "../kit/jurassic";
import { Place, PLACE } from "./story";

// ---------------- small helpers ----------------
const Q = (rx: number, ry: number, rz: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ"));
const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), Q(rx, ry, rz), V(sx, sy, sz));
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10), SPH = new THREE.SphereGeometry(1, 10, 8), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 10);
/** unit shape placed in frame F at (x,y,z), rotation (rx,ry,rz), scale (sx,sy,sz) */
const put = (b: Batch, geo: THREE.BufferGeometry, mat: THREE.Material, F: THREE.Matrix4, x: number, y: number, z: number, sx: number, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  b.add(geo, mat, F.clone().multiply(M4(x, y, z, rx, ry, rz, sx, sy, sz)));
/** tapered tube through points (frame F), radius r0 -> r1, squashed `flat` across local z; ball joints keep the bends smooth */
const tube = (b: Batch, mat: THREE.Material, F: THREE.Matrix4, pts: THREE.Vector3[], r0: number, r1: number, flat = 1, tipMat?: THREE.Material, tipFrom = 2) => {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], c = pts[i + 1], ra = r0 + ((r1 - r0) * i) / n, rc = r0 + ((r1 - r0) * (i + 1)) / n, d = c.clone().sub(a), len = d.length();
    const m = tipMat && i >= n - tipFrom ? tipMat : mat;
    const mm = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, flat));
    b.add(new THREE.CylinderGeometry(rc, ra, len, 8), m, F.clone().multiply(mm));
    b.add(SPH, m, F.clone().multiply(M4(a.x, a.y, a.z, 0, 0, 0, ra, ra, ra * flat)));
  }
};
const arc = (n: number, f: (t: number) => [number, number, number]) => Array.from({ length: n + 1 }, (_, i) => V(...f(i / n)));

// ---------------- plain: dry floodplain + bone props ----------------
const bleach = () => lam("boneBleach", () => ({ color: "#ece3cc" }));
const bleachShade = () => lam("boneBleach2", () => ({ color: "#d9cdb0" }));
const longBone = (b: Batch, F: THREE.Matrix4, x: number, y: number, z: number, len: number, r: number, yaw: number, tilt = 0) => {
  const G = F.clone().multiply(M4(x, y, z, 0, yaw, tilt));
  put(b, CYL, bleach(), G, 0, 0, 0, r, len, r, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) for (const k of [-1, 1]) put(b, SPH, bleachShade(), G, s * len * 0.5, 0, k * r * 0.75, r * 1.55);
};
const vertebra = (b: Batch, F: THREE.Matrix4, x: number, y: number, z: number, s: number, yaw = 0, spine = 1) => {
  const G = F.clone().multiply(M4(x, y, z, 0, yaw));
  put(b, CYL, bleach(), G, 0, 0, 0, 0.3 * s, 0.5 * s, 0.3 * s, 0, 0, Math.PI / 2);
  put(b, BOX, bleachShade(), G, 0, 0.3 * s + 0.35 * s * spine, 0, 0.16 * s, 0.7 * s * spine, 0.1 * s);        // neural spine
  put(b, BOX, bleach(), G, 0, 0.15 * s, 0, 0.14 * s, 0.1 * s, 1.1 * s);                                      // transverse processes
};
const ribcage = (b: Batch, F: THREE.Matrix4) => {
  const r = rng(77);
  for (let i = 0; i < 9; i++) vertebra(b, F, -3.2 + i * 0.8, 0.35, 0, 0.55, (r() - 0.5) * 0.15, i % 3 === 1 ? 0.5 : 1);
  for (let i = 0; i < 11; i++) {
    const x = -3.2 + i * 0.64, k = 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / 11), R = 0.9 + 0.8 * k;
    for (const side of [1, -1]) {
      if (side < 0 && i % 3 === 2) continue;
      const R2 = side > 0 ? R : R * 0.55, ph = side > 0 ? 2.0 : 1.1; // far side: broken stumps
      tube(b, bleach(), F.clone().multiply(M4(x, 0.3, side * 0.1, 0, (r() - 0.5) * 0.12, 0)),
        arc(11, (t) => [0, R2 * Math.sin(t * ph), side * R2 * (1 - Math.cos(t * ph))]), 0.1 * (0.7 + 0.5 * k), 0.032, 0.72, bleachShade(), 2);
    }
  }
  for (const [x, z, yaw] of [[-4.6, 2.4, 0.4], [3.6, 3.0, -0.9]] as const) // two ribs fallen flat
    tube(b, bleach(), F.clone().multiply(M4(x, 0.09, z, 0, yaw, 0)), arc(10, (t) => [1.1 * Math.sin(t * 1.9), 0, 1.1 * (1 - Math.cos(t * 1.9))]), 0.09, 0.03, 0.8);
  longBone(b, F, 5.3, 0.17, -1.6, 2.1, 0.15, 0.25);
};
const bonePile = (b: Batch, F: THREE.Matrix4) => {
  const r = rng(91);
  for (let i = 0; i < 5; i++) longBone(b, F, (r() - 0.5) * 0.7, 0.09 + 0.1 * (i > 2 ? 1 : 0), (r() - 0.5) * 0.7, 0.7 + 0.5 * r(), 0.05 + 0.02 * r(), r() * 3.1, (r() - 0.5) * 0.25);
  for (let i = 0; i < 3; i++) vertebra(b, F, (r() - 0.5) * 1.2, 0.1, (r() - 0.5) * 1.2, 0.25 + 0.08 * r(), r() * 6, 0.8);
  tube(b, bleach(), F.clone().multiply(M4(0.3, 0.06, 0.5, 0, 1.2, 0)), arc(8, (t) => [0.5 * Math.sin(t * 1.7), 0, 0.5 * (1 - Math.cos(t * 1.7))]), 0.045, 0.015, 0.8);
};
const buildPlain = () => dryScope(() => {
  const g = new THREE.Group(), b = new Batch(), r = rng(21);
  // open ground for the carcass (7 m around P(0,0,1)) and a walking lane along the bank
  const clear = (x: number, z: number) => Math.hypot(x, z - 1) < 7 || (Math.abs(x) < 22 && z > 2 && z < riverZ(x) - riverHW(x));
  floodplain(b, 11, clear);
  for (let i = 0; i < 170; i++) { // thinner, sparser ground cover than the wet ep05
    const x = -14 + 28 * r(), z = -6 + 10.5 * r(), s = 0.9 + 0.5 * r();
    if (i % 2 === 0 && !(clear(x, z) && i % 8)) fernClump(b, x, z, 1000 + i, s * 0.9);
  }
  for (const [x, z, s] of [[6.0, -6.4, 17], [7.6, -6.9, 20], [10.8, -6.2, 18], [-18, -8, 19], [18, -9, 21]]) conifer(b, x, z, 40 + x, s);
  cycad(b, -13, -3.5, 51, 1.1); cycad(b, 15, 1, 54, 0.9);
  log(b, -9, -4.6, 71, 4.5, 0.42, 0.2); log(b, 6.5, -4.8, 72, 3.6, 0.36, -0.15); log(b, -15, 2.5, 73, 4, 0.4, 1.2);
  for (let i = 0; i < 40; i++) { // sparse dead tufts on the mud flats
    const x = -26 + 52 * r(), rz = riverZ(x), z = rz - riverHW(x) + 0.4 + (rz - riverHW(x) - 2 - (rz - riverHW(x) - 6)) * r() * 0.5 - 4 * r();
    if (!clear(x, z) || i % 3 === 0) fernClump(b, x, z, 2000 + i, 0.45 + 0.25 * r());
  }
  ribcage(b, M4(-25, 0, -18, 0, 0.5, 0));
  bonePile(b, M4(18, 0, -10, 0, -0.4, 0));
  b.build(g);
  return g;
});

// ---------------- kitchen ----------------
const tileTex = () => ctex("kTiles", 512, 256, (g, r) => {
  g.fillStyle = "#9aa6a3"; g.fillRect(0, 0, 512, 256);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * 128 + (j % 2) * 64 - 64, y = j * 64, l = 190 + r() * 25;
    for (const ox of [0, 128]) { g.fillStyle = `rgb(${l - 6},${l + 6},${l + 2})`; g.fillRect(x + ox + 3, y + 3, 122, 58); }
  }
});
const floorTex = () => ctex("kFloor", 256, 256, (g) => {
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = (i + j) % 2 ? "#3a3d42" : "#55585d"; g.fillRect(i * 128, j * 128, 128, 128); }
});
const spillTex = () => ctex("kSpill", 256, 256, (g) => {
  const gr = g.createRadialGradient(128, 6, 4, 128, 6, 250); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.clearRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const glowMats: [THREE.MeshLambertMaterial, number][] = [];
const glowMat = (key: string, color: string, emissive: string, base: number) => {
  const m = lam(key, () => ({ color, emissive, emissiveIntensity: base })) as THREE.MeshLambertMaterial;
  if (!glowMats.some(([x]) => x === m)) glowMats.push([m, base]);
  return m;
};
/** fridge interior brightness 0..1 (world.ts, from the door angle) */
export const setGlow = (k: number) => { for (const [m, base] of glowMats) m.emissiveIntensity = base * k; };

const buildKitchen = () => {
  const g = new THREE.Group(), b = new Batch(), F0 = new THREE.Matrix4();
  const wallM = lam("kWall", () => ({ map: rep(tileTex(), 6.7, 4.5) })), floorM = lam("kFloorM", () => ({ map: rep(floorTex(), 8, 6) }));
  const paint = lam("kPaint", () => ({ color: "#6f7773" }));
  b.add(boxGeo(V(-4, -0.05, -0.75), V(4, 0, 5), 0, true), floorM);
  b.add(boxGeo(V(-4, 0, -0.75), V(4, 2.7, -0.7), 0, false), wallM);
  b.add(boxGeo(V(-3.25, 0, -0.7), V(-3.2, 2.7, 5), 0, false), wallM);
  b.add(boxGeo(V(3.2, 0, -0.7), V(3.25, 2.7, 5), 0, false), wallM);
  b.add(boxGeo(V(-4, 2.7, -0.75), V(4, 2.75, 5), 0, true), paint);
  // fridge: grey shell + glowing liner, glass shelves, drawer, a few lonely items
  const body = lam("fridgeBody", () => ({ color: "#dfe4e6" })), chrome = lam("fridgeChrome", () => ({ color: "#98a2a8" }));
  const liner = glowMat("fridgeIn", "#dfeef2", "#e6f5ff", 0.95), glass = glowMat("fridgeGlass", "#c4e6ee", "#9fd2de", 0.6), crisp = glowMat("fridgeCrisp", "#d3ecd9", "#a8d8bc", 0.5);
  b.add(boxGeo(V(-0.4, 0.03, -0.68), V(0.4, 1.8, -0.66), 0, false), body);                  // back
  b.add(boxGeo(V(-0.4, 0.03, -0.66), V(0.4, 1.8, -0.64), 0, false), liner);
  for (const [x0, x1, y0, y1] of [[-0.4, -0.39, 0.03, 1.8], [0.39, 0.4, 0.03, 1.8]]) b.add(boxGeo(V(x0, y0, -0.68), V(x1, y1, 0), 0, false), body);
  b.add(boxGeo(V(-0.4, 1.79, -0.68), V(0.4, 1.8, 0), 0, false), body);
  b.add(boxGeo(V(-0.4, 0, -0.68), V(0.4, 0.03, -0.02), 0, true), body);
  for (const [x0, x1, y0, y1] of [[-0.39, -0.36, 0.07, 1.79], [0.36, 0.39, 0.07, 1.79]]) b.add(boxGeo(V(x0, y0, -0.64), V(x1, y1, 0), 0, false), liner);
  b.add(boxGeo(V(-0.39, 1.76, -0.64), V(0.39, 1.79, 0), 0, true), liner);
  b.add(boxGeo(V(-0.39, 0.03, -0.64), V(0.39, 0.07, 0), 0, false), liner);
  for (const y of [0.38, 0.72, 1.015, 1.38]) b.add(boxGeo(V(-0.36, y, -0.64), V(0.36, y + 0.015, -0.02), 0, true), glass);
  b.add(boxGeo(V(-0.34, 0.08, -0.62), V(0.34, 0.3, -0.1), 0, false), crisp);
  b.add(boxGeo(V(-0.1, 0.22, -0.1), V(0.1, 0.24, -0.08), 0, false), body);
  const milk = lam("kMilk", () => ({ color: "#f1f1ec" })), blue = lam("kMilkTop", () => ({ color: "#4a7fc0" })), jarM = lam("kJar", () => ({ color: "#8e9c3c" })), lid = lam("kLid", () => ({ color: "#c0392b" })), butter = lam("kButter", () => ({ color: "#f1e3a0" }));
  put(b, BOX, milk, F0, -0.22, 1.5, -0.3, 0.07, 0.2, 0.07); put(b, BOX, blue, F0, -0.22, 1.615, -0.3, 0.07, 0.04, 0.07);
  put(b, CYL, jarM, F0, 0.2, 0.775, -0.32, 0.04, 0.08, 0.04); put(b, CYL, lid, F0, 0.2, 0.825, -0.32, 0.042, 0.02, 0.042);
  put(b, BOX, butter, F0, -0.15, 0.405, -0.25, 0.1, 0.04, 0.06);
  // mustard bottle in front, chicken wing right behind it (hidden from the front, visible from a slightly side camera)
  const yel = lam("kMustard", () => ({ color: "#e8c21a" })), red = lam("kMustardRed", () => ({ color: "#c0392b" }));
  put(b, CYL, yel, F0, 0.1, 1.03 + 0.085, -0.08, 0.05, 0.17, 0.05);
  put(b, CYL, red, F0, 0.1, 1.03 + 0.085, -0.08, 0.0512, 0.06, 0.0512);
  put(b, CONE, yel, F0, 0.1, 1.03 + 0.195, -0.08, 0.05, 0.05, 0.05);
  put(b, CYL, red, F0, 0.1, 1.03 + 0.235, -0.08, 0.014, 0.04, 0.014);
  const skin = lam("kWing", () => ({ color: "#e8c58c", emissive: "#8a6a3a" })), skin2 = lam("kWing2", () => ({ color: "#d4a766" })), bone = lam("kWingBone", () => ({ color: "#f0e6cf", emissive: "#8a8070" }));
  const W = M4(0.15, 1.047, -0.17, 0, 0.35, 0, 0.75); // long axis along x so the front camera sees the whole wing
  put(b, SPH, skin, W, -0.04, 0, 0, 0.055, 0.027, 0.027); put(b, SPH, skin, W, 0.04, 0, 0.012, 0.052, 0.018, 0.032, 0, -0.45, 0);
  put(b, CYL, bone, W, -0.115, 0, 0, 0.007, 0.04, 0.007, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) put(b, SPH, bone, W, -0.135, 0, k * 0.007, 0.0105);
  // counter with clock-less cabinets, toaster, mug, kettle; a wall clock reading 2:00
  const cab = lam("kCab", () => ({ color: "#41606f" })), top = lam("kTop", () => ({ color: "#d1cbbf" })), seam = lam("kSeam", () => ({ color: "#26323a" })), steel = lam("kSteel", () => ({ color: "#98a2a8" }));
  b.add(boxGeo(V(0.45, 0, -0.7), V(2.6, 0.88, -0.05), 0, false), cab);
  b.add(boxGeo(V(0.42, 0.88, -0.7), V(2.62, 0.92, 0.0), 0, true), top);
  for (const x of [0.45, 1.17, 1.89, 2.6]) b.add(boxGeo(V(x - 0.004, 0.04, -0.05), V(x + 0.004, 0.86, -0.045), 0, false), seam);
  for (const x of [0.75, 1.5, 2.2]) b.add(boxGeo(V(x, 0.7, -0.045), V(x + 0.012, 0.82, -0.02), 0, false), steel);
  put(b, BOX, lam("kToaster", () => ({ color: "#b84a3a" })), F0, 1.1, 1.0, -0.4, 0.24, 0.16, 0.14);
  put(b, CYL, lam("kMug", () => ({ color: "#f2f0e8" })), F0, 1.8, 0.97, -0.35, 0.04, 0.09, 0.04);
  put(b, CYL, steel, F0, 2.25, 1.0, -0.4, 0.085, 0.18, 0.085);
  put(b, CYL, lam("kClockFace", () => ({ color: "#f1efe6" })), F0, 1.5, 1.9, -0.68, 0.17, 0.02, 0.17, Math.PI / 2);
  const hand = lam("kClockHand", () => ({ color: "#222226" }));
  put(b, BOX, hand, F0, 1.5, 1.94, -0.665, 0.012, 0.1, 0.006);                                 // minute: 12
  put(b, BOX, hand, F0, 1.5 + 0.03 * Math.cos(Math.PI / 6), 1.9 + 0.03 * Math.sin(Math.PI / 6), -0.665, 0.014, 0.065, 0.006, 0, 0, -Math.PI / 3); // hour: 2
  b.build(g, false);
  // door: own group, hinge at the left edge (x = -0.4), opened by world.ts (rotation.y = -angle)
  const dg = new THREE.Group(), db = new Batch();
  db.add(boxGeo(V(0, 0.02, 0), V(0.8, 1.79, 0.07), 0, false), body);
  db.add(boxGeo(V(0.7, 0.7, 0.07), V(0.73, 1.4, 0.11), 0, false), chrome);
  for (const y of [0.45, 0.85, 1.25]) db.add(boxGeo(V(0.06, y, -0.07), V(0.74, y + 0.1, 0), 0, false), glass);
  db.add(boxGeo(V(0.03, 0.05, -0.01), V(0.77, 1.76, 0), 0, false), liner);
  db.build(dg, false);
  dg.name = "fridgeDoor"; dg.position.set(-0.4, 0, 0);
  g.add(dg);
  // light spilling over the floor (additive, no ink): opacity driven by world.ts
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: spillTex(), color: new THREE.Color(0.5, 0.72, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }));
  sp.name = "spill"; sp.position.set(-0.1, 0.006, 1.6); sp.layers.set(NOINK); sp.renderOrder = 3;
  g.add(sp);
  return g;
};

// ---------------- table ----------------
type BoneKind = "vert" | "rib" | "limb" | "toe";
const ROW1: [BoneKind, boolean][] = [["vert", false], ["rib", false], ["limb", true], ["toe", false], ["vert", false], ["limb", true], ["rib", false], ["limb", false], ["toe", true], ["vert", false]];
const ROW2: [BoneKind, boolean][] = [["limb", false], ["toe", false], ["vert", false], ["rib", false], ["limb", false], ["vert", false], ["toe", false], ["rib", false], ["limb", false], ["vert", false]];
const TOP = 0.75, MAT_T = 0.006;
/** curved ring (partial torus) of dark groove around an axis along x at x0, radius rho, centred on +y/+z */
const groove = (rho: number, arcA: number, tube0 = 0.0011) => new THREE.TorusGeometry(rho, tube0, 4, 12, arcA).rotateZ((3 * Math.PI) / 4 - arcA / 2).rotateY(Math.PI / 2);
const buildTable = () => {
  const g = new THREE.Group(), b = new Batch(), marks = new Batch(), r = rng(5);
  const room = ctex("labWall", 1024, 512, (c, rr) => {
    const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#e9e6df"); gr.addColorStop(1, "#cfcbc2");
    c.fillStyle = gr; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 12; i++) { const x = rr() * 1024, y = 60 + rr() * 380, s = 40 + rr() * 90, rg = c.createRadialGradient(x, y, 0, x, y, s); const col = ["255,250,236", "190,200,205", "205,190,170", "230,235,238"][i % 4]; rg.addColorStop(0, `rgba(${col},.5)`); rg.addColorStop(1, `rgba(${col},0)`); c.fillStyle = rg; c.fillRect(x - s, y - s, 2 * s, 2 * s); }
  });
  const wall = new THREE.PlaneGeometry(10, 5); wall.translate(0, 1.6, -1.8);
  b.add(wall, lam("labWallM", () => ({ map: room })));
  b.add(boxGeo(V(-5, -0.05, -1.8), V(5, 0, 4), 0, true), lam("labFloor", () => ({ color: "#8a949a" })));
  b.add(boxGeo(V(-1.2, 0.71, -0.7), V(1.2, TOP, 0.7), 0, true), lam("labTop", () => ({ color: "#c7c9c6" })));
  const leg = lam("labLeg", () => ({ color: "#4a4f55" }));
  for (const [x, z] of [[-1.12, -0.62], [1.12, -0.62], [-1.12, 0.62], [1.12, 0.62]]) b.add(boxGeo(V(x - 0.03, 0, z - 0.03), V(x + 0.03, 0.71, z + 0.03), 0, false), leg);
  b.add(boxGeo(V(-0.5, TOP, -0.28), V(0.52, TOP + MAT_T, 0.28), 0, false), lam("labFoam", () => ({ color: "#2d3337" })));
  const A = lam("fossilA", () => ({ color: "#a8814f" })), B = lam("fossilB", () => ({ color: "#bf9d66" })), MK = lam("fossilMk", () => ({ color: "#b18b56", emissive: "#000000", emissiveIntensity: 0 }));
  const tm = lam("toothMarks", () => ({ color: "#2b160c", transparent: true, opacity: 0, emissive: "#000000", depthWrite: false }));
  const y0 = TOP + MAT_T;
  [ROW1, ROW2].forEach((row, ri) => row.forEach(([kind, marked], i) => {
    const x = -0.4 + 0.09 * i, z = ri ? 0.15 : -0.15, yaw = Math.sin(i * 12.9 + ri * 4.1) * 0.55, s = 0.92 + 0.16 * r();
    const mat = marked ? MK : (i + ri) % 2 ? A : B, F = M4(x, y0, z, 0, yaw, 0);
    if (kind === "vert") {
      put(b, CYL, mat, F, 0, 0.016 * s, 0, 0.017 * s, 0.03 * s, 0.017 * s, 0, 0, Math.PI / 2);
      put(b, BOX, mat, F, 0, 0.042 * s, 0, 0.007 * s, 0.026 * s, 0.01 * s);
      put(b, BOX, mat, F, 0, 0.022 * s, 0, 0.012 * s, 0.006 * s, 0.056 * s);
    } else if (kind === "rib") {
      tube(b, mat, F, arc(7, (t) => [0.04 * Math.cos(0.2 + t * 1.5) - 0.02, 0.007, 0.04 * Math.sin(0.2 + t * 1.5) - 0.02]), 0.0075 * s, 0.0045 * s, 1.15);
    } else {
      const len = kind === "limb" ? 0.066 * s : 0.04 * s, rad = kind === "limb" ? 0.0085 : 0.012, kn = rad * 1.5;
      put(b, CYL, mat, F, 0, rad * 1.5, 0, rad, len, rad, 0, 0, Math.PI / 2);
      for (const sx of [-1, 1]) for (const k of [-1, 1]) put(b, SPH, mat, F, sx * len * 0.5, rad * 1.5, k * rad * 0.7, kn);
      if (marked) for (let q = 0; q < 4; q++) // four parallel grooves across the shaft, slightly slanted
        marks.add(groove(rad + 0.0007, Math.PI * 0.95), tm, F.clone().multiply(M4((q - 1.5) * (kind === "limb" ? 0.0075 : 0.0055), rad * 1.5, 0, 0, 0.25, 0)));
    }
  }));
  // hero: curved ungual on a stand, parallel grooves across its first two thirds
  const H = M4(0.6, TOP, 0);
  b.add(boxGeo(V(0.555, TOP, -0.02), V(0.645, TOP + 0.022, 0.02), 0, true), lam("standWood", () => ({ color: "#5d4631" })));
  b.add(boxGeo(V(0.596, TOP + 0.022, -0.004), V(0.604, TOP + 0.037, 0.004), 0, false), lam("standGlass", () => ({ color: "#cfd8dc" })));
  const R = 0.053, x0 = -0.03, yb = 0.022 + 0.016, rad = (t: number) => 0.016 - 0.014 * t;
  const pt = (th: number) => V(x0 + R * Math.sin(th), yb + R * (1 - Math.cos(th)), 0);
  tube(b, lam("clawFossil", () => ({ color: "#8e6b43" })), H, Array.from({ length: 13 }, (_, i) => pt((1.5 * i) / 12)), 0.016, 0.002, 0.62, lam("clawTip", () => ({ color: "#d0b585" })), 3);
  const cm = lam("clawMarks", () => ({ color: "#2b160c" }));
  for (let k = 0; k < 6; k++) {
    const th = 0.12 + k * 0.115, p = pt(th), ang = Math.PI * 1.35;
    b.add(new THREE.TorusGeometry(rad(th / 1.5) * 1.02 + 0.0004, 0.0012, 4, 14, ang).rotateZ((3 * Math.PI) / 4 - ang / 2).rotateY(Math.PI / 2),
      cm, H.clone().multiply(new THREE.Matrix4().compose(p, Q(0, 0, th), V(1, 1, 0.62))));
  }
  b.build(g, true);
  const mg = new THREE.Group(); marks.build(mg, false); g.add(mg); mg.name = "toothMarks";
  return g;
};

// ---------------- registry ----------------
export type SetGroups = Record<Place, THREE.Group>;
/** every geometry/material owned by the templates: World.dispose() leaves these alone */
export const SHARED = new Set<unknown>();
let SETS: SetGroups | null = null;
/** build the templates once (rays unused: nothing here is culled by sight lines) */
export const sets = (_rays?: unknown): SetGroups => {
  if (SETS) return SETS;
  SETS = { plain: buildPlain(), kitchen: buildKitchen(), table: buildTable() };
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
