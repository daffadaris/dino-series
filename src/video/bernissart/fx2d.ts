// Flat effect cards for the Bernissart short, all drawn with the toon Pen (no text): Iguanodon mount + skull, telegram,
// cut-away bone with pyrite crystals, bottle (frost / ice / crack), thermometer, droplet, steam, bubble, sparkle, chunk,
// crate, horse, wagon, plaster block, lamp, tongs, knife, key, rope, bone heap, drip, soil, puddle. Pure functions of their args.
import { Pen, INK } from "./toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const BO = "#f3e8c9", BS = "#cdbb8c", GOLD = "#f2c230", GOLD_HI = "#ffe27a", GOLD_LO = "#b8860f";
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
/** quadratic bezier through a, k, b */
const bez = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const o: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; o.push([s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]); }
  return o;
};
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** limb bone: inked line with knobby ends */
const bone = (p: Pen, a: P2, b: P2, w: number, fill = BO) => {
  p.line([a, b], fill, w);
  for (const e of [a, b]) p.ell(e[0], e[1], w * 0.78, w * 0.7, fill, 8);
};

// ---------------- Iguanodon skeleton mount ----------------
/** skull drawn facing left around (230, 95) of the 700 x 720 mount canvas; dx, dy move it */
const skull = (p: Pen, dx = 0, dy = 0) => {
  p.rot = [0, 0, 0, dx, dy];
  p.poly([[128, 112], [150, 134], [190, 150], [250, 142], [300, 126], [286, 150], [222, 172], [160, 152]], BS, 9); // lower jaw
  p.poly([[126, 96], [160, 62], [230, 42], [292, 50], [320, 86], [302, 126], [250, 140], [190, 148], [150, 134], [128, 118]], BO, 10);
  p.ell(262, 82, 24, 22, INK, 8); p.ell(262, 82, 14, 13, BS, 0);
  p.ell(214, 92, 16, 11, INK, 6);
  p.ell(150, 100, 5, 4, INK, 0); // nostril
  for (let i = 0; i < 5; i++) p.stroke([[190 + i * 14, 142], [192 + i * 14, 152]], 5, INK); // cheek teeth
  p.rot = null;
};
/** upright 19th-century "kangaroo" mount, facing left, 700 x 720 (ground at y = 700; ~4.5 m tall, tail on the ground).
 *  crack 0..1: crack along the thigh bone; chunk: a piece is missing there; half: skull, arms and ribs already taken off */
export const fxIguanodon = (p: Pen, o: { crack?: number; chunk?: boolean; half?: boolean; noSkull?: boolean } = {}) => {
  const { crack = 0, chunk = false, half = false, noSkull = false } = o;
  // tail: tapered chain from the pelvis down to the ground and along it
  const tail = bez([500, 350], [610, 470], [692, 690], 12);
  tail.forEach((pt, i) => { if (i) p.line([tail[i - 1], pt], BO, 54 - i * 3.6); });
  p.stroke(tail.slice(1, 10).map(([x, y]) => [x - 8, y - 22] as P2), 5, BS);
  // far leg, then near leg
  bone(p, [420, 370], [350, 480], 26, BS); bone(p, [350, 480], [425, 612], 20, BS);
  p.line([[420, 684], [330, 698]], BS, 18); p.line([[420, 684], [348, 672]], BS, 16);
  p.poly(rr(380, 296, 530, 420, 40), BO, 10); p.ell(455, 350, 22, 26, BS, 6); // pelvis
  bone(p, [400, 370], [330, 470], 30); bone(p, [330, 470], [405, 610], 22);
  p.line([[400, 600], [398, 686]], BO, 22);
  for (const [tx, ty] of [[300, 698], [326, 676], [330, 698]] as P2[]) p.line([[398, 684], [tx, ty]], BO, 18);
  if (crack > 0) {
    const cr: P2[] = [[385, 382], [372, 398], [382, 408], [360, 420], [370, 432], [346, 450]];
    const n = Math.max(2, Math.ceil(cr.length * Math.min(1, crack)));
    p.stroke(cr.slice(0, n), 7, INK);
    if (chunk) {
      p.g.save(); p.g.globalCompositeOperation = "destination-out"; p.ell(358, 428, 15, 13, "#000", 0); p.g.restore();
      p.ell(358, 428, 15, 13, null, 6, 90, 300);
    }
  }
  // spine + neck
  const spine: P2[] = [[440, 322], [402, 262], [352, 206], [304, 152], [262, 112]];
  spine.forEach((pt, i) => { if (i) p.line([spine[i - 1], pt], BO, 46 - i * 5); });
  if (!half) {
    // ribcage
    p.poly([[398, 214], [392, 330], [360, 370], [320, 320], [316, 250], [350, 210]], "#f8f1dc", 10);
    for (let i = 0; i < 6; i++) p.stroke(bez([396, 222 + i * 22], [340 - i * 4, 232 + i * 28], [330 + i * 6, 262 + i * 18], 6), 7, BS);
    // arm with the thumb spike
    bone(p, [352, 250], [312, 340], 20); bone(p, [312, 340], [286, 398], 17);
    p.poly([[290, 392], [236, 424], [292, 420]], BO, 8);
    p.line([[292, 402], [262, 440]], BO, 11); p.line([[298, 404], [286, 448]], BO, 11);
  }
  if (!noSkull && !half) skull(p);
};

