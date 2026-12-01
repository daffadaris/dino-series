// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxSplash, fxStars, fxPuff, fxShadow, fxContact, INK, SKINS, Outfit, Expr, FrontOpts, SideOpts, Prop,
} from "../kit/toon";
import { FPS, V3, SHOTS, EV, PLACE, P, DK, smooth, clamp01, alloAt, stegoAt, glide, tipAt } from "./story";
import { STEGO, ALLO, poseKey, DinoPose, DinoSpec } from "../kit/dinos";
import { groundY, WATER_Y } from "../kit/jurassic";
import { LIGHTS } from "./lights";
import * as X from "./fx2d";
import { NOINK } from "../kit/ink";
import { cardShade, blobMaterial, CARD_K } from "../kit/cardshade";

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
  scale?: number; sx?: number; geo2?: THREE.BufferGeometry; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun; fov = vertical field of view in degrees */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; up: THREE.Vector3; sun: THREE.Vector3; fov: number };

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
  fxp(out, `b${u}`, 500, 500, (p) => fxBurst(p, 0.5 + 0.5 * u), x, y, z, sc, sc); // t >= 0.5: ink star, no white disc
};
/** glitter star: flashes at f0 then twinkles (hdr = bloom) */
const sparkle = (out: Stage, f: number, t: number, k: number, f0: number, x: number, y: number, z: number, sz: number, twinkle = true) => {
  const u = (f - f0 - k * 1.5) / 9;
  let s = 0;
  if (u >= 0 && u < 1) s = sz * Math.sin(Math.PI * u) * 1.4;
  else if (u >= 1 && twinkle) s = sz * 0.35 * Math.max(0, Math.sin(t * 14 + k * 2.3));
  if (s > 0.01) fxp(out, "hdr3|spark", 160, 160, X.fxSparkle, x, y, z, s, s, { rot: k * 0.6 + t * 2 });
};

// ---------------- dinosaur cards ----------------
const geos = new Map<string, THREE.BufferGeometry>();
/** card plane sized so one design unit = lengthM / lengthU metres, feet (footY) on y = 0, centred on x */
const geoOf = (s: DinoSpec) => {
  let g = geos.get(s.key);
  if (!g) {
    const mpu = s.lengthM / s.lengthU;
    g = new THREE.PlaneGeometry(s.w * mpu, s.h * mpu); g.translate(0, (s.footY - s.h / 2) * mpu, 0);
    geos.set(s.key, g);
  }
  return g;
};
const POSE0: DinoPose = { walk: 0, limp: 0, head: 0, jaw: 0, tail: 0, crouch: 0, lean: 0, fern: 0, wound: 0, look: 0, expr: "neutral", blink: 0 };
const lid = (t: number, i: number) => lidAt(t, i);
const dino = (out: Stage, cam: CamInfo, s: DinoSpec, x: number, z: number, dir: number, squash: number, po: DinoPose, blobSc: number) => {
  const wet = groundY(x, z) < WATER_Y;
  const y = wet ? WATER_Y - 0.02 : groundY(x, z);
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.5, z)), k = d < 6 ? 1 : d < 14 ? 0.6 : 0.4;
  const pose: DinoPose = JSON.parse(JSON.stringify(po));
  const cw = Math.ceil(s.w * k), ch = Math.ceil(s.h * k);
  out.places.push({
    key: `${s.key}|${poseKey(pose)}|${pose.expr}`, x, y, z, mirror: dir < 0, sx: squash, geo2: geoOf(s), size: [cw, ch, k],
    draw: (p) => s.draw(p, pose),
  });
  blob(out, x, y, z, blobSc * (wet ? 0.6 : 1), 1);
};
const on = (f: number, a: number, b: number) => f >= a && f < b;
const lerpN = (a: number, b: number, u: number) => a + (b - a) * u;

