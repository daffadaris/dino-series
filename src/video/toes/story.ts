// Timeline of "Down to the Toes" (Allosaurus feeding on a dead Allosaurus, Mygatt-Moore bite marks): shots timed to the voice
// words (words.json, 30 fps). Camera grammar from the cartoon-3d-short skill: smootherstep glides inside a place, hard cuts on
// a place change, creeping holds, impact kicks that flip sign every frame. Reactions start 0-3 f before the word.
// Three places, each a closed group at its own world offset (PLACE); only the current shot's place is visible.
//   plain   : dry-season Morrison floodplain. Dead Allosaurus (CARCASS) lies along x, foot toward +x; 7 m around it stay clear.
//   kitchen : fridge front at KT(0,0,0) facing +z, 0.8 m wide, 1.8 m tall, hinge on the left; mustard + wing at KT(0.1,1.05,-0.2).
//   table   : tabletop top y = 0.75; two rows of 10 bones at TB(0,0,0), row 1 z=-0.15, row 2 z=+0.15, 0.09 m apart, x -0.4..0.41;
//             hero toe claw at TB(0.6, 0.75, 0).
export const FPS = 30;
export const TOTAL = 1718; // voice 1692 f + 26 f tail
export const D0 = 0;
export type V3 = [number, number, number];

export type Place = "plain" | "kitchen" | "table";
export const PLACE: Record<Place, V3> = { plain: [0, 0, 0], kitchen: [400, 0, 0], table: [800, 0, 0] };
const off = (p: Place) => (x: number, y: number, z: number): V3 => [PLACE[p][0] + x, PLACE[p][1] + y, PLACE[p][2] + z];
export const P = off("plain"), KT = off("kitchen"), TB = off("table");

/** story events (frames) shared by world.ts and cast.ts */
export const EV = {
  hookLook: 104, flash: 116, sniff: 450, tug: 468, scrape: 516, fridge: 565, wing: 630, gnaw: 656, matchCut: 698,
  marks: [835, 845] as [number, number], row2: 1000, claw: 1091, cerato: 1295, shadow: 1335, ownFoot: 1420, dry: 1454,
  burial: [1510, 1591] as [number, number], finale: 1591,
};
/** dead Allosaurus position (plain coordinates) */
export const CARCASS: V3 = P(0, 0, 1);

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
export type Light = "day" | "night" | "golden";
export type ShotDef = {
  id: number; a: number; b: number; place: Place; light: Light; crowd: string; keys: Key[]; dof?: number;
  focus?: V3 | ((f: number) => V3); x?: number; sunAz?: number; sunEl?: number;
};
const S = (a: number, b: number, place: Place, crowd: string, keys: Key[], more: Partial<ShotDef> = {}): Omit<ShotDef, "id"> =>
  ({ a, b, place, crowd, keys, light: place === "kitchen" ? "night" : a >= EV.dry ? "golden" : "day", ...more });
const K = (f: number, s: (f: number) => Shot, dur?: number, cut?: boolean): Key => ({ f, s, dur, cut });
/** camera gliding from (pa, la) at f0 to (pb, lb) at f1 (tracking shots) */
const track = (f0: number, f1: number, pa: V3, pb: V3, la: V3, lb: V3, o: CO = {}) => (f: number): Shot => {
  const u = glide((f - f0) / (f1 - f0)), mx = (a: V3, b: V3) => a.map((v, i) => v + (b[i] - v) * u) as V3;
  return { pos: mx(pa, pb), look: mx(la, lb), fov: o.fov ?? 40, roll: o.roll ?? 0 };
};

