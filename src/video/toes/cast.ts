// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxPuff, fxShadow, fxContact, SKINS, Outfit, FrontOpts, SideOpts,
} from "../kit/toon";
import { FPS, SHOTS, EV, KT, CARCASS, smooth, clamp01, alloAt, ceratoAt, alloVisible, ceratoVisible, glide } from "./story";
import { ALLO, CERATO, ALLO_DEAD, ALLO_DEAD_TOE, poseKey, DinoPose, DinoSpec } from "../kit/dinos";
import { groundY, WATER_Y_DRY } from "../kit/jurassic";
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
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; over?: THREE.MeshBasicMaterial; r: Req | null = null;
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
    if (this.r!.key.includes("|over|")) {
      // see-through card drawn over everything (the big passing shadow: the terrain rises toward the lens and would hide a flat card)
      this.over ??= new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
      this.over.map = t; this.mesh.material = this.over; this.mesh.renderOrder = 3;
    }
    else if (this.r!.key.includes("|blob|")) {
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
let LNAME: "day" | "night" | "golden" = "day";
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
const CONTACT: Record<"day" | "night" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], night: [0.18, 0.2, 0.3], golden: [0.24, 0.2, 0.33] };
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

const PJ: Outfit = { jacket: "#8fb0dc", pants: "#7a9ccc", boots: "#cbbba4", skin: SKINS[1], hat: "hair", hair: "#3a2a22", build: "adult", buttons: "#f4f1ea" };
const HUMAN: Who = { i: 11, o: PJ, okey: "pj" };
const lid = (t: number, i: number) => lidAt(t, i);

// ---------------- helpers ----------------
const fxp = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, o: Partial<FxPlace> = {}) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...o });
const on = (f: number, a: number, b: number) => f >= a && f < b;
const lerpN = (a: number, b: number, u: number) => a + (b - a) * u;
const chew = (f: number, a = 0.5, b = 0.5) => a + b * Math.sin(f * 0.45);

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
/** world position of the dead Allosaurus's toe (card, not mirrored), from ALLO_DEAD_TOE */
export const toeWorld = (): [number, number, number] => {
  const mpu = ALLO_DEAD.lengthM / ALLO_DEAD.lengthU;
  return [CARCASS[0] + (ALLO_DEAD_TOE[0] - ALLO_DEAD.w / 2) * mpu, groundY(CARCASS[0], CARCASS[2], true) + (ALLO_DEAD.footY - ALLO_DEAD_TOE[1]) * mpu, CARCASS[2]];
};
const POSE0: DinoPose = { walk: 0, limp: 0, head: 0, jaw: 0, tail: 0, crouch: 0, lean: 0, fern: 0, wound: 0, look: 0, expr: "neutral", blink: 0 };
/** long dino cards barely turn toward the lens (a full billboard swings the head end behind the carcass) */
const yawOf = (cam: CamInfo, x: number, z: number) => Math.max(-0.1, Math.min(0.1, Math.atan2(cam.pos.x - x, cam.pos.z - z)));
const tierK = (d: number) => (d < 6 ? 1 : d < 14 ? 0.6 : 0.4);
const dino = (out: Stage, cam: CamInfo, s: DinoSpec, x: number, z: number, dir: number, squash: number, po: DinoPose, blobSc: number) => {
  const wet = groundY(x, z, true) < WATER_Y_DRY;
  const y = wet ? WATER_Y_DRY - 0.02 : groundY(x, z, true);
  const k = tierK(cam.pos.distanceTo(tmp.set(x, y + 1.5, z)));
  const pose: DinoPose = JSON.parse(JSON.stringify(po));
  out.places.push({
    key: `${s.key}|${poseKey(pose)}|${pose.expr}`, x, y, z, yaw: yawOf(cam, x, z), mirror: dir < 0, sx: squash, geo2: geoOf(s), size: [Math.ceil(s.w * k), Math.ceil(s.h * k), k],
    draw: (p) => s.draw(p, pose),
  });
  blob(out, x, y, z, blobSc * (wet ? 0.6 : 1), 1);
};
/** the dead Allosaurus card: bare ribs, sand cover, tooth marks on the toe (all 0..1) */
const dead = (out: Stage, cam: CamInfo, bare: number, buried: number, toeMarks: number) => {
  const [x, , z] = CARCASS, y = groundY(x, z, true), k = tierK(cam.pos.distanceTo(tmp.set(x, y + 1, z)));
  const pose = { bare: q(bare, 20), buried: q(buried, 20), toeMarks: q(toeMarks, 20) } as unknown as DinoPose;
  out.places.push({
    key: `dead|${(pose as { bare: number }).bare}|${(pose as { buried: number }).buried}|${(pose as { toeMarks: number }).toeMarks}`, x, y, z, yaw: yawOf(cam, x, z), mirror: false, geo2: geoOf(ALLO_DEAD),
    size: [Math.ceil(ALLO_DEAD.w * k), Math.ceil(ALLO_DEAD.h * k), k], draw: (p) => ALLO_DEAD.draw(p, pose),
  });
};