// ---------------- poses by frame ----------------
const walking = (x0: number, z0: number, x1: number, z1: number) => { const v = Math.hypot(x1 - x0, z1 - z0) * FPS / 2; return v > 0.15 && v < 5; };
const alloPose = (f: number, t: number): DinoPose => {
  const a0 = alloAt(f - 1), a1 = alloAt(f + 1);
  const p: DinoPose = { ...POSE0, blink: lid(t, 1) };
  if (walking(a0.x, a0.z, a1.x, a1.z)) p.walk = (f * 0.034) % 1;
  p.expr = "sneaky";
  const wound = f >= EV.hit - 2 || on(f, 66, 97) ? 1 : 0;
  p.wound = wound;
  if (f < 66) p.expr = "sneaky";
  else if (on(f, 66, 97)) { p.look = 1; p.expr = "shock"; }
  else if (on(f, 97, 295)) p.expr = f < 173 ? "hungry" : "sneaky";
  else if (on(f, 295, EV.lunge1 - 3)) { p.expr = "hungry"; if (f >= 390) p.crouch = 0.7; }
  else if (on(f, EV.lunge1 - 3, EV.kick1)) { p.expr = "hungry"; p.head = glide((f - (EV.lunge1 - 3)) / 12); p.jaw = glide((f - (EV.lunge1 - 3)) / 12); }
  else if (on(f, EV.kick1, EV.lunge2 - 3)) { p.fern = 1; p.head = 0.6; p.jaw = 0.25; p.expr = f < 530 ? "shock" : "dazed"; }
  else if (on(f, EV.lunge2 - 3, EV.alloTurn - 3)) { p.expr = "hungry"; p.head = glide((f - EV.lunge2) / 20); p.jaw = 1 - 0.4 * glide((f - EV.lunge2 - 20) / 30); p.walk = (f * 0.05) % 1; }
  else if (on(f, EV.alloTurn - 3, EV.stegoSwing[0])) { p.tail = Math.sin(glide((f - EV.alloTurn) / 60) * Math.PI); p.expr = "sneaky"; p.walk = undefined; }
  else if (on(f, EV.stegoSwing[0], EV.hit - 2)) p.expr = f < 780 ? "sneaky" : "hungry";
  else if (on(f, EV.hit - 2, EV.hit + 85)) { p.expr = "shock"; p.jaw = 0.8; p.look = glide((f - EV.hit) / 12); }
  else if (on(f, EV.hit + 85, EV.limp)) { p.expr = "wince"; p.look = 1; }
  else if (on(f, EV.limp, EV.lookBack - 3)) { p.limp = 1; p.expr = "wince"; p.walk = (f * 0.022) % 1; }
  else if (on(f, EV.lookBack - 3, 1432)) { p.limp = 0.6; p.look = 1; p.expr = "wince"; p.walk = undefined; }
  else if (on(f, 1432, EV.finale)) { p.crouch = 0.7; p.expr = f < 1540 ? "neutral" : "wince"; }
  else { p.expr = "smug"; p.wound = 1; p.limp = 0.35; }
  return p;
};
const stegoPose = (f: number, t: number): DinoPose => {
  const p: DinoPose = { ...POSE0, blink: lid(t, 2), expr: "chew", fern: 1 };
  p.jaw = 0.5 + 0.5 * Math.sin(f * 0.45);
  if (on(f, EV.kick1 - 2, EV.stegoSwing[0] - 20)) { p.fern = 0; p.expr = f < 560 ? "shock" : "neutral"; p.jaw = 0; p.head = 0.4; p.walk = on(f, 505, 540) ? ((f * 0.03) % 1) : undefined; }
  if (on(f, EV.stegoSwing[0] - 20, EV.stegoSwing[1] + 40)) {
    p.fern = 0; p.expr = "sneaky"; p.jaw = 0; p.crouch = 0.3;
    p.tail = f < 765 ? -0.8 * glide((f - 710) / 55) : f < 848 ? lerpN(-0.8, 0.12, glide((f - 765) / 83)) : lerpN(0.12, 1, glide((f - 848) / 22)); // cocked back, hits at ~0, follows through
  }
  if (on(f, EV.stegoSwing[1] + 40, 1000)) { p.fern = 0; p.expr = "smug"; p.jaw = 0; p.tail = lerpN(1, 0, glide((f - 880) / 80)); }
  if (on(f, 1000, 1345)) { p.fern = 0; p.expr = "smug"; p.jaw = 0; }
  if (on(f, EV.matchCut, 1431)) { p.fern = 0; p.expr = "sneaky"; p.jaw = 0; p.tail = glide((f - 1350) / 50); }
  return p;
};

