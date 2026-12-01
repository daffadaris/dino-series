// Timeline of "The Spike That Fit the Wound" (Allosaurus tail vertebra with a Stegosaurus-spike hole): shots timed to the
// voice words (words.json, 30 fps). Camera grammar from the cartoon-3d-short skill: smootherstep glides inside a place, hard
// cuts only on a place change, creeping holds, impact kicks that flip sign every frame. Reactions start 0-3 f before the word.
// Two places, each a closed group at its own world offset (PLACE); only the current shot's place is visible.
//   plain : Late Jurassic floodplain. Action area x -12..12, z -6..6 (floor y = 0); river along z +6..+14 (bank/shallows z 4..7);
//           Stegosaurus feeds near (2, -1) facing left; Allosaurus comes along the bank from the right.
//   desk  : tabletop close-up ~1.5 x 1 m, cork board 0.5 x 0.35 m lying flat at the origin (top y = 0.03), cameras 0.3-0.6 m away.
export const FPS = 30;
export const TOTAL = 1758; // voice 1740 f + 18 f tail
export const D0 = 0;
export type V3 = [number, number, number];

export type Place = "plain" | "desk";
export const PLACE: Record<Place, V3> = { plain: [0, 0, 0], desk: [400, 0, 0] };
const off = (p: Place) => (x: number, y: number, z: number): V3 => [PLACE[p][0] + x, PLACE[p][1] + y, PLACE[p][2] + z];
export const P = off("plain"), DK = off("desk");

/** story events (frames) shared by world.ts and cast.ts */
export const EV = {
  lunge1: 473, kick1: 492, lunge2: 565, alloTurn: 647,
  stegoSwing: [710, 830] as [number, number], hit: 848, limp: 967, lookBack: 1047,
  thumb: 1091, tack: [1190, 1205] as [number, number], arrows: 1225, glow: 1325, matchCut: 1345,
  newBone: [1460, 1510] as [number, number], infection: 1540, fit: 1620, finale: 1652,
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lin = (pts: number[][], x: number, k = 1) => {
  if (x <= pts[0][0]) return pts[0][k];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const a = pts[i - 1], b = pts[i];
    return a[k] + ((b[k] - a[k]) * (x - a[0])) / (b[0] - a[0]);
  }
  return pts[pts.length - 1][k];
};

// ---------------- camera machinery ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixc = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixc(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
type CO = { fov?: number; roll?: number; rate?: number; punch?: number; n?: number };
/** a held framing that creeps toward its look point from frame f0 */
const cm = (f0: number, pos: V3, look: V3, o: CO = {}) => (f: number): Shot =>
  dolly(pos, look, pushK(f, f0, o.rate ?? 0.0022, o.punch ?? 0, o.n ?? 35), { fov: o.fov ?? 40, roll: o.roll ?? 0 });
/** same framing with a different look point as it moves (pan / tilt): look interpolated a -> b over [f0, f1] */
const pan = (f0: number, f1: number, pos: V3, la: V3, lb: V3, o: CO = {}) => (f: number): Shot => {
  const u = glide((f - f0) / (f1 - f0)), look = la.map((v, i) => v + (lb[i] - v) * u) as V3;
  return dolly(pos, look, pushK(f, f0, o.rate ?? 0.0015), { fov: o.fov ?? 40, roll: o.roll ?? 0 });
};


// ---------------- shots ----------------
export type Light = "day" | "golden";
export type ShotDef = {
  id: number; a: number; b: number; place: Place; light: Light; crowd: string; keys: Key[]; dof?: number;
  focus?: V3 | ((f: number) => V3); x?: number; sunAz?: number; sunEl?: number;
};
const S = (a: number, b: number, place: Place, crowd: string, keys: Key[], more: Partial<ShotDef> = {}): Omit<ShotDef, "id"> =>
  ({ a, b, place, crowd, keys, light: a >= EV.finale ? "golden" : "day", ...more });