// ---------------- actors (shared by cast.ts and the cameras) ----------------
/** estimated toe of the dead Allosaurus (plain coordinates); cast.ts computes the exact one from ALLO_DEAD_TOE */
export const TOE: V3 = P(3.18, 0.39, 1);
export type Way = [number, number, number]; // f, x, z
/** live Allosaurus, always facing left (-x): its jaw (head 0.8 / crouch 1 / lean 1, measured) lands on TOE from x = 6.8. A jump of 1 f is a cut between shots. */
export const ALLO_WAY: Way[] = [
  [0, 5.95, 1.5], [115, 5.95, 1.5], [116, 20, 3.5], [266, 15, 3.5], [267, 14, 3.5], [343, 7, 3.5], [344, 8.5, 2.5], [408, 7.2, 2.2],
  [409, 2.9, 1.5], [467, 2.9, 1.5], [468, 5.95, 1.5], [1166, 5.95, 1.5], [1167, 2.9, 1.5], [1288, 2.9, 1.5], [1289, 2.2, 1.5], [1379, 2.2, 1.5], [1380, 5.95, 1.5], [1510, 5.95, 1.5],
  [1511, 12, -10], [1590, -1, -10], [1591, 16, 1.5], [1665, 7.05, 1.5], [1675, 5.95, 1.5], [1718, 5.95, 1.5],
];
/** Ceratosaurus, faces right; visible only in CERATO_VIS */
export const CERATO_WAY: Way[] = [
  [0, -8, 2.4], [1289, -8, 2.4], [1335, -2.8, 2.4], [1453, -2.8, 2.4], [1511, -7, -8], [1590, 6, -8], [1591, -1.6, 2.4], [1640, -1.6, 2.4], [1700, -10, 2.4], [1718, -12, 2.4],
];
export const CERATO_VIS: [number, number][] = [[1289, 1454], [1511, 1700]];
export const ALLO_HIDE: [number, number][] = [[1454, 1511]];
/** the Ceratosaurus turns to leave at this frame (squash through zero over 8 f) */
export const CERATO_FLIP = 1640;
export const alloAt = (f: number) => ({ x: lin(ALLO_WAY, f, 1), z: lin(ALLO_WAY, f, 2), dir: -1, squash: 1 });
export const ceratoAt = (f: number) => ({
  x: lin(CERATO_WAY, f, 1), z: lin(CERATO_WAY, f, 2), dir: f >= CERATO_FLIP ? -1 : 1,
  squash: f >= CERATO_FLIP - 4 && f < CERATO_FLIP + 4 ? Math.max(0.08, Math.abs((f - CERATO_FLIP + 0.5) / 4)) : 1,
});
export const alloVisible = (f: number) => !ALLO_HIDE.some(([a, b]) => f >= a && f < b);
export const ceratoVisible = (f: number) => CERATO_VIS.some(([a, b]) => f >= a && f < b);

/** wide framing for a vertical frame: two ~6 m animals need ~12 m of width (fov 56 at ~20 m) */
const ws = (f0: number, lx: number, lz: number, d: number, o: CO = {}) => cm(f0, P(lx, 2.6, lz + d), P(lx, 0.3, lz), { fov: 56, ...o });
/** close framing on a point of the plain, from the front, `d` metres away (close-ups 2.5-4.5 m) */
const cl = (f0: number, p: V3, d: number, h: number, o: CO = {}) => cm(f0, [p[0] + 0.5, p[1] + h, p[2] + d], p, { fov: 40, ...o });

