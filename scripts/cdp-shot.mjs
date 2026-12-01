// tiny CDP screenshot helper: node scripts/cdp-shot.mjs <chrome.exe> <url> <out.png> <w> <h>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import WebSocket from 'ws';
const [exe, url, png, w, h] = process.argv.slice(2);
const port = 9300 + Math.floor(Math.random() * 500);
const ch = spawn(exe, ['--headless', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 120; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.length) break; } catch {} await sleep(250); }
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.on('open', r));
let id = 0; const pend = new Map();
ws.on('message', (m) => { const d = JSON.parse(m); if (d.id && pend.has(d.id)) pend.get(d.id)(d); });
const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(2500);
const r = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(png, Buffer.from(r.result.data, 'base64'));
ch.kill(); process.exit(0);
