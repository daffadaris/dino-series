// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxSplash, fxStars, fxPuff, fxShadow, fxContact, INK, SKINS, Outfit, Expr, FrontOpts, SideOpts, Prop,
} from "./toon";
import { FPS, D0, V3, SHOTS, EV, M, Y, H, C, smooth, clamp01 } from "./story";
import { LIGHTS } from "./lights";
import * as X from "./fx2d";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  dispose() { for (const e of [...this.live.values(), ...this.free]) e.tex.dispose(); this.live.clear(); this.free = []; }
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
      // key tag "hdr3" multiplies the card colour (values > 1 bloom, e.g. gold glitter)
      const m = /\|hdr([\d.]+)\|/.exec(this.r!.key), k = m ? +m[1] : 1;
      this.mat.color.setScalar(k); this.soft.color.setScalar(k);
    }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun; fov = vertical field of view in degrees */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun: THREE.Vector3; fov: number };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]. Close-ups are sized from the card's
 *  projected height on the 1920 px frame (a card is 2.16 m tall at scale 1; d is already divided by scale), in coarse steps */
const KS = [0.4, 0.8, 1.2, 1.8, 2.4, 3.0];
const tier = (d: number, fov: number): [number, number, number] => {
  if (d >= 3.2) return d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
  const px = (2.16 * 1920) / (2 * d * Math.tan((fov * Math.PI) / 360)), k = KS.find((v) => v * 1050 >= px) ?? 3.0;
  return [600 * k, 1000 * k, k];
};

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object, n = 120) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, n) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d, cam.fov);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const n = k > 1.8 ? 30 : 120; // close-up cards are expensive to redraw: coarser pose steps so the cache hits
  // draw from the quantized pose (not the raw one), so a cache hit is pixel-identical to a fresh draw
  const f2: FrontOpts = JSON.parse(fkey({ ...fo, light, seed }, n)), s2: SideOpts = JSON.parse(fkey({ ...so, light, seed }, n));
  const key = view.side ? `S|${who.okey}|${fkey(s2, n)}` : `F|${who.okey}|${fkey(f2, n)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- crowd by shot ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

// our own original cast: 1878 coal miners, preparators and museum men, Arnaut the engineer, 1902 visitors, 1935 workmen, 1940 workers
const pk = <T,>(a: T[], i: number) => a[((i % a.length) + a.length) % a.length];
const miner = (v: number): Outfit => ({ jacket: pk(["#3d3b44", "#4a4036", "#35404a"], v), pants: "#2f2b2e", boots: "#3a2a20", skin: pk(SKINS, v + 1),
  hat: "cap", cap: v % 2 ? "#2b2b30" : "#6b4a2e", belt: "#5a3b2a" });
const prep = (v: number): Outfit => ({ jacket: "#e9e2cf", pants: "#6b6358", boots: "#3b2a22", skin: pk(SKINS, v), sash: "#8a6a44",
  hat: v % 2 ? "hair" : "cap", hair: pk(["#5a3b2a", "#2a201a"], v), cap: "#8a7a5a", belt: "#3b2a22" });
const scientist: Outfit = { jacket: "#2d2a3a", pants: "#2d2a3a", boots: INK, skin: SKINS[1], hat: "hair", hair: "#c9c9c9", moustache: "#9a9a9a", build: "stout", buttons: "#c8ccd3" };
const arnaut: Outfit = { jacket: "#3a2f45", pants: "#2d2a3a", boots: INK, skin: SKINS[2], hat: "tophat", moustache: "#3a2418", build: "stout", buttons: "#e8c45a" };
const visitor = (v: number): Outfit => {
  const o: Outfit = { jacket: pk(["#8c3b4a", "#3f6fb5", "#5d7a3a", "#7b5a9a"], v), pants: "#3b3f52", boots: "#3b2a22", skin: pk(SKINS, v + 2) };
  if (v % 4 === 3) return { ...o, build: "kid", hat: "cap", cap: "#8a5a3a" };
  return v % 2 ? { ...o, hat: "bonnet", dress: pk(["#6b3a5a", "#2f5f6a", "#8a5a3a"], v) } : { ...o, jacket: pk(["#4a4455", "#5a5040"], v), hat: "bowler" };
};
const overall = (v: number): Outfit => ({ jacket: "#3f5f8a", pants: "#3f5f8a", boots: "#3a2a20", skin: pk(SKINS, v + 1), hat: "cap", cap: "#8a7a5a", belt: "#6b5a46" });
const worker40 = (v: number): Outfit => ({ jacket: pk(["#6b6a5a", "#5a4a3a", "#4a5560"], v), pants: "#3b3f52", boots: "#2b2430", skin: pk(SKINS, v + 3), hat: "cap", cap: "#4a4a4a" });

const stand = (out: Stage, cam: CamInfo, t: number, who: Who, x: number, y: number, z: number, expr: Expr, fo: FrontOpts = {}, scale = 1, blobK = 1) => {
  out.places.push(person(cam, who, x, y, z, { side: false, mirror: false }, { mode: "stand", expr, blink: lidAt(t, who.i), ...fo }, {}, scale));
  blob(out, x, D0, z, scale, blobK);
};
/** walk along (dx, dz) at `sp` m/s from (x0, z0) at time t0; poses on 1/120 */
const walk = (out: Stage, cam: CamInfo, t: number, who: Who, x0: number, z0: number, dx: number, dz: number, sp: number, t0: number, expr: Expr, extra: FrontOpts = {}) => {
  const d = sp * (t - t0), x = x0 + dx * d, z = z0 + dz * d, ph = q(((d / 1.6) % 1 + 1) % 1, 120), view = viewOf(cam, x, z, dx, dz);
  const fo: FrontOpts = { mode: "march", phase: ph, expr, blink: lidAt(t, who.i), ...extra };
  const so: SideOpts = { mode: "march", phase: ph, expr, blink: lidAt(t, who.i), stomp: 1, stride: view.fs };
  out.places.push(person(cam, who, x, D0, z, view, fo, so));
  blob(out, x, D0, z);
  return { x, z, view };
};
const W = (i: number, o: Outfit, okey: string): Who => ({ i, o, okey });
const fxp = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, o: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...o });
const strike = (t: number, i: number): Prop => { const ph = (t * 1.43 + i * 0.37) % 1; return ["hammer", q(ph < 0.78 ? 0 : (ph - 0.78) / 0.22, 20)]; };
const pop = (f: number, f0: number, n = 8) => { const u = clamp01((f - f0) / n); return u <= 0 ? 0 : u < 1 ? 1 + 0.25 * Math.sin(u * Math.PI) * (1 - u) * 2 : 1; };

const fade = (a: number, fn: (p: Pen) => void) => (p: Pen) => { p.g.globalAlpha = a; fn(p); p.g.globalAlpha = 1; };
const dust = (out: Stage, f: number, f0: number, x: number, y: number, z: number, sc = 3, n = 20) => {
  if (f < f0 || f >= f0 + n) return;
  const u = q((f - f0) / n, 20);
  fxp(out, `puff${u}`, 300, 300, (p) => fxPuff(p, u), x, y, z, sc, sc, { soft: true });
};
const burst = (out: Stage, f: number, f0: number, x: number, y: number, z: number, sc = 1.6, n = 10) => {
  if (f < f0 || f >= f0 + n) return;
  const u = q((f - f0) / n, 20);
  fxp(out, `b${u}`, 500, 500, (p) => fxBurst(p, u), x, y, z, sc, sc);
};
/** glitter star: flashes at f0 then twinkles (hdr = bloom) */
const sparkle = (out: Stage, f: number, t: number, k: number, f0: number, x: number, y: number, z: number, sz: number, twinkle = true) => {
  const u = (f - f0 - k * 1.5) / 9;
  let s = 0;
  if (u >= 0 && u < 1) s = sz * Math.sin(Math.PI * u) * 1.4;
  else if (u >= 1 && twinkle) s = sz * 0.35 * Math.max(0, Math.sin(t * 14 + k * 2.3));
  if (s > 0.01) fxp(out, "hdr3|spark", 160, 160, X.fxSparkle, x, y, z, s, s, { rot: k * 0.6 + t * 2 });
};
/** two carriers with a crate between them, walking along (ux, uz) */
const carry = (out: Stage, cam: CamInfo, t: number, base: number, mk: (v: number) => Outfit, tag: string, mx: number, mz: number, ux: number, uz: number, sp: number, t0: number) => {
  const a = walk(out, cam, t, W(base, mk(base), `${tag}${base}`), mx - ux * 0.62, mz - uz * 0.62, ux, uz, sp, t0, "neutral");
  const b = walk(out, cam, t, W(base + 1, mk(base + 1), `${tag}${base + 1}`), mx + ux * 0.62, mz + uz * 0.62, ux, uz, sp, t0, "stern");
  fxp(out, "crate", 400, 320, X.fxCrate, (a.x + b.x) / 2, 0.82, (a.z + b.z) / 2 + 0.04, 0.6, 0.48);
};

// ---------------- the mounted Iguanodons of the Janlet Wing ----------------
/** assumed plinth height under every mount (world.ts builds the plinths); the mount card is 4.5 m tall, 4.37 m wide */
const PLINTH = 0.2, MW = 4.37, MH = 4.5;
const MOUNTS: [number, number][] = [[-12, -2.5], [-7, -2.5], [-2, -2.5], [3, -2.5], [8, -2.5], [13, -2.5], [-9.5, 2.5], [-4.5, 2.5], [0.5, 2.5], [5.5, 2.5], [10.5, 2.5]];
const mounts = (out: Stage, f: number, t: number, crowd: string, cam: CamInfo) => {
  MOUNTS.forEach(([x, z], i) => {
    // a 4.5 m card closer than ~5 m to the lens would fill the frame
    if (Math.hypot(H(x, 0, z)[0] - cam.pos.x, H(x, 0, z)[2] - cam.pos.z) < 4.9 || (crowd === "dismantle" && z > 0)) return;
    const [wx, , wz] = H(x, 0, z), cracked = x === 3 && z === -2.5, dis = crowd === "dismantle" && x === -7 && z === -2.5;
    const mir = i % 3 === 1 ? -1 : 1;
    const cq = cracked ? Math.round(clamp01((f - EV.crack) / 14) * 8) / 8 : 0, chunk = cracked && f >= EV.drop;
    const wob = crowd === "swings" && cracked ? 0.014 * Math.sin(t * 2.4) : 0;
    fxp(out, `ig|${cq}|${chunk ? 1 : 0}|${dis ? 1 : 0}`, 700, 720, (p) => X.fxIguanodon(p, { crack: cq, chunk, half: dis, noSkull: dis }),
      wx, PLINTH + MH / 2, wz, MW * mir, MH, { rot: wob });
    if (cracked && f >= EV.drop) { // the chunk that came off the thigh: falls, then lies on the plinth
      const tau = (f - EV.drop) / FPS, y = Math.max(PLINTH + 0.12, PLINTH + 1.7 - 14.7 * tau * tau);
      fxp(out, "chunk", 120, 100, X.fxChunk, wx + 0.05 * mir, y, wz + 0.15, 0.3, 0.25, { rot: Math.min(tau * 5, 2.4) });
      dust(out, f, EV.drop + 10, wx + 0.05 * mir, PLINTH + 0.25, wz + 0.2, 1.4, 14);
    }
  });
};
const onTop = (top: number, h: number) => top + 0.31 * h;

const stageBody = (id: number, f: number, t: number, cam: CamInfo, out: Stage) => {
  const s = SHOTS[id - 1], crowd = s.crowd, f0 = s.a, t0 = s.a / FPS;
  const st = (who: Who, v: V3, expr: Expr, fo: FrontOpts = {}, sc = 1, bk = 1) => stand(out, cam, t, who, v[0], v[1], v[2], expr, fo, sc, bk);
  const mi = (v: number) => W(200 + v, miner(v), `mi${v}`);
  const pr = (v: number) => W(250 + v, prep(v), `pr${v}`);
  const ov = (v: number) => W(300 + v, overall(v), `ov${v}`);
  const w4 = (v: number) => W(340 + v, worker40(v), `w4${v}`);
  const vi = (v: number) => W(380 + v, visitor(v), `vi${v}`);
  const sw = (a: number, ph = 0) => q(a * Math.sin(t * 9 + ph), 30);
  if (s.place === "hall" && s.era >= 1902) mounts(out, f, t, crowd, cam);
  switch (crowd) {
    case "dig": {
      [[-0.5, 1], [2.0, 2]].forEach(([x, v], k) => st(mi(v), M(x, 0, -4.0), "neutral", { prop: strike(t, k), mode: "stand" }));
      fxp(out, "log|clay|a", 700, 300, (p) => X.fxBoneLog(p, { clay: true, gold: 0.3 }), ...M(0.9, 1.0, -4.85), 1.2, 0.51);
      fxp(out, "soil", 500, 300, X.fxSoil, ...M(0.9, 0.3, -4.2), 1.6, 0.96);
      fxp(out, "lamp", 100, 170, X.fxLamp, ...M(-1.0, 1.9, -4.5), 0.22, 0.37);
      fxp(out, "lamp", 100, 170, X.fxLamp, ...M(2.3, 1.5, -4.5), 0.22, 0.37);
      break;
    }
    case "glitter": {
      fxp(out, "log|clay|g", 700, 300, (p) => X.fxBoneLog(p, { clay: true, gold: 1 }), ...M(0.9, 1.0, -4.85), 1.2, 0.51);
      const am: Expr = f >= EV.glitter - 2 ? "shock" : "neutral";
      st(mi(3), M(0.9 - 0.62, 0, -4.55), am, { look: 1 });
      st(mi(4), M(0.9 + 0.62, 0, -4.55), am, { look: -1 });
      const [bx, , bz] = M(0.9, 0, -4.8);
      ([[-0.45, 0.1], [-0.2, -0.05], [0.1, 0.15], [0.35, 0.0], [0.5, 0.12], [-0.1, 0.2], [0.25, -0.12]] as const).forEach(([dx, dy], k) =>
        sparkle(out, f, t, k, EV.glitter, bx + dx, 1.0 + dy, bz + 0.1, 0.3));
      if (f >= EV.glitter && f < EV.glitter + 10) { const u = q((f - EV.glitter) / 10, 20); fxp(out, `hdr2|gb${u}`, 500, 500, (p) => fxBurst(p, u, "#ffe27a"), bx, 1.0, bz + 0.05, 1.5, 1.5); }
      break;
    }
    case "hallWide": {
      ([[-6.8, 4.6], [-5.9, 5.4], [-1, 4.8], [0.3, 5.6]] as const).forEach(([x, z], i) => st(vi(i), H(x, 0, z), "smile", { look: 0 }));
      break;
    }
    case "pithead": {
      const [x0, , z0] = Y(8, 0, 4);
      walk(out, cam, t, W(210, miner(5), "mi5"), x0, z0, -1, 0, 4.2, t0, "shock");
      st(mi(6), Y(-4, 0, 3), "neutral", { look: 1 });
      fxp(out, "lamp", 100, 170, X.fxLamp, ...Y(-3.5, 0.17, 3.2), 0.2, 0.34);
      break;
    }
    case "bones": {
      st(mi(7), M(0.1, 0, -3.7), "smile_closed", { mode: "sit", wave: sw(0.6) });
      st(mi(8), M(1.7, 0, -3.8), "neutral", { mode: "sit", wave: sw(0.6, 2) });
      st(mi(9), M(-1.8, 0, -3.0), "neutral", { look: 1 });
      fxp(out, "log|clay|b", 700, 300, (p) => X.fxBoneLog(p, { clay: true, gold: 0.15 }), ...M(0.2, 0.75, -4.85), 1.3, 0.56);
      fxp(out, "log|clay|c", 700, 300, (p) => X.fxBoneLog(p, { clay: true, gold: 0.15 }), ...M(1.95, 1.3, -4.85), 1.0, 0.43);
      fxp(out, "lamp", 100, 170, X.fxLamp, ...M(0.95, 0.17, -3.4), 0.2, 0.34);
      break;
    }
    case "pyrite": {
      const ok = f < EV.pyriteDud - 2;
      fxp(out, "pyr", 500, 420, X.fxPyriteChunk, ...M(0.8, 1.15, -4.5), 0.5, 0.42);
      st(mi(10), M(1.2, 0, -4.8), ok ? "grin" : "neutral", { look: 1 });
      if (ok) ([[-0.18, 0.1], [0.12, 0.18], [0.2, -0.05], [-0.05, -0.12]] as const).forEach(([dx, dy], k) =>
        sparkle(out, f, t, k, f0 + 6, M(0.8, 0, 0)[0] + dx, 1.15 + dy, M(0, 0, -4.4)[2], 0.16));
      break;
    }
    case "telegraph": {
      st(W(220, arnaut, "ar"), Y(12, 0, -6.7), "stern", { wave: sw(0.35) });
      fxp(out, `key${Math.floor(f / 3) % 2}`, 200, 160, (p) => X.fxKey(p, Math.floor(f / 3) % 2), ...Y(11.75, 0.96, -5.75), 0.26, 0.21);
      const n = f - EV.tap, k = ((n % 9) + 9) % 9;
      if (n >= -72 && k < 4) { const u = q(k / 4, 8), big = n >= -4 && n < 5 ? 2 : 1; fxp(out, `clk${u}`, 260, 200, (p) => X.fxClick(p, u), ...Y(11.75, 1.12, -5.7), 0.5 * big, 0.38 * big); }
      break;
    }
    case "telegramRead": {
      const crumb = f >= EV.crumbs;
      st(W(222, scientist, "sc"), H(22.0, 0, -0.85), crumb && f >= EV.crumbs - 2 ? "shock" : "nervous", { look: 1 });
      fxp(out, "tg", 300, 380, X.fxTelegram, ...H(22.2, 1.2, -0.6), 0.3, 0.38, { rot: 0.08 + 0.015 * Math.sin(t * 17) });
      fxp(out, "log|bench", 700, 300, (p) => X.fxBoneLog(p, { gold: 0.5 }), ...H(23.1, onTop(0.9, 0.34), 0.0), 0.8, 0.34);
      if (crumb) {
        for (let k = 0; k < 7; k++) {
          const u = clamp01((f - EV.crumbs - k * 2) / 14);
          if (f - EV.crumbs - k * 2 < 0) continue;
          fxp(out, "chunk", 120, 100, X.fxChunk, H(22.85 + 0.09 * k, 0, 0)[0], 0.93 + 0.1 * (1 - u * u), H(0, 0, 0.12 - 0.03 * (k % 3))[2], 0.05, 0.04, { rot: k });
        }
        dust(out, f, EV.crumbs, ...H(23.1, 1.0, 0.1), 0.6, 14);
      }
      break;
    }
    case "plaster": {
      st(mi(11), M(-0.2, 0, -2.3), "neutral", { mode: "sit", wave: sw(0.6) });
      st(mi(12), M(1.8, 0, -2.1), "smile_closed", { mode: "sit", wave: sw(0.6, 1.5) });
      fxp(out, "plb", 400, 300, X.fxPlasterBlock, ...M(0.8, 0.34, -2.0), 0.9, 0.68);
      fxp(out, "plb", 400, 300, X.fxPlasterBlock, ...M(2.8, 0.34, -2.7), 0.9, 0.68);
      fxp(out, "plb", 400, 300, X.fxPlasterBlock, ...M(2.6, 0.9, -2.7), 0.9, 0.68, { rot: 0.04 });
      fxp(out, "plb", 400, 300, X.fxPlasterBlock, ...M(3.5, 0.34, -2.6), 0.9, 0.68);
      fxp(out, "lamp", 100, 170, X.fxLamp, ...M(0.9, 0.17, -1.6), 0.2, 0.34);
      break;
    }
    case "wagons": {
      const tt = t - t0, v = 2.8;
      [1.0, -4.8, -10.6].forEach((c0, i) => {
        const d = c0 + v * tt, [wx, , wz] = Y(d, 0, 7.0), dist = v * tt + i * 0.3;
        fxp(out, `wg${q(dist / 0.48 % 1, 12)}`, 640, 440, (p) => X.fxWagon(p, q((dist / 0.48) % 1, 12)), wx, 1.1, wz, 3.2, 2.2);
        const hp = q(((dist / 1.9) % 1 + i * 0.23) % 1, 16);
        fxp(out, `hs${hp}`, 520, 460, (p) => X.fxHorse(p, hp), wx + 2.75, 1.1, wz, 2.6, 2.3);
        st(W(230 + i, miner(i + 13), `mi${i + 13}`), [wx + 1.07, 1.5, wz + 0.1], "neutral", { mode: "sit" });
      });
      break;
    }
    case "workshop": {
      st(pr(0), H(22.3, 0, -0.75), "neutral", { wave: sw(0.5) });
      st(pr(1), H(24.0, 0, -0.75), "smile_closed", { wave: sw(0.5, 2) });
      fxp(out, "log|bench2", 700, 300, (p) => X.fxBoneLog(p, { gold: 0.6 }), ...H(23.1, onTop(0.9, 0.64), 0.0), 1.5, 0.64);
      break;
    }
    case "glue": {
      st(pr(2), H(24.45, 0, -0.85), "neutral", { wave: sw(0.4) });
      const dip = 0.5 - 0.5 * Math.cos((2 * Math.PI * (t - t0)) / 2.2), tip = 1.45 - 0.5 * dip;
      fxp(out, "tongs", 200, 480, X.fxTongs, ...H(24.85, tip + 0.23, -0.05), 0.26, 0.62, { rot: 0.2 });
      const boil = f >= EV.boil - 1;
      for (let k = 0; k < (boil ? 8 : 4); k++) {
        const u = ((t * 0.5 + k / (boil ? 8 : 4)) % 1), a = q(1 - u, 8);
        fxp(out, `stm${a}`, 300, 400, fade(a * 0.9, X.fxSteam), H(25 + 0.18 * Math.sin(k * 2.1 + t), 1.2 + 1.5 * u, 0.1)[0], 1.2 + 1.5 * u, H(0, 0, 0.1)[2] + 0.1, 0.5 + 0.5 * u, 0.67 + 0.67 * u, { soft: true });
      }
      for (let k = 0; k < (boil ? 9 : 2); k++) {
        const u = (t * 1.4 + k * 0.37) % 1;
        if (u < 0.9) fxp(out, "bub|glue", 80, 80, (p) => X.fxBubble(p), H(24.78 + 0.44 * ((k * 0.37) % 1), 0, 0)[0], 1.03 + 0.14 * u, H(0, 0, 0.1 * Math.sin(k))[2], 0.09 * (0.6 + u * 0.6), 0.09 * (0.6 + u * 0.6));
      }
      break;
    }
    case "visitors": {
      st(vi(1), H(-3.0, 0, 5.3), "smile", { look: 0, headTilt: -4 });
      st(vi(0), H(-2.1, 0, 5.0), "shock", { look: 0, headTilt: 4 });
      st(vi(3), H(-2.55, 0, 4.1), "grin", { look: 0 }, 0.8);
      break;
    }
    case "frames": {
      ([[-8, 5.2], [-3, 5.8], [2, 5.0], [6, 5.6]] as const).forEach(([x, z], i) => st(vi(i + 4), H(x, 0, z), "smile", {}));
      break;
    }
    case "crumble": {
      ([[1.0, 5.2], [5.5, 5.0]] as const).forEach(([x, z], i) => st(vi(i + 8), H(x, 0, z), f >= EV.drop - 2 ? "shock" : "neutral", {}));
      break;
    }
    case "scrape": {
      st(pr(3), H(22.7, 0, -0.5), "neutral", { wave: sw(0.5, 1) });
      fxp(out, "log|bench3", 700, 300, (p) => X.fxBoneLog(p, { gold: 0.2 }), ...H(23.3, onTop(0.9, 0.386), 0.05), 0.9, 0.386);
      fxp(out, "knife", 200, 80, X.fxKnife, ...H(23.1 + 0.28 * Math.sin(t * 13), 1.07, 0.1), 0.3, 0.12, { rot: -0.2 });
      for (let k = 0; k < 7; k++) {
        const u = (t * 1.1 + k / 7) % 1;
        fxp(out, "chunk|gold", 120, 100, (p) => X.fxChunk(p, "#f2c230"), H(23.0 + 0.55 * ((k * 0.37) % 1), 0, 0)[0], 1.0 - 0.1 * u * u, H(0, 0, 0.12)[2], 0.05, 0.04, { rot: k + t * 3 });
      }
      break;
    }
    case "inside": case "crystals": {
      const rev = crowd === "inside" ? smooth((f - EV.inside + 3) / 12) : 1;
      const grow = crowd === "crystals" ? smooth((f - EV.grow[0]) / (EV.grow[1] - EV.grow[0])) : 0;
      const crack = crowd === "crystals" ? smooth((f - EV.apart) / 10) : 0;
      const rq = q(rev, 12), gq = q(grow, 16), cq = q(crack, 12);
      const sh = crowd === "crystals" && f >= EV.apart ? 0.006 * Math.sin((f - EV.apart) * 2.3) * Math.exp(-(f - EV.apart) / 8) : 0;
      fxp(out, `cb|${rq}|${gq}|${cq}`, 900, 560, (p) => X.fxCutBone(p, { reveal: rq, grow: gq, crack: cq }), ...H(25.5, 1.0 + 0.325 * 0.5, 0.6), 0.8, 0.5, { rot: sh });
      st(pr(4), H(25.15, 0, 0.15), "neutral", {});
      if (crowd === "inside") ([[-0.18, 0.08], [0.05, 0.14], [0.2, 0.0], [-0.05, -0.04]] as const).forEach(([dx, dy], k) =>
        sparkle(out, f, t, k, EV.inside, H(25.5 + dx, 0, 0)[0], 1.16 + dy, H(0, 0, 0.7)[2], 0.14));
      break;
    }
    case "freezer": case "split": {
      const lerp = (a: number, b: number, u: number) => a + (b - a) * smooth(u);
      let bx = 21, by = 1.0;
      if (f < EV.bottleIn - 23) { bx = 20.62; by = 1.2; }
      else if (f < EV.bottleIn - 11) { bx = lerp(20.62, 21, (f - (EV.bottleIn - 23)) / 12); by = lerp(1.2, 1.45, (f - (EV.bottleIn - 23)) / 12); }
      else if (f < EV.bottleIn) by = lerp(1.45, 1.0, (f - (EV.bottleIn - 11)) / 11);
      const fr = q(smooth((f - 1130) / 33), 12), ic = q(smooth((f - EV.ice) / 10), 10), cr = f >= EV.bottleCrack ? q(smooth((f - EV.bottleCrack) / 5), 5) : 0;
      fxp(out, `bt|${fr}|${ic}|${cr}`, 200, 420, (p) => X.fxBottle(p, fr, ic, cr), ...H(bx, by, -4.0), 0.26, 0.55);
      st(pr(5), H(20.25, 0, -3.1), f >= EV.bottleIn ? "smile_closed" : "neutral", { wave: f < EV.bottleIn ? sw(0.3) : undefined });
      fxp(out, "mist", 400, 240, X.fxMist, ...H(21, 1.05, -3.9), 1.1, 0.66, { soft: true });
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.45 + k / 3) % 1, a = q(1 - u, 8);
        fxp(out, `stc${a}`, 300, 400, fade(a * 0.7, X.fxSteam), H(21 + 0.2 * Math.sin(k * 2 + t), 0, 0)[0], 1.0 + 0.6 * u, H(0, 0, -3.85)[2], 0.4 + 0.3 * u, 0.53 + 0.4 * u, { soft: true });
      }
      if (f >= EV.bottleCrack && f < EV.bottleCrack + 14) for (let k = 0; k < 6; k++) { // glass shards pop off the cracked bottle
        const u = (f - EV.bottleCrack) / 14, a = k * 1.05 + 0.4, d = 0.12 + 0.2 * u;
        fxp(out, "sliver", 120, 100, X.fxSliver, H(21 + d * Math.cos(a), 0, 0)[0], 1.0 + d * Math.sin(a) * 1.3 - 0.4 * u * u, H(0, 0, -3.8)[2], 0.05, 0.04, { rot: k + u * 6 });
      }
      break;
    }
    case "damp": {
      for (let x = -15; x <= 24; x += 2.5) fxp(out, "stk", 80, 300, X.fxStreak, ...H(x, 4.4 + ((x * 7) % 3 + 3) % 1.2, -8.8), 0.16, 0.6, { soft: true });
            for (let k = 0; k < 6; k++) {
        const u = (t * 0.7 + k / 6) % 1;
        fxp(out, "drp", 100, 140, X.fxDrop, ...H(-8 + 3.3 * k, 7 - 6 * u * u, 1.0 + 0.5 * (k % 2)), 0.1, 0.14);
      }
      break;
    }
    case "swings": {
      fxp(out, `th${q(0.5 + 0.45 * Math.sin(t * 2.4), 16)}`, 160, 420, (p) => X.fxThermometer(p, q(0.5 + 0.45 * Math.sin(t * 2.4), 16)), ...H(4.9, 3.6, -1.6), 0.42, 1.1);
      fxp(out, "dpl", 200, 280, X.fxDroplet, ...H(1.2, 3.4 + 0.18 * Math.sin(t * 2.4 + Math.PI), -1.6), 0.6, 0.84);
      break;
    }
    case "dismantle": {
      const lo = smooth((f - f0) / 37), sy = 3.88 - 3.0 * lo, [sx, , sz] = H(-7.56, 0, -1.9), px = H(-7.55, 0, 0)[0];
      fxp(out, "skl", 340, 220, X.fxSkull, sx, sy, sz, 2.1, 1.37);
      const rope = (ax: number, ay: number, bx: number, by: number, w = 0.06) => {
        const L = Math.hypot(bx - ax, by - ay);
        fxp(out, "rope", 40, 400, X.fxRope, (ax + bx) / 2, (ay + by) / 2, sz - 0.05, w, L, { rot: -Math.atan2(bx - ax, by - ay) });
      };
      rope(sx, sy + 0.51, px, 5.8);
      const [w1] = H(-8.4, 0, 0), [w2] = H(-6.4, 0, 0);
      rope(w1, 1.25, px, 5.8, 0.05); rope(w2, 1.25, px, 5.8, 0.05);
      st(ov(0), H(-8.4, 0, -1.3), "neutral", { wave: sw(0.15) });
      st(ov(1), H(-6.4, 0, -1.3), "neutral", { wave: sw(0.15, 1) });
      fxp(out, "heap", 600, 240, X.fxBoneHeap, ...H(-7.4, 0.31, -0.5), 1.4, 0.56);
      break;
    }
    case "soak": {
      fxp(out, "log|tank1", 700, 300, (p) => X.fxBoneLog(p, { gold: 0.1 }), ...H(25.3, 0.78, -4.45), 0.9, 0.39);
      fxp(out, "log|tank2", 700, 300, (p) => X.fxBoneLog(p, { gold: 0.1 }), ...H(26.4, 0.8, -4.45), 0.7, 0.3, { rot: 0.08 });
      st(ov(2), H(25.4, 0, -3.5), "neutral", { wave: sw(0.5) });
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.8 + k / 3) % 1;
        if (u < 0.85) fxp(out, "bub|tank", 80, 80, (p) => X.fxBubble(p, "#e9f6ff"), H(25.2 + 0.6 * k, 0, 0)[0], 0.86 + 0.1 * u, H(0, 0, -4.4)[2], 0.07, 0.07);
      }
      break;
    }
    case "glass": {
      const done = f >= EV.glass[1];
      st(ov(3), H(-2.7, 0, 3.6), done ? "smile_closed" : "neutral", { wave: done ? undefined : sw(0.2) });
      st(ov(4), H(-0.3, 0, 3.6), done ? "smile_closed" : "neutral", { wave: done ? undefined : sw(0.2, 1) });
      break;
    }
    case "crates": {
      const ux = -0.962, uz = 0.275, t1 = f0 / FPS - 0.5;
      carry(out, cam, t, 0, worker40, "w4", H(-13.8, 0, 6.55)[0], H(0, 0, 6.55)[2], ux, uz, 1.0, t1);
      carry(out, cam, t, 2, worker40, "w4", H(-11.4, 0, 5.85)[0], H(0, 0, 5.85)[2], ux, uz, 1.0, t1);
      fxp(out, "crate", 400, 320, X.fxCrate, ...H(-15.4, 0.275, 6.0), 0.7, 0.56);
      fxp(out, "crate", 400, 320, X.fxCrate, ...H(-14.8, 0.275, 5.6), 0.7, 0.56);
      st(w4(4), H(-15.8, 0, 6.3), "neutral", { look: 1 });
      break;
    }
    case "cellar": {
      const fl = f >= EV.bomb - 2, k = fl ? Math.exp(-(f - EV.bomb + 2) / 18) : 0;
      const e = (v: Expr): Expr => (fl ? "shock" : v);
      st(w4(0), C(-1.6, 0, -1.7), e("neutral"), { tilt: q(8 * k, 4) });
      st(w4(1), C(0.3, 0, -1.0), e("stern"), { tilt: q(-8 * k, 4) });
      st(w4(2), C(-0.4, 0, -2.2), e("neutral"), { tilt: q(6 * k, 4), look: 1 });
      fxp(out, "crate", 400, 320, X.fxCrate, ...C(0.3, 0.62, -0.85), 0.6, 0.48);
      for (const [x, y, z] of [[-3.2, 0.3, -3.2], [-2.5, 0.3, -3.3], [-2.9, 0.88, -3.2], [-3.3, 0.3, -2.4]] as const) fxp(out, "crate", 400, 320, X.fxCrate, ...C(x, y, z), 0.7, 0.56);
      if (f >= EV.bomb) for (let j = 0; j < 10; j++) {
        const a = EV.bomb + (j % 4), u = q((f - a) / 22, 20);
        if (f - a >= 0 && f - a < 22) fxp(out, `puff${u}`, 300, 300, (p) => fxPuff(p, u), ...C(-3 + 0.55 * j, 2.5 - 1.3 * u, -3 + 0.35 * j), 0.9, 0.9, { soft: true });
      }
      break;
    }
    case "drip": {
      st(w4(5), C(-0.4, 0, -2.6), "neutral", { headTilt: f >= EV.drip - 6 ? -8 : 0 });
      const u = (f - (EV.drip - 12)) / 12;
      if (u >= 0 && u < 1) fxp(out, "drp", 100, 140, X.fxDrop, ...C(-0.2, 2.0 - 1.16 * u * u, -1.35), 0.16, 0.22);
      if (f >= EV.drip) {
        const w = 0.45 + 0.1 * smooth((f - EV.drip) / 20);
        fxp(out, "wet", 400, 250, X.fxPuddle, ...C(-0.2, 0.81, -1.4), w, w * 0.6, { flat: true, soft: true });
        if (f < EV.drip + 8) { const sp = q((f - EV.drip) / 8, 16); fxp(out, `spl${sp}`, 800, 800, (p) => fxSplash(p, sp), ...C(-0.2, 0.95, -1.3), 0.8, 0.8); }
      }
      break;
    }
    case "return": {
      const t1 = f0 / FPS - 0.2;
      // pair 1 climbs out of the stair portal (z 7.7); pair 2 is already out and heads for the mounts
      carry(out, cam, t, 0, worker40, "w4", H(-16.4, 0, 7.2)[0], H(0, 0, 7.2)[2], 0.3, -0.95, 0.9, t1);
      carry(out, cam, t, 2, worker40, "w4", H(-10.5, 0, 3.8)[0], H(0, 0, 3.8)[2], 0.88, -0.47, 0.9, t1);
      break;
    }
  }
};

/** everything with a face (and the story's effect cards) in shot `id` at frame f. tw is unused here (kept so world.ts stays unchanged) */
export const stage = (id: number, f: number, cam: CamInfo, _tw?: unknown): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light === "golden" ? "golden" : "day";
  SUN.copy(cam.sun).normalize();
  stageBody(id, f, f / FPS, cam, out);
  return out;
};
export { FPS };
