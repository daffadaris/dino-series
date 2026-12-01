// Late Jurassic (Morrison) floodplain pieces for every dinosaur episode: terrain with a river bend, ferns, cycads,
// horsetails, araucaria-like conifers, logs. Each builder takes a Batch + position + seed (frames stay pure functions of
// the frame number: seeded RNG only, no Math.random). No grass, no flowers (they did not exist yet).
// shortcut: imports Batch/lam from "../spike/build" (move build.ts into kit later).
import * as THREE from "three";
import { Batch, V, lam } from "../spike/build";
import { ctex, rng, rep, water as waterTex } from "./paint";

const TAU = Math.PI * 2;
const ss = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// ---------------- terrain ----------------
/** river centre line z at x, half width, water surface */
export const riverZ = (x: number) => 9.3 + 1.5 * Math.sin(x * 0.065 + 0.6) + 0.7 * Math.sin(x * 0.17);
export const riverHW = (x: number) => 3.4 + 0.6 * Math.sin(x * 0.11);
export const WATER_Y = -0.06;
/** DRY SEASON option (ep06): builders called inside dryScope() make the low-river version (same bank, narrow low channel, wide mud flats,
 *  browner plants). Runtime callers (cast.ts) keep the wet groundY/WATER_Y unless they pass dry = true. */