// ---------------- scene ----------------
const SPIKE_LOCAL = { x: -0.26, y: 3.5, z: 1.9 }; // spike tip of the swinging tail (plain coordinates) used for the match cut glow

const plainStage = (id: number, f: number, t: number, cam: CamInfo, out: Stage) => {
  const sg = stegoAt(f), al = alloAt(f);
  // the Allosaurus is hidden only in the desk place; flash-forward / wide shots keep both on the plain
  dino(out, cam, STEGO, sg.x, sg.z, sg.dir, sg.squash, stegoPose(f, t), 2.4);
  dino(out, cam, ALLO, al.x, al.z, al.dir, al.squash, alloPose(f, t), 2.8);
  // ripples where a foot is in the water
  if (groundY(al.x, al.z) < WATER_Y + 0.04) for (let k = 0; k < 3; k++) {
    const u = (((f * 0.045 + k / 3) % 1) + 1) % 1, qu = q(u, 12);
    fxp(out, `rip${qu}`, 256, 256, (p) => X.fxRipple(p, qu), al.x + (k - 1) * 1.1, WATER_Y + 0.012, al.z + 0.25, 1.6, 1.0, { flat: true, soft: true });
  }
  if (groundY(al.x, al.z) < WATER_Y + 0.04) for (const [k, dx] of [[0, -1.3], [0.5, 0.9]]) {
    const u = q((((f * 0.06 + k) % 1) + 1) % 1, 12);
    fxp(out, `spl${u}`, 400, 400, (p) => fxSplash(p, u), al.x + dx, WATER_Y + 0.4, al.z + 0.3, 1.0, 1.0);
  }
  // lunge 1: fern + dust where the jaws close; hit: burst + dust
  dust(out, f, EV.kick1, -1.6, 0.9, 2.2, 1.8, 18);
  burst(out, f, EV.hit, -1.5, 2.0, 1.9, 1.7, 10);
  dust(out, f, EV.hit + 2, -1.5, 1.2, 1.5, 1.6, 20);
  // flash-forward hole mark on the tail base (shot 1, f 66+): small ink star burst once
  if (on(f, 66, 74)) burst(out, f, 66, al.x + 2.1, 1.7, al.z + 0.4, 0.9, 8);
  // match cut: hot point at the spike tip
  if (id === 18) {
    const g = 0.6 + 0.4 * Math.sin((f - EV.matchCut) * 0.4);
    { const tp = tipAt(f); fxp(out, "hdr3|glow", 256, 256, X.fxPointGlow, tp[0], tp[1], tp[2] + 0.3, 0.35 * g, 0.35 * g, { soft: true }); }
  }
  // x-ray inset (shots 19-20): panel + vertebra, pinned in front of the lens
  if (id === 19 || id === 20) {
    const base = cam.pos.clone().addScaledVector(cam.fwd, 2.0).addScaledVector(cam.up, 0.4);
    const sz = 0.66, put = (key: string, cw: number, ch: number, draw: (p: Pen) => void, dz: number, w: number, dx = 0, dy = 0, soft = false) =>
      fxp(out, key, cw, ch, draw, base.x + cam.right.x * dx + cam.up.x * dy + cam.fwd.x * dz, base.y + cam.right.y * dx + cam.up.y * dy + cam.fwd.y * dz,
        base.z + cam.right.z * dx + cam.up.z * dy + cam.fwd.z * dz, w, w, { soft });
    put("inset", 400, 400, X.fxXrayInset, 0, sz);
    const nb = q(smooth((f - EV.newBone[0]) / (EV.newBone[1] - EV.newBone[0])), 20), inf = q(smooth((f - EV.infection) / 20), 10), fo = q(smooth((f - 1575) / 22), 10);
    put(`vert|${nb}|${inf}|${fo}`, 600, 600, (p) => X.fxVertebra(p, { hole: true, newBone: id === 19 ? nb : 1, infection: id === 19 ? inf : 1 - fo, fossil: fo }), -0.02, sz * 0.8);
    if (id === 20) {
      const u = glide((f - 1590) / (EV.fit - 1590)), hx = ((500 - 300) / 600) * sz * 0.8, hy = -((275 - 300) / 600) * sz * 0.8;
      const off = (1 - u) * 0.3;
      put("ghost", 300, 300, X.fxGhostSpike, -0.04, sz * 0.5, hx + off + 0.5 * sz * 0.5 * 0.267 - 0.0, hy - off - 0.5 * sz * 0.5 * 0.267 + 0.0, true);
      if (on(f, EV.fit - 1, EV.fit + 9)) put(`fitb${f}`, 500, 500, (p) => fxBurst(p, 0.5 + 0.5 * q((f - EV.fit + 1) / 10, 20)), -0.06, 0.3, hx, hy);
    }
  }
};

