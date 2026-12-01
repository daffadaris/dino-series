// Reusable cartoon dinosaurs (side view, facing RIGHT) drawn with the Pen API. Colours are reconstruction, not fact.
import { Pen, INK } from "./toon";

export type DinoExpr = "neutral" | "hungry" | "sneaky" | "shock" | "wince" | "smug" | "chew" | "dazed";
export type DinoPose = {
  walk?: number; limp?: number; head?: number; jaw?: number; tail?: number; crouch?: number; lean?: number;
  fern?: number; wound?: number; look?: number; expr?: DinoExpr; blink?: number;
  /** ALLO_DEAD only: ribs bare 0..1, sand drift over body 0..1, tooth scratches on toe bones 0..1 */
  bare?: number; buried?: number; toeMarks?: number;
};
/** lengthU = nose-to-tail length in design units at rest (scale = lengthM / lengthU metres per unit) */
export type DinoSpec = { key: string; w: number; h: number; footY: number; lengthM: number; lengthU: number; draw: (p: Pen, pose: DinoPose) => void };

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const circ = (cx: number, cy: number, r: number, n = 18): P2[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i * 2 * Math.PI) / n), cy + r * Math.sin((i * 2 * Math.PI) / n)] as P2);
const ellp = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 36): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n, x = rx * Math.cos(a), y = ry * Math.sin(a);
    return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)] as P2;
  });
const smooth = (pts: P2[], it = 2): P2[] => {
  let q = pts;
  for (let k = 0; k < it; k++) {
    const r: P2[] = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); });
    q = r;
  }
  return q;
};
const rotAbout = (pt: P2, h: P2, a: number): P2 => {
  const c = Math.cos(a), s = Math.sin(a), x = pt[0] - h[0], y = pt[1] - h[1];
  return [h[0] + x * c - y * s, h[1] + x * s + y * c];
};
const bez = (a: P2, b: P2, c: P2, d: P2, t: number): P2 => {
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
};
const mix = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

type SF = (pts: P2[], col: string) => void;
/** two-pass draw: all shapes' ink first, then all fills, so overlapping parts fuse into one outline */
const merged = (p: Pen, fn: (S: SF, fill: boolean) => void, ol = 16) => {
  fn((pts) => p.poly(pts, INK, ol), false);
  fn((pts, col) => p.poly(pts, col, 0), true);
};
const tube = (p: Pen, S: SF, fill: boolean, a: P2, b: P2, r0: number, r1: number, col: string, shade?: string) => {
  S(circ(a[0], a[1], r0), col); S(circ(b[0], b[1], r1), col);
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  S([[a[0] + nx * r0, a[1] + ny * r0], [b[0] + nx * r1, b[1] + ny * r1], [b[0] - nx * r1, b[1] - ny * r1], [a[0] - nx * r0, a[1] - ny * r0]], col);
  if (fill && shade) { const m = Math.min(r0, r1); p.stroke([[a[0], a[1] + m * 0.5], [b[0], b[1] + m * 0.5]], m * 0.8, shade); }
};
const ik = (h: P2, t: P2, l1: number, l2: number, dir: number): [P2, P2] => {
  const dx = t[0] - h[0], dy = t[1] - h[1], d = Math.hypot(dx, dy) || 1, dd = clamp(d, Math.abs(l1 - l2) + 8, l1 + l2 - 2);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
  return [[h[0] + l1 * Math.cos(a - dir * b), h[1] + l1 * Math.sin(a - dir * b)], [h[0] + dd * Math.cos(a), h[1] + dd * Math.sin(a)]];
};
/** foot position over the gait: stance 60% (foot slides back on the ground), swing 40% (lifted) */
const stepFoot = (ph: number, cx: number, stride: number, lift: number, fy: number): P2 => {
  ph = ((ph % 1) + 1) % 1;
  if (ph < 0.6) return [cx + stride * (0.5 - ph / 0.6), fy];
  const u = (ph - 0.6) / 0.4;
  return [cx + stride * (-0.5 + u), fy - lift * Math.sin(Math.PI * u)];
};
/** chain of segments in a local frame: segment i starts at its joint and runs toward -x (tails) */
const chain = (p: Pen, root: P2, rot0: number, angs: number[], lens: number[], cb: (i: number) => void) => {
  const g = p.g;
  g.save(); g.translate(root[0], root[1]); g.rotate(rot0);
  angs.forEach((a, i) => { g.rotate(a); cb(i); g.translate(-lens[i], 0); });
  g.restore();
};
const withT = (p: Pen, x: number, y: number, a: number, fn: () => void) => { const g = p.g; g.save(); g.translate(x, y); g.rotate(a); fn(); g.restore(); };

const plate = (p: Pen, x: number, y: number, tilt: number, h: number, w: number, col: string, edge: string) =>
  withT(p, x, y, tilt, () => {
    const pts = (k: number, dy = 0): P2[] => smooth([[-w * 0.36 * k, 0 + dy], [-w * 0.5 * k, -h * 0.5 * k + dy], [0, -h * k + dy], [w * 0.5 * k, -h * 0.5 * k + dy], [w * 0.36 * k, 0 + dy]], 1);
    p.poly(pts(1), edge, 9);
    p.poly(pts(0.66, -h * 0.1), col, 0);
  });
const spike = (p: Pen, x: number, y: number, tilt: number, len: number, w: number, col: string) =>
  withT(p, x, y, tilt, () => p.poly([[-w / 2, 6], [-w * 0.28, -len * 0.55], [0, -len], [w * 0.28, -len * 0.55], [w / 2, 6]], col, 9));