let DRY = false;
export const WATER_Y_DRY = -0.45;
export const dryScope = <T,>(fn: () => T): T => { const o = DRY; DRY = true; try { return fn(); } finally { DRY = o; } };
export const dryChannelHW = (x: number) => riverHW(x) * 0.32;
const noise = (x: number, z: number) => Math.sin(x * 0.043 + 1.3) * Math.cos(z * 0.051 - 0.4) + 0.6 * Math.sin(x * 0.097 + z * 0.081) + 0.35 * Math.sin(x * 0.21 - z * 0.17);
/** ground height: flat floodplain, sloping bank, shallow bed, far bank, low hills far away */
export const groundY = (x: number, z: number, dry = DRY) => {
  const rz = riverZ(x), hw = riverHW(x), near = rz - hw, far = rz + hw;
  let y = 0;
  if (dry && z > near && z < far) y = -0.2 - 0.5 * ss(dryChannelHW(x) + 0.9, dryChannelHW(x) - 0.3, Math.abs(z - rz)); // exposed flats + narrow low channel
  else if (z > near && z < far) y = -0.18 - 0.22 * Math.sin((Math.PI * (z - near)) / (2 * hw));
  else if (z <= near) y = -0.18 * ss(2.4, 0, near - z) ; // bank ramp: 0 at 2.4 m from the water, -0.18 at the edge
  else y = -0.18 * ss(2.4, 0, z - far) + 0.75 * Math.exp(-(((z - far - 1.6) / 1.6) ** 2)); // sand levee on the far bank hides the river from the low far-bank cameras
  const hills = ss(24, 70, z) * (4 + 3 * noise(x, z)) + ss(34, 95, -z) * (7 + 6 * noise(x * 0.8, z)) + ss(90, 150, Math.abs(x)) * 8;
  return y + Math.max(0, hills);
};
const axis = (lo: number, hi: number, c0: number, c1: number, s0: number, k = 1.12) => {
  const up: number[] = [], dn: number[] = [];
  for (let v = c1, s = s0; v < hi; s *= k, v += s) up.push(v);
  for (let v = c0 - s0, s = s0; v > lo; s *= k, v -= s) dn.push(v);
  const mid: number[] = [];
  for (let v = c0; v <= c1 + 1e-6; v += s0) mid.push(v);
  return [lo, ...dn.reverse(), ...mid, ...up, hi];
};
const EX = { x0: -160, x1: 160, z0: -100, z1: 70 };
const splat = (dry = false) => ctex(dry ? "jSplatDry" : "jSplat", 1920, 1024, (g) => {
  const im = g.createImageData(1920, 1024), d = im.data, r = rng(7);
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const land = dry ? [hex("#a0975a"), hex("#92894f"), hex("#a89c62")] : [hex("#7d8b4c"), hex("#6f7d45"), hex("#8a8a52")], mud = hex("#8a7352"), sand = hex("#dbc690"),
    hill = dry ? hex("#9a9a68") : hex("#7f9a68"), bed = hex("#b6a577"), pale = hex("#d6c8a6"), damp = hex("#76654a");
  for (let py = 0; py < 1024; py++) for (let px = 0; px < 1920; px++) {
    const x = EX.x0 + (px / 1920) * (EX.x1 - EX.x0), z = EX.z0 + (py / 1024) * (EX.z1 - EX.z0);
    const rz = riverZ(x), hw = riverHW(x), near = rz - hw, far = rz + hw;
    const dEdge = z < rz ? near - z : z - far; // metres from the water's edge, negative in the river
    const n = 0.5 + 0.25 * noise(x * 1.7, z * 1.7) + 0.25 * noise(x * 5, z * 5);
    const li = Math.floor(Math.abs(Math.sin(x * 0.31 + z * 0.23)) * 3) % 3;
    let c = land[li].map((v, i) => v + (mud[i] - v) * ss(0.7, 1.0, n) * 0.5);
    c = c.map((v, i) => v + (hill[i] - v) * ss(25, 70, Math.max(z, -z * 0.7)));
    if (dEdge < 4) c = c.map((v, i) => v + (mud[i] - v) * ss(4, 2, dEdge));
    if (dEdge < 2.0) c = c.map((v, i) => v + (sand[i] - v) * ss(2.0, 0.6, dEdge));
    if (dEdge < 0) c = c.map((v, i) => v + (bed[i] - v) * ss(0, -0.6, dEdge));
    if (dry) { // pale baked flats from the bank to the channel, damp dark mud beside the water, same bank/levee as the wet river
      const fl = z < rz ? ss(near - 6.5, near - 1, z) : ss(far + 1.5, far - 0.5, z), dd = Math.abs(z - rz) - dryChannelHW(x);
      c = c.map((v, i) => v + (pale[i] * (0.93 + 0.1 * n) - v) * fl * 0.92);
      if (dd < 1.4) c = c.map((v, i) => v + (damp[i] - v) * ss(1.4, 0.1, dd));
      if (dd < 0) c = c.map((v, i) => v + (bed[i] * 0.7 - v) * ss(0, -0.5, dd));
    }
    const f = r() < 0.01 ? 0.86 : 1 + (n - 0.5) * 0.12;
    const o = (py * 1920 + px) * 4;
    d[o] = c[0] * f; d[o + 1] = c[1] * f; d[o + 2] = c[2] * f; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});
/** crack network (alpha-tested dark lines on a jittered voronoi), tiles every 3 m */
const crackTex = () => ctex("jCracks", 512, 512, (g, r) => {
  const N = 16, C = 512 / N, pts: [number, number][] = [], hs = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([(i + 0.15 + 0.7 * r()) * C, (j + 0.15 + 0.7 * r()) * C]);
  const im = g.createImageData(512, 512), d = im.data;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const ci = Math.floor(x / C), cj = Math.floor(y / C);
    let d1 = 1e9, d2 = 1e9, i1 = 0, i2 = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const pi = ((cj + dj + N) % N) * N + ((ci + di + N) % N), [px, py] = pts[pi];
      const dx = x - (px + di * 0 + Math.floor((ci + di) / N) * 512 - 0), dy = y - (py + Math.floor((cj + dj) / N) * 512);
      const dist = Math.hypot(dx, dy);
      if (dist < d1) { d2 = d1; i2 = i1; d1 = dist; i1 = pi; } else if (dist < d2) { d2 = dist; i2 = pi; }
    }
    // thin, lower-contrast cracks; a third of the edges are missing (broken network) and some patches stay plain mud
    const patch = Math.sin(x * 0.0123 * 2 + 1) * Math.sin(y * 0.0123 * 2 + 2) + 0.5 * Math.sin((x + y) * 0.0123 * 4);
    if (d2 - d1 < 2.4 && hs(Math.min(i1, i2), Math.max(i1, i2)) > 0.34 && patch > -0.35) { const o = (y * 512 + x) * 4; d[o] = 150; d[o + 1] = 124; d[o + 2] = 86; d[o + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
});
/** ribbons of cracked mud just above the exposed flats on both sides of the channel (ragged landward edge) */
const mudCracks = (b: Batch) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], NZ = 8;
  const xs: number[] = []; for (let x = -70; x <= 70; x += 2) xs.push(x);
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    for (const x of xs) {
      const rz = riverZ(x), hw = riverHW(x), dc = dryChannelHW(x) + 0.5;
      const z0 = side < 0 ? rz - hw - 5.5 - 1.8 * (0.5 + 0.5 * noise(x * 2.3, 1)) : rz + dc + 1.3, z1 = side < 0 ? rz - dc - 1.3 : rz + hw - 0.4; // plain damp mud beside the water
      for (let k = 0; k <= NZ; k++) { const z = z0 + ((z1 - z0) * k) / NZ; pos.push(x, groundY(x, z, true) + 0.02, z); uv.push(x / 3, z / 3); }
    }
    for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < NZ; k++) {
      const a = base + i * (NZ + 1) + k, c = a + NZ + 1;
      idx.push(a, a + 1, c, a + 1, c + 1, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const ng = g.getAttribute("normal"); for (let i = 0; i < ng.count; i++) if (ng.getY(i) < 0) ng.setXYZ(i, -ng.getX(i), -ng.getY(i), -ng.getZ(i));
  b.add(g, lam("jCracks", () => ({ map: crackTex(), alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })));
};
/** heightfield with the river bend, bank, shallows, far bank and hills (one painted texture over the whole extent) + the water sheet */
export const terrain = (b: Batch) => {
  const xs = axis(EX.x0, EX.x1, -30, 30, 1), zs = axis(EX.z0, EX.z1, -12, 16, 0.7);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const z of zs) for (const x of xs) { pos.push(x, groundY(x, z), z); uv.push((x - EX.x0) / (EX.x1 - EX.x0), 1 - (z - EX.z0) / (EX.z1 - EX.z0)); }
  const W = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const dry = DRY;
  b.add(g, lam(dry ? "jTerrainDry" : "jTerrain", () => ({ map: splat(dry) })));
  const w = new THREE.PlaneGeometry(320, 120); w.rotateX(-Math.PI / 2);
  const t = rep(waterTex(), 32, 12);
  b.add(w, lam("jWater", () => ({ map: t })), new THREE.Matrix4().makeTranslation(0, dry ? WATER_Y_DRY : WATER_Y, 8));
  if (dry) mudCracks(b);
};