/** the skull alone on a 340 x 220 card (lowered on a rope), ring bolt on top */
export const fxSkull = (p: Pen) => {
  skull(p, -90, -20);
  p.ell(170, 28, 12, 12, null, 8); p.stroke([[170, 40], [170, 52]], 6, "#6a737d");
};

/** rope: a vertical twisted line, 40 x 400 */
export const fxRope = (p: Pen) => {
  p.stroke([[20, 0], [20, 400]], 14, INK); p.stroke([[20, 0], [20, 400]], 8, "#c9a86a");
  for (let y = 10; y < 400; y += 22) p.stroke([[14, y], [26, y + 10]], 3, "#8a6a3a");
};

/** pile of loose bones on the floor, 600 x 240 (base at y = 230) */
export const fxBoneHeap = (p: Pen) => {
  bone(p, [60, 200], [400, 205], 30); bone(p, [150, 160], [540, 190], 26, BS);
  for (let i = 0; i < 5; i++) p.stroke(bez([200 + i * 50, 120], [250 + i * 50, 70], [300 + i * 40, 150], 6), 14, BO);
  for (let i = 0; i < 6; i++) p.ell(120 + i * 70, 220, 26, 18, BO, 8);
  p.poly([[440, 200], [480, 150], [560, 160], [580, 210], [520, 228]], BO, 9); p.ell(530, 180, 12, 11, INK, 0);
};

// ---------------- bone cards ----------------
const cube = (p: Pen, cx: number, cy: number, s: number, tilt = 0) => {
  const d = s * 0.42, k = tilt * s * 0.2;
  p.poly([[cx - s / 2 + d, cy - s / 2 - d + k], [cx + s / 2 + d, cy - s / 2 - d + k], [cx + s / 2, cy - s / 2], [cx - s / 2, cy - s / 2]], GOLD_HI, Math.max(3, s * 0.07));
  p.poly([[cx + s / 2, cy - s / 2], [cx + s / 2 + d, cy - s / 2 - d + k], [cx + s / 2 + d, cy + s / 2 - d + k], [cx + s / 2, cy + s / 2]], GOLD_LO, Math.max(3, s * 0.07));
  p.poly([[cx - s / 2, cy - s / 2], [cx + s / 2, cy - s / 2], [cx + s / 2, cy + s / 2], [cx - s / 2, cy + s / 2]], GOLD, Math.max(3, s * 0.07));
  if (s > 30) for (let i = 1; i < 3; i++) p.stroke([[cx - s / 2 + 4, cy - s / 2 + (s * i) / 3], [cx + s / 2 - 4, cy - s / 2 + (s * i) / 3]], 2.5, GOLD_LO);
};

