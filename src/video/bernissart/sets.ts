// The four sets of "The Dinosaurs That Came With Fool's Gold", each a closed group in LOCAL coordinates (floor y = 0);
// world.ts clones the template of the current shot's place (geometry + materials shared read-only) at PLACE.
//   mine   : coal chamber x -6..6, z -5..5, ceiling 3.2, clay pocket at z = -5 (x -1..3), timber shaft up from (-4.5, 3.5)
//   yard   : pithead: headframe at the origin (18 m), winding house (-10, -4), telegraph office x 9.5..14.5 z -9..-4 (open at z = -4)
//   hall   : Janlet Wing x -18..28, z -9..9 (13 m), plinths (top y 0.2) + glass cases, workshop bay x 19..28, stairs (-16.5, 7.7..9)
//   cellar : brick vault x -5..5, z -4..4, 2.6 m, stairs at (4, 3.5)
// Named nodes the world animates per frame: wheel, lever, bubbles, case0..10, era1940, bulbSwing, bulbGlow, goldGlint.
import * as THREE from "three";
import { Batch, V, lam, boxGeo, quadUp, quad, tri, beamBetween, house, setSight, inTheWay, Ray } from "./build";
import { brick, rep, roofHD, rng } from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import * as P from "./pisapaint";
import { Place, PLACE } from "./story";

const TAU = Math.PI * 2;
const own = new Map<string, THREE.Material>();
const mk = <T extends THREE.Material>(k: string, f: () => T) => { let m = own.get(k) as T | undefined; if (!m) { m = f(); own.set(k, m); } return m; };
const tex = (k: string, f: () => THREE.Texture, ex: THREE.MeshLambertMaterialParameters = {}) => lam(k, () => ({ map: f(), ...ex }));
const col = (k: string, c: string, ex: THREE.MeshLambertMaterialParameters = {}) => lam(k, () => ({ color: c, ...ex }));
const pho = (k: string, c: string, spec: string, shin: number, ex: THREE.MeshPhongMaterialParameters = {}) =>
  mk(k, () => twoTone(new THREE.MeshPhongMaterial({ color: c, specular: spec, shininess: shin, ...ex }), 0.5));
/** self-lit HDR colour (> 1 so the bloom catches it) */
const hdr = (k: string, r: number, g: number, b: number) => mk(k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }));
const glowMat = () => mk("glow", () => new THREE.SpriteMaterial({ map: P.glowTex(), color: new THREE.Color(2.4, 1.2, 0.45), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));

const UB = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(1, 16, 10);
const mat4 = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, yaw = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));
const slab = (b: Batch, m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile = 2) =>
  b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile, true), m);
const bar = (b: Batch, m: THREE.Material, p: THREE.Vector3, q: THREE.Vector3, th: number) => b.add(beamBetween(p, q, th), m);
const cyl = (b: Batch, m: THREE.Material, x: number, y: number, z: number, rt: number, rb: number, h: number, seg = 14) =>
  b.add(new THREE.CylinderGeometry(rt, rb, h, seg), m, mat4(x, y + h / 2, z));
const ell = (b: Batch, m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => b.add(SPH, m, mat4(x, y, z, sx, sy, sz));
const wire = (b: Batch, m: THREE.Material, p: THREE.Vector3, q: THREE.Vector3, sag: number) => {
  let a = p;
  for (let i = 1; i <= 10; i++) { const t = i / 10, c = p.clone().lerp(q, t); c.y -= sag * 4 * t * (1 - t); bar(b, m, a, c, 0.035); a = c; }
};
const glow = (x: number, y: number, z: number, s: number, name?: string) => {
  const sp = new THREE.Sprite(glowMat()); sp.position.set(x, y, z); sp.scale.setScalar(s); sp.layers.set(NOINK); if (name) sp.name = name; return sp;
};
const meshAt = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = false) => {
  const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = cast; me.receiveShadow = true; return me;
};
/** hanging oil lamp: chain from y0 down by len, iron cap, glowing glass, glow sprite */
const lamp = (g: THREE.Group, b: Batch, x: number, y0: number, z: number, len: number, s = 1.7) => {
  const iron = col("b_iron", "#3a3d45");
  bar(b, iron, V(x, y0, z), V(x, y0 - len, z), 0.03);
  cyl(b, iron, x, y0 - len - 0.04, z, 0.05, 0.12, 0.08, 10);
  cyl(b, iron, x, y0 - len - 0.28, z, 0.12, 0.09, 0.05, 10);
  g.add(meshAt(new THREE.CylinderGeometry(0.095, 0.085, 0.2, 10), hdr("lampGlass", 4.6, 2.8, 1.1), x, y0 - len - 0.16, z));
  g.add(glow(x, y0 - len - 0.16, z, s));
};
const archGeo = (w: number, rh: number) => {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, rh); sh.absarc(0, rh, w / 2, 0, Math.PI, false); sh.lineTo(-w / 2, 0);
  const g = new THREE.ShapeGeometry(sh, 14), p = g.attributes.position, uv = g.attributes.uv, H = rh + w / 2;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, p.getY(i) / H);
  return g;
};

