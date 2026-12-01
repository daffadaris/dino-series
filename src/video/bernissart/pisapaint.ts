// Hand-painted Canvas2D textures of the four Bernissart sets (coal, clay, timber, cinder, parquet, plaster, sandbags,
// crates, damp brick ...). Dark seams everywhere (the toon look), seeded by ctex's rng so every frame is identical.
import * as THREE from "three";
import { ctex, jit, rng } from "./paint";

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const SEAM = "rgba(28,16,18,0.75)";
type G = CanvasRenderingContext2D;
const poly = (g: G, r: () => number, cx: number, cy: number, rad: number, fill: string, seam = SEAM, lw = 2.5) => {
  const n = 5 + Math.floor(r() * 3), a0 = r() * TAU;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + U(r, -0.25, 0.25), d = rad * U(r, 0.7, 1.1);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = seam; g.lineWidth = lw; g.stroke();
};
/** wraps a drawing so it tiles: draws at the 9 neighbouring offsets */
const wrap = (S: number, fn: (ox: number, oy: number) => void) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); };

/** near-black warm umber coal: angular chunks with dark seams and a few bright glints */
export const coalTex = () => ctex("coalT", 512, 512, (g, r) => {
  g.fillStyle = "#4a3426"; g.fillRect(0, 0, 512, 512);
  const cols = ["#3e2b20", "#55392a", "#33231a", "#614330", "#4a3425"];
  for (let i = 0; i < 150; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512), rad = U(r, 18, 52), c = jit(r, cols[i % 5], 0.12, 4, 0.1);
    wrap(512, (ox, oy) => { if (Math.abs(x + ox - 256) < 400 && Math.abs(y + oy - 256) < 400) poly(g, rng(Math.floor(x * 7 + y * 3) + i), x + ox, y + oy, rad, c); });
  }
  for (let i = 0; i < 90; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512);
    g.strokeStyle = r() < 0.6 ? "rgba(150,110,90,0.35)" : "rgba(205,170,140,0.25)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, 5, 16), y + U(r, -8, 8)); g.stroke();
  }
});

/** lighter grey-brown clay with lumps, pebbles and cracks */
export const clayTex = () => ctex("clayT", 512, 512, (g, r) => {
  g.fillStyle = "#c2a67f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512);
    g.fillStyle = jit(r, i % 2 ? "#d2b98f" : "#a88c66", 0.1, 3, 0.1);
    wrap(512, (ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, U(r, 30, 80), U(r, 14, 36), U(r, 0, 3), 0, TAU); g.fill(); });
  }
  for (let i = 0; i < 26; i++) {
    let x = U(r, 0, 512), y = U(r, 0, 512);
    g.strokeStyle = "rgba(55,40,32,0.6)"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += U(r, -22, 22); y += U(r, 8, 26); g.lineTo(x, y); }
    g.stroke();
  }
  for (let i = 0; i < 60; i++) poly(g, r, U(r, 0, 512), U(r, 0, 512), U(r, 5, 11), jit(r, "#b8a892", 0.1, 4, 0.1), "rgba(55,40,32,0.6)", 2);
});

/** dark wet timber planks (pit props, cap beams, shaft lining); seams every plank */
export const timberTex = (dark = false) => ctex(dark ? "timberD" : "timberL", 256, 256, (g, r) => {
  const base = dark ? "#5b3f2b" : "#8d6039";
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = jit(r, base, 0.14, 4, 0.12); g.fillRect(i * 32, 0, 30, 256);
    g.fillStyle = "rgba(25,12,8,0.75)"; g.fillRect(i * 32 + 30, 0, 2.5, 256);
    for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,20,10,0.3)"; g.lineWidth = 1.5; const x = i * 32 + U(r, 4, 26); g.beginPath(); g.moveTo(x, U(r, 0, 256)); g.lineTo(x + U(r, -2, 2), U(r, 0, 256)); g.stroke(); }
  }
});
/** the same boards laid horizontally */
export const timberH = () => ctex("timberH", 256, 256, (g, r) => {
  g.fillStyle = "#8a5d38"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = jit(r, "#8a5d38", 0.14, 4, 0.12); g.fillRect(0, i * 32, 256, 30);
    g.fillStyle = "rgba(25,12,8,0.75)"; g.fillRect(0, i * 32 + 30, 256, 2.5);
    for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(40,20,10,0.3)"; g.lineWidth = 1.5; const y = i * 32 + U(r, 4, 26); g.beginPath(); g.moveTo(U(r, 0, 256), y); g.lineTo(U(r, 0, 256), y + U(r, -2, 2)); g.stroke(); }
  }
});