const K = (f: number, s: (f: number) => Shot, dur?: number, cut?: boolean): Key => ({ f, s, dur, cut });
/** camera gliding from (pa, la) at f0 to (pb, lb) at f1 (tracking shots) */
const track = (f0: number, f1: number, pa: V3, pb: V3, la: V3, lb: V3, o: CO = {}) => (f: number): Shot => {
  const u = glide((f - f0) / (f1 - f0)), mx = (a: V3, b: V3) => a.map((v, i) => v + (b[i] - v) * u) as V3;
  return { pos: mx(pa, pb), look: mx(la, lb), fov: o.fov ?? 40, roll: o.roll ?? 0 };
};

// ---------------- actors (shared by cast.ts and the cameras) ----------------
export type Way = [number, number, number]; // f, x, z
/** Allosaurus: [f, x, z] waypoints (plain coordinates); a jump of 1 f is a cut between shots */
export const ALLO_WAY: Way[] = [
  [0, 15, 2.5], [66, 11.6, 2.5], [97, 11.6, 2.5], [98, 20, 3.2], [172, 16, 3.2], [173, 8.5, -7.6], [294, 8.5, -7.6],
  [295, 12, 3.8], [356, 8, 3.8], [357, 7.8, 6.4], [390, 6.6, 6.4], [391, 6.4, 4.4], [471, 3.3, 3.2],
  [473, 3.3, 3.2], [492, 2.2, 2.4], [565, 2.2, 2.4], [600, 0, 1.6], [647, -2.2, 1.4], [710, -2.0, 1.2],
  [800, -0.55, 0.2], [848, -0.55, 0.2], [884, -6.5, 0.8], [967, -6.5, 0.8], [1030, -14, 0.5], [1431, -14, 0.5], [1432, -2.2, 2.2], [1651, -2.2, 2.2],
  [1652, -6, 4.8], [1700, 0, 7], [1758, 7, 10],
];
export const STEGO_WAY: Way[] = [
  [0, 10, -7], [97, 10, -7], [98, 2, -1], [499, 2, -1], [540, 3, -1], [660, 3, -1], [700, 1.7, 1.6], [1431, 1.7, 1.6], [1432, 2, -1], [1651, 2, -1], [1652, 3, -1.5], [1758, 3, -1.5],
];
// facing: -1 = left, +1 = right; a turn squashes the card through zero over 8 f around the flip frame
const FLIP_ALLO: [number, number][] = [[0, -1], [665, 1], [967, -1], [1432, 1]];
const FLIP_STEGO: [number, number][] = [[0, -1], [690, 1], [1432, -1], [1652, 1]];
const CUT_FLIPS = [967, 1432, 1652];
const faceOf = (fl: [number, number][], f: number) => {
  let d = fl[0][1], sq = 1;
  for (const [f0, v] of fl.slice(1)) {
    if (f >= f0) d = v;
    if (!CUT_FLIPS.includes(f0) && f >= f0 - 4 && f < f0 + 4) sq = Math.abs((f - f0 + 0.5) / 4);
  }
  return { dir: d, squash: Math.max(0.08, Math.min(1, sq)) };
};
export const alloAt = (f: number) => ({ x: lin(ALLO_WAY, f, 1), z: lin(ALLO_WAY, f, 2), ...faceOf(FLIP_ALLO, f) });
export const stegoAt = (f: number) => ({ x: lin(STEGO_WAY, f, 1), z: lin(STEGO_WAY, f, 2), ...faceOf(FLIP_STEGO, f) });

/** wide framing for a vertical frame: whole animals need ~17 m (hfov ~28 deg); the subject sits in the upper half, ground at ~50 %, the caption band stays free */
const ws = (f0: number, lx: number, lz: number, d: number, o: CO = {}) => cm(f0, P(lx, 2.6, lz + d), P(lx, 0.5, lz), { fov: 50, ...o });

/** spike tip of the swinging Stegosaurus tail during the replay (shot 18), plain coordinates */
export const tipAt = (f: number): V3 => { const u = glide((f - 1350) / 50); return [-0.5 + 0.4 * u, 2.45 + 1.25 * u, 1.6]; };

/** wide framing from the far bank (river is a strip between camera and action): ~17 m, low, wide lens, animals fill most of the width */
const ws2 = (f0: number, lx: number, lz: number, d = 17, o: CO = {}) => cm(f0, P(lx, 1.3, lz + d), P(lx, 0.9, lz), { fov: 56, ...o });