// =========================================================== MINE
const buildMine = () => {
  const G = new THREE.Group(), sh = new Batch(), pr = new Batch();
  const coal = tex("b_coal", P.coalTex), clay = tex("b_clay", P.clayTex), floor = tex("b_mfloor", P.cinderTex, { color: "#8e7d72" });
  const tL = tex("b_timL", P.timberTex), shaftM = tex("b_shaft", () => P.timberTex(true)), tH = tex("b_timH", P.timberH);
  const iron = col("b_iron", "#3a3d45"), rail = col("b_rail", "#5a606b");
  slab(sh, floor, -6.8, 6.8, -0.4, 0, -5.8, 5.8, 3);
  slab(sh, coal, -6.8, -1, 0, 3.8, -5.8, -5.1, 3); slab(sh, coal, 3, 6.8, 0, 3.8, -5.8, -5.1, 3); slab(sh, coal, -1, 3, 0, 3.8, -5.8, -5.15, 3);
  slab(sh, coal, -6.8, 6.8, 0, 3.8, 5, 5.8, 3);
  slab(sh, coal, -6.8, -6, 0, 3.8, -5.8, 5.8, 3); slab(sh, coal, 6, 6.8, 0, 3.8, -5.8, 5.8, 3);
  slab(sh, coal, -6.8, 6.8, 3.2, 3.8, -5.8, 2.3, 3); slab(sh, coal, -6.8, -5.7, 3.2, 3.8, 2.3, 4.7, 3);
  slab(sh, coal, -3.3, 6.8, 3.2, 3.8, 2.3, 4.7, 3); slab(sh, coal, -6.8, 6.8, 3.2, 3.8, 4.7, 5.8, 3);
  // clay pocket face (x -1..3, floor to ceiling) with lumps
  slab(sh, clay, -1, 3, 0, 3.2, -5.15, -4.95, 2.2);
  for (const [x, y, rr] of [[-0.8, 0.5, 0.42], [0.2, 2.8, 0.5], [2.6, 0.7, 0.5], [2.8, 2.4, 0.4], [1.4, 3.0, 0.4], [-0.6, 1.9, 0.34], [2.2, 1.7, 0.3], [0.5, 0.25, 0.3]])
    sh.add(SPH, clay, mat4(x, y, -4.96, rr, rr * 0.8, 0.2));
  // pyrite "log": gold nuggets in the clay
  const gold = pho("b_pyrite", "#d9b22e", "#fff0a0", 80);
  for (const [x, y, rr] of [[0.55, 1.0, 0.1], [0.8, 1.05, 0.08], [1.05, 1.02, 0.11], [1.3, 0.98, 0.07], [0.7, 0.88, 0.06], [1.15, 1.14, 0.06], [0.4, 1.06, 0.06]])
    pr.add(SPH, gold, mat4(x, y, -4.93, rr, rr * 0.8, rr * 0.6));
  G.add(glow(0.9, 1.02, -4.8, 0.001, "goldGlint"));
  (G.getObjectByName("goldGlint") as THREE.Sprite).material = mk("goldGlow", () => new THREE.SpriteMaterial({ map: P.glowTex(), color: new THREE.Color(3, 2.4, 0.7), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  // timber frames: posts + cap beam every 2 m (the shaft corner and the pocket stay clear)
  for (const x of [-2, 0, 2, 4]) {
    slab(pr, tL, x - 0.16, x + 0.16, 2.95, 3.2, -4.95, 4.95, 1);
    slab(pr, tL, x - 0.15, x + 0.15, 0, 2.95, 4.65, 4.95, 1);
    if (x === -2 || x === 4) slab(pr, tL, x - 0.15, x + 0.15, 0, 2.95, -4.95, -4.65, 1);
  }
  // rail track along x at z 0.5 / 1.1, sleepers, coal tub
  for (let x = -6.2; x < 6.2; x += 0.55) slab(pr, tL, x - 0.07, x + 0.07, 0, 0.07, 0.3, 1.3, 1);
  for (const z of [0.5, 1.1]) slab(pr, rail, -6.4, 6.4, 0.07, 0.15, z - 0.03, z + 0.03, 1);
  const tub = new THREE.Group(); tub.position.set(4.3, 0, 0.8);
  const tb = new Batch();
  slab(tb, tH, -0.75, 0.75, 0.3, 0.85, -0.45, 0.45, 1);
  for (const x of [-0.45, 0.45]) slab(tb, iron, x - 0.04, x + 0.04, 0.27, 0.88, -0.48, 0.48, 1);
  ell(tb, col("b_coalHeap", "#3d2c24"), 0, 0.85, 0, 0.7, 0.22, 0.42);
  for (const x of [-0.5, 0.5]) for (const z of [-0.3, 0.3]) tb.add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12).rotateX(Math.PI / 2), iron, mat4(x, 0.17, z * 1.07));
  tb.build(tub, true); G.add(tub);
  ell(pr, col("b_coalHeap", "#3d2c24"), -4.2, 0, -3.6, 1.3, 0.8, 1.0);
  // pickaxe leaning on the wall
  bar(pr, tL, V(-1.55, 0, -4.7), V(-1.25, 1.35, -4.85), 0.05); slab(pr, iron, -1.55, -0.95, 1.3, 1.37, -4.88, -4.82, 1);
  // timber shaft: lining walls from the ceiling (3.2) to 45, rings every 1.2 m, corner posts, cap
  slab(sh, shaftM, -5.95, -5.7, 3.2, 45, 2.05, 4.95, 2); slab(sh, shaftM, -3.3, -3.05, 3.2, 45, 2.05, 4.95, 2);
  slab(sh, shaftM, -5.7, -3.3, 3.2, 45, 2.05, 2.3, 2); slab(sh, shaftM, -5.7, -3.3, 3.2, 45, 4.7, 4.95, 2);
  slab(sh, shaftM, -5.95, -3.05, 45, 45.4, 2.05, 4.95, 2);
  for (let y = 4.2; y < 44.6; y += 1.2) {
    slab(pr, tL, -5.7, -5.5, y, y + 0.24, 2.3, 4.7, 1); slab(pr, tL, -3.5, -3.3, y, y + 0.24, 2.3, 4.7, 1);
    slab(pr, tL, -5.5, -3.5, y, y + 0.24, 2.3, 2.5, 1); slab(pr, tL, -5.5, -3.5, y, y + 0.24, 4.5, 4.7, 1);
  }
  for (const [x, z] of [[-5.62, 2.38], [-3.38, 2.38], [-5.62, 4.62], [-3.38, 4.62]]) slab(pr, tL, x - 0.08, x + 0.08, 3.2, 45, z - 0.08, z + 0.08, 1);
  // hanging oil lamps: chamber + shaft brackets
  for (const [x, z, y0] of [[-2.2, -2.8, 3.2], [3.4, -2.6, 3.2], [0.9, 2.2, 3.2], [-3.4, -0.5, 3.2]] as const) lamp(G, pr, x, y0, z, 0.55);
  for (const y of [38.2, 30.2, 22.2, 14.2, 7.2]) {
    slab(pr, iron, -5.5, -5.35, y + 0.2, y + 0.25, 2.95, 3.05, 1);
    G.add(meshAt(new THREE.CylinderGeometry(0.095, 0.085, 0.22, 10), hdr("lampGlass", 4.6, 2.8, 1.1), -5.38, y, 3.0));
    G.add(glow(-5.38, y, 3.0, 2.0));
  }
  sh.build(G, false); pr.build(G, true);
  return G;
};

// =========================================================== YARD
const bareTree = (b: Batch, m: THREE.Material, x: number, z: number, h: number, seed: number) => {
  const r = rng(seed), U = (a: number, c: number) => a + (c - a) * r();
  if (inTheWay(x - h * 0.3, x + h * 0.3, 0, h, z - h * 0.3, z + h * 0.3, true)) return;
  const branch = (p: THREE.Vector3, d: THREE.Vector3, len: number, th: number, dep: number) => {
    const q = p.clone().addScaledVector(d, len);
    bar(b, m, p, q, th);
    if (dep > 0) for (let i = 0; i < 2 + (dep > 1 ? 1 : 0); i++)
      branch(q, V(d.x + U(-0.8, 0.8), d.y * 0.7 + U(0.1, 0.6), d.z + U(-0.8, 0.8)).normalize(), len * 0.72, th * 0.62, dep - 1);
  };
  const top = V(x + U(-0.3, 0.3), h * 0.42, z + U(-0.3, 0.3));
  bar(b, m, V(x, -0.1, z), top, h * 0.035);
  for (let i = 0; i < 3; i++) branch(top, V(U(-0.6, 0.6), 1, U(-0.6, 0.6)).normalize(), h * 0.3, h * 0.022, 3);
};
const buildYard = (rays: Ray[]) => {
  const G = new THREE.Group(), sh = new Batch(), pr = new Batch(), r = rng(77);
  setSight(rays);
  const grass = tex("b_wgrass", P.winterGrassTex), cinder = tex("b_cinder", P.cinderTex, { color: "#cdbfb2" }), road = tex("b_road", P.cinderTex, { color: "#dcc9b0" });
  const wood = tex("b_timY", P.timberTex), wood2 = tex("b_timH", P.timberH), iron = col("b_iron", "#3a3d45"), dark = col("b_cable", "#25232a");
  const brickM = tex("b_brickY", brick), plaster = tex("b_plasterY", P.plasterTex);
  sh.add(quadUp(-900, 900, -900, 900, 225, 225), grass);
  sh.add(quadUp(-22, 24, -13, 6, 9, 4, 0.012), cinder);
  sh.add(quadUp(-400, 400, 6, 8, 160, 1, 0.016), road);
  // headframe, 18 m: four leaning legs, braced faces, platform, winding wheel, ropes, cage, collar
  const hx = (y: number) => 4 - 3.1 * (y / 18), hz = (y: number) => 2.6 - 1.7 * (y / 18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar(pr, wood, V(sx * 4, 0, sz * 2.6), V(sx * 0.9, 18, sz * 0.9), 0.46);
  for (const [y0, y1] of [[0, 6], [6, 12], [12, 18]]) {
    for (const s of [-1, 1]) {
      bar(pr, wood, V(-hx(y0), y0, s * hz(y0)), V(hx(y1), y1, s * hz(y1)), 0.2); bar(pr, wood, V(hx(y0), y0, s * hz(y0)), V(-hx(y1), y1, s * hz(y1)), 0.2);
      bar(pr, wood, V(s * hx(y0), y0, -hz(y0)), V(s * hx(y1), y1, hz(y1)), 0.2); bar(pr, wood, V(s * hx(y0), y0, hz(y0)), V(s * hx(y1), y1, -hz(y1)), 0.2);
    }
    if (y1 < 18) for (const s of [-1, 1]) { bar(pr, wood, V(-hx(y1), y1, s * hz(y1)), V(hx(y1), y1, s * hz(y1)), 0.24); bar(pr, wood, V(s * hx(y1), y1, -hz(y1)), V(s * hx(y1), y1, hz(y1)), 0.24); }
  }
  slab(pr, wood2, -1.4, 1.4, 18, 18.3, -1.2, 1.2, 1);
  for (const s of [-1, 1]) slab(pr, wood, -0.2, 0.2, 15.2, 18, s * 1.0 - 0.2, s * 1.0 + 0.2, 1);
  const wheel = new THREE.Group(); wheel.name = "wheel"; wheel.position.set(0, 16.2, 0);
  const wm = tex("b_timH", P.timberH);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.2, 8, 36), wm), hub = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 12).rotateX(Math.PI / 2), iron);
  rim.castShadow = hub.castShadow = true; wheel.add(rim, hub);
  const spoke = new THREE.BoxGeometry(4.2, 0.16, 0.2);
  for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(spoke, wm); sp.rotation.z = (i / 4) * Math.PI; sp.castShadow = true; wheel.add(sp); }
  G.add(wheel);
  cyl(pr, iron, 0, 16.2 - 0.15, 0, 0.12, 0.12, 0.3, 8);
  bar(pr, dark, V(-2.2, 16.2, 0), V(-8.7, 3.9, -3.4), 0.07);       // cable to the winding house
  bar(pr, dark, V(2.2, 16.2, 0), V(2.2, 2.4, 0), 0.07);            // hoist rope
  slab(pr, wood, 1.4, 3.0, 0, 0.5, -0.8, 0.8, 1);                    // shaft collar
  for (const [x, z] of [[1.55, -0.65], [2.85, -0.65], [1.55, 0.65], [2.85, 0.65]]) bar(pr, iron, V(x, 0.5, z), V(x, 2.3, z), 0.06);
  slab(pr, iron, 1.5, 2.9, 2.3, 2.4, -0.7, 0.7, 1);
  // winding house + tall chimney
  house(pr, -10, -4, 0, 7, 5, 4.8, 7);
  const chim = tex("b_chimTall", () => rep(brick(), 3, 8));
  pr.add(new THREE.CylinderGeometry(0.5, 0.8, 15, 14), chim, mat4(-12.5, 7.5, -8)); cyl(pr, iron, -12.5, 14.9, -8, 0.62, 0.55, 0.3, 14);
  // telegraph office (open stage front at z = -4)
  const T = 0.3, hh = 3.4;
  slab(sh, wood2, 9.2, 14.8, -0.3, 0, -9.3, -3.7, 1.5);
  slab(pr, brickM, 9.2, 14.8, 0, hh, -9.3, -9, 2); slab(pr, brickM, 9.2, 9.5, 0, hh, -9, -4, 2); slab(pr, brickM, 14.5, 14.8, 0, hh, -9, -4, 2);
  slab(pr, plaster, 9.5, 14.5, 0, hh - 0.2, -9, -8.95, 3); slab(pr, plaster, 9.5, 9.55, 0, hh - 0.2, -9, -4, 3); slab(pr, plaster, 14.45, 14.5, 0, hh - 0.2, -9, -4, 3);
  slab(pr, wood2, 9.2, 14.8, hh - 0.2, hh, -9.3, -3.7, 1.5);
  const roofM = lam("b_offRoof", () => ({ map: roofHD("#8f97a8", true), side: THREE.DoubleSide }));
  pr.add(quad(V(9, hh, -3.6), V(12, hh + 1.3, -3.6), V(12, hh + 1.3, -9.4), V(9, hh, -9.4), 3, 3), roofM);
  pr.add(quad(V(12, hh + 1.3, -3.6), V(15, hh, -3.6), V(15, hh, -9.4), V(12, hh + 1.3, -9.4), 3, 3), roofM);
  pr.add(tri(V(9.2, hh, -9.3), V(14.8, hh, -9.3), V(12, hh + 1.2, -9.3)), brickM);
  // desk, telegraph key, chair, shelf
  slab(pr, wood, 11.2, 12.8, 0.79, 0.85, -6.4, -5.6, 1); slab(pr, wood, 11.25, 11.35, 0, 0.79, -6.4, -5.6, 1); slab(pr, wood, 12.65, 12.75, 0, 0.79, -6.4, -5.6, 1);
  slab(pr, wood, 11.3, 12.7, 0.2, 0.72, -6.4, -6.32, 1);
  const key = new THREE.Group(), kb = new Batch();
  slab(kb, col("b_walnut", "#5a3a26"), -0.16, 0.16, 0, 0.03, -0.07, 0.07, 1); slab(kb, pho("b_brass", "#c9a040", "#fff0c0", 60), -0.14, -0.1, 0.03, 0.09, -0.02, 0.02, 1);
  slab(kb, pho("b_brass", "#c9a040", "#fff0c0", 60), 0.08, 0.15, 0.03, 0.08, -0.05, 0.05, 1);
  kb.build(key, true); key.position.set(12, 0.85, -6);
  const lever = new THREE.Group(); lever.name = "lever"; lever.position.set(-0.12, 0.09, 0);
  lever.add(meshAt(new THREE.BoxGeometry(0.26, 0.015, 0.02), pho("b_brass", "#c9a040", "#fff0c0", 60), 0.13, 0, 0), meshAt(new THREE.SphereGeometry(0.03, 8, 6), col("b_walnut", "#5a3a26"), 0.27, 0.015, 0));
  key.add(lever); G.add(key);
  slab(pr, wood, 11.78, 12.22, 0.44, 0.48, -5.41, -4.99, 1);
  for (const [x, z] of [[11.8, -5.39], [12.2, -5.39], [11.8, -5.01], [12.2, -5.01]]) slab(pr, wood, x - 0.025, x + 0.025, 0, 0.44, z - 0.025, z + 0.025, 1);
  slab(pr, wood, 11.78, 12.22, 0.48, 0.98, -5.03, -4.99, 1);
  slab(pr, wood, 10, 11.8, 1.6, 1.64, -8.95, -8.7, 1); slab(pr, wood, 10, 11.8, 2.2, 2.24, -8.95, -8.7, 1);
  for (let i = 0; i < 5; i++) { cyl(pr, col("b_jar", "#6aa6c0"), 10.2 + i * 0.3, 1.64, -8.82, 0.07, 0.07, 0.2, 8); cyl(pr, col("b_jar2", "#c98a3a"), 10.3 + i * 0.3, 2.24, -8.82, 0.07, 0.07, 0.2, 8); }
  pr.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16).rotateX(Math.PI / 2), col("b_clockF", "#efe3c2"), mat4(13.2, 2.4, -8.93));
  // telegraph poles + wire
  for (const [x, z, h] of [[16.8, -5.5, 7.6], [38, -5.5, 7.6]] as const) {
    pr.add(new THREE.CylinderGeometry(0.1, 0.16, h, 10), wood, mat4(x, h / 2, z)); slab(pr, wood, x - 0.07, x + 0.07, h - 0.6, h - 0.5, z - 0.8, z + 0.8, 1);
    for (const dz of [-0.6, 0.6]) cyl(pr, col("b_insul", "#7fb7a5"), x, h - 0.5, z + dz, 0.05, 0.06, 0.16, 8);
  }
  wire(pr, dark, V(16.8, 7.1, -5.5 - 0.6), V(14.8, 3.3, -6.0), 0.2); wire(pr, dark, V(16.8, 7.1, -5.5 + 0.6), V(38, 7.1, -5.5 + 0.6), 0.5);
  // slag heap, winter trees, miners' houses, hills
  const slag = tex("b_slag", () => rep(P.slagTex(), 5, 2));
  sh.add(new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), slag, mat4(-36, -1, -26, 15, 8.5, 11));
  sh.add(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), slag, mat4(-18, -0.5, -22, 8, 4, 6));
  const bark = col("b_bark", "#5a4332");
  for (const [x, z, h] of [[-22, 5, 9], [24, 4.5, 8], [30, -14, 10], [-34, 9.5, 8.5], [40, 9.5, 9], [-48, -8, 10], [18, -18, 9], [-20, -16, 8], [52, -2, 9], [-60, 6, 10], [64, 8, 8.5]] as const)
    bareTree(pr, bark, x, z, h, Math.floor(x * 31 + z * 7));
  for (const [zr, hs] of [[-30, 1], [-44, 1.2]] as const) {
    let x = -110 + r() * 4;
    while (x < 110) { const w = [7, 8, 9][Math.floor(r() * 3)], h = (5.6 + r() * 1.4) * hs; house(pr, x + w / 2, zr, 0, w, 6, h, [2, 7, 1, 7, 6][Math.floor(r() * 5)]); x += w + 1.2 + r() * 2.5; }
  }
  const hill = new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2);
  const hm = [col("b_hillA", "#9a9266"), col("b_hillB", "#8a8462"), col("b_hillC", "#a89f74")];
  ([[-200, -260, 190, 40, 90], [60, -300, 230, 50, 100], [300, -230, 180, 38, 90], [-420, -80, 190, 36, 130], [470, 10, 190, 40, 140], [-60, 330, 250, 44, 110]] as const)
    .forEach(([x, z, sx, sy, sz], i) => sh.add(hill, hm[i % 3], mat4(x, -2, z, sx, sy, sz)));
  sh.build(G, false); pr.build(G, true);
  setSight([]);
  return G;
};