// ---------------- face ----------------
type EC = { lid: number; ps: number; fy: number; by: number; dx: number; er: number; spiral?: boolean };
const EX: Record<DinoExpr, EC> = {
  neutral: { lid: 0, ps: 1, fy: -6, by: -8, dx: 0.2, er: 1 },
  hungry: { lid: 0.12, ps: 1.2, fy: 4, by: -10, dx: 0.4, er: 1 },
  sneaky: { lid: 0.45, ps: 0.9, fy: 4, by: -4, dx: 0.45, er: 1 },
  shock: { lid: 0, ps: 0.45, fy: -26, by: -26, dx: 0, er: 1.18 },
  wince: { lid: 0, ps: 1, fy: -12, by: 0, dx: 0, er: 1 },
  smug: { lid: 0.5, ps: 1, fy: -4, by: -16, dx: -0.1, er: 1 },
  chew: { lid: 0.35, ps: 1, fy: -10, by: -10, dx: 0.1, er: 1 },
  dazed: { lid: 0.1, ps: 0.8, fy: -10, by: -2, dx: 0, er: 1, spiral: true },
};
const EYE_W = "#fffaf0", PUPIL = "#2a1a2e";
const eye = (p: Pen, x: number, y: number, r: number, expr: DinoExpr, blink: number, lidCol: string) => {
  const c = EX[expr], g = p.g, er = r * c.er, k = r / 20, by = y - r * 1.3;
  p.stroke([[x - r * 1.05, by + c.by * k], [x, by + ((c.by + c.fy) / 2) * k], [x + r * 1.0, by + c.fy * k]], r * 0.45);
  if (expr === "wince" || blink > 0.6) {
    const w = expr === "wince";
    p.arc(x, y + (w ? r * 0.3 : -r * 0.2), er * 0.95, er * (w ? 0.6 : 0.5), w ? 200 : 20, w ? 340 : 160, 8);
    return;
  }
  const ry = er * 1.1;
  p.ell(x, y, er, ry, EYE_W, 6);
  const px = x + c.dx * r * 0.3, py = y + r * 0.05, pr = r * 0.5 * c.ps;
  if (c.spiral) {
    const pts: P2[] = [];
    for (let i = 0; i <= 30; i++) { const a = i * 0.45, rr = (r * 0.55 * i) / 30; pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); }
    p.stroke(pts, 4.5, PUPIL);
  } else {
    p.dot(px, py, pr, PUPIL); p.dot(px - r * 0.17, py - r * 0.2, Math.max(2.5, r * 0.17), "#ffffff");
  }
  const lid = Math.max(c.lid, blink);
  if (lid > 0.02) {
    const ly = y - ry + 2 * ry * lid;
    p.clip(ellp(x, y, er, ry), () => { g.fillStyle = lidCol; g.fillRect(x - 2 * r, y - 2 * r, 4 * r, ly - (y - 2 * r)); });
    p.stroke([[x - er, ly], [x + er, ly]], 5);
  }
  p.ell(x, y, er, ry, null, 6);
};
const smirk = (p: Pen, x: number, y: number, expr: DinoExpr) => {
  const s = expr === "smug" || expr === "sneaky" || expr === "hungry" ? 1 : expr === "wince" || expr === "shock" ? -1 : 0;
  if (s) p.stroke([[x, y + 3], [x + 9, y - 3 * s], [x + 16, y - 11 * s]], 4.5);
};
const frond = (p: Pen, x: number, y: number, ang: number, len: number) => {
  const pts: P2[] = [], tan: number[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, a = ang + t * 0.5; tan.push(a); pts.push([x + len * t * Math.cos(ang + t * 0.25), y + len * t * Math.sin(ang + t * 0.25)]); }
  const o = p.ol; p.ol = 4;
  p.line(pts, "#3f9b4a", 5);
  for (let i = 2; i <= 8; i++) for (const s of [-1, 1]) p.ell(pts[i][0] + s * 3 * Math.cos(tan[i] + Math.PI / 2), pts[i][1] + s * 3 * Math.sin(tan[i] + Math.PI / 2), 13 * (1.05 - i / 12), 5, "#52b45a", 3, 0, 360, ((tan[i] + s * 1.0) * 180) / Math.PI);
  p.ol = o;
};
const ferns = (p: Pen, x: number, y: number, amt: number, size: number) => {
  const n = Math.min(4, Math.ceil(amt * 4)), angs = [rad(55), rad(125), rad(20), rad(150)];
  for (let i = 0; i < n; i++) frond(p, x - (i % 2) * 10, y, angs[i], size * (0.6 + 0.4 * amt));
};

// ---------------- legs ----------------
type LegO = { hip: P2; cx: number; fy: number; ph: number | null; stride: number; lift: number; l1: number; l2: number; r: [number, number, number]; dir: number; col: string; shade: string; kind: "hoof" | "claw"; ankleUp: number };
const leg = (p: Pen, o: LegO) => {
  const [fx, fy] = o.ph === null ? [o.cx, o.fy] as P2 : stepFoot(o.ph, o.cx, o.stride, o.lift, o.fy);
  const claw = o.kind === "claw";
  const [knee, ank] = ik(o.hip, claw ? [fx - 28, fy - o.ankleUp] : [fx, fy - 14], o.l1, o.l2, o.dir);
  merged(p, (S, fill) => {
    tube(p, S, fill, o.hip, knee, o.r[0], o.r[1], o.col, o.shade);
    tube(p, S, fill, knee, ank, o.r[1], o.r[2], o.col, o.shade);
    if (claw) {
      tube(p, S, fill, ank, [fx, fy - 16], o.r[2], o.r[2] * 0.8, o.col);
      S(smooth(ellp(fx + 30, fy - 14, 52, 14), 0), o.col);
      if (fill) for (const dx of [0, 14]) p.poly([[fx + 66 + dx, fy - 26], [fx + 92 + dx, fy - 6], [fx + 62 + dx, fy - 8]], "#efe3c4", 6);
    } else {
      for (let i = 0; i < 3; i++) S(circ(fx + i * 22 - 4, fy - 14, 14), fill && i === 2 ? "#e9d9a6" : o.col);
    }
  });
};