// ---------------- poses by frame ----------------
const walking = (x0: number, z0: number, x1: number, z1: number) => { const v = Math.hypot(x1 - x0, z1 - z0) * FPS / 2; return v > 0.15 && v < 5; };
/** head-down feeding posture: with the Allosaurus at x = 6.5 (dir -1) the jaw lands on the dead toe (3.18, 0.4), measured with the ALLO card */
const down = (p: DinoPose, head = 0.8, lean = 1) => { p.head = head; p.lean = lean; p.crouch = 1; p.walk = undefined; };
const alloPose = (f: number, t: number): DinoPose => {
  const a0 = alloAt(f - 1), a1 = alloAt(f + 1);
  const p: DinoPose = { ...POSE0, blink: lid(t, 1), expr: "neutral" };
  if (walking(a0.x, a0.z, a1.x, a1.z)) p.walk = (f * 0.034) % 1;
  if (f < EV.hookLook) { p.expr = "chew"; down(p); p.jaw = chew(f); }
  else if (f < EV.flash) { p.expr = "sneaky"; down(p, 0.45, 0.5); p.crouch = 0.6; p.jaw = 0; }          // freezes, glances at camera
  else if (f < 266) p.expr = "neutral";
  else if (f < 343) p.expr = "hungry";
  else if (f < 408) { p.expr = "hungry"; p.head = 0.35 * glide((f - 343) / 40); }
  else if (f < EV.tug) {                                                                              // sniff the ribs, then the wince
    down(p, 0.7 + 0.05 * Math.sin(f * 0.3), 0.9); p.expr = f < EV.sniff - 2 ? "neutral" : "wince";
  }
  else if (f < EV.scrape - 2) {                                                                       // three tugs: head back, lean
    const ph = Math.sin(((f - EV.tug) / 16) * Math.PI), pull = ph > 0 ? ph : 0;
    p.expr = "hungry"; p.jaw = 0.55; down(p, 0.8 - 0.4 * pull, 1 - 0.6 * pull);
  }
  else if (f < 536) { p.expr = "wince"; p.jaw = 0.2; down(p, f < EV.scrape + 6 ? 0.5 : 0.7, f < EV.scrape + 6 ? 0.4 : 0.9); }
  else if (f < 825) { p.expr = "chew"; down(p); p.jaw = chew(f); }
  else if (f < 1167) { /* hidden: table */ }
  else if (f < 1230) { p.expr = "chew"; down(p, 0.8 + 0.08 * Math.sin(f * 0.2)); p.jaw = chew(f, 0.3, 0.3); }
  else if (f < 1289) { p.expr = "neutral"; p.walk = undefined; p.look = on(f, 1252, 1278) ? 1 : 0; p.head = 0.05; }
  else if (f < EV.shadow - 3) { p.expr = "neutral"; p.walk = undefined; p.head = 0.1; }
  else if (f < 1380) { p.expr = "shock"; p.jaw = 0.4; p.head = -0.4; p.walk = undefined; }
  else if (f < EV.ownFoot - 3) { p.expr = "neutral"; down(p); p.jaw = 0; }           // eyes on the dead foot
  else if (f < EV.ownFoot + 22) { p.expr = "wince"; down(p); p.jaw = 0; p.walk = undefined; }      // awkward look down: its own feet beside the dead one
  else if (f < EV.dry) { p.expr = "smug"; p.look = 1; p.walk = undefined; }
  else if (f < 1591) p.expr = "neutral";
  else if (f < 1675) p.expr = "neutral";
  else { p.expr = "chew"; down(p); p.jaw = chew(f); }                      // callback to the hook
  return p;
};
const ceratoPose = (f: number, t: number): DinoPose => {
  const c0 = ceratoAt(f - 1), c1 = ceratoAt(f + 1);
  const p: DinoPose = { ...POSE0, blink: lid(t, 2), expr: "neutral" };
  if (walking(c0.x, c0.z, c1.x, c1.z)) p.walk = (f * 0.036) % 1;
  if (f < EV.shadow - 3) p.expr = "hungry";
  else if (f < 1380) { p.expr = "shock"; p.head = -0.4; p.walk = undefined; }
  else if (f >= 1591 && f < 1640) { p.expr = "chew"; p.head = 0.75 + 0.15 * Math.sin(f * 0.25); p.jaw = chew(f, 0.3, 0.3); p.walk = undefined; }
  else if (f >= 1640) p.expr = "smug";
  return p;
};