// ---------------- plants ----------------
const frondTex = (key: string, c0: string, c1: string) => ctex(key, 128, 512, (g) => {
  g.clearRect(0, 0, 128, 512);
  g.strokeStyle = "#2f5a2a"; g.lineWidth = 5; g.lineCap = "round";
  g.beginPath(); g.moveTo(64, 512); g.lineTo(64, 10); g.stroke();
  for (let i = 0; i < 26; i++) {
    const y = 500 - i * 19, L = 58 * (1 - 0.7 * (i / 26) ** 1.6) + 8;
    for (const s of [-1, 1]) {
      g.fillStyle = i % 2 ? c0 : c1;
      g.beginPath(); g.moveTo(64, y); g.lineTo(64 + s * L, y - 30); g.lineTo(64 + s * L * 0.85, y - 12); g.lineTo(64, y + 4); g.closePath(); g.fill();
    }
  }
  g.fillStyle = c1; g.beginPath(); g.ellipse(64, 14, 7, 18, 0, 0, TAU); g.fill();
});
const frondMat = (k: string, c0: string, c1: string) => lam(k, () => ({ map: frondTex(k + "Tex", c0, c1), alphaTest: 0.5, side: THREE.DoubleSide }));
/** arched leaf ribbon from the origin: length len, width w, rises by `rise` then droops */
const frond = (len: number, w: number, rise: number, droop: number) => {
  const N = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = t * len, y = rise * Math.sin(t * Math.PI * 0.55) - droop * t * t;
    pos.push(x, y, -w / 2, x, y, w / 2); uv.push(0, t, 1, t);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const FR = [frond(0.7, 0.26, 0.45, 0.35), frond(0.9, 0.3, 0.55, 0.5), frond(0.55, 0.22, 0.4, 0.25)];
const CY = [frond(1.7, 0.5, 0.9, 0.9), frond(1.4, 0.45, 0.8, 0.6)];
const at = (x: number, y: number, z: number, yaw = 0, s: number | V3s = 1, tilt = 0) => {
  const sc = typeof s === "number" ? V(s, s, s) : V(...s);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, "YXZ"));
  return new THREE.Matrix4().compose(V(x, y, z), q, sc);
};
type V3s = [number, number, number];
const mid = (x: number, z: number) => Math.max(groundY(x, z), (DRY ? WATER_Y_DRY : WATER_Y) - 0.1);