const walkVars = (pose: DinoPose) => {
  const walking = pose.walk !== undefined, t = pose.walk ?? 0, limp = pose.limp ?? 0;
  return { walking, t, limp, bob: walking ? Math.sin(4 * Math.PI * t) * 4 + limp * 6 * Math.sin(2 * Math.PI * t) : 0 };
};
const sway = (walking: boolean, t: number, i: number) => (walking ? 0.04 * Math.sin(2 * Math.PI * t - i * 0.7) : 0);

// ---------------- Stegosaurus ----------------
const SC = { body: "#7ea35b", shade: "#5d8346", belly: "#d4dca3", far: "#668b4b", plate: "#ee6c3a", edge: "#a93a20", fplate: "#c75030", fedge: "#80291b", bone: "#f2e6c0", mouth: "#7a2b3a" };
const SBODY = ellp(640, 420, 265, 118), SHUMP = ellp(540, 360, 175, 100);
const sTop = (x: number) => {
  let y = 1e9;
  for (const [cx, cy, rx, ry] of [[640, 420, 265, 118], [540, 360, 175, 100]]) { const u = (x - cx) / rx; if (Math.abs(u) < 1) y = Math.min(y, cy - ry * Math.sqrt(1 - u * u)); }
  return y;
};

const stegoHead = (p: Pen, pose: DinoPose) => {
  const g = p.g, jaw = clamp(pose.jaw ?? 0, 0, 1), expr = pose.expr ?? "neutral", hg: P2 = [20, 18], ja = jaw * 0.5;
  const jt = rotAbout([138, 20], hg, ja);
  if (jaw > 0.04) p.poly([[hg[0], hg[1] - 2], [138, 16], jt, rotAbout([100, 30], hg, ja)], SC.mouth, 0);
  g.save(); g.translate(hg[0], hg[1]); g.rotate(ja); g.translate(-hg[0], -hg[1]);
  p.poly(smooth([[18, 14], [134, 14], [138, 22], [124, 36], [70, 44], [26, 38], [8, 28]]), SC.shade);
  g.restore();
  p.poly(smooth([[-10, 6], [-8, -24], [26, -42], [66, -40], [100, -26], [128, -10], [142, 4], [138, 16], [104, 16], [44, 18], [14, 20]]), SC.body);
  g.save(); g.globalAlpha = 0.5; p.ell(36, 12, 14, 8, "#ec8e7c", 0); g.restore();
  p.dot(126, -2, 3.5, INK);
  p.stroke([[142, 4], [138, 16]], 0.1);
  smirk(p, 12, 20, expr);
  eye(p, 68, -12, 20, expr, pose.blink ?? 0, SC.body);
  if ((pose.fern ?? 0) > 0) ferns(p, 112, 18, pose.fern!, 70);
};

