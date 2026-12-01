// Flat effect cards for the Toes short, drawn with the toon Pen (no text): chicken wing (gnawed down), bone chips, the big
// passing predator shadow, drifting sand. Pure functions of their args.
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

/** chicken wing held upright (meaty end up, bone end down) by a fist, sleeve below; meat 1 = whole wing .. 0 = bare bone and cartilage; canvas 200 x 440 */
export const fxWing = (p: Pen, meat: number) => {
  const m = Math.max(0, Math.min(1, meat));
  p.poly([[78, 262], [122, 262], [136, 440], [64, 440]], "#8fb0dc", 9);                              // sleeve
  p.poly([[88, 120], [112, 120], [118, 284], [100, 296], [82, 284]], "#f7f0dc", 9);                 // bone shaft
  p.ell(86, 292, 14, 11, "#f7f0dc", 8); p.ell(116, 292, 14, 11, "#f7f0dc", 8);                       // knobs
  if (m > 0.05) {
    const r = 0.35 + 0.65 * m, cy = 120 - 30 * m;
    p.poly(lumpy(100, cy, 62 * r, 0.25, 4, 18).map(([x, y]) => [100 + (x - 100) * 0.95, cy + (y - cy) * 1.15] as P2), "#c9782f", 10);
    p.ell(86, cy - 12 * r, 18 * r, 10 * r, "#e8a354", 0);
    p.arc(112, cy + 6 * r, 30 * r, 22 * r, 20, 130, 5, "#8a4a1c");
  }
  p.ell(100, 120, 22, 14, "#fbe9c8", 7);                                                             // cartilage cap
  p.ell(100, 238, 30, 26, "#f5c9a0", 8); p.stroke([[84, 232], [116, 232]], 4, INK); p.stroke([[86, 244], [114, 244]], 4, INK); // fist
};
/** chips and scratch lines flying off a scraped bone; u 0..1; canvas 400 x 400 */
export const fxChips = (p: Pen, u: number) => {
  const d = 30 + 150 * (1 - (1 - u) ** 2);
  for (let i = 0; i < 9; i++) {
    const a = rad(-170 + 20 * i + 16 * rnd(i, 2)), r = d * (0.6 + 0.6 * rnd(i, 5)), s = (16 + 14 * rnd(i, 9)) * (1 - 0.5 * u);
    const x = 200 + r * Math.cos(a), y = 230 + r * Math.sin(a) + 90 * u * u;
    p.poly([[x - s, y], [x, y - s * 0.7], [x + s * 0.8, y + s * 0.2], [x - s * 0.1, y + s * 0.8]], "#f7f0dc", 6);
  }
  if (u < 0.6) for (const k of [-1, 0, 1]) p.stroke([[120 + 14 * k, 250 + 30 * k], [280 + 14 * k, 210 + 30 * k]], 7, INK);
};
/** soft dark theropod shadow seen from above, head to the right, length 380 of 512, for a flat card; canvas 512 x 256 */
export const fxBigShadow = (p: Pen) => {
  const g = p.g;
  g.save(); g.filter = "blur(3px)"; g.fillStyle = "rgba(10,6,24,0.92)";
  g.beginPath(); g.ellipse(250, 128, 110, 44, 0, 0, Math.PI * 2); g.fill();                       // body
  g.beginPath(); g.moveTo(150, 112); g.lineTo(18, 124); g.lineTo(150, 146); g.fill();            // tail
  g.beginPath(); g.ellipse(395, 118, 58, 20, -0.12, 0, Math.PI * 2); g.fill();                    // neck + head
  g.beginPath(); g.moveTo(420, 108); g.lineTo(492, 116); g.lineTo(424, 134); g.fill();
  for (const [x, y] of [[225, 60], [265, 198]]) { g.beginPath(); g.ellipse(x, y, 16, 34, 0, 0, Math.PI * 2); g.fill(); } // legs
  g.restore();
};
/** soft drifting sand puff (see-through), seeded; canvas 300 x 300 */
export const fxSand = (p: Pen, seed: number) => {
  const g = p.g;
  for (let i = 0; i < 6; i++) {
    const x = 70 + 160 * rnd(i, seed), y = 150 + 50 * (rnd(i, seed + 3) - 0.5), r = 50 + 40 * rnd(i, seed + 7);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(226,196,148,0.55)"); gr.addColorStop(1, "rgba(226,196,148,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 300, 300);
  }
};
void mixHex; void bez; void rr;