// =========================================================== HALL
const CASE_W = 4.7, CASE_D = 2.6, CASE_H = 5;
const ROW_A: [number, number][] = [-12, -7, -2, 3, 8, 13].map((x) => [x, -2.5]);
const ROW_B: [number, number][] = [-9.5, -4.5, 0.5, 5.5, 10.5].map((x) => [x, 2.5]);
export const HALL_WIN = [-15, -10, -5, 0, 5, 10, 15, 20, 25];
const buildCase = (i: number, x: number, z: number) => {
  const g = new THREE.Group(); g.name = "case" + i; g.position.set(x, 0, z);
  const glass = mk("caseGlass", () => new THREE.MeshPhysicalMaterial({ color: "#d4ecf5", transparent: true, opacity: 0.17, roughness: 0.04, metalness: 0, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
  const fr = col("b_caseFrame", "#23242b"), streak = mk("streak", () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.7), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const W = CASE_W, D = CASE_D, H = CASE_H, add = (geo: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number) => { g.add(meshAt(geo, m, px, py, pz)); };
  add(new THREE.BoxGeometry(W, H, 0.03), glass, 0, H / 2, D / 2); add(new THREE.BoxGeometry(W, H, 0.03), glass, 0, H / 2, -D / 2);
  add(new THREE.BoxGeometry(0.03, H, D), glass, -W / 2, H / 2, 0); add(new THREE.BoxGeometry(0.03, H, D), glass, W / 2, H / 2, 0); add(new THREE.BoxGeometry(W, 0.03, D), glass, 0, H, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.08, H, 0.08), fr, sx * W / 2, H / 2, sz * D / 2);
  for (const y of [0.05, H]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(W + 0.08, 0.1, 0.08), fr, 0, y, sz * D / 2);
  for (const y of [0.05, H]) for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.08, 0.1, D), fr, sx * W / 2, y, 0);
  for (const [px, wd, rot] of [[-1.4, 0.2, 0.32], [-0.9, 0.07, 0.32], [1.2, 0.12, 0.32]] as const) {
    const s = meshAt(new THREE.PlaneGeometry(wd, 4.2), streak, px, H / 2, D / 2 + 0.03); s.rotation.z = rot; g.add(s);
  }
  g.visible = false;
  return g;
};
const buildHall = () => {
  const G = new THREE.Group(), sh = new Batch(), pr = new Batch();
  const plaster = tex("b_plasterH", P.plasterTex), parq = tex("b_parq", P.parquetTex), flag = tex("b_flagL", () => P.flagTex(false));
  const dado = col("b_dado", "#6f8776"), cream = col("b_cream", "#d8ccb0"), iron = col("b_iron", "#3a3d45"), wood = tex("b_timH", P.timberH);
  const crate = tex("b_crate", P.crateTex), bags = tex("b_bags", P.sandbagTex);
  const X0 = -18, X1 = 28, ZW = 9, HT = 13;
  // floor (stair pit cut at x -17.8..-15.2, z 7.7..9.6) + workshop flags
  slab(sh, parq, X0, 19, -0.3, 0, -ZW, 7.7, 3); slab(sh, parq, -15.2, 19, -0.3, 0, 7.7, ZW, 3); slab(sh, parq, X0, -17.8, -2.6, 0, 7.7, ZW, 3);
  slab(sh, flag, 19, X1, -0.3, 0, -ZW, ZW, 2);
  // walls, ceiling, cornice, ceiling beams, dado
  slab(sh, plaster, X0 - 0.4, X1 + 0.4, 0, HT, -ZW - 0.2, -ZW, 4); slab(sh, plaster, X0 - 0.4, X1 + 0.4, 0, HT, ZW, ZW + 0.2, 4);
  slab(sh, plaster, X0 - 0.4, X0, 0, HT, -ZW, ZW, 4); slab(sh, plaster, X1, X1 + 0.4, 0, HT, -ZW, ZW, 4);
  slab(sh, plaster, X0 - 0.4, X1 + 0.4, HT, HT + 0.4, -ZW - 0.2, ZW + 0.2, 4);
  for (const s of [-1, 1]) { slab(pr, cream, X0, X1, 12.3, 12.9, s < 0 ? -ZW : ZW - 0.45, s < 0 ? -ZW + 0.45 : ZW, 3); slab(pr, dado, X0, X1, 0, 1.2, s < 0 ? -ZW : ZW - 0.1, s < 0 ? -ZW + 0.1 : ZW, 3); }
  slab(pr, cream, X0, X0 + 0.45, 12.3, 12.9, -ZW, ZW, 3); slab(pr, cream, X1 - 0.45, X1, 12.3, 12.9, -ZW, ZW, 3);
  slab(pr, dado, X0, X0 + 0.1, 0, 1.2, -ZW, ZW, 3); slab(pr, dado, X1 - 0.1, X1, 0, 1.2, -ZW, ZW, 3);
  for (let x = -15; x <= 27; x += 6) slab(pr, cream, x - 0.3, x + 0.3, 12.5, HT, -ZW, ZW, 3);
  // arched windows on both long walls
  const pane = mk("pane", () => new THREE.MeshBasicMaterial({ map: P.paneTex(), color: new THREE.Color(1.2, 1.2, 1.18), side: THREE.DoubleSide }));
  const WW = 2.4, RH = 6.6, Y0 = 1.6, ag = archGeo(WW, RH);
  for (const s of [-1, 1]) for (const x of HALL_WIN) {
    const zf = s * (ZW - 0.03), toRoom = -s;
    const m = new THREE.Mesh(ag, pane); m.position.set(x, Y0, zf); if (s > 0) m.rotation.y = Math.PI; G.add(m);
    pr.add(new THREE.TorusGeometry(WW / 2 + 0.07, 0.08, 6, 18, Math.PI), cream, mat4(x, Y0 + RH, zf + toRoom * 0.06));
    for (const dx of [-1, 1]) slab(pr, cream, x + dx * (WW / 2 + 0.07) - 0.07, x + dx * (WW / 2 + 0.07) + 0.07, Y0, Y0 + RH, s < 0 ? -ZW : ZW - 0.14, s < 0 ? -ZW + 0.14 : ZW, 1);
    slab(pr, cream, x - WW / 2 - 0.2, x + WW / 2 + 0.2, Y0 - 0.12, Y0, s < 0 ? -ZW : ZW - 0.3, s < 0 ? -ZW + 0.3 : ZW, 1);
  }
  // plinths + iron mounting frames (skeleton cards stand on the plinth top, y = 0.2)
  const stone = tex("b_flagL", () => P.flagTex(false));
  [...ROW_A, ...ROW_B].forEach(([x, z], i) => {
    slab(pr, stone, x - 1.5, x + 1.5, 0, 0.2, z - 0.9, z + 0.9, 1.5);
    for (const dx of [-1.2, 1.2]) { bar(pr, iron, V(x + dx, 0.2, z - 0.45), V(x + dx, 3.4, z - 0.45), 0.09); bar(pr, iron, V(x + dx * 0.6, 0.2, z - 0.1), V(x + dx, 2.0, z - 0.45), 0.05); }
    bar(pr, iron, V(x - 1.2, 3.4, z - 0.45), V(x + 1.2, 3.4, z - 0.45), 0.08); bar(pr, iron, V(x - 1.2, 1.7, z - 0.45), V(x + 1.2, 1.7, z - 0.45), 0.06);
    for (const dx of [-0.7, 0.7]) bar(pr, iron, V(x + dx, 0.2, z + 0.45), V(x + dx, 1.3, z + 0.45), 0.06);
    G.add(buildCase(i, x, z));
  });
  // workshop bay
  const metal = pho("b_zinc", "#7f8d90", "#e8f0f0", 70), copper = pho("b_copper", "#c8692f", "#ffd6a0", 90), amber = pho("b_amber", "#c58a2a", "#fff0b0", 100);
  slab(pr, wood, 21.9, 24.1, 0.82, 0.9, -0.45, 0.45, 1); for (const x of [22.05, 23.95]) for (const z of [-0.35, 0.35]) slab(pr, wood, x - 0.05, x + 0.05, 0, 0.82, z - 0.05, z + 0.05, 1);
  slab(pr, wood, 21.95, 24.05, 0.25, 0.3, -0.4, 0.4, 1); slab(pr, iron, 22.1, 22.3, 0.9, 1.0, 0.3, 0.42, 1);
  slab(pr, iron, 24.7, 25.3, 0, 0.55, -0.3, 0.3, 1); slab(pr, hdr("fireGlow", 5, 2.2, 0.5) as unknown as THREE.Material, 24.9, 25.1, 0.15, 0.3, 0.3, 0.31, 1);
  pr.add(new THREE.CylinderGeometry(0.3, 0.27, 0.43, 20, 1, true), copper, mat4(25, 0.765, 0)); pr.add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 20), copper, mat4(25, 0.56, 0));
  pr.add(new THREE.TorusGeometry(0.3, 0.025, 6, 20).rotateX(Math.PI / 2), copper, mat4(25, 0.98, 0)); pr.add(new THREE.CircleGeometry(0.28, 20).rotateX(-Math.PI / 2), amber, mat4(25, 0.93, 0));
  const bub = new THREE.Group(); bub.name = "bubbles"; bub.position.set(25, 0.95, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, d = i % 2 ? 0.12 : 0.2; bub.add(meshAt(new THREE.SphereGeometry(1, 8, 6), amber, Math.cos(a) * d, 0, Math.sin(a) * d)); }
  G.add(bub);
  slab(pr, wood, 25.15, 25.85, 0.94, 1.0, 0.35, 0.85, 1); for (const x of [25.2, 25.8]) for (const z of [0.4, 0.8]) slab(pr, wood, x - 0.025, x + 0.025, 0, 0.94, z - 0.025, z + 0.025, 1);
  // soak tank
  slab(pr, metal, 24.5, 27.5, 0, 0.06, -5, -4, 1); slab(pr, metal, 24.5, 27.5, 0, 0.8, -5, -4.94, 1); slab(pr, metal, 24.5, 27.5, 0, 0.8, -4.06, -4, 1);
  slab(pr, metal, 24.5, 24.56, 0, 0.8, -5, -4, 1); slab(pr, metal, 27.44, 27.5, 0, 0.8, -5, -4, 1);
  pr.add(quadUp(24.56, 27.44, -4.94, -4.06, 1, 1, 0.75), amber);
  // freezer on a small table (top 0.9), lid open, frosty inside
  const white = pho("b_enamel", "#f1eee4", "#ffffff", 60), frost = tex("b_frost", P.frostTex, { color: "#cfd8df" }), chrome = pho("b_chrome", "#c9ced3", "#ffffff", 120);
  slab(pr, wood, 20.45, 21.55, 0.41, 0.45, -4.35, -3.65, 1); for (const x of [20.5, 21.5]) for (const z of [-4.3, -3.7]) slab(pr, wood, x - 0.03, x + 0.03, 0, 0.41, z - 0.03, z + 0.03, 1);
  slab(pr, white, 20.55, 21.45, 0.45, 0.9, -4.275, -4.215, 1); slab(pr, white, 20.55, 21.45, 0.45, 0.9, -3.785, -3.725, 1);
  slab(pr, white, 20.55, 20.61, 0.45, 0.9, -4.275, -3.725, 1); slab(pr, white, 21.39, 21.45, 0.45, 0.9, -4.275, -3.725, 1);
  slab(pr, frost, 20.61, 21.39, 0.45, 0.5, -4.215, -3.785, 1);
  for (const [x0, x1, z0, z1] of [[20.61, 20.65, -4.215, -3.785], [21.35, 21.39, -4.215, -3.785], [20.65, 21.35, -4.215, -4.18], [20.65, 21.35, -3.82, -3.785]] as const) slab(pr, frost, x0, x1, 0.5, 0.88, z0, z1, 1);
  slab(pr, chrome, 20.9, 21.1, 0.62, 0.68, -3.725, -3.69, 1); slab(pr, chrome, 21.3, 21.4, 0.74, 0.8, -3.725, -3.7, 1);
  const lid = new THREE.Group(); lid.position.set(21, 0.9, -4.275); lid.rotation.x = -1.75;
  lid.add(meshAt(new THREE.BoxGeometry(0.9, 0.06, 0.55), white, 0, 0.03, 0.275, true), meshAt(new THREE.BoxGeometry(0.84, 0.02, 0.49), frost, 0, -0.005, 0.275));
  G.add(lid);
  // stairs down (pit in the floor) + doorway portal
  const flagD = tex("b_flagD", () => P.flagTex(true)), pit = col("b_pit", "#4a403a");
  for (let i = 0; i < 5; i++) slab(sh, flagD, -17.8, -15.2, -2.6, -0.3 * (i + 1), 7.7 + i * 0.26, i === 4 ? 9.0 : 7.7 + (i + 1) * 0.26, 1.5);
  slab(sh, pit, -17.8, -15.2, -2.6, 0, 9.0, ZW, 1.5); slab(sh, pit, -15.2, -15.0, -2.6, -0.3, 7.7, ZW, 1.5);
  for (const z of [7.9, 8.5]) { bar(pr, iron, V(-15.25, 0, z), V(-15.25, 0.95, z), 0.05); }
  bar(pr, iron, V(-15.25, 0.95, 7.8), V(-15.25, 0.2, 8.9), 0.05);
  for (const x of [-17.95, -15.35]) slab(pr, stone, x, x + 0.3, 0, 2.9, 7.55, 7.85, 1.5);
  slab(pr, stone, -17.95, -15.05, 2.9, 3.25, 7.55, 7.85, 1.5);
  pr.add(new THREE.TorusGeometry(1.15, 0.15, 6, 18, Math.PI), stone, mat4(-16.5, 2.9, 7.7, 1, 0.5, 1));
  // 1940: sandbags by the windows, crates near the stairs
  const e40 = new THREE.Group(); e40.name = "era1940"; const eb = new Batch();
  for (const x of HALL_WIN) for (const s of [-1, 1]) {
    const z0 = s < 0 ? -ZW : ZW - 0.6, z1 = s < 0 ? -ZW + 0.6 : ZW;
    slab(eb, bags, x - 1.4, x + 1.4, 0, 1.1, z0, z1, 1.1); slab(eb, bags, x - 1.0, x + 1.0, 1.1, 1.65, s < 0 ? z0 : z0 + 0.1, s < 0 ? z1 - 0.1 : z1, 1.1);
  }
  for (const [x, y, z, sz, yaw] of [[-13.8, 0, 8.2, 0.9, 0.1], [-13.75, 0.9, 8.2, 0.8, -0.2], [-12.7, 0, 8.4, 0.8, 0.3], [-17.4, 0, 5.3, 0.9, 0], [-17.4, 0.9, 5.3, 0.7, 0.2], [-14.6, 0, 5.4, 0.7, -0.15]] as const)
    eb.add(UB, crate, mat4(x, y + sz / 2, z, sz, sz, sz, yaw));
  eb.build(e40, true); G.add(e40);
  sh.build(G, false); pr.build(G, true);
  return G;
};