/** low fern clump: 7-11 arched fronds around (x, z) */
export const fernClump = (b: Batch, x: number, z: number, seed: number, s = 1) => {
  const r = rng(seed), n = 7 + Math.floor(r() * 5), y = mid(x, z), m = DRY ? frondMat("jFernDry", "#8f8a3c", "#b0a04e") : frondMat("jFern", "#4f9a3f", "#6bb24c");
  for (let i = 0; i < n; i++) b.add(FR[i % 3], m, at(x, y, z, (i / n) * TAU + r() * 0.6, s * (0.75 + 0.5 * r())));
};
/** squat scaly trunk + crown of arched fronds */
export const cycad = (b: Batch, x: number, z: number, seed: number, s = 1) => {
  const r = rng(seed), y = mid(x, z), h = (0.5 + 0.6 * r()) * s;
  b.add(new THREE.CylinderGeometry(0.26 * s, 0.2 * s, h, 9), lam("jCycadTrunk", () => ({ color: "#6e5a3e" })), at(x, y + h / 2, z));
  const m = DRY ? frondMat("jCycadDry", "#6d8a3a", "#8da24a") : frondMat("jCycad", "#2f7f46", "#3f9a52");
  for (let i = 0; i < 12; i++) b.add(CY[i % 2], m, at(x, y + h, z, (i / 12) * TAU + r() * 0.3, s * (0.85 + 0.3 * r())));
};
/** stand of jointed stems with whorls of tiny branches */
export const horsetail = (b: Batch, x: number, z: number, seed: number, s = 1) => {
  const r = rng(seed), n = 6 + Math.floor(r() * 5), y0 = mid(x, z), stem = DRY ? lam("jHorseDry", () => ({ color: "#b3a565" })) : lam("jHorse", () => ({ color: "#7aa557" })), whorl = DRY ? lam("jHorseWDry", () => ({ color: "#968a4a" })) : lam("jHorseW", () => ({ color: "#5d8f48" }));
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = r() * 0.4 * s, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = (0.55 + 0.6 * r()) * s;
    b.add(new THREE.CylinderGeometry(0.012 * s, 0.018 * s, h, 5), stem, at(px, y0 + h / 2, pz));
    for (let k = 1; k <= 4; k++) b.add(new THREE.ConeGeometry(0.06 * s, 0.07 * s, 6), whorl, at(px, y0 + (h * k) / 4.4, pz));
  }
};
/** tall araucaria-like conifer: bare trunk, flat umbrella tiers toward the top */
export const conifer = (b: Batch, x: number, z: number, seed: number, h = 18) => {
  const r = rng(seed), y = mid(x, z), tr = 0.25 + h * 0.018, bark = lam("jBark", () => ({ color: "#7a5d44" }));
  b.add(new THREE.CylinderGeometry(tr * 0.55, tr, h * 0.9, 8), bark, at(x, y + h * 0.45, z));
  const g1 = lam("jConifer", () => ({ color: "#3f7d45" })), g2 = lam("jConifer2", () => ({ color: "#4f9150" }));
  for (let k = 0; k < 7; k++) {
    const t = k / 6, rad = (2.6 - 1.7 * t) * (h / 18) * (0.9 + 0.2 * r()), yy = y + h * (0.48 + 0.1 * k) ;
    b.add(new THREE.ConeGeometry(rad, h * 0.07, 9), k % 2 ? g1 : g2, at(x, yy, z, r() * TAU));
  }
  b.add(new THREE.SphereGeometry(0.9 * (h / 18), 8, 6), g2, at(x, y + h * 1.05, z));
};
/** fallen log lying along yaw */
export const log = (b: Batch, x: number, z: number, seed: number, len = 4, r0 = 0.4, yaw = 0) => {
  const r = rng(seed), y = mid(x, z), rad = r0 * (0.9 + 0.2 * r());
  const m = new THREE.Matrix4().compose(V(x, y + rad * 0.8, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, Math.PI / 2, "YXZ")), V(1, 1, 1));
  b.add(new THREE.CylinderGeometry(rad, rad * 1.1, len, 9), lam("jLog", () => ({ color: "#6f5238" })), m);
  b.add(new THREE.CylinderGeometry(rad * 0.7, rad * 0.7, 0.02, 9), lam("jLogEnd", () => ({ color: "#d8bf8c" })),
    new THREE.Matrix4().compose(V(x + Math.cos(yaw) * len * 0.5, y + rad * 0.8, z - Math.sin(yaw) * len * 0.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, Math.PI / 2, "YXZ")), V(1, 1, 1)));
};

