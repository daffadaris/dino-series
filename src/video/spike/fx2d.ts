// Flat effect cards for the Spike short, all drawn with the toon Pen (no text): thumb, thumbtack, cork dent, force arrows,
// point glow, caudal vertebra (hole, new bone, infection, fossil recolour), ghost spike, ripples, x-ray inset frame, sparkle.
// Pure functions of their args.
import { Pen, INK } from "../kit/toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
const bez = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const o: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; o.push([s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]); }
  return o;
};
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const mixHex = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("");
};
const lumpy = (cx: number, cy: number, r: number, bump: number, seed: number, n = 16): P2[] =>
  Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, rr2 = r * (1 + bump * (rnd(i, seed) - 0.5)); return [cx + rr2 * Math.cos(a), cy + rr2 * Math.sin(a)] as P2; });

/** cartoon thumb pointing DOWN, pad at the bottom centre (150, 490); canvas 300 x 500 */
export const fxThumb = (p: Pen) => {
  const body = [...bez([78, 0], [58, 250], [84, 420]), ...bez([84, 420], [150, 535], [216, 420]), ...bez([216, 420], [242, 250], [222, 0])];
  p.poly(body, "#f0b88a", 12);
  p.clip(body, () => { p.ell(240, 330, 70, 220, "#d89564", 0); });
  p.poly(rr(82, 300, 142, 412, 26), "#f7d9c4", 8);
  p.ell(112, 340, 8, 20, "#ffffff", 0);
  p.arc(150, 160, 70, 14, 10, 170, 6); p.arc(150, 195, 62, 12, 10, 170, 6);
  p.ell(168, 440, 38, 18, "#f7caa5", 0);
};
/** thumbtack standing on its pin, pin tip at the bottom (60, 156); canvas 120 x 160 */
export const fxTack = (p: Pen) => {
  p.poly([[52, 70], [68, 70], [60, 156]], "#cfd5de", 6);
  p.poly(rr(12, 46, 108, 70, 10), "#b83a2e", 8);
  p.poly([[30, 48], [38, 20], [82, 20], [90, 48]], "#e0523f", 8);
  p.ell(48, 30, 9, 5, "#ffd7cc", 0);
};
/** dent in the cork seen from above (flat on the board); canvas 200 x 120 */
export const fxCorkDent = (p: Pen) => {
  p.ell(100, 60, 84, 48, "#9c6b3a", 8);
  p.ell(100, 66, 56, 28, "#7e5128", 0);
  p.arc(100, 60, 66, 34, 200, 320, 6, "#e4c08c");
};
/** force arrows from the thumb (top) to the cork (bottom). spread 0 = parallel across the thumb width, 1 = all funnelled into one point; canvas 400 x 200 */
export const fxForceArrows = (p: Pen, spread: number) => {
  const n = 7, col = "#ff8a2a";
  for (let i = 0; i < n; i++) {
    const x0 = 70 + (260 * i) / (n - 1), x1 = x0 + (200 - x0) * spread, y0 = 8, y1 = 190;
    const dx = x1 - x0, dy = y1 - y0 - 30, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    p.line([[x0, y0], [x1 - ux * 6, y1 - 30 - uy * 6]], col, 12);
    const tx = x1, ty = y1, bx = tx - ux * 34, by = ty - uy * 34;
    p.poly([[tx, ty], [bx - uy * 18, by + ux * 18], [bx + uy * 18, by - ux * 18]], col, 7);
  }
};
/** soft hot point (additive-looking glow); canvas 256 x 256 */
export const fxPointGlow = (p: Pen) => {
  const g = p.g, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,250,220,1)"); r.addColorStop(0.25, "rgba(255,190,90,0.85)"); r.addColorStop(1, "rgba(255,120,40,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
};
/** caudal vertebra seen from behind: centrum, neural spine, transverse process (right) with a hole at (500, 275); canvas 600 x 600 */
export const fxVertebra = (p: Pen, o: { hole?: boolean; newBone?: number; infection?: number; fossil?: number }) => {
  const f = o.fossil ?? 0, nb = o.newBone ?? 0, inf = o.infection ?? 0;
  const B = mixHex("#f3e8c9", "#a8743f", f), S = mixHex("#cdbb8c", "#7a4e28", f), NB = mixHex("#fbf3dc", "#c28a52", f);
  p.poly([[240, 340], [170, 300], [70, 250], [48, 300], [120, 330], [200, 420]], S, 12);                // left process (behind)
  p.poly([[285, 270], [272, 50], [318, 40], [334, 270]], B, 12);                                            // neural spine
  p.poly([[390, 320], [460, 240], [560, 215], [585, 285], [510, 330], [400, 410]], B, 12);                  // right transverse process
  p.ell(300, 360, 125, 108, B, 12);                                                                         // centrum
  p.ell(300, 362, 66, 56, S, 8); p.ell(300, 362, 30, 24, mixHex(S, "#000000", 0.25), 0);
  if (o.hole !== false) {
    if (nb > 0) p.poly(lumpy(500, 275, 24 + nb * 30, 0.25, 3), NB, 10);                                      // new bone ring grows around the hole
    if (inf > 0.02) {
      p.g.globalAlpha = Math.min(1, inf * 1.4);
      p.poly(lumpy(500, 275, 24 + nb * 30 + 12, 0.45, 8, 22), null, 0);
      p.g.lineWidth = 11; p.g.strokeStyle = "#c0463a"; p.g.lineJoin = "round"; p.g.stroke();
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 24 + nb * 30 + 20; p.dot(500 + r * Math.cos(a), 275 + r * Math.sin(a), 6 + 3 * rnd(i), "#e36a55"); }
      p.g.globalAlpha = 1;
    }
    p.ell(500, 275, 24, 22, "#1c1420", 8);
  }
};
/** translucent spike for the fit: tip at (40, 40), base toward (250, 250); canvas 300 x 300 */
export const fxGhostSpike = (p: Pen) => {
  const u = 0.7071, w = 34;
  const pts: P2[] = [[40, 40], [250 + u * w, 250 - u * w], [250 - u * w, 250 + u * w]];
  p.g.globalAlpha = 0.62;
  p.poly(pts, "#d6ecff", 9);
  p.poly([[40, 40], [150, 130], [120, 160]], "#ffffff", 0);
  p.g.globalAlpha = 1;
};
/** ripple ring for feet in the shallows (flat on the water); u 0..1; canvas 256 x 256 */
export const fxRipple = (p: Pen, u: number) => {
  const g = p.g;
  for (const k of [0, 0.35]) {
    const t = Math.max(0, Math.min(1, u - k) / (1 - k));
    if (t <= 0) continue;
    g.globalAlpha = 1 - t; g.strokeStyle = "#f2fbff"; g.lineWidth = 8 * (1 - t) + 2;
    g.beginPath(); g.ellipse(128, 128, 14 + 108 * t, 9 + 70 * t, 0, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
};
/** rounded dark panel with a light inner border (x-ray inset frame); canvas 400 x 400 */
export const fxXrayInset = (p: Pen) => {
  p.poly(rr(12, 12, 388, 388, 44), "#1d3350", 12);
  p.path(rr(30, 30, 370, 370, 32), true); p.g.lineWidth = 5; p.g.strokeStyle = "#9fd0ff"; p.g.stroke();
  for (let y = 60; y < 360; y += 30) { p.g.globalAlpha = 0.12; p.g.fillStyle = "#9fd0ff"; p.g.fillRect(36, y, 328, 4); }
  p.g.globalAlpha = 1;
};
export const fxSparkle = (p: Pen) => p.poly([[80, 4], [95, 62], [156, 80], [95, 98], [80, 156], [65, 98], [4, 80], [65, 62]], "#fff6c4", 6);
void INK;