// =========================================================== CELLAR
const buildCellar = () => {
  const G = new THREE.Group(), sh = new Batch(), pr = new Batch();
  const brickM = tex("b_cbrick", P.cellarBrickTex, { color: "#a89c9a" }), flagD = tex("b_flagD", () => P.flagTex(true)), crate = tex("b_crate", P.crateTex), bags = tex("b_bags", P.sandbagTex);
  const iron = col("b_iron", "#3a3d45"), damp = lam("b_damp", () => ({ map: P.dampTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  slab(sh, flagD, -5.6, 5.6, -0.4, 0, -4.6, 4.6, 2);
  slab(sh, brickM, -5.6, -5, 0, 1.65, -4.6, 4.6, 3); slab(sh, brickM, 5, 5.6, 0, 1.65, -4.6, 4.6, 3);
  slab(sh, brickM, -5.6, 5.6, 0, 2.8, -4.6, -4, 3); slab(sh, brickM, -5.6, 5.6, 0, 2.8, 4, 4.6, 3);
  // barrel vault along z: arc from (±5, 1.6) to (0, 2.6)
  const prof: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const x = -5 + (i * 10) / 14; prof.push([x, -10.4 + Math.sqrt(169 - x * x)]); }
  for (let i = 0; i < 14; i++) {
    const [xa, ya] = prof[i], [xb, yb] = prof[i + 1];
    sh.add(quad(V(xa, ya, -4), V(xb, yb, -4), V(xb, yb, 4), V(xa, ya, 4), 3, 2.5), brickM);
  }
  for (const z of [-2.6, 2.6]) for (let i = 0; i < 14; i++) bar(pr, brickM, V(prof[i][0], prof[i][1] - 0.08, z), V(prof[i + 1][0], prof[i + 1][1] - 0.08, z), 0.24);
  // damp patches + puddles
  for (const [x, y, s] of [[-2.2, 0.9, 1.7], [1.8, 1.3, 1.4], [3.6, 0.7, 1.2], [-0.5, 1.5, 1.0]] as const) pr.add(new THREE.PlaneGeometry(s, s * 0.8), damp, mat4(x, y, -3.99));
  for (const [z, y, s] of [[-1.5, 1.0, 1.6], [2.2, 0.8, 1.3]] as const) pr.add(new THREE.PlaneGeometry(s, s * 0.8).rotateY(Math.PI / 2), damp, mat4(-4.99, y, z));
  const wet = pho("b_puddle", "#34465a", "#8fa8c4", 60, { transparent: true, opacity: 0.4, depthWrite: false });
  pr.add(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), wet, mat4(0.7, 0.014, -0.1, 1.2, 1, 0.75)); pr.add(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), wet, mat4(-3, 0.014, -2.2, 0.6, 1, 0.45));
  // sandbag stacks, crates (one by (-0.2, -1.4): the drip lands on it), stairs coming down at x 3.2..4.8
  slab(pr, bags, -5, -4.1, 0, 0.9, -3, -0.5, 1.1); slab(pr, bags, -5, -4.4, 0.9, 1.3, -2.8, -0.7, 1.1);
  slab(pr, bags, 3.1, 5, 0, 1.2, -4, -2.6, 1.1); slab(pr, bags, -5, -3.7, 0, 0.9, 1.4, 3.4, 1.1);
  for (const [x, y, z, s, yaw] of [[-0.2, 0, -1.4, 0.8, 0.15], [-4.2, 0, -3.3, 0.9, 0], [-4.15, 0.9, -3.3, 0.8, 0.2], [-3.2, 0, -3.4, 0.8, -0.1], [3.9, 0, -2.3, 0.7, 0.3], [-3.9, 0, 3.8, 0.8, 0.1], [-1.6, 0, -3.5, 0.7, 0.2]] as const)
    pr.add(UB, crate, mat4(x, y + s / 2, z, s, s, s, yaw));
  for (let i = 0; i < 8; i++) slab(pr, flagD, 3.2, 4.8, 0, 0.24 * (i + 1), 1.5 + i * 0.3, 4, 1.5);
  bar(pr, iron, V(3.15, 0.9, 1.5), V(3.15, 2.2, 3.9), 0.06); for (const z of [1.5, 2.7, 3.7]) bar(pr, iron, V(3.15, 0.24 * ((z - 1.5) / 0.3 + 1), z), V(3.15, 0.24 * ((z - 1.5) / 0.3 + 1) + 0.9, z), 0.05);
  G.add(glow(4, 2.0, 3.6, 1.2));
  // bare bulb on a wire from the vault crown (swings at the bomb)
  const sw = new THREE.Group(); sw.name = "bulbSwing"; sw.position.set(0, 2.6, 0);
  sw.add(meshAt(new THREE.BoxGeometry(0.025, 0.55, 0.025), iron, 0, -0.275, 0), meshAt(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 8), iron, 0, -0.6, 0));
  sw.add(meshAt(new THREE.SphereGeometry(0.1, 14, 10), hdr("bulb", 7, 5.8, 3.2), 0, -0.72, 0));
  const bg = glow(0, -0.72, 0, 3.0, "bulbGlow"); sw.add(bg);
  G.add(sw);
  sh.build(G, false); pr.build(G, true);
  return G;
};

// =========================================================== API
export type SetGroups = Record<Place, THREE.Group>;
/** every geometry/material/sprite owned by the templates: World.dispose() leaves these alone */
export const SHARED = new Set<unknown>();
let SETS: SetGroups | null = null;
/** build the four templates once (rays = world-space sight lines; the yard keeps its cameras clear) */
export const sets = (rays: Ray[]): SetGroups => {
  if (SETS) return SETS;
  const yr = rays.filter((r) => r.o.x > 200 && r.o.x < 500).map((r) => ({ ...r, o: r.o.clone().sub(V(...PLACE.yard)) }));
  SETS = { mine: buildMine(), yard: buildYard(yr), hall: buildHall(), cellar: buildCellar() };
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
