#!/usr/bin/env node
// Contact sheet of dino poses: bundles src/video/kit/dinos.ts, draws in Remotion's headless Chrome. Out: out/kit/dinos-sheet*.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(ROOT, 'out', 'kit');
fs.mkdirSync(out, { recursive: true });
const r = await build({ entryPoints: [path.join(ROOT, 'src/video/kit/dinos.ts')], bundle: true, write: false, format: 'iife', globalName: 'Dinos', platform: 'browser' });
const toonJs = await build({ entryPoints: [path.join(ROOT, 'src/video/kit/toon.ts')], bundle: true, write: false, format: 'iife', globalName: 'Toon', platform: 'browser' });
const draw = `
const POSES = (s) => s.key === 'allo_dead' ? [
  ['bare0', {}], ['bare .5', { bare: 0.5 }], ['bare 1', { bare: 1 }],
  ['buried .5', { bare: 0.5, buried: 0.5 }], ['buried 1', { bare: 0.5, buried: 1 }], ['toeMarks 1', { bare: 1, toeMarks: 1 }],
  ['all 1', { bare: 1, buried: 1, toeMarks: 1 }], ['marks .5', { bare: 0.2, toeMarks: 0.5 }], ['bare1 buried1', { bare: 1, buried: 1 }],
] : s.key === 'cerato' ? [
  ['stand', {}], ['walk .25', { walk: 0.25 }], ['walk .75 limp', { walk: 0.75, limp: 0.8 }],
  ['crouch sneaky', { crouch: 0.8, expr: 'sneaky', walk: 0.5 }], ['lunge jaw', { lean: 1, jaw: 1, expr: 'hungry', tail: 0.5 }], ['shock', { expr: 'shock', jaw: 0.3 }],
  ['look+wince', { look: 1, expr: 'wince' }], ['tail 1 smug', { tail: 1, expr: 'smug' }], ['head down chew', { head: 0.9, jaw: 0.3, expr: 'chew' }],
] : [
  ['stand', {}], ['walk .25', { walk: 0.25 }], ['walk .75 limp', { walk: 0.75, limp: 0.8 }],
  ['crouch sneaky', { crouch: 0.8, expr: 'sneaky', walk: 0.5 }], ['lunge jaw', { lean: 1, jaw: 1, expr: 'hungry', tail: 0.5 }], ['fern', { fern: 1, expr: 'chew', head: 0.3 }],
  ['look+wound+wince', { look: 1, wound: 1, expr: 'wince' }], ['tail 1 smug', { tail: 1, expr: 'smug' }], ['head down chew', { head: 0.9, jaw: 0.3, expr: 'chew', fern: 0.5 }],
];
function sheet(specs, scale) {
  const cols = 3, rows = specs.length * 3, cw = Math.max(...specs.map(s => s.w)) * scale, ch = Math.max(...specs.map(s => s.h)) * scale;
  const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch;
  const g = c.getContext('2d'); g.fillStyle = '#9fd4f0'; g.fillRect(0, 0, c.width, c.height);
  specs.forEach((s, si) => POSES(s).forEach(([name, pose], i) => {
    const x = (i % 3) * cw, y = (si * 3 + Math.floor(i / 3)) * ch;
    g.save(); g.translate(x, y); g.scale(scale, scale);
    g.strokeStyle = '#d33'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, s.footY); g.lineTo(s.w, s.footY); g.stroke();
    s.draw(new Toon.Pen(g), pose); g.restore();
    g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.fillText(s.key + ': ' + name, x + 6, y + 18);
  }));
  return c.toDataURL('image/png');
}
const k = location.hash.slice(1), cfg = { all: [[Dinos.STEGO, Dinos.ALLO], 0.3], stego: [[Dinos.STEGO], 0.42], allo: [[Dinos.ALLO], 0.4], new: [[Dinos.CERATO, Dinos.ALLO_DEAD], 0.4] }[k];
if (cfg) { const im = new Image(); im.src = sheet(...cfg); document.body.style.margin = 0; document.body.appendChild(im); }
`;
// both bundles must share one Pen class: re-export Pen via dinos' own toon copy
const dinoToon = await build({ stdin: { contents: `import * as T from './src/video/kit/toon'; import * as D from './src/video/kit/dinos'; window.Toon = T; window.Dinos = D;`, resolveDir: ROOT, loader: 'ts' }, bundle: true, write: false, format: 'iife', platform: 'browser' });
const html = `<html><body><script>${dinoToon.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>${draw}</script></body></html>`;
const file = path.join(out, 'dinos-preview.html');
fs.writeFileSync(file, html);
import { execFileSync } from 'node:child_process';
const dir = path.join(ROOT, 'node_modules/.remotion');
const find = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? find(path.join(d, e.name)) : e.name === 'chrome-headless-shell.exe' ? [path.join(d, e.name)] : []));
const exe = find(dir)[0];
const sizes = { all: [1300, 1560], stego: [1520, 960], allo: [1620, 1000], new: [1700, 1700] };
for (const k of Object.keys(sizes))
  execFileSync('node', [path.join(ROOT, 'scripts/cdp-shot.mjs'), exe, 'file:///' + file.split(path.sep).join('/') + '#' + k, path.join(out, k === 'all' ? 'dinos-sheet.png' : `dinos-sheet-${k}.png`), ...sizes[k]]);
console.log('wrote', out);