/** fossil "log" bone, 700 x 300: a round trunk-like shaft with a cut end showing rings, bark ridges and gold glints; clay
 *  covers its lower edge; gold = amount of pyrite specks 0..1 */
export const fxBoneLog = (p: Pen, o: { clay?: boolean; gold?: number } = {}) => {
  const { clay = false, gold = 0.6 } = o;
  const shaft = rr(70, 56, 650, 244, 78);
  p.poly(shaft, "#d9c89c", 12);
  p.clip(shaft, () => { p.poly([[40, 190], [700, 180], [700, 300], [40, 300]], "#b89f6c", 0); p.poly([[90, 70], [640, 70], [640, 96], [90, 96]], "#efe2bd", 0); });
  p.poly(shaft, null, 12);
  for (let i = 0; i < 7; i++) p.stroke(bez([170 + i * 70, 62], [186 + i * 70, 150], [166 + i * 70, 240], 6), 6, "#8a7448");
  p.ell(92, 150, 44, 92, "#ecdcb0", 11);
  for (const k of [0.7, 0.4]) p.ell(92, 150, 44 * k, 92 * k, null, 5);
  p.ell(92, 150, 7, 12, "#b89f6c", 0);
  for (let i = 0; i < Math.round(24 * gold); i++) p.ell(150 + rnd(i) * 470, 96 + rnd(i, 2) * 110, 5 + rnd(i, 3) * 8, 5 + rnd(i, 3) * 7, GOLD, 3.5);
  for (let i = 0; i < Math.round(6 * gold); i++) { const x = 190 + rnd(i, 7) * 400, y = 110 + rnd(i, 8) * 90; p.poly([[x, y - 20], [x + 5, y - 5], [x + 20, y], [x + 5, y + 5], [x, y + 20], [x - 5, y + 5], [x - 20, y], [x - 5, y - 5]], "#fff6b8", 2.5); }
  if (clay) {
    p.poly([[0, 300], [0, 236], [160, 222], [300, 244], [460, 230], [600, 214], [700, 196], [700, 300]], "#7a5a3c", 11);
    p.poly([[620, 240], [645, 150], [700, 140], [700, 250]], "#7a5a3c", 0);
    p.ell(90, 272, 40, 18, "#6b4a2e", 0); p.ell(330, 274, 50, 16, "#6b4a2e", 0); p.ell(560, 250, 36, 18, "#8a6a48", 0);
  }
};

/** chunk of bone with gold cubic crystals on it, 500 x 420 */
export const fxPyriteChunk = (p: Pen) => {
  p.poly([[40, 250], [70, 120], [180, 50], [330, 40], [450, 110], [470, 250], [400, 360], [240, 390], [100, 340]], "#cdb98c", 13);
  p.stroke([[110, 200], [220, 150], [330, 190]], 7, "#a8946a");
  const cs: [number, number, number][] = [[150, 160, 62], [300, 120, 80], [380, 230, 70], [210, 270, 90], [110, 290, 46], [330, 330, 52], [260, 200, 40], [420, 150, 40]];
  cs.forEach(([x, y, s], i) => cube(p, x, y, s, i % 2 ? 1 : -1));
};

/** cut-away bone on a table, 900 x 560: a window shows the inside. reveal 0..1 opens the window, grow 0..1 sizes the pyrite
 *  crystals (0.3 .. 1), crack 0..1 opens a split across the shaft */