const RAW: Omit<ShotDef, "id">[] = [
  // 1 hook: "An Allosaurus went after lunch and got a hole in its own tail."  ~f66 flash-forward close on the tail base
  S(0, 97, "plain", "hook", [K(0, ws2(0, 12.5, 2.5, 17, { rate: 0.002 })),
    K(66, cm(66, P(12.0, 2.3, 15.5), P(12.0, 1.6, 2.5), { fov: 46, rate: 0.002 }), 0, true)], { dof: 2 }),
  // 2 "About 150 million years ago, in the Late Jurassic,"  crane over the floodplain
  S(97, 173, "plain", "wide", [K(97, cm(97, P(-18, 11, 20), P(0, 1, 0), { fov: 50, rate: 0.0012 })),
    K(110, track(110, 173, P(-18, 11, 20), P(-10, 4.5, 17), P(0, 1, 0), P(2, 1.8, 2), { fov: 50 }), 63)], { dof: 0 }),
  // 3 "an Allosaurus found a Stegosaurus feeding on a floodplain"
  S(173, 295, "plain", "feed", [K(173, cm(173, P(-6.5, 1.6, 6), P(3, 1.5, -3), { fov: 46, rate: 0.0016 }))], { dof: 5, focus: P(2, 1.2, -1) }),
  // 4 "came in along the riverbank."  tracking the Allosaurus
  S(295, 356, "plain", "bank", [K(295, track(295, 356, P(12, 1.3, 20), P(8, 1.3, 20), P(12, 0.9, 3.8), P(8, 0.9, 3.8), { fov: 56 }))], { dof: 2 }),
  // 5 "With its feet in the shallows,"
  S(356, 390, "plain", "shallows", [K(356, cm(356, P(10.6, 0.5, 11.8), P(7.0, 0.5, 6.4), { fov: 40, rate: 0.0015 }))], { dof: 6, focus: P(7.2, 0.4, 6.4) }),
  // 6 "close before its shadow fell across the ferns."
  S(390, 473, "plain", "creep", [K(390, ws2(390, 3.8, 1.5, 19, { rate: 0.0012 }))], { dof: 0 }),
  // 7 "It lunged for the neck."
  S(473, 499, "plain", "lunge1", [K(473, cm(473, P(-1, 2.4, 14.5), P(-1, 0.8, 2.2), { fov: 46, rate: 0.0025, punch: 0.006, n: 20 }))], { dof: 3 }),
  // 8 "A mouthful of fern was about as close as it got."
  S(499, 565, "plain", "fern", [K(499, cm(499, P(-0.5, 2.3, 11.5), P(-0.5, 1.0, 2.2), { fov: 46, rate: 0.0015 }))], { dof: 4, focus: P(-1.8, 2.4, 2.4) }),
  // 9 "The next lunge carried it past the Stegosaurus's shoulder."
  S(565, 647, "plain", "lunge2", [K(565, ws2(565, 0.5, 1, 19))], { dof: 2 }),
  // 10 "It swung its tail wide to make the turn."
  S(647, 710, "plain", "turn", [K(647, ws2(647, -2, 1.2, 18))], { dof: 2 }),
  // 11 "The Stegosaurus swung its own tail, bringing the spikes of the thagomizer around."
  S(710, 830, "plain", "swing", [K(710, ws2(710, 1.7, 1.6, 17, { rate: 0.0012 }))], { dof: 2 }),
  // 12 "A spike caught the Allosaurus from below and punched through a piece of bone near the base of its tail."
  S(830, 967, "plain", "hit", [K(830, cm(830, P(-0.2, 1.0, 15.5), P(-0.2, 0.1, 1.0), { fov: 50, rate: 0.001, punch: 0.006, n: 30 })),
    K(868, cm(868, P(-5.0, 1.6, 13), P(-5.0, 1.8, 0.5), { fov: 48, rate: 0.0012 }), 14)], { dof: 3 }),
  // 13 "Luckily, the Allosaurus could still walk away."
  S(967, 1030, "plain", "limp", [K(967, track(967, 1030, P(-6, 1.3, 18), P(-12.5, 1.3, 18), P(-6, 0.9, 0.5), P(-12.5, 0.9, 0.5), { fov: 56 }))], { dof: 2 }),
  // 14 "Unluckily, it had to take the tail with it."
  S(1030, 1091, "plain", "lookback", [K(1030, cm(1030, P(-14, 2.0, 15.5), P(-14, 0.9, 0.5), { fov: 54, rate: 0.0015 }))], { dof: 3 }),
  // 15 desk "Press your thumb into cork and you might leave a dent."
  S(1091, 1157, "desk", "thumb", [K(1091, cm(1091, DK(0.07, 0.3, 0.4), DK(0, 0.04, 0), { fov: 40, rate: 0.0016 }))], { dof: 6, focus: DK(0, 0.04, 0), x: 8 }),
  // 16 "Use the same force on a thumbtack and it goes in."
  S(1157, 1225, "desk", "tack", [K(1157, cm(1157, DK(0.05, 0.17, 0.48), DK(0, 0.07, 0), { fov: 36, rate: 0.002, punch: 0.006, n: 20 }))], { dof: 6, focus: DK(0, 0.05, 0) }),
  // 17 "The tiny point puts all that force on a much smaller spot, raising the pressure."
  S(1225, 1345, "desk", "arrows", [K(1225, cm(1225, DK(0, 0.15, 0.62), DK(0, 0.1, 0), { fov: 34, rate: 0.0014 }))], { dof: 5, focus: DK(0, 0.09, 0) }),
  // 18 "The tail spike focused the force of a swinging tail the same way."  match cut onto the spike tip
  S(1345, 1431, "plain", "replay", [K(1345, (f) => { const t = tipAt(f); return { pos: [t[0] + 0.8, t[1] + 0.1, t[2] + 3.4], look: t, fov: 30, roll: 0 }; }),
    K(1400, cm(1400, P(-0.6, 3.2, 11), P(-0.6, 2.4, 1.6), { fov: 44, rate: 0.001 }), 30)], { dof: 4, x: 8 }),
  // 19 "...new bone to grow around the wound, which showed signs of infection."
  S(1431, 1567, "plain", "xray", [K(1431, cm(1431, P(-5.4, 1.3, 7), P(-2.6, 1.5, 2), { fov: 42, rate: 0.0012 }))], { dof: 4 }),
  // 20 "One fossil tail bone has a hole that fits a Stegosaurus spike."
  S(1567, 1652, "plain", "fit", [K(1567, cm(1567, P(-5.4, 1.3, 7), P(-2.6, 1.5, 2), { fov: 42, rate: 0.0012 }))], { dof: 4 }),
  // 21 golden "The next time lunch turned its back, the Allosaurus gave it the whole riverbank."
  S(1652, 1758, "plain", "finale", [K(1652, cm(1652, P(0.5, 2.6, 22), P(0.5, 0.9, 3), { fov: 56, rate: 0.001 }))], { dof: 2, x: 10 }),
];
export const SHOTS: ShotDef[] = RAW.map((s, i) => ({ id: i + 1, ...s }));
export const XFADE: Record<number, number> = Object.fromEntries(SHOTS.filter((s) => s.x).map((s) => [s.id, s.x!]));
export const FLASH_AT = 97;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const camAt0 = (id: number, f: number): Cam => run(SHOTS[id - 1].keys, f);

// impact kicks: the image offset flips sign every frame (~3 px at 720p per unit), decays to 0 in 7 f
const KICKS: [number, number][] = [[EV.kick1 / FPS, 1.0], [EV.hit / FPS, 1.4], [EV.tack[1] / FPS, 0.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(SHOTS[id - 1].keys, f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of SHOTS[id - 1].keys) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
// cInf = blur-disc radius in px at 1080x1920 for things at infinity; 0 = sharp. Close-ups 12-14, MS 7-10, wides 0-5.
export type Dof = { f: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = SHOTS.map((s) => ({ f: s.a, cInf: s.dof ?? 0, focus: s.focus ? (typeof s.focus === "function" ? s.focus : (() => s.focus as V3)) : undefined }));
/** lens of shot `id` (each crossfade layer keeps its own); the frame only evaluates animated focus */
export const dofAt = (id: number) => ({ cInf: DOF[id - 1].cInf, focus: DOF[id - 1].focus });
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(id);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

/** near framing objects (none yet; sets supply their own foreground timbers and plinths) */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
