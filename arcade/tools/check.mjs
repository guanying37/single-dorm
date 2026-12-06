import fs from 'node:fs/promises';

/* 地下游戏厅独立预览烟雾测试。
 * 用法：node tools/check.mjs [cdpPort] [--shot=preview/hero.png]
 */

const cdpPort = process.argv[2] ?? process.env.CDP_PORT ?? '9222';
const shotArg = process.argv.find((arg) => arg.startsWith('--shot='));
const shotPath = shotArg ? shotArg.slice('--shot='.length) : null;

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
const warnings = [];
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
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '));
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'warning') {
    warnings.push(message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '));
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
errors.length = 0;
warnings.length = 0;
await call('Page.navigate', {
  url: `http://127.0.0.1:8123/arcade/standalone.html?capture=1&hud=0&v=${Date.now()}`,
});

let ready = false;
for (let attempt = 0; attempt < 90; attempt += 1) {
  await sleep(500);
  ready = await evaluate('Boolean(window.__ARCADE_READY__)').catch(() => false);
  if (ready) break;
}
if (!ready) {
  console.error('Arcade preview did not become ready', errors);
  process.exit(3);
}
await sleep(1800);

const info = await evaluate(`(() => {
  const A = window.__ARCADE__;
  const s = A.getStats();
  const v = A.getView();
  let meshes = 0;
  let lights = 0;
  A.scene.traverse((o) => { if (o.isMesh) meshes += 1; if (o.isLight) lights += 1; });
  return {
    view: { x: +v.x.toFixed(2), y: +v.y.toFixed(3), z: +v.z.toFixed(2), yaw: +(v.yaw * 180 / Math.PI).toFixed(1), pitch: +(v.pitch * 180 / Math.PI).toFixed(1) },
    stats: { calls: s.calls, triangles: s.triangles, fps: Math.round(s.fps), textures: s.memory.textures, geometries: s.memory.geometries, batches: s.batches, lights: s.lights, mirrorMeshes: s.mirrorMeshes, cabinets: s.cabinets, racers: s.racers, claws: s.claws },
    meshes,
    lights,
    sceneChildren: A.scene.children.length,
    coordinates: A.getCoordinates(),
  };
})()`);

const controls = await evaluate(`(() => {
  const A = window.__ARCADE__;
  const C = A.arcadeControls;
  const out = {};
  A.setView({ x: 4.8, z: 4.26, yaw: 0.3, pitch: 0 });
  C.keys.clear(); C.keys.add('KeyW');
  for (let i = 0; i < 60; i += 1) C.update(1 / 60);
  C.keys.clear();
  out.walk = { x: +C.position.x.toFixed(2), z: +C.position.z.toFixed(2), speed: +C.getSpeed().toFixed(2) };
  C.look(0, -20000, 0.0022);
  out.pitchUp = +(C.pitch * 180 / Math.PI).toFixed(1);
  C.look(0, 40000, 0.0022);
  out.pitchDown = +(C.pitch * 180 / Math.PI).toFixed(1);
  out.roll = A.camera.rotation.z;
  return out;
})()`);

if (shotPath) {
  const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await fs.mkdir(new URL('../preview/', import.meta.url), { recursive: true });
  await fs.writeFile(new URL(`../${shotPath}`, import.meta.url), Buffer.from(shot.data, 'base64'));
}

console.log(JSON.stringify({ ...info, controls, errors, warnings }, null, 2));
await fs.writeFile(new URL('../preview/standalone-report.json', import.meta.url), JSON.stringify({ info, controls, errors, warnings }, null, 2));
ws.close();
process.exit(errors.length === 0 ? 0 : 1);