const stego: DinoSpec = {
  key: "stego", w: 1200, h: 760, footY: 690, lengthM: 6.5, lengthU: 1015,
  draw(p, pose) {
    const g = p.g, { walking, t, limp, bob } = walkVars(pose), crouch = clamp(pose.crouch ?? 0, 0, 1), lean = pose.lean ?? 0, head = pose.head ?? 0, tl = pose.tail ?? 0;
    const FY = 690, dy = crouch * 70 + bob, HIP: P2 = [520, 470 + dy], SHO: P2 = [800, 470 + dy];
    const lg = (hip: P2, cx: number, ph: number, hind: boolean, far: boolean, lm = 1) => leg(p, {
      hip, cx, fy: FY, ph: walking ? ph : null, stride: (hind ? 150 : 110) * lm, lift: hind ? 40 : 32,
      l1: hind ? 150 : 120, l2: hind ? 140 : 115, r: hind ? [44, 36, 32] : [34, 29, 27], dir: hind ? 1 : -1,
      col: far ? SC.far : SC.body, shade: far ? "#4f7439" : SC.shade, kind: "hoof", ankleUp: 0,
    });
    lg([HIP[0] + 20, HIP[1]], 535, t + 0.5, true, true); lg([SHO[0] + 20, SHO[1]], 815, t, false, true);
    lg(HIP, 500, t, true, false, 1 - 0.55 * limp); lg(SHO, 785, t + 0.5, false, false);
    // body-frame group: crouch drop + lean about the hips
    g.save(); g.translate(0, dy); g.translate(520, 470); g.rotate(lean * 0.14); g.translate(-520, -470);
    // neck geometry first (plates ride on it)
    const th = 0.5 + head * 0.45, NB: P2 = [830, 420], L = 135;
    const mid: P2 = [NB[0] + 0.5 * L * Math.cos(th - 0.25), NB[1] + 0.5 * L * Math.sin(th - 0.25)], J: P2 = [NB[0] + L * Math.cos(th), NB[1] + L * Math.sin(th)];
    // plates: ~17 broad kites in two alternating rows (far row darker/offset, drawn first): neck 3, back 10, tail 4
    const sl = (x: number) => Math.atan((sTop(x + 6) - sTop(x - 6)) / 12);
    const sizeAt = (x: number): [number, number] => { const k = Math.exp(-(((x - 520) / 190) ** 2)); return [100 + 100 * k, 80 + 64 * k]; };
    const nk = (t: number): [number, number, number, number] => [NB[0] + t * (J[0] - NB[0]) + Math.sin(th) * lerp(54, 32, t), NB[1] + t * (J[1] - NB[1]) - Math.cos(th) * lerp(54, 32, t), th, lerp(100, 78, t)];
    for (const t of [0.1, 0.55]) { const [x, y, a, h] = nk(t); plate(p, x + 5, y + 10, a, h, h * 0.85, SC.fplate, SC.fedge); }
    for (const x of [725, 635, 545, 455, 390]) { const [h, w] = sizeAt(x); plate(p, x + 6, sTop(x) + 12, sl(x), h, w, SC.fplate, SC.fedge); }
    for (const t of [0.3]) { const [x, y, a, h] = nk(t); plate(p, x, y + 14, a, h, h * 0.85, SC.plate, SC.edge); }
    for (const x of [770, 680, 590, 500, 420]) { const [h, w] = sizeAt(x); plate(p, x, sTop(x) + 26, sl(x), h, w, SC.plate, SC.edge); }
    // tail: 3 segments, spike end leads the swing; arc grows toward the tip
    const lens = [115, 115, 110], rr = [60, 46, 34, 22], KS = [0.25, 0.5, 0.7], KN = [0.1, 0.18, 0.26];
    const angs = [0, 1, 2].map((i) => 0.04 + (tl >= 0 ? KS[i] : KN[i]) * tl + sway(walking, t, i)), rAt = (i: number, x: number) => lerp(rr[i], rr[i + 1], -x / lens[i]);
    const tail = (fn: (i: number) => void) => chain(p, [395, 425], 0, angs, lens, fn);
    const tp = (i: number, x: number, h: number, w: number, far: boolean) => plate(p, x, -rAt(i, x) + 16, -0.3, h, w, far ? SC.fplate : SC.plate, far ? SC.fedge : SC.edge);
    tail((i) => {
      if (i === 0) tp(0, -85, 96, 74, true);
      if (i === 1) tp(1, -90, 70, 54, true);
      if (i === 2) for (const [x, a] of [[-58, -0.15], [-100, -0.5]] as [number, number][]) spike(p, x, -rAt(2, x) + 10, a, 105, 46, "#c9b985");
    });
    tail((i) => {
      if (i === 0) tp(0, -35, 112, 86, false);
      if (i === 1) tp(1, -40, 84, 64, false);
      if (i === 2) for (const [x, a] of [[-30, -0.5], [-82, -0.85]] as [number, number][]) spike(p, x, -rAt(2, x) + 10, a, 118, 50, SC.bone);
    });
    merged(p, (S, fill) => chain(p, [395, 425], 0, angs, lens, (i) => tube(p, S, fill, [0, 0], [-lens[i], 0], rr[i], rr[i + 1], SC.body, SC.shade)));
    merged(p, (S, fill) => {
      tube(p, S, fill, NB, mid, 58, 46, SC.body, SC.shade); tube(p, S, fill, mid, J, 46, 36, SC.body, SC.shade);
      S(SBODY, SC.body); S(SHUMP, SC.body);
      if (fill) p.clip(SBODY, () => { p.poly(ellp(640, 420 + 108, 280, 76), SC.shade, 0); p.poly(ellp(640, 420 + 126, 276, 62), SC.belly, 0); });
    });
    g.save(); g.translate(J[0], J[1]); g.rotate(0.12 + head * 0.55); g.scale(0.8, 0.8); stegoHead(p, pose); g.restore();
    g.restore();
  },
};

// ---------------- Allosaurus ----------------
const AC = { body: "#d8a65e", shade: "#b9803f", belly: "#f3dfb4", far: "#b58443", stripe: "#8a5427", lip: "#a8703a", horn: "#8a5a2b", fhorn: "#6e4620", mouth: "#7a2b3a", tooth: "#fff6dc", ivory: "#efe3c4" };
const ABODY = ellp(700, 430, 240, 112);
const NECK = { s: [[850, 415], [900, 265], [1000, 410], [1090, 345]] as P2[], l: [[850, 415], [900, 300], [830, 250], [735, 258]] as P2[] };

const alloHead = (p: Pen, pose: DinoPose) => {
  const g = p.g, jaw = clamp(pose.jaw ?? 0, 0, 1), expr = pose.expr ?? "neutral", hg: P2 = [24, 34], ja = jaw * 0.55;
  const ym = (x: number) => 30 - ((x - 12) / 176) * 16;
  const open = clamp((jaw - 0.15) * 3, 0, 1);
  // far horn, interior, lower jaw, teeth, near horn, upper head
  p.poly(smooth([[108, -40], [150, -40], [134, -84]], 2), AC.fhorn, 8);
  const jt = rotAbout([186, 20], hg, ja);
  if (jaw > 0.04) p.poly([[hg[0], hg[1] - 4], [188, 14], jt, rotAbout([120, 44], hg, ja)], AC.mouth, 0);
  g.save(); g.translate(hg[0], hg[1]); g.rotate(ja); g.translate(-hg[0], -hg[1]);
  p.poly(smooth([[16, 26], [100, 24], [150, 16], [184, 16], [186, 28], [150, 44], [90, 58], [40, 62], [6, 50]]), AC.shade);
  if (open > 0) for (let x = 70; x <= 170; x += 25) p.poly([[x - 5, 24 - (x - 16) * 0.05], [x, 24 - (x - 16) * 0.05 - 3 - 8 * open], [x + 5, 24 - (x - 16) * 0.05]], AC.tooth, 3);
  g.restore();
  if (open > 0) for (let x = 60; x <= 180; x += 20) p.poly([[x - 6, ym(x) - 4], [x, ym(x) + 4 + 11 * open], [x + 6, ym(x) - 4]], AC.tooth, 3);
  p.poly(smooth([[98, -40], [142, -40], [122, -90]], 2), AC.horn, 8);
  p.poly(smooth([[-14, 0], [-8, -32], [30, -56], [75, -58], [120, -44], [168, -30], [192, -16], [196, 0], [188, 14], [150, 18], [100, 26], [50, 32], [12, 30]]), AC.body);
  p.stroke([[188, 14], [150, 18], [100, 26], [50, 32], [14, 30]], 6, AC.lip); // lips cover the teeth
  p.stroke([[188, 14], [150, 18], [100, 26], [50, 32], [14, 30]], 2.5, INK);
  g.save(); g.globalAlpha = 0.5; p.ell(50, 16, 16, 9, "#ec8e7c", 0); g.restore();
  p.dot(180, -14, 4, INK);
  smirk(p, 12, 30, expr);
  eye(p, 76, -26, 20, expr, pose.blink ?? 0, AC.body);
  if ((pose.fern ?? 0) > 0) ferns(p, 170, 20, pose.fern!, 80);
};