export const fxCutBone = (p: Pen, o: { reveal?: number; grow?: number; crack?: number } = {}) => {
  const { reveal = 1, grow = 0, crack = 0 } = o;
  for (const [x, y] of [[140, 230], [140, 380], [760, 230], [760, 380]] as P2[]) p.ell(x, y, 80, 82, BO, 11);
  p.poly(rr(140, 170, 760, 440, 70), BO, 12);
  const wh = 150 * reveal;
  if (wh > 4) {
    const win = rr(260, 305 - wh, 640, 305 + wh, 28);
    p.poly(win, "#e6d2a0", 11);
    p.clip(win, () => {
      for (let i = 0; i < 22; i++) p.ell(270 + rnd(i) * 360, 305 + (rnd(i, 4) - 0.5) * 2 * wh, 7 + rnd(i, 5) * 8, 5 + rnd(i, 6) * 6, "#d4bd86", 0);
      const k = 0.3 + 0.7 * grow;
      [[330, 290, 56], [440, 340, 70], [540, 285, 62], [600, 345, 40], [390, 250, 36], [500, 240, 44], [300, 345, 38]].forEach(([x, y, s], i) => {
        if (Math.abs(y - 305) < wh) cube(p, x, y, s * k, i % 2 ? 1 : -1);
      });
    });
    p.poly(win, null, 11);
  }
  if (crack > 0.02) {
    const w = 6 + crack * 30, zz = (x: number, d: number): P2[] => [[x, 160], [x + d, 220], [x - d * 0.6, 280], [x + d, 340], [x - d, 400], [x, 450]];
    const a = zz(430 - w / 2, 10), b = zz(430 + w / 2, 10).reverse();
    p.poly([...a, ...b], "#3a2a30", 9);
  }
};

// ---------------- effects ----------------
/** telegram: paper strip with ruled text lines, a stamp and a torn edge, 300 x 380 */
export const fxTelegram = (p: Pen) => {
  const edge: P2[] = [];
  for (let i = 0; i <= 10; i++) edge.push([270 - i * 24, 350 + (i % 2 ? 18 : 0)]);
  p.poly([[30, 24], [270, 24], ...edge], "#fbf6e4", 11);
  p.poly(rr(50, 44, 250, 90, 8), "#d23b3b", 6);
  for (let i = 0; i < 7; i++) p.stroke([[52, 120 + i * 30], [248 - (i % 3) * 24, 120 + i * 30]], 7, "#6b6270");
  p.ell(220, 300, 28, 28, null, 8);
};

/** horse facing right, 520 x 460. ph 0..1 walk cycle */
export const fxHorse = (p: Pen, ph: number) => {
  const B = "#8a5a3a", D = "#4a3020";
  const leg = (hx: number, off: number, col: string) => {
    const s = Math.sin(rad(360 * (ph + off))), a = s * 0.55, lift = Math.max(0, Math.cos(rad(360 * (ph + off)))) * 26 * (s > 0 ? 0 : 1);
    const knee: P2 = [hx + 80 * Math.sin(a), 262 + 80 * Math.cos(a)], foot: P2 = [knee[0] + 86 * Math.sin(a * 0.3 - 0.1), Math.min(420, knee[1] + 86 * Math.cos(a * 0.3)) - lift];
    p.line([[hx, 262], knee, foot], col, 24);
    p.poly([[foot[0] - 16, foot[1]], [foot[0] + 18, foot[1]], [foot[0] + 20, foot[1] + 22], [foot[0] - 18, foot[1] + 22]], INK, 5);
  };
  leg(176, 0.5, D); leg(390, 0, D);
  p.poly([[130, 170], [100, 260], [120, 340], [150, 290]], D, 10); // tail
  p.ell(280, 210, 160, 82, B, 12); // body
  p.poly([[390, 160], [440, 60], [520, 40], [510, 110], [450, 160]], B, 12); // neck + head
  p.poly([[450, 60], [520, 40], [500, 20], [446, 36]], D, 8);
  p.poly([[500, 76], [516, 110], [470, 130], [466, 100]], "#a77650", 9); // muzzle
  p.ell(490, 62, 7, 7, INK, 0);
  p.poly([[390, 150], [420, 90], [440, 60], [452, 70], [430, 140]], D, 6); // mane
  p.stroke([[392, 170], [430, 240]], 10, "#c8323a"); // collar
  leg(150, 0.25, B); leg(364, 0.75, B);
};