// ---------------- scene ----------------
const plainStage = (id: number, f: number, t: number, cam: CamInfo, out: Stage) => {
  const al = alloAt(f), ce = ceratoAt(f);
  const bare = 1, marks = f < EV.flash || f >= EV.scrape ? 1 : 0;
  const bury = on(f, EV.burial[0], EV.burial[1]) ? 0.65 * smooth((f - EV.burial[0]) / (EV.burial[1] - EV.burial[0])) : f >= EV.burial[1] ? 0.15 : 0;
  dead(out, cam, bare, bury, f >= EV.scrape && f < EV.scrape + 20 ? smooth((f - EV.scrape) / 20) : marks);
  if (alloVisible(f)) dino(out, cam, ALLO, al.x, al.z, al.dir, al.squash, alloPose(f, t), 2.8);
  if (ceratoVisible(f)) dino(out, cam, CERATO, ce.x, ce.z, ce.dir, ce.squash, ceratoPose(f, t), 1.6);
  // scrape: bone chips + a small dust puff at the toe
  const [tx, ty, tz] = toeWorld();
  if (on(f, EV.scrape, EV.scrape + 12)) {
    const u = q((f - EV.scrape) / 12, 20);
    fxp(out, `chip${u}`, 400, 400, (p) => X.fxChips(p, u), tx - 0.2, ty + 0.35, tz + 0.5, 1.3, 1.3);
    fxp(out, `puff${u}`, 300, 300, (p) => fxPuff(p, u), tx - 0.1, ty + 0.15, tz + 0.6, 1.5, 1.5, { soft: true });
  }
  // the big shadow of an even bigger predator slides over both (f 1320-1390)
  if (id === 15 && on(f, 1322, 1394)) {
    const x = -0.4 + (f - 1345) * 0.3; // body centre sweeps over both theropods around f1345
    let gy = -9; for (let dx = -8; dx <= 8; dx += 2) for (const dz of [-1.3, 1.2, 3.7]) gy = Math.max(gy, groundY(x + dx, dz, true));
    fxp(out, "over|bigshadow", 512, 256, X.fxBigShadow, x, gy + 0.3, 1.2, 22, 14, { flat: true, soft: true });
  }
  // burial time-lapse: drifting sand over the carcass
  if (on(f, EV.burial[0], EV.burial[1])) {
    const u = (f - EV.burial[0]) / (EV.burial[1] - EV.burial[0]);
    for (let k = 0; k < 7; k++) {
      const ph = (u * 1.4 + k / 7) % 1, a = Math.sin(Math.PI * ph);
      if (a < 0.05) continue;
      fxp(out, `sand${k}`, 300, 300, (p) => X.fxSand(p, k), 5 - ph * 11, 0.45 + 0.25 * (k % 3), 1.8 + (k % 2) * 0.4, 3.2 * (0.6 + 0.4 * a), 3.2 * (0.6 + 0.4 * a), { soft: true });
    }
  }
};

const kitchenStage = (id: number, f: number, t: number, cam: CamInfo, out: Stage) => {
  void t;
  if (id !== 8) return;
  const [x, y, z] = KT(0.1, 0, 1.2);
  const eaten = smooth((f - EV.gnaw) / (EV.matchCut - EV.gnaw));
  const bite = Math.floor((f - EV.gnaw) / 6) % 2;
  const pl = person(cam, HUMAN, x, y, z, { side: false, mirror: false }, { mode: "stand", expr: bite ? "smile_closed" : "neutral", blink: lid(f / FPS, 11), facing: 0, headTilt: 0.04 + 0.03 * bite, tilt: 0 }, {}, 0.82);
  out.places.push(pl);
  blob(out, x, y, z, 0.9, 1);
  // the wing held at the mouth by a hand (card rotated 0.5 rad: meat end at the mouth, sleeve down to the shoulder); bobs each bite
  const m = q(1 - 0.92 * eaten, 12), nudge = 0.025 * bite;
  fxp(out, `wing${m}`, 200, 440, (p) => X.fxWing(p, m), x + 0.058 - nudge * 0.5, 0.995 + nudge, z + 0.2, 0.2, 0.44, { rot: 0.5 });
};

/** everything with a face (and the story's effect cards) in shot `id` at frame f */
export const stage = (id: number, f: number, cam: CamInfo, _tw?: unknown): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  SUN.copy(cam.sun).normalize();
  if (s.place === "plain") plainStage(id, f, f / FPS, cam, out);
  else if (s.place === "kitchen") kitchenStage(id, f, f / FPS, cam, out);
  return out;
};
void hexOf; void WATER_Y_DRY;
export { FPS };
