// Timeline of "The Dinosaurs That Came With Fool's Gold" (Bernissart Iguanodons): shots timed to the voice words
// (words.json, 30 fps). Camera grammar from the cartoon-3d-short skill: smootherstep glides of 18-40 f, hard cuts on big
// jumps, every hold creeps in (0.15-0.35 %/f, ~0.6 %/f on punch words), 4-5 deg rolls on emphasis, impact kicks that flip
// sign every frame and decay over 7 f. Every visual reaction starts 0-3 f before its word.
// Four sets, each a closed group at its own world offset (PLACE); only the current shot's set is visible.
//   mine   : coal-mine chamber 12 x 10 m (x -6..6, z -5..5), ceiling 3.2 m, clay wall with the bone pocket at z = -5
//            (pocket x -1..3), timber shaft up from the corner (centre x -4.5, z 3.5, 2.4 m square, open at the bottom).
//   yard   : pithead in daylight, March 1878. Headframe at the origin (18 m), winding house (-10, -4),
//            telegraph office x 9.5..14.5, z -9..-4 with an open front at z = -4 (desk at (12, -6)), road along x at z 6..8.
//   hall   : the museum's Janlet Wing, x -18..28, z -9..9, 13 m tall, arched windows. 11 mounted Iguanodon skeletons
//            (cast cards on world plinths + iron frames): row A z = -2.5 at x -12, -7, -2, 3, 8, 13; row B z = 2.5 at
//            x -9.5, -4.5, 0.5, 5.5, 10.5. Workshop bay x 19..28 (bench (23, 0), glue vat (25, 0), soak tank (26, -4.5),
//            analogy table with freezer (21, -4), cut-away bone table (25.5, 0.6)). Stairs down at (-16.5, 7).
//   cellar : 1940 vault 10 x 8 m (x -5..5, z -4..4), 2.6 m tall, sandbags, damp, stairs down at (4, 3.5).
// World y = 0 is the floor of every set.
export const FPS = 30;
export const TOTAL = 1806; // voice 1788 f + 18 f tail
export const D0 = 0;
export type V3 = [number, number, number];

export type Place = "mine" | "yard" | "hall" | "cellar";
export const PLACE: Record<Place, V3> = { mine: [0, 0, 0], yard: [300, 0, 0], hall: [600, 0, 0], cellar: [900, 0, 0] };
const off = (p: Place) => (x: number, y: number, z: number): V3 => [PLACE[p][0] + x, PLACE[p][1] + y, PLACE[p][2] + z];
export const M = off("mine"), Y = off("yard"), H = off("hall"), C = off("cellar");

/** story events (frames) shared by world.ts and cast.ts */
export const EV = {
  glitter: 97,       // the "log" in the clay flashes gold ("gold" 99)
  pyriteDud: 382,    // miner's grin drops ("fool's" 384)
  tap: 474,          // telegraph key taps ("telegram" 477)
  crumbs: 520,       // crumbs fall from the bone on the museum bench ("deteriorating" 523)
  boil: 754,         // glue vat bubbles up ("boiling" 757)
  crack: 886,        // crack runs along a mounted bone ("crumble" 889)
  drop: 940,         // chunk falls off the mount ("frames" 942)
  inside: 1066,      // cut-away bone shows gold crystals inside ("inside" 1068)
  bottleIn: 1123,    // bottle goes into the freezer ("freezer" 1126)
  ice: 1163,         // water turns to ice ("ice" 1166)
  bottleCrack: 1182, // bottle splits ("room" 1184)
  grow: [1279, 1311] as [number, number], // crystals grow in the cut-away bone ("crystals" 1281 .. "apart" 1313)
  apart: 1311,
  glass: [1524, 1548] as [number, number], // glass cases come down over the mounts ("glass" 1528)
  bomb: 1687,        // bomb thud, dust falls in the cellar ("bombing" 1689)
  drip: 1718,        // drip lands on a crate ("damp" 1720)
};
/** 0..1: glass cases over the mounts (0 before the glass beat, 1 after) */
export const glassAt = (f: number) => smooth((f - EV.glass[0]) / (EV.glass[1] - EV.glass[0]));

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
export type Light = "day" | "golden" | "lamp" | "hall";
export type Era = 1878 | 1902 | 1935 | 1940;
export type ShotDef = {
  id: number; a: number; b: number; place: Place; light: Light; era: Era; crowd: string; keys: Key[]; dof?: number;
  focus?: V3 | ((f: number) => V3); x?: number; sunAz?: number; sunEl?: number;
};
const S = (a: number, b: number, place: Place, era: Era, crowd: string, keys: Key[], more: Partial<ShotDef> = {}): Omit<ShotDef, "id"> =>
  ({ a, b, place, era, crowd, keys, light: place === "yard" ? "day" : place === "hall" ? "hall" : "lamp", ...more });