/** whole floodplain: keepClear = (x, z) => true where the action needs open ground (tall plants only skip it) */
export const floodplain = (b: Batch, seed = 11, keepClear: (x: number, z: number) => boolean = () => false) => {
  terrain(b);
  const r = rng(seed), land = (x: number, z: number) => z < riverZ(x) - riverHW(x) - 1.2;
  // ferns everywhere on land (denser near the action), horsetails by the bank, cycads in loose groups
  for (let i = 0; i < 650; i++) {
    const x = -34 + 68 * r(), z = -30 + 33 * r();
    if (land(x, z)) { const s = 1 + 0.6 * r(); if (!(DRY && keepClear(x, z) && i % 4)) fernClump(b, x, z, 100 + i, s); }
  }
  for (let i = 0; i < 90; i++) { const x = -70 + 140 * r(), z = -80 + 60 * r(); fernClump(b, x, z, 900 + i, 2 + 1.2 * r()); }
  for (let i = 0; i < 22; i++) { const x = -26 + 52 * r(), z = riverZ(x) - riverHW(x) - 0.5 - 2 * r(); if (Math.abs(x) > 24) horsetail(b, x, z, 300 + i, 1 + 0.5 * r()); }
  for (let i = 0; i < 16; i++) { const x = -30 + 60 * r(), z = -14 + 8 * r() - (r() > 0.6 ? 12 : 0); if (!keepClear(x, z) && !(DRY && i % 5)) cycad(b, x, z, 400 + i, 0.9 + 0.7 * r()); }
  for (let i = 0; i < 14; i++) { const x = -70 + 140 * r(), z = riverZ(x) + riverHW(x) + 1 + 6 * r(); horsetail(b, x, z, 500 + i, 1.2); }
  // far bank (cameras stand there for the wide shots): low ferns on the sand
  for (let i = 0; i < 420; i++) { const x = -30 + 60 * r(), z = riverZ(x) + riverHW(x) + 1.2 + 14 * r(); fernClump(b, x, z, 1500 + i, 0.45 + 0.3 * r()); }
  for (let i = 0; i < 20; i++) { const x = -40 + 80 * r(), z = -9 - 25 * r(); conifer(b, x, z, 600 + i, 14 + 9 * r()); }
  for (let i = 0; i < 10; i++) { const x = -90 + 180 * r(), z = riverZ(x) + riverHW(x) + 6 + 14 * r(); conifer(b, x, z, 700 + i, 14 + 8 * r()); }
  for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1) * (27 + 10 * r()), z = -6 + 8 * r(); conifer(b, x, z, 800 + i, 16 + 6 * r()); }
};