const allo: DinoSpec = {
  key: "allo", w: 1340, h: 820, footY: 740, lengthM: 8.5, lengthU: 1275,
  draw(p, pose) {
    const g = p.g, { walking, t, limp, bob } = walkVars(pose), crouch = clamp(pose.crouch ?? 0, 0, 1), lean = pose.lean ?? 0, head = pose.head ?? 0, tl = pose.tail ?? 0;
    const look = clamp(pose.look ?? 0, 0, 1), FY = 740, dy = crouch * 60 + bob, HIP: P2 = [530, 478 + dy];
    const lg = (cx: number, ph: number, far: boolean, lm = 1) => leg(p, {
      hip: far ? [HIP[0] + 14, HIP[1]] : HIP, cx, fy: FY, ph: walking ? ph : null, stride: 140 * lm, lift: 50, l1: 175, l2: 170,
      r: [46, 32, 22], dir: 1, col: far ? AC.far : AC.body, shade: far ? "#98692f" : AC.shade, kind: "claw", ankleUp: 100,
    });
    lg(640, t + 0.5, true); lg(612, t, false, 1 - 0.55 * limp);
    g.save(); g.translate(0, dy); g.translate(530, 478); g.rotate(lean * 0.14); g.translate(-530, -478);
    // tail: 4 segments so it curves when swung
    const lens = [120, 120, 115, 105], rr = [66, 52, 38, 26, 9], K = tl >= 0 ? 0.22 : 0.12;
    const angs = [0, 1, 2, 3].map((i) => crouch * 0.02 + K * tl + sway(walking, t, i)), wound = clamp(pose.wound ?? 0, 0, 1);
    merged(p, (S, fill) => chain(p, [480, 440], 0, angs, lens, (i) => {
      tube(p, S, fill, [0, 0], [-lens[i], 0], rr[i], rr[i + 1], AC.body, AC.shade);
      if (fill) {
        p.clip(ellp(-lens[i] / 2, 0, lens[i] / 2 + rr[i], Math.max(rr[i], rr[i + 1])), () => { for (const x of [-22, -70, -112]) p.poly([[x, -rr[i] - 4], [x - 22, -rr[i] - 4], [x - 40, -rr[i] * 0.2], [x - 20, -rr[i] * 0.2]], AC.stripe, 0); });
        if (i === 0 && wound > 0) { const wy = lerp(rr[0], rr[1], 70 / 120) - 4; p.ell(-70, wy - 2, 20 * (0.6 + 0.4 * wound), 14 * (0.6 + 0.4 * wound), "#f2788f", 3); p.ell(-70, wy - 2, 10 * wound, 7 * wound, "#4a1620", 0); }
      }
    }));
    // neck S-curve (look back = loop over the shoulder) fused with the body
    const N = 9, nc = (s: number) => bez(mix(NECK.s[0], NECK.l[0], look), mix(NECK.s[1], NECK.l[1], look), mix(NECK.s[2], NECK.l[2], look), mix(NECK.s[3], NECK.l[3], look), s);
    const hr = head * 0.35, piv = NECK.s[0];
    g.save(); g.translate(piv[0], piv[1]); g.rotate(look > 0.5 ? 0 : hr); g.translate(-piv[0], -piv[1]);
    merged(p, (S, fill) => {
      for (let i = 0; i < N; i++) { const a = nc(i / N), b = nc((i + 1) / N); tube(p, S, fill, a, b, lerp(60, 42, i / N), lerp(60, 42, (i + 1) / N), AC.body, AC.shade); }
      S(ABODY, AC.body);
      if (fill) {
        p.clip(ABODY, () => {
          p.poly(ellp(700, 430 + 100, 255, 70), AC.shade, 0); p.poly(ellp(700, 430 + 116, 250, 58), AC.belly, 0);
          for (const x of [520, 585, 650, 715, 780, 845]) p.poly([[x, 300], [x + 34, 300], [x + 14, 385], [x - 14, 385]], AC.stripe, 0);
        });
      }
    });
    // little three-fingered arms
    const sw = walking ? 0.15 * Math.sin(2 * Math.PI * t) : 0;
    for (const [dx, col] of [[16, AC.far], [0, AC.body]] as [number, string][]) {
      const sh: P2 = [840 + dx, 505], el: P2 = rotAbout([872 + dx, 556], sh, sw), wr: P2 = rotAbout([918 + dx, 574], el, sw);
      merged(p, (S, fill) => {
        tube(p, S, fill, sh, el, 15, 12, col); tube(p, S, fill, el, wr, 12, 10, col);
        if (fill) for (const a of [0.2, 0.7, 1.2]) p.poly([[wr[0] - 4, wr[1] - 6], [wr[0] + 44 * Math.cos(a), wr[1] + 44 * Math.sin(a)], [wr[0] + 4, wr[1] + 6]], AC.ivory, 5);
      }, 14);
    }
    const J = nc(1), hs = look > 0.5 ? -1 : 1;
    g.save(); g.translate(J[0], J[1]); g.rotate(look > 0.5 ? -0.12 : 0.02 + head * 0.65); g.scale(1.05 * hs, 1.05); alloHead(p, pose); g.restore();
    g.restore(); g.restore();
  },
};