const K = (f: number, s: (f: number) => Shot, dur?: number, cut?: boolean): Key => ({ f, s, dur, cut });
/** camera riding down the shaft, looking down past the timber lining */
const descend = (f: number): Shot => {
  const u = glide((f - 218) / 44), y = 40 + (3.4 - 40) * u;
  return { pos: M(-4.25, y, 3.35), look: M(-5.2, y - 9, 4.0), fov: 58, roll: 0 };
};

const RAW: Omit<ShotDef, "id">[] = [
  // 1-2 hook: "The story goes that miners in Belgium found what looked like a log full of gold."
  S(0, 58, "mine", 1878, "dig", [K(0, cm(0, M(2.6, 1.7, 3.8), M(0.4, 1.3, -4.2), { fov: 46, rate: 0.0025 }))], { dof: 6, focus: M(0.4, 1.4, -3.6) }),
  S(58, 110, "mine", 1878, "glitter", [K(58, cm(58, M(0.9, 1.3, -2.4), M(0.9, 1.0, -4.85), { fov: 40, rate: 0.0028, punch: 0.006, n: 30 }))], { dof: 14, focus: M(0.9, 1.0, -4.8) }),
  // 3 "The museum got eleven mounted dinosaurs out of it."  (white flash covers the cut)
  S(110, 175, "hall", 1902, "hallWide", [K(110, cm(110, H(-16, 4.5, 7.5), H(2, 3, 0), { fov: 50, rate: 0.0016 }))], { dof: 0 }),
  // 4 "By late March 1878,"
  S(175, 218, "yard", 1878, "pithead", [K(175, cm(175, Y(14, 1.8, 17), Y(0, 6.5, 0), { fov: 46, rate: 0.002, roll: -0.04 }))], { dof: 0, x: 8 }),
  // 5 "miners at Bernissart had found bones in a pocket of clay 322 metres down."
  S(218, 349, "mine", 1878, "bones", [K(218, descend), K(256, cm(256, M(-3.6, 1.7, 3.0), M(0.9, 1.0, -4.8), { fov: 48, rate: 0.0018 }), 24),
    K(296, cm(296, M(-0.4, 1.5, -1.2), M(0.9, 1.0, -4.8), { fov: 42, rate: 0.0024, punch: 0.006, n: 30 }), 30)], { dof: 8, focus: M(0.9, 1.0, -4.6) }),
  // 6 "The glitter was pyrite, or fool's gold."
  S(349, 402, "mine", 1878, "pyrite", [K(349, cm(349, M(0.5, 1.35, -3.0), M(0.9, 1.15, -4.6), { fov: 36, rate: 0.0028 })),
    K(380, cm(349, M(0.5, 1.35, -3.0), M(0.9, 1.15, -4.6), { fov: 36, rate: 0.003, roll: 0.045 }), 18)], { dof: 14, focus: M(0.9, 1.2, -4.4) }),
  // 7 "On the 12th of April, Gustave Arnaut warned the museum by telegram"
  S(402, 490, "yard", 1878, "telegraph", [K(402, cm(402, Y(12.4, 1.5, -1.8), Y(12, 1.2, -6.3), { fov: 40, rate: 0.0022 }))], { dof: 12, focus: Y(12, 1.3, -6.4), x: 6 }),
  // 8 "that the bones were already deteriorating."
  S(490, 547, "hall", 1878, "telegramRead", [K(490, cm(490, H(22, 1.7, 4.5), H(22.6, 1.3, 0.4), { fov: 40, rate: 0.0024, punch: 0.006, n: 25 }))], { dof: 12, focus: H(22.6, 1.4, 0.8), x: 6 }),
  // 9 "The crew dug out about 30 skeletons"
  S(547, 605, "mine", 1878, "plaster", [K(547, cm(547, M(-2.2, 1.6, 2.6), M(1, 0.8, -3), { fov: 46, rate: 0.002 }))], { dof: 6, focus: M(0.6, 0.9, -2.2), x: 6 }),
  // 10 "and hauled up nearly 600 blocks in plaster."
  S(605, 667, "yard", 1878, "wagons", [K(605, cm(605, Y(4, 2.2, 19), Y(2, 1.6, 6.5), { fov: 46, rate: 0.0016 }))], { dof: 4, x: 6 }),
  // 11 "Before mounting the first skeleton, preparators strengthened"
  S(667, 740, "hall", 1878, "workshop", [K(667, cm(667, H(22, 1.8, 6), H(23, 1.2, 0), { fov: 42, rate: 0.0022 }))], { dof: 10, focus: H(23, 1.3, 0.4), x: 8 }),
  // 12 "the bones with boiling carpenter's glue."
  S(740, 790, "hall", 1878, "glue", [K(740, cm(740, H(24.6, 1.6, 3.2), H(25, 1.0, 0.2), { fov: 40, rate: 0.0024, roll: -0.03, punch: 0.006, n: 25 }))], { dof: 12, focus: H(25, 1.1, 0.3) }),
  // 13 "In Brussels, the collection became a showpiece."
  S(790, 844, "hall", 1902, "visitors", [K(790, pan(790, 838, H(-3, 1.0, 7.5), H(-2, 1.6, 2.5), H(-2, 4.2, -2.5), { fov: 50 }))], { dof: 4, focus: H(-2.5, 1.5, 4.2), x: 8 }),
  // 14 "In the Janlet Wing, bones began"
  S(844, 886, "hall", 1902, "frames", [K(844, cm(844, H(-15, 8, 8), H(2, 2.5, 0), { fov: 48, rate: 0.0018 }))], { dof: 0 }),
  // 15 "to crumble while the skeletons were still up on their frames."
  S(886, 954, "hall", 1902, "crumble", [K(886, cm(886, H(3.8, 2.3, 3.2), H(3, 2.4, -2.5), { fov: 42, rate: 0.0024 })),
    K(938, cm(886, H(3.8, 2.3, 3.2), H(3, 2.4, -2.5), { fov: 42, rate: 0.003, roll: 0.045 }), 18)], { dof: 12, focus: H(3, 2.4, -2.3) }),
  // 16 "Luckily, the preparators had scraped out the pyrite they could see."
  S(954, 1032, "hall", 1878, "scrape", [K(954, cm(954, H(23, 1.5, 3.5), H(23.2, 1.1, 0.6), { fov: 38, rate: 0.0022 }))], { dof: 12, focus: H(23.2, 1.2, 0.7) }),
  // 17 "Unluckily, some of it was still inside the bones."
  S(1032, 1093, "hall", 1878, "inside", [K(1032, cm(1032, H(25.5, 1.3, 3.0), H(25.5, 1.25, 0.6), { fov: 34, rate: 0.0024, punch: 0.006, n: 30 }))], { dof: 14, focus: H(25.5, 1.25, 0.7) }),
  // 18 "A full bottle can split in the freezer"
  S(1093, 1150, "hall", 1878, "freezer", [K(1093, cm(1093, H(21, 1.4, -1.0), H(21, 1.0, -4), { fov: 38, rate: 0.0022 }))], { dof: 14, focus: H(21, 1.0, -3.8) }),
  // 19 "when water turns to ice and takes up more room."
  S(1150, 1194, "hall", 1878, "split", [K(1150, cm(1150, H(21.2, 1.15, -2.2), H(21, 1.0, -4), { fov: 34, rate: 0.003, punch: 0.006, n: 25 }))], { dof: 14, focus: H(21, 1.0, -3.9) }),
  // 20 "In damp air, leftover pyrite"
  S(1194, 1250, "hall", 1902, "damp", [K(1194, cm(1194, H(-7, 1.8, 8.3), H(-7, 3.4, -6), { fov: 46, rate: 0.0016 }))], { dof: 5, x: 6 }),
  // 21 "can produce acid and growing crystals that push the bone apart."
  S(1250, 1325, "hall", 1902, "crystals", [K(1250, cm(1250, H(25.5, 1.3, 2.6), H(25.5, 1.25, 0.6), { fov: 34, rate: 0.0026 }))], { dof: 14, focus: H(25.5, 1.25, 0.7) }),
  // 22 "Changes in temperature and humidity also strained the bone and glue."
  S(1325, 1412, "hall", 1902, "swings", [K(1325, cm(1325, H(3.5, 2.8, 4.5), H(3, 2.6, -2.5), { fov: 46, rate: 0.0018 }))], { dof: 6, focus: H(3, 2.4, -2.5) }),
  // 23 "The museum took the mounts apart,"
  S(1412, 1451, "hall", 1935, "dismantle", [K(1412, cm(1412, H(-9, 2.2, 6), H(-7, 2.0, -2.5), { fov: 46, rate: 0.0022 }))], { dof: 6, focus: H(-7, 1.8, -1.5), x: 6 }),
  // 24 "soaked the bones in alcohol and shellac,"
  S(1451, 1506, "hall", 1935, "soak", [K(1451, cm(1451, H(26, 1.8, -1), H(26, 0.8, -4.5), { fov: 42, rate: 0.0022 }))], { dof: 10, focus: H(26, 0.8, -4.3) }),
  // 25 "and put them behind glass to steady the temperature and humidity."
  S(1506, 1579, "hall", 1935, "glass", [K(1506, cm(1506, H(-1, 2.5, 9), H(-1, 3, -1), { fov: 48, rate: 0.0018 }))], { dof: 0 }),
  // 26 "In 1940, the museum sent the fool's gold"
  S(1579, 1640, "hall", 1940, "crates", [K(1579, cm(1579, H(-12, 2, 4), H(-16.5, 1.2, 7), { fov: 46, rate: 0.002 }))], { dof: 6, focus: H(-15.5, 1.2, 6.5), x: 8 }),
  // 27 "back underground to protect the dinosaurs from bombing."
  S(1640, 1703, "cellar", 1940, "cellar", [K(1640, cm(1640, C(3, 1.6, 3), C(-1, 0.9, -2), { fov: 46, rate: 0.002 }))], { dof: 6, focus: C(-0.8, 0.9, -1.6), x: 6 }),
  // 28 "The cellar was so damp they brought"
  S(1703, 1750, "cellar", 1940, "drip", [K(1703, cm(1703, C(0.8, 1.4, 1.5), C(-0.5, 1.0, -1.5), { fov: 38, rate: 0.0026 }))], { dof: 12, focus: C(-0.5, 1.0, -1.3) }),
  // 29 "the bones back upstairs before the war ended."
  S(1750, 1806, "hall", 1940, "return", [K(1750, cm(1750, H(-13, 2.0, 5.5), H(-16, 1.4, 7), { fov: 44, rate: 0.002 })),
    K(1772, cm(1772, H(-15, 6.5, 9), H(2, 3, 0), { fov: 50, rate: 0.0012 }), 32)], { dof: 0, x: 8 }),
];
export const SHOTS: ShotDef[] = RAW.map((s, i) => ({ id: i + 1, ...s }));
export const XFADE: Record<number, number> = Object.fromEntries(SHOTS.filter((s) => s.x).map((s) => [s.id, s.x!]));
export const FLASH_AT = 107;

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
const KICKS: [number, number][] = [[EV.drop / FPS, 0.9], [EV.bottleCrack / FPS, 1.0], [EV.apart / FPS, 0.6], [EV.bomb / FPS, 1.4]];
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
