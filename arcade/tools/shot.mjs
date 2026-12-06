import fs from 'node:fs/promises';

/* 临时调试截图：node tools/shot.mjs <x> <z> <yawDeg> <pitchDeg> <out.png> [port] */
const [x, z, yaw, pitch, out = 'preview/adhoc.png'] = process.argv.slice(2);
const port = process.argv[7] ?? '9222';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let id = 1; const pending = new Map();
ws.addEventListener('message', (event) => {
  const m = JSON.parse(event.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const call = (method, params = {}) => new Promise((resolve) => { const rid = id++; pending.set(rid, resolve); ws.send(JSON.stringify({ id: rid, method, params })); });
await call('Runtime.evaluate', {
  expression: `window.__ARCADE__.setView({ x: ${x}, z: ${z}, yaw: ${yaw} * Math.PI / 180, pitch: ${pitch} * Math.PI / 180 })`,
});
await new Promise((resolve) => setTimeout(resolve, 1200));
const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
await fs.mkdir(new URL('../preview/final/', import.meta.url), { recursive: true });
await fs.writeFile(new URL(`../${out}`, import.meta.url), Buffer.from(shot.result.data, 'base64'));
console.log(out);
ws.close();