// ---------------- Ceratosaurus ----------------
const CC = { body: "#8d9b6b", shade: "#6d7c52", belly: "#dcdab6", far: "#76865b", stripe: "#4b5a38", lip: "#5f6c46", horn: "#d2c392", fhorn: "#a39569", ridge: "#c4b583" };
const CBODY = ellp(700, 430, 235, 94);
const bump = (p: Pen, x: number, y: number, s = 1) => p.poly(smooth([[x - 10 * s, y + 7], [x, y - 17 * s], [x + 10 * s, y + 7]], 1), CC.ridge, 5);

const ceratoHead = (p: Pen, pose: DinoPose) => {
  const g = p.g, jaw = clamp(pose.jaw ?? 0, 0, 1), expr = pose.expr ?? "neutral", hg: P2 = [24, 34], ja = jaw * 0.55;
  const ym = (x: number) => 30 - ((x - 12) / 176) * 16;
  const open = clamp((jaw - 0.15) * 3, 0, 1);
  p.poly(smooth([[102, -50], [124, -52], [114, -76]], 2), CC.fhorn, 6); // far eye hornlet
  const jt = rotAbout([186, 20], hg, ja);
  if (jaw > 0.04) p.poly([[hg[0], hg[1] - 4], [188, 14], jt, rotAbout([120, 44], hg, ja)], AC.mouth, 0);
  g.save(); g.translate(hg[0], hg[1]); g.rotate(ja); g.translate(-hg[0], -hg[1]);
  p.poly(smooth([[16, 26], [100, 24], [150, 16], [184, 16], [186, 28], [150, 42], [90, 52], [40, 56], [6, 48]]), CC.shade);
  if (open > 0) for (let x = 70; x <= 170; x += 25) p.poly([[x - 5, 24 - (x - 16) * 0.05], [x, 24 - (x - 16) * 0.05 - 3 - 8 * open], [x + 5, 24 - (x - 16) * 0.05]], AC.tooth, 3);
  g.restore();
  if (open > 0) for (let x = 60; x <= 180; x += 20) p.poly([[x - 6, ym(x) - 4], [x, ym(x) + 4 + 11 * open], [x + 6, ym(x) - 4]], AC.tooth, 3);
  p.poly(smooth([[118, -44], [192, -32], [164, -118]], 2), CC.horn, 9); // blade-like nasal horn
  p.poly(smooth([[92, -52], [118, -48], [104, -74]], 2), CC.horn, 6); // eye hornlet
  p.poly(smooth([[-14, 2], [-8, -34], [30, -60], [75, -62], [120, -52], [165, -42], [190, -28], [198, -6], [190, 14], [150, 18], [100, 26], [50, 32], [12, 30]]), CC.body);
  p.stroke([[190, 14], [150, 18], [100, 26], [50, 32], [14, 30]], 6, CC.lip);
  p.stroke([[190, 14], [150, 18], [100, 26], [50, 32], [14, 30]], 2.5, INK);
  g.save(); g.globalAlpha = 0.5; p.ell(50, 16, 14, 8, "#ec8e7c", 0); g.restore();
  p.dot(182, -16, 4, INK);
  smirk(p, 12, 30, expr);
  eye(p, 74, -28, 19, expr, pose.blink ?? 0, CC.body);
  if ((pose.fern ?? 0) > 0) ferns(p, 170, 20, pose.fern!, 80);
};