/** cinder / coal dust ground (mine floor, pithead yard, road) */
export const cinderTex = () => ctex("cinderT", 512, 512, (g, r) => {
  g.fillStyle = "#54463d"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512);
    g.fillStyle = r() < 0.5 ? "rgba(34,26,24,0.4)" : "rgba(130,108,90,0.28)";
    wrap(512, (ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, U(r, 20, 70), U(r, 8, 26), U(r, 0, 3), 0, TAU); g.fill(); });
  }
  for (let i = 0; i < 160; i++) poly(g, r, U(r, 0, 512), U(r, 0, 512), U(r, 3, 8), jit(r, "#3a302b", 0.25, 5, 0.1), "rgba(20,14,14,0.6)", 1.5);
});
/** dull winter grass with bare patches */
export const winterGrassTex = () => ctex("winterG", 512, 512, (g, r) => {
  g.fillStyle = "#8f8a5c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    const x = U(r, 0, 512), y = U(r, 0, 512);
    g.fillStyle = jit(r, i % 3 ? "#a39c68" : "#74704a", 0.1, 4, 0.1);
    wrap(512, (ox, oy) => { g.beginPath(); g.ellipse(x + ox, y + oy, U(r, 20, 60), U(r, 8, 20), U(r, 0, 3), 0, TAU); g.fill(); });
  }
  for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(95,78,58,0.5)"; g.beginPath(); g.ellipse(U(r, 0, 512), U(r, 0, 512), U(r, 14, 40), U(r, 6, 16), U(r, 0, 3), 0, TAU); g.fill(); }
  for (let i = 0; i < 160; i++) { const x = U(r, 0, 512), y = U(r, 0, 512); g.strokeStyle = "rgba(60,58,34,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -4, 4), y - U(r, 6, 13)); g.stroke(); }
});
/** slag heap: grey clinker with rusty tints */
export const slagTex = () => ctex("slagT", 512, 512, (g, r) => {
  g.fillStyle = "#5b5a5c"; g.fillRect(0, 0, 512, 512);
  const cols = ["#4a4a4e", "#6a6866", "#575258", "#7a6a5e", "#444248"];
  for (let i = 0; i < 160; i++) { const x = U(r, 0, 512), y = U(r, 0, 512), c = jit(r, cols[i % 5], 0.1, 4, 0.1); wrap(512, (ox, oy) => { if (Math.abs(x + ox - 256) < 340 && Math.abs(y + oy - 256) < 340) poly(g, rng(Math.floor(x * 7 + y * 3) + i), x + ox, y + oy, 12 + (i % 5) * 5, c); }); }
});