/** plaster wagon facing right, 640 x 440: plank bed, three rows of white blocks, spoked wheels (ph 0..1 = 60 degrees) */
export const fxWagon = (p: Pen, ph: number) => {
  for (const [x, y] of [[90, 70], [210, 70], [330, 70], [150, 0], [270, 0]] as P2[]) {
    p.poly(rr(x, y + 30, x + 110, y + 150, 26), "#f2f0ea", 10);
    p.stroke([[x + 14, y + 70], [x + 96, y + 100]], 6, "#d9c9a0");
    p.stroke([[x + 40, y + 42], [x + 70, y + 140]], 6, "#d6d2c6");
  }
  p.poly(rr(60, 160, 580, 290, 14), "#8a5a3a", 12);
  for (let i = 1; i < 4; i++) p.stroke([[60, 160 + i * 32], [580, 160 + i * 32]], 4, "#5a3b2a");
  p.poly(rr(480, 100, 590, 112, 4), "#5a3b2a", 8); p.stroke([[500, 112], [500, 160]], 8, "#5a3b2a"); // seat
  p.stroke([[580, 250], [640, 244]], 14, "#5a3b2a");
  for (const cx of [170, 470]) {
    p.ell(cx, 350, 92, 92, "#7a5236", 12);
    for (let i = 0; i < 6; i++) { const a = rad(ph * 60 + i * 60); p.stroke([[cx, 350], [cx + 84 * Math.cos(a), 350 + 84 * Math.sin(a)]], 9, "#4a3020"); }
    p.ell(cx, 350, 70, 70, null, 7); p.ell(cx, 350, 16, 16, "#c8ccd3", 7);
  }
};

/** plaster block with a burlap strip and a bone end poking out, 400 x 300 */
export const fxPlasterBlock = (p: Pen) => {
  p.poly([[300, 90], [340, 40], [390, 56], [370, 110]], BO, 9);
  p.poly(rr(26, 70, 380, 276, 46), "#f4f2ec", 12);
  p.stroke([[60, 120], [180, 100], [320, 130]], 6, "#d6d2c6");
  p.stroke([[70, 220], [200, 236], [330, 214]], 6, "#d6d2c6");
  p.poly([[110, 70], [150, 70], [190, 276], [150, 276]], "#d9c9a0", 7);
  p.poly([[250, 72], [286, 72], [300, 274], [262, 274]], "#d9c9a0", 7);
};

/** oil lamp, 100 x 170 */
export const fxLamp = (p: Pen) => {
  p.ell(50, 24, 16, 16, null, 7);
  p.poly(rr(34, 40, 66, 64, 6), "#b8860f", 7);
  p.ell(50, 100, 34, 40, "#fff0b0", 8);
  p.poly([[50, 70], [62, 108], [50, 128], [38, 108]], "#ffb52a", 4);
  p.poly(rr(28, 132, 72, 160, 8), "#b8860f", 8);
};

/** four-point glitter star, 160 x 160 (draw with an hdr key so it blooms) */
export const fxSparkle = (p: Pen) => p.poly([[80, 4], [95, 62], [156, 80], [95, 98], [80, 156], [65, 98], [4, 80], [65, 62]], "#fff6b8", 0);

/** soft steam puff (use soft), 300 x 400 */
export const fxSteam = (p: Pen) => {
  for (const [x, y, r] of [[150, 300, 80], [120, 210, 64], [180, 140, 56], [140, 70, 44]] as const) p.ell(x, y, r, r * 0.9, "rgba(245,248,252,0.5)", 0);
};
/** soft mist blob, 400 x 240 */
export const fxMist = (p: Pen) => {
  const g = p.g.createRadialGradient(200, 120, 0, 200, 120, 190);
  g.addColorStop(0, "rgba(235,242,248,0.55)"); g.addColorStop(1, "rgba(235,242,248,0)");
  p.g.fillStyle = g; p.g.fillRect(0, 0, 400, 240);
};
/** glue / water bubble, 80 x 80 */
export const fxBubble = (p: Pen, col = "#f3ecd0") => { p.ell(40, 40, 30, 30, col, 6); p.ell(30, 30, 8, 6, "#ffffff", 0); };