const cerato: DinoSpec = {
  key: "cerato", w: 940, h: 600, footY: 520, lengthM: 5.7, lengthU: 870,
  draw(p, pose) {
    const g = p.g, { walking, t, limp, bob } = walkVars(pose), crouch = clamp(pose.crouch ?? 0, 0, 1), lean = pose.lean ?? 0, head = pose.head ?? 0, tl = pose.tail ?? 0;
    const look = clamp(pose.look ?? 0, 0, 1), FY = 740, S = 0.68, dy = crouch * 60 + bob, HIP: P2 = [530, 478 + dy];
    g.save(); g.translate(0, 520 - FY * S); g.scale(S, S); // drawn on the allo grid (150 u/m), 0.68 size
    const lg = (cx: number, ph: number, far: boolean, lm = 1) => leg(p, {
      hip: far ? [HIP[0] + 14, HIP[1]] : HIP, cx, fy: FY, ph: walking ? ph : null, stride: 140 * lm, lift: 50, l1: 175, l2: 170,
      r: [40, 28, 19], dir: 1, col: far ? CC.far : CC.body, shade: far ? "#5d6b45" : CC.shade, kind: "claw", ankleUp: 100,
    });
    lg(640, t + 0.5, true); lg(612, t, false, 1 - 0.55 * limp);
    g.save(); g.translate(0, dy); g.translate(530, 478); g.rotate(lean * 0.14); g.translate(-530, -478);
    const lens = [120, 120, 115, 105], rr = [64, 52, 42, 30, 10], K = tl >= 0 ? 0.22 : 0.12;
    const angs = [0, 1, 2, 3].map((i) => crouch * 0.02 + K * tl + sway(walking, t, i));
    merged(p, (S2, fill) => chain(p, [480, 440], 0, angs, lens, (i) => {
      tube(p, S2, fill, [0, 0], [-lens[i], 0], rr[i], rr[i + 1], CC.body, CC.shade);
      if (fill) p.clip(ellp(-lens[i] / 2, 0, lens[i] / 2 + rr[i], Math.max(rr[i], rr[i + 1])), () => { for (const x of [-22, -70, -112]) p.poly([[x, -rr[i] - 4], [x - 22, -rr[i] - 4], [x - 40, -rr[i] * 0.2], [x - 20, -rr[i] * 0.2]], CC.stripe, 0); });
    }));
    chain(p, [480, 440], 0, angs, lens, (i) => { for (const x of [-25, -65, -105]) bump(p, x, -lerp(rr[i], rr[i + 1], -x / lens[i]) + 3, 0.5 + 0.5 * rr[i] / 64); });
    const N = 9, nc = (s: number) => bez(mix(NECK.s[0], NECK.l[0], look), mix(NECK.s[1], NECK.l[1], look), mix(NECK.s[2], NECK.l[2], look), mix(NECK.s[3], NECK.l[3], look), s);
    const piv = NECK.s[0];
    g.save(); g.translate(piv[0], piv[1]); g.rotate(look > 0.5 ? 0 : head * 0.35); g.translate(-piv[0], -piv[1]);
    merged(p, (S2, fill) => {
      for (let i = 0; i < N; i++) { const a = nc(i / N), b = nc((i + 1) / N); tube(p, S2, fill, a, b, lerp(50, 36, i / N), lerp(50, 36, (i + 1) / N), CC.body, CC.shade); }
      S2(CBODY, CC.body);
      if (fill) p.clip(CBODY, () => {
        p.poly(ellp(700, 430 + 84, 250, 62), CC.shade, 0); p.poly(ellp(700, 430 + 98, 245, 50), CC.belly, 0);
        for (const x of [520, 585, 650, 715, 780, 845]) p.poly([[x, 320], [x + 30, 320], [x + 12, 385], [x - 12, 385]], CC.stripe, 0);
      });
    });
    for (const x of [520, 580, 640, 700, 760, 815]) bump(p, x, 430 - 94 * Math.sqrt(1 - ((x - 700) / 235) ** 2) + 4);
    const sw = walking ? 0.15 * Math.sin(2 * Math.PI * t) : 0;
    for (const [dx, col] of [[16, CC.far], [0, CC.body]] as [number, string][]) {
      const sh: P2 = [840 + dx, 495], el: P2 = rotAbout([868 + dx, 540], sh, sw), wr: P2 = rotAbout([906 + dx, 556], el, sw);
      merged(p, (S2, fill) => {
        tube(p, S2, fill, sh, el, 13, 10, col); tube(p, S2, fill, el, wr, 10, 9, col);
        if (fill) for (const a of [0.0, 0.4, 0.8, 1.2]) p.poly([[wr[0] - 3, wr[1] - 5], [wr[0] + 38 * Math.cos(a), wr[1] + 38 * Math.sin(a)], [wr[0] + 3, wr[1] + 5]], AC.ivory, 4);
      }, 12);
    }
    const J = nc(1), hs = look > 0.5 ? -1 : 1;
    g.save(); g.translate(J[0], J[1]); g.rotate(look > 0.5 ? -0.12 : 0.02 + head * 0.65); g.scale(1.0 * hs, 1.0); ceratoHead(p, pose); g.restore();
    g.restore(); g.restore(); g.restore();
  },
};

// ---------------- Dead Allosaurus (lying on its side, head left, hind foot to the right) ----------------
const DC = { body: "#b3a88c", shade: "#978c72", belly: "#d4cbb0", stripe: "#8c7f66", horn: "#8a7c62", cavity: "#6b5d58", bone: "#f3e9cb", claw: "#b8a57c", sand: "#ecdcaa", mark: "#4a2f3a", ridge: "#7d705a" };
const DBODY = ellp(620, 520, 270, 120);
const DTB: P2 = [1058, 598], DTA = [-0.55, -0.14, 0.2], DTL = 150;
/** card-space point on the middle toe (about 80% along) where the live Allosaurus's jaw should close */
export const ALLO_DEAD_TOE: P2 = [Math.round(DTB[0] + 0.8 * DTL * Math.cos(DTA[1])), Math.round(DTB[1] + 0.8 * DTL * Math.sin(DTA[1]))];

const deadHead = (p: Pen) => {
  const g = p.g;
  p.poly(smooth([[16, 26], [100, 24], [150, 16], [184, 16], [186, 28], [150, 44], [90, 58], [40, 62], [6, 50]]), DC.shade);
  p.poly(smooth([[98, -40], [142, -40], [122, -86]], 2), DC.horn, 8);
  p.poly(smooth([[-14, 0], [-8, -32], [30, -56], [75, -58], [120, -44], [168, -30], [192, -16], [196, 0], [188, 14], [150, 18], [100, 26], [50, 32], [12, 30]]), DC.body);
  p.stroke([[188, 14], [150, 18], [100, 26], [50, 32], [14, 30]], 2.5, INK);
  p.dot(180, -14, 4, INK);
  p.ell(76, -26, 17, 14, "#d9d0b6", 5); // closed eye: X
  p.stroke([[64, -36], [88, -16]], 6); p.stroke([[88, -36], [64, -16]], 6);
  g.save(); g.globalAlpha = 0.3; p.ell(50, 16, 16, 9, "#9c8a80", 0); g.restore();
};