/** ground-floor parquet: 2:1 boards alternating direction, 4 x 4 squares per tile */
export const parquetTex = () => ctex("parquetT", 512, 512, (g, r) => {
  const s = 128;
  for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) {
    const horiz = (bx + by) % 2 === 0;
    for (let k = 0; k < 4; k++) {
      g.fillStyle = jit(r, "#b27b46", 0.12, 4, 0.1);
      if (horiz) g.fillRect(bx * s, by * s + k * (s / 4), s, s / 4); else g.fillRect(bx * s + k * (s / 4), by * s, s / 4, s);
      g.fillStyle = SEAM;
      if (horiz) g.fillRect(bx * s, by * s + k * (s / 4), s, 2); else g.fillRect(bx * s + k * (s / 4), by * s, 2, s);
    }
    g.fillStyle = "rgba(25,12,8,0.85)"; g.fillRect(bx * s, by * s, s, 3); g.fillRect(bx * s, by * s, 3, s);
  }
});
/** stone flags (workshop bay, stairs, cellar floor) */
export const flagTex = (dark = false) => ctex(dark ? "flagD" : "flagL", 512, 512, (g, r) => {
  const base = dark ? "#6f675f" : "#cdc3b0", N = 4, s = 512 / N;
  g.fillStyle = "#3a322c"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    g.fillStyle = jit(r, base, 0.1, 3, 0.1); g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(255,255,255,0.07)"; g.beginPath(); g.ellipse(x * s + U(r, 10, s - 10), y * s + U(r, 10, s - 10), U(r, 10, 30), U(r, 4, 10), U(r, 0, 3), 0, TAU); g.fill(); }
  }
});
/** hall wall plaster (warm cream, mottled) */
export const plasterTex = () => ctex("plasterT", 256, 256, (g, r) => {
  g.fillStyle = "#e6d9bd"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,248,226,0.3)" : "rgba(170,150,115,0.14)"; g.beginPath(); g.ellipse(U(r, 0, 256), U(r, 0, 256), U(r, 14, 50), U(r, 8, 24), U(r, 0, 3), 0, TAU); g.fill(); }
});
/** the bright sky seen through an arched window (mullions painted in dark), 256 x 512 */
export const paneTex = () => ctex("paneT", 256, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#d6ecff"); gr.addColorStop(0.7, "#f4f9ff"); gr.addColorStop(1, "#fffbe9");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 7; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(U(r, 20, 236), U(r, 40, 460), U(r, 30, 70), U(r, 8, 18), 0, 0, TAU); g.fill(); }
  g.strokeStyle = "rgba(48,40,44,0.9)"; g.lineWidth = 6;
  for (const y of [150, 270, 390]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.stroke();
});
/** burlap sandbags: 3 rows of 4 bags with stitched seams */
export const sandbagTex = () => ctex("sandbagT", 256, 256, (g, r) => {
  g.fillStyle = "#3a2e22"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const x = i * 64 + (row % 2) * 32 - 32, y = row * 85;
    for (const ox of [0, 256]) {
      g.fillStyle = jit(r, "#bba37a", 0.1, 4, 0.12); g.beginPath(); g.ellipse(x + ox + 32, y + 42, 33, 40, 0, 0, TAU); g.fill();
      g.strokeStyle = SEAM; g.lineWidth = 3; g.stroke();
      g.strokeStyle = "rgba(90,70,45,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + ox + 12, y + 30); g.lineTo(x + ox + 52, y + 32); g.stroke();
    }
  }
});
/** wooden crate face: boards, edge battens and a diagonal brace */
export const crateTex = () => ctex("crateT", 256, 256, (g, r) => {
  g.fillStyle = "#a47a49"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5; i++) { g.fillStyle = jit(r, "#a98050", 0.1, 4, 0.1); g.fillRect(0, i * 51, 256, 49); g.fillStyle = "rgba(30,16,10,0.8)"; g.fillRect(0, i * 51 + 49, 256, 3); }
  g.fillStyle = "#7d5a34"; for (const x of [0, 226]) g.fillRect(x, 0, 30, 256);
  g.beginPath(); g.moveTo(30, 12); g.lineTo(226, 244); g.lineTo(226, 214); g.lineTo(60, 12); g.closePath(); g.fill();
  g.strokeStyle = SEAM; g.lineWidth = 3; g.strokeRect(1, 1, 254, 254); g.stroke();
  g.fillStyle = "#2a1c14"; for (const [x, y] of [[15, 20], [15, 236], [241, 20], [241, 236]]) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
});
/** cellar brick with damp dark patches and white salt bloom */
export const cellarBrickTex = () => ctex("cellarBrick", 512, 512, (g, r) => {
  g.fillStyle = "#2c1d19"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = 0; i < 9; i++) {
    const x = i * 64 + (row % 2) * 32 - 32;
    g.fillStyle = jit(r, "#9a5a42", 0.14, 5, 0.12); g.fillRect(x + 2, row * 32 + 2, 60, 28);
    g.fillRect(x + 2 + 512, row * 32 + 2, 60, 28);
  }
  for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(20,24,30,0.38)"; g.beginPath(); g.ellipse(U(r, 0, 512), U(r, 0, 512), U(r, 30, 80), U(r, 30, 90), U(r, 0, 3), 0, TAU); g.fill(); }
  for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(225,225,215,0.2)"; g.beginPath(); g.ellipse(U(r, 0, 512), U(r, 0, 512), U(r, 6, 20), U(r, 3, 9), 0, 0, TAU); g.fill(); }
});
/** soft dark damp blotch (alpha decal) */
export const dampTex = () => ctex("dampT", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(10,14,22,0.7)"); gr.addColorStop(0.7, "rgba(10,14,22,0.35)"); gr.addColorStop(1, "rgba(10,14,22,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
/** warm round glow for lamps (additive sprites) */
export const glowTex = () => ctex("glowT", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
/** frosty freezer interior */
export const frostTex = () => ctex("frostT", 256, 256, (g, r) => {
  g.fillStyle = "#9aabba"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(215,230,242,0.6)" : "rgba(110,140,170,0.4)"; g.beginPath(); g.ellipse(U(r, 0, 256), U(r, 0, 256), U(r, 8, 36), U(r, 4, 16), U(r, 0, 3), 0, TAU); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = U(r, 0, 256), y = U(r, 0, 256); g.strokeStyle = "rgba(225,235,245,0.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke(); }
});
export const _unused = THREE;