const RAW: Omit<ShotDef, "id">[] = [
  // 1 hook: Allosaurus jaws on the dead one's toe, chewing; freezes and glances at camera on "toes" (104)
  S(0, 116, "plain", "hook", [K(0, cm(0, P(3.9, 0.8, 7.6), P(3.5, 1.0, 1.3), { fov: 44, rate: 0.0025, roll: 0.07 }))], { dof: 13 }),
  // 2 "This was about 152 million years ago, in the Late Jurassic, in what is now western Colorado."  crane over the dry floodplain
  S(116, 266, "plain", "crane", [K(116, cm(116, P(-14, 9, 22), P(2, 0.5, 1), { fov: 50, rate: 0.0012 })),
    K(150, track(150, 266, P(-14, 9, 22), P(-6, 4.5, 18), P(2, 0.5, 1), P(3, 1.0, 2), { fov: 50 }), 116)], { dof: 0 }),
  // 3 "The river was low and a few carcasses lay out on the floodplain."  low tracking along the riverbed
  S(266, 343, "plain", "track", [K(266, track(266, 343, P(15, 1.3, 14), P(7, 1.3, 14), P(14, 1.0, 3.5), P(7, 1.0, 3.5), { fov: 56 }))], { dof: 2 }),
  // 4 "The Allosaurus lowered its head through the ferns."
  S(343, 408, "plain", "ferns", [K(343, cm(343, P(5.6, 0.9, 8.4), P(4.4, 1.2, 2.4), { fov: 46, rate: 0.0018, roll: -0.07 }))], { dof: 11 }),
  // 5 "Most of the meat on the carcass was already gone."  ribs, sniff, wince ~450
  S(408, 468, "plain", "sniff", [K(408, cm(408, P(0.1, 0.55, 6.4), P(-0.15, 0.6, 1.3), { fov: 40, rate: 0.002, roll: 0.07 })),
    K(448, cm(448, P(0.1, 0.55, 5.9), P(-0.15, 0.6, 1.3), { fov: 40, rate: 0.002, roll: 0.07 }), 22)], { dof: 12 }),
  // 6 "It tugged at the foot until its teeth scraped bone."  scrape 516
  S(468, 536, "plain", "tug", [K(468, cm(468, P(4.2, 0.8, 7.2), P(3.8, 1.0, 1.3), { fov: 44, rate: 0.002, roll: -0.07 }))], { dof: 13 }),
  // 7 kitchen "At two in the morning, you open the fridge and find one last cold chicken wing behind the mustard."
  S(536, 656, "kitchen", "fridge", [K(536, cm(536, KT(0.2, 1.3, 3.4), KT(0, 1.1, 0), { fov: 40, rate: 0.0015 })),
    K(585, cm(585, KT(0.45, 1.14, 0.3), KT(0.17, 1.05, -0.2), { fov: 34, rate: 0.0015, roll: 0.07 }), 40)], { dof: 9, focus: KT(0.17, 1.05, -0.2) }),
  // 8 "You gnaw it down to the cartilage."  the human in the fridge light
  S(656, 698, "kitchen", "gnaw", [K(656, cm(656, KT(0.4, 1.5, 4.2), KT(0.1, 1.4, 1.2), { fov: 32, rate: 0.002, roll: -0.05 }))], { dof: 12 }),
  // 9 "There's little meat on a toe, so tooth marks there suggest the better cuts were already gone."  match cut to the toe, pull back to the bare carcass
  S(698, 825, "plain", "pullback", [K(698, cm(698, P(3.6, 0.45, 6.4), P(3.3, 0.55, 1.3), { fov: 40, rate: 0.002, roll: 0.07 })),
    K(745, cm(745, P(2.5, 3.0, 15), P(1.5, 0.7, 1.2), { fov: 44, rate: 0.0012 }), 70)], { dof: 6 }),
  // 10 table "About three in ten of the more than 2,000 fossils surveyed ..."  slow pan along row 1
  S(825, 1000, "table", "row1", [K(825, track(825, 1000, TB(-0.28, 1.1, 0.55), TB(0.12, 1.1, 0.55), TB(-0.28, 0.77, -0.1), TB(0.12, 0.77, -0.1), { fov: 36, roll: 0.07 }))],
    { dof: 11, focus: (f) => TB(-0.28 + 0.4 * glide((f - 825) / 175), 0.77, -0.15) }),
  // 11 "Other dinosaur sites in the comparison had zero to four percent."  slide to the clean second row, row 1 soft behind
  S(1000, 1091, "table", "row2", [K(1000, track(1000, 1091, TB(-0.28, 0.98, 0.65), TB(0.25, 0.98, 0.65), TB(-0.28, 0.78, 0.15), TB(0.25, 0.78, 0.15), { fov: 36, roll: -0.07 }))],
    { dof: 13, focus: (f) => TB(-0.28 + 0.53 * glide((f - 1000) / 91), 0.78, 0.15) }),
  // 12 "One of the marked fossils is an Allosaurus toe claw."  hero close, slow orbit
  S(1091, 1167, "table", "claw", [K(1091, track(1091, 1167, TB(0.45, 0.95, 0.45), TB(0.85, 0.95, 0.4), TB(0.6, 0.8, 0), TB(0.6, 0.8, 0), { fov: 34, roll: 0.06 }))],
    { dof: 14, focus: TB(0.6, 0.78, 0) }),
  // 13 "Bites on scraps like that point to scavenging."  picking scraps off the carcass
  S(1167, 1230, "plain", "scraps", [K(1167, cm(1167, P(0.1, 0.55, 6.4), P(-0.15, 0.6, 1.3), { fov: 40, rate: 0.002, roll: -0.07 }))], { dof: 10 }),
  // 14 "How the animal died is still an open question."  deadpan wide, carcass and Allosaurus
  S(1230, 1289, "plain", "open", [K(1230, cm(1230, P(1.8, 2.2, 17), P(1.8, 0.9, 1), { fov: 50, rate: 0.0012 }))], { dof: 0 }),
  // 15 "Ceratosaurus, or an even bigger meat eater, could have left some of the marks."  cerato steps in 1295, shadow 1335
  S(1289, 1380, "plain", "cerato", [K(1289, cm(1289, P(-0.4, 6.2, 14.5), P(-0.4, 0.5, 1), { fov: 50, rate: 0.0012, roll: 0.07 }))], { dof: 0 }),
  // 16 "If an Allosaurus did the chewing, that's cannibalism."  dead foot, then its own foot ~1420
  S(1380, 1454, "plain", "own", [K(1380, cm(1380, P(5.6, 1.5, 13.5), P(5.0, 1.3, 1.5), { fov: 50, rate: 0.0018, roll: -0.07 }))], { dof: 8 }),
  // 17 golden "Food may have been scarce in a dry season."  low sun over cracked mud, empty
  S(1454, 1510, "plain", "dry", [K(1454, track(1454, 1510, P(-8, 0.6, 10), P(-6, 0.7, 10), P(-14, 0.8, -4), P(-12, 0.8, -4), { fov: 50 }))], { dof: 0, x: 10 }),
  // 18 "Slow burial could also help explain all those marks."  time-lapse over the carcass
  S(1510, 1591, "plain", "burial", [K(1510, cm(1510, P(-4, 1.8, 11), P(0.5, 0.6, 1), { fov: 46, rate: 0.0014, roll: 0.06 }))], { dof: 0 }),
  // 19 "A carcass lying out on the floodplain gives passing dinosaurs time to keep picking at it."  finale, glide to the toe
  S(1591, 1718, "plain", "finale", [K(1591, ws(1591, 1.8, 1, 20, { rate: 0.001 })),
    K(1655, cm(1655, P(3.6, 0.45, 6.4), P(3.3, 0.55, 1.3), { fov: 40, rate: 0.002, roll: -0.06 }), 40)], { dof: 3 }),
];
export const SHOTS: ShotDef[] = RAW.map((s, i) => ({ id: i + 1, ...s }));
export const XFADE: Record<number, number> = Object.fromEntries(SHOTS.filter((s) => s.x).map((s) => [s.id, s.x!]));
export const FLASH_AT = EV.flash;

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
const KICKS: [number, number][] = [[EV.scrape / FPS, 1.0], [840 / FPS, 0.5], [EV.shadow / FPS, 1.4]];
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