const alloDead: DinoSpec = {
  key: "allo_dead", w: 1400, h: 700, footY: 640, lengthM: 8.5, lengthU: 1275,
  draw(p, pose) {
    const g = p.g, bare = clamp(pose.bare ?? 0, 0, 1), bur = clamp(pose.buried ?? 0, 0, 1), tm = clamp(pose.toeMarks ?? 0, 0, 1);
    const TT = (u: number) => bez([850, 510], [980, 500], [1080, 430], [1280, 330], u);
    merged(p, (S, fill) => { for (let i = 0; i < 10; i++) tube(p, S, fill, TT(i / 10), TT((i + 1) / 10), lerp(62, 9, i / 10), lerp(62, 9, (i + 1) / 10), DC.body, DC.shade); });
    merged(p, (S, fill) => {
      tube(p, S, fill, [400, 525], [310, 565], 64, 44, DC.body, DC.shade);
      S(DBODY, DC.body);
      if (fill) p.clip(DBODY, () => {
        p.poly(ellp(620, 620, 285, 66), DC.shade, 0); p.poly(ellp(620, 636, 280, 54), DC.belly, 0);
        for (const x of [450, 520, 590, 660, 730, 800]) p.poly([[x, 395], [x + 30, 395], [x + 12, 470], [x - 14, 470]], DC.stripe, 0);
      });
    });
    // ribcage: faint ridges under the hide, then a torn window onto the bare ribs that widens with `bare`
    const rib = (i: number): P2[] => {
      const x0 = 440 + i * 38, k = 1 - Math.abs(i - 4) / 9;
      return Array.from({ length: 13 }, (_, j) => bez([x0, 412], [x0 - 12, 470], [x0 + 30, 520], [x0 + 36, 430 + 150 * k], j / 12));
    };
    p.clip(DBODY, () => { for (let i = 0; i < 9; i++) p.stroke(rib(i), 6, DC.ridge); });
    const rx = lerp(95, 185, bare), ry = lerp(55, 98, bare);
    const W = Array.from({ length: 40 }, (_, i) => { const a = (i * 2 * Math.PI) / 40, r = 1 + 0.07 * Math.sin(7 * a) + 0.04 * Math.sin(13 * a + 1); return [590 + rx * r * Math.cos(a), 490 + ry * r * Math.sin(a)] as P2; });
    p.poly(W, DC.cavity, 9);
    p.clip(W, () => {
      const o = p.ol; p.ol = 3;
      p.line([[430, 408], [770, 408]], DC.bone, 12);
      for (let i = 0; i < 9; i++) p.line(rib(i), DC.bone, 10);
      p.ol = o;
    });
    // near hind leg (skin) stretched right, foot pad
    merged(p, (S, fill) => {
      tube(p, S, fill, [810, 560], [935, 600], 52, 36, DC.body, DC.shade); tube(p, S, fill, [935, 600], [1050, 600], 36, 24, DC.body, DC.shade);
      S(ellp(1056, 600, 34, 24), DC.body);
    });
    g.save(); g.translate(300, 562); g.rotate(0.03); g.scale(-1.05, 1.05); deadHead(p); g.restore();
    if (bur > 0.01) {
      const top: P2[] = [];
      for (let x = 60; x <= 1300; x += 20) top.push([x, 640 - 144 * bur * Math.exp(-(((x - 600) / 300) ** 2)) * (1 + 0.08 * Math.sin(x / 37))]);
      p.poly([...top, [1300, 646], [60, 646]], DC.sand, 0);
      p.stroke(top, 8);
    }
    // toe bones + claws (always on top of the sand)
    const ends = DTA.map((a) => [a, DTB[0] + DTL * Math.cos(a), DTB[1] + DTL * Math.sin(a)] as [number, number, number]);
    merged(p, (S, fill) => ends.forEach(([a, ex, ey]) => {
      tube(p, S, fill, DTB, [ex, ey], 17, 11, DC.bone);
      for (const f of [0.35, 0.7]) S(circ(DTB[0] + (ex - DTB[0]) * f, DTB[1] + (ey - DTB[1]) * f, 17 - 6 * f), DC.bone);
    }), 10);
    ends.forEach(([a, ex, ey]) => {
      const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
      p.poly(smooth([[ex - dx * 8 + nx * 12, ey - dy * 8 + ny * 12], [ex + dx * 44 + 4, ey + dy * 44 + 10], [ex - dx * 8 - nx * 12, ey - dy * 8 - ny * 12]], 1), DC.claw, 6);
      if (tm > 0.01) {
        g.save(); g.globalAlpha = tm;
        for (const k of [-7, 0, 7]) p.stroke([[DTB[0] + dx * DTL * 0.2 + nx * k, DTB[1] + dy * DTL * 0.2 + ny * k], [DTB[0] + dx * DTL * 0.88 + nx * k, DTB[1] + dy * DTL * 0.88 + ny * k]], 3, DC.mark);
        g.restore();
      }
    });
  },
};

export const STEGO = stego, ALLO = allo, CERATO = cerato, ALLO_DEAD = alloDead;

const q = (v: number | undefined, s: number) => (v === undefined ? "-" : Math.round(v / s));
/** quantised cache key: walk to 1/12 cycle, other values to ~0.05 */
export const poseKey = (pose: DinoPose) =>
  [pose.walk === undefined ? "-" : Math.round(pose.walk * 12) % 12, q(pose.limp, 0.1), q(pose.head, 0.05), q(pose.jaw, 0.05), q(pose.tail, 0.05), q(pose.crouch, 0.05), q(pose.lean, 0.05), q(pose.fern, 0.25), q(pose.wound, 0.5), q(pose.look, 0.1), pose.expr ?? "neutral", q(pose.blink, 0.25), q(pose.bare, 0.05), q(pose.buried, 0.05), q(pose.toeMarks, 0.05)].join("|");
