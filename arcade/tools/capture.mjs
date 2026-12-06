import fs from 'node:fs/promises';

/* 地下游戏厅截图。需要独立预览页已启动：
 * edge --headless=new --remote-debugging-port=9222
 * node tools/capture.mjs
 */

const cdpPort = process.argv[2] ?? process.env.CDP_PORT ?? '9222';
const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
if (!target) {
  console.error('No page target found');
  process.exit(2);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let id = 1;
const pending = new Map();
const errors = [];
ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  }
});
const call = (method, params = {}) => {
  const rid = id++;
  ws.send(JSON.stringify({ id: rid, method, params }));
  return new Promise((resolve, reject) => pending.set(rid, { resolve, reject }));
};
const evaluate = async (expression) => {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description);
  return result.result.value;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await call('Runtime.enable');
await call('Page.enable');
await call('Network.enable');
await call('Network.setCacheDisabled', { cacheDisabled: true });
await call('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
await call('Page.bringToFront');
await call('Page.navigate', {
  url: `http://127.0.0.1:8123/arcade/standalone.html?capture=1&hud=0&v=${Date.now()}`,
});

for (let attempt = 0; attempt < 90; attempt += 1) {
  await sleep(500);
  if (await evaluate('Boolean(window.__ARCADE_READY__)').catch(() => false)) break;
  if (attempt === 89) {
    console.error('Preview not ready', errors);
    process.exit(3);
  }
}
await sleep(1600);

const views = [
  { name: 'hero', x: 4.8, z: 4.26, yaw: 17.2, pitch: -0.4 },
  { name: 'aisle', x: 5.3, z: 3.7, yaw: 12, pitch: -4 },
  { name: 'cabinets-north', x: -4.2, z: -2.0, yaw: 0, pitch: -16 },
  { name: 'cabinets-west', x: -6.2, z: 1.2, yaw: 82, pitch: -3 },
  { name: 'center-island', x: 1.0, z: 4.1, yaw: 2, pitch: -5 },
  { name: 'seats', x: -3.7, z: -2.8, yaw: 8, pitch: -20 },
  { name: 'dance', x: -4.72, z: 1.5, yaw: 0, pitch: -3 },
  { name: 'racers', x: 3.3, z: 1.4, yaw: 0, pitch: -2 },
  { name: 'claws', x: 6.2, z: -1.3, yaw: -90, pitch: 4 },
  { name: 'lounge', x: -4.0, z: 1.2, yaw: 166, pitch: -6 },
  { name: 'jukebox', x: -2.8, z: 3.0, yaw: -132, pitch: -8 },
  { name: 'cashier', x: 8.18, z: 2.8, yaw: 180, pitch: -8 },
  { name: 'security', x: 7.4, z: 3.0, yaw: -130, pitch: 4 },
  { name: 'ceiling', x: 4.8, z: 3.8, yaw: 31, pitch: 22 },
  { name: 'ceiling-ac', x: 3.6, z: 1.5, yaw: -35, pitch: 28 },
  { name: 'entrance', x: 4.8, z: 2.1, yaw: 180, pitch: 1 },
  { name: 'reflect-floor', x: -2.0, z: 3.8, yaw: 25, pitch: -10 },
];

const outDir = new URL('../preview/final/', import.meta.url);
await fs.mkdir(outDir, { recursive: true });

const setView = (view) =>
  evaluate(`window.__ARCADE__.setView({ x: ${view.x}, z: ${view.z}, yaw: ${view.yaw} * Math.PI / 180, pitch: ${view.pitch} * Math.PI / 180 })`);

const stats = [];
for (const view of views) {
  await setView(view);
  await sleep(900);
  const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await fs.writeFile(new URL(`${view.name}.png`, outDir), Buffer.from(shot.data, 'base64'));
  const snapshot = await evaluate(`(() => {
    const s = window.__ARCADE__.getStats();
    return { calls: s.calls, triangles: s.triangles, fps: Math.round(s.fps) };
  })()`);
  stats.push({ name: view.name, ...snapshot });
  console.log(view.name, snapshot);
}

/* 带 HUD 的入口图。 */
await evaluate("document.body.classList.remove('hud-hidden')");
await evaluate("window.__ARCADE__.setCoordHud(true, false)");
await setView(views[0]);
await sleep(600);
const hudShot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
await fs.writeFile(new URL('hero-ui.png', outDir), Buffer.from(hudShot.data, 'base64'));

console.log('STATS', JSON.stringify(stats, null, 2));
console.log('ERRORS', errors);
ws.close();
process.exit(errors.length === 0 ? 0 : 1);