const deskStage = (id: number, f: number, t: number, cam: CamInfo, out: Stage) => {
  void t; void cam;
  const D = (x: number, y: number, z: number) => DK(x, y, z);
  const ease = (a: number, b: number) => smooth((f - a) / (b - a));
  if (id === 15) {
    const press = ease(1100, 1118) - ease(1136, 1156), tipY = lerpN(0.16, 0.035, press);
    fxp(out, "thumb", 300, 500, X.fxThumb, ...D(0, tipY + 0.1, 0.0), 0.15, 0.25);
    if (f >= 1112) fxp(out, "dent", 200, 120, X.fxCorkDent, ...D(0, 0.032, 0), 0.07 * Math.min(1, (f - 1112) / 6), 0.042 * Math.min(1, (f - 1112) / 6), { flat: true });
    return;
  }
  const pin = 0.043; // tack pin length (m)
  const sink = ease(EV.tack[0], EV.tack[1]); // tack pushed in 1190 -> 1205
  if (id === 16 || id === 17) {
    const tipY = id === 17 ? 0.032 : 0.03 - pin * (0.1 + 0.9 * sink), TX = id === 17 ? 0.06 : 0, tackTop = tipY + 0.078;
    fxp(out, "tack", 120, 160, X.fxTack, ...D(TX, tipY + 0.04, 0.02), 0.06, 0.08);
    if (id === 16) {
      const down = ease(1165, 1190), lift = ease(1212, 1225), bottom = lerpN(tackTop + 0.07, tackTop + 0.004, down) + lift * 0.1;
      fxp(out, "thumb", 300, 500, X.fxThumb, ...D(0, bottom + 0.125, 0), 0.15, 0.25);
      if (on(f, EV.tack[1], EV.tack[1] + 8)) burst(out, f, EV.tack[1], ...D(0.04, 0.06, 0.03), 0.08, 8);
    } else {
      fxp(out, "dent", 200, 120, X.fxCorkDent, ...D(-0.06, 0.032, 0.02), 0.05, 0.03, { flat: true });
      fxp(out, "thumb", 300, 500, X.fxThumb, ...D(-0.06, 0.24, 0), 0.1, 0.167);
      fxp(out, "arr|0", 400, 200, (p) => X.fxForceArrows(p, 0), ...D(-0.06, 0.0725, 0.01), 0.17, 0.085);
      fxp(out, "thumb", 300, 500, X.fxThumb, ...D(0.06, 0.24, 0), 0.1, 0.167);
      const sp = q(smooth((f - 1245) / 55), 20);
      fxp(out, `arr|${sp}`, 400, 200, (p) => X.fxForceArrows(p, sp), ...D(0.06, 0.0725, 0.01), 0.17, 0.085);
      if (f >= EV.glow - 3) { const g = 1 + 0.2 * Math.sin((f - EV.glow) * 0.5); fxp(out, "hdr3|glow", 256, 256, X.fxPointGlow, ...D(0.06, 0.032, 0.03), 0.06 * g, 0.06 * g, { soft: true }); }
    }
  }
};

/** everything with a face (and the story's effect cards) in shot `id` at frame f */
export const stage = (id: number, f: number, cam: CamInfo, _tw?: unknown): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light === "golden" ? "golden" : "day";
  SUN.copy(cam.sun).normalize();
  if (s.place === "plain") plainStage(id, f, f / FPS, cam, out); else deskStage(id, f, f / FPS, cam, out);
  return out;
};
void PLACE; void P; void hexOf; void blob;
export { FPS };