/** broken-off crumb / chunk of bone, 120 x 100; col = fill (cream bone or gold flecks) */
export const fxChunk = (p: Pen, col = BO) => p.poly([[14, 60], [30, 20], [70, 8], [106, 34], [100, 78], [56, 92]], col, 9);

/** spark / click lines of the telegraph key, 260 x 200; u 0..1 */
export const fxClick = (p: Pen, u: number) => {
  for (let i = 0; i < 7; i++) {
    const a = rad(-170 + i * 28), r0 = 40 + 30 * u, r1 = r0 + 40 + 24 * (i % 2);
    p.stroke([[130 + r0 * Math.cos(a), 160 + r0 * 0.8 * Math.sin(a)], [130 + r1 * Math.cos(a), 160 + r1 * 0.8 * Math.sin(a)]], 9 - 4 * u, "#ffd84a");
  }
};
/** telegraph key on a brass base, 200 x 160; down = lever pressed */
export const fxKey = (p: Pen, down = 0) => {
  p.poly(rr(30, 110, 170, 148, 10), "#b8860f", 8);
  p.stroke([[50, 106 + down * 8], [160, 90 + down * 14]], 12, INK); p.stroke([[50, 106 + down * 8], [160, 90 + down * 14]], 6, "#c8ccd3");
  p.ell(54, 98 + down * 8, 17, 17, "#3b2a22", 6);
  p.stroke([[100, 108], [100, 116]], 8, INK);
};

/** big water drop with a shine, 200 x 280 */
export const fxDroplet = (p: Pen) => {
  p.poly([[100, 14], [168, 130], [172, 190], [136, 252], [100, 266], [64, 252], [28, 190], [32, 130]], "#8fd2f4", 12);
  p.stroke([[66, 170], [62, 200], [74, 224]], 10, "#e9f7ff");
};
/** water drop, 100 x 140 */
export const fxDrop = (p: Pen) => p.poly([[50, 8], [86, 78], [78, 118], [50, 132], [22, 118], [14, 78]], "#8fd2f4", 8);
/** condensation streak with a drop at the end (use soft), 80 x 300 */
export const fxStreak = (p: Pen) => {
  p.stroke([[40, 6], [40, 250]], 14, "rgba(190,225,245,0.8)");
  p.ell(40, 262, 24, 32, "rgba(200,232,248,0.95)", 0);
};
/** flat water puddle (drawn top-down), 400 x 250 */
export const fxPuddle = (p: Pen) => { p.ell(200, 125, 190, 112, "#7ec4ec", 0); p.ell(150, 100, 70, 22, "#c5e7f8", 0); };

/** thermometer, 160 x 420; lvl 0..1 mercury height */
export const fxThermometer = (p: Pen, lvl: number) => {
  p.poly(rr(60, 20, 100, 320, 20), "#f6f2e6", 11);
  p.ell(80, 350, 44, 44, "#e03a3a", 11);
  const top = 330 - 280 * lvl;
  p.poly([[72, 340], [88, 340], [88, top], [72, top]], "#e03a3a", 0);
  for (let i = 0; i < 7; i++) p.stroke([[100, 60 + i * 38], [i % 2 ? 118 : 130, 60 + i * 38]], 5);
};

/** wooden crate, 400 x 320 (base at y = 310) */
export const fxCrate = (p: Pen) => {
  p.poly(rr(20, 20, 380, 310, 10), "#b48a55", 13);
  for (const y of [112, 210]) p.stroke([[24, y], [376, y]], 5, "#7a5a36");
  p.stroke([[40, 36], [360, 296]], 22, INK); p.stroke([[40, 36], [360, 296]], 14, "#9a7442");
  p.stroke([[360, 36], [40, 296]], 22, INK); p.stroke([[360, 36], [40, 296]], 14, "#9a7442");
  p.ell(60, 56, 6, 6, "#c8ccd3", 3); p.ell(340, 56, 6, 6, "#c8ccd3", 3); p.ell(60, 276, 6, 6, "#c8ccd3", 3); p.ell(340, 276, 6, 6, "#c8ccd3", 3);
};

/** long tongs holding a bone, 200 x 480 (bone at the bottom, handle on top) */
export const fxTongs = (p: Pen) => {
  p.stroke([[80, 10], [96, 400]], 20, INK); p.stroke([[120, 10], [104, 400]], 20, INK);
  p.stroke([[80, 10], [96, 400]], 10, "#6a737d"); p.stroke([[120, 10], [104, 400]], 10, "#6a737d");
  p.line([[60, 420], [140, 420]], BO, 30); p.ell(56, 420, 26, 28, BO, 8); p.ell(144, 420, 26, 28, BO, 8);
};
/** scraping knife, 200 x 80 (blade left, handle right) */
export const fxKnife = (p: Pen) => {
  p.poly([[10, 40], [120, 24], [124, 54]], "#d7dbe2", 7);
  p.poly(rr(120, 26, 190, 54, 10), "#8a5a3a", 7);
};

/** glass bottle full of water, 200 x 420. frost 0..1 spreads over the glass, ice 0..1 bulges out of the neck, crack 0..1 splits it */
export const fxBottle = (p: Pen, frost: number, ice: number, crack: number) => {
  const water = "#4f9fd0", glass = "#8cc4cc";
  p.poly([[78, 60], [122, 60], [124, 170], [160, 200], [160, 392], [40, 392], [40, 200], [76, 170]], glass, 17);
  p.poly([[84, 74], [116, 74], [118, 172], [148, 200], [148, 384], [52, 384], [52, 200], [82, 172]], water, 0);
  p.poly(rr(70, 40, 130, 62, 6), "#e8f4fa", 9);
  if (frost > 0.02) {
    const f = Math.min(1, frost);
    p.clip([[84, 74], [116, 74], [118, 172], [148, 200], [148, 384], [52, 384], [52, 200], [82, 172]], () => {
      p.g.fillStyle = `rgba(232,246,255,${(0.6 * f).toFixed(2)})`; p.g.fillRect(40, 392 - 330 * f, 130, 330 * f);
      for (let i = 0; i < 9; i++) p.stroke([[100 + (rnd(i) - 0.5) * 80, 384 - 300 * f * rnd(i, 3)], [100 + (rnd(i, 2) - 0.5) * 100, 384 - 300 * f * rnd(i, 4)]], 4, "#ffffff");
    });
  }
  if (ice > 0.02) {
    const b = Math.min(1, ice);
    p.poly([[80, 70], [120, 70], [110 + 26 * b, 50 - 46 * b], [100, 18 - 40 * b], [90 - 26 * b, 50 - 46 * b]], "#e6f6ff", 9);
  }
  if (crack > 0.02) {
    const pts: P2[] = [[100, 150], [86, 200], [112, 250], [84, 310], [108, 392]];
    p.stroke(pts.slice(0, Math.max(2, Math.ceil(pts.length * Math.min(1, crack)))), 6 + 6 * crack, INK);
  }
};

/** sharp irregular glass sliver, 120 x 100 */
export const fxSliver = (p: Pen) => p.poly([[6, 78], [70, 8], [112, 20], [58, 56], [22, 92]], "#a9dce0", 7);

/** soil / clay heap, 500 x 300, base at y = 285 */
export const fxSoil = (p: Pen) => {
  p.poly([[10, 285], [90, 140], [180, 70], [260, 30], [340, 80], [430, 150], [490, 285]], "#8a5d38", 12);
  p.poly([[180, 70], [260, 30], [340, 80], [300, 110], [220, 100]], "#a87648", 0);
  for (const [x, y] of [[120, 230], [250, 210], [380, 240], [200, 150], [320, 160]] as const) p.ell(x, y, 16, 10, "#6b4426", 0);
};
