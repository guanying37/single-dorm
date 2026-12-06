import fs from 'node:fs/promises';

/* 地下游戏厅在学生宿舍系统里的集成测试。
 * 需要 http://127.0.0.1:8123 与 CDP 9222。
 */

const cdpPort = process.argv[2] ?? process.env.CDP_PORT ?? '9222';
const shotPath = process.argv.find((arg) => arg.startsWith('--shot='))?.slice(7) ?? null;
const uiShotPath = process.argv.find((arg) => arg.startsWith('--ui-shot='))?.slice(10) ?? null;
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
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '));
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
await call('Page.navigate', {
  url: `http://127.0.0.1:8123/?capture=1&hud=0&scene=arcade&v=${Date.now()}`,
});

let ready = false;
for (let attempt = 0; attempt < 100; attempt += 1) {
  await sleep(500);
  ready = await evaluate("Boolean(window.__PREVIEW_READY__ && window.__PREVIEW__.getScene() === 'arcade')").catch(() => false);
  if (ready) break;
}
if (!ready) {
  console.error('Hub arcade did not become ready', errors);
  process.exit(3);
}
await sleep(1200);

const info = await evaluate(`(() => {
  const P = window.__PREVIEW__;
  const s = P.getStats();
  const v = P.getView();
  const inst = P.arcade;
  return {
    scene: P.getScene(),
    view: { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2), yaw: +(v.yaw * 180 / Math.PI).toFixed(1), pitch: +(v.pitch * 180 / Math.PI).toFixed(1) },
    stats: { calls: s.calls, triangles: s.triangles, fps: Math.round(s.fps), quality: s.quality, resident: s.residentBudget },
    tabs: [...document.querySelectorAll('.scene-tab')].map((tab) => ({ id: tab.dataset.scene, title: tab.querySelector('.tab-name')?.textContent, active: tab.classList.contains('is-active') })),
    sceneTitle: document.getElementById('sceneTitle')?.textContent,
    sceneFile: document.getElementById('sceneFileNumber')?.textContent,
    instance: inst ? { cabinets: inst.stats.cabinets, racers: inst.stats.racers, claws: inst.stats.claws, hotspots: inst.hotspotMeshes.length } : null,
    audio: [...document.querySelectorAll('audio')].length,
  };
})()`);

/* 键盘链路 + 步伐高度：用真实 keydown 事件推动两秒，再等 1 秒确认回正高度。 */
const yBefore = await evaluate('window.__PREVIEW__.getView().y');
await evaluate("window.__PREVIEW__.setView({ x: 4.8, z: 4.26, yaw: 0.3, pitch: 0 })");
await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16 });
await sleep(900);
const walking = await evaluate('window.__PREVIEW__.getView()');
await call('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
await call('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16 });
await sleep(900);
const stopped = await evaluate('window.__PREVIEW__.getView()');

/* 碰撞：直接以固定步长推进，和键盘无关。 */
const collision = await evaluate(`(() => {
  const P = window.__PREVIEW__;
  const C = P.arcadeControls;
  const step = (x, z, yaw, frames = 150) => {
    P.setView({ x, z, yaw, pitch: 0 });
    C.keys.clear(); C.keys.add('KeyW'); C.keys.add('Shift');
    const heights = [];
    for (let i = 0; i < frames; i += 1) { C.update(1 / 60); if (i % 15 === 0) heights.push(C.getView().y); }
    C.keys.clear();
    const v = C.getView();
    return { x: +v.x.toFixed(2), z: +v.z.toFixed(2), minY: +Math.min(...heights).toFixed(3), maxY: +Math.max(...heights).toFixed(3) };
  };
  return {
    northCabinets: step(-4.2, -3.0, 0),
    centralCabinets: step(0.8, 3.4, 0),
    westCabinets: step(-6.9, -1.4, Math.PI / 2),
    racers: step(2.0, -0.9, 0),
    dance: step(-4.72, -0.25, 0),
    claws: step(7.2, -1.3, -Math.PI / 2),
    jukebox: step(-1.2, 2.8, Math.PI),
    northWall: step(-1.0, -2.0, 0, 400),
    southWall: step(1.0, 2.0, Math.PI, 400),
    westWall: step(-6.0, 2.0, Math.PI / 2, 400),
    eastWall: step(6.0, 2.0, -Math.PI / 2, 400),
  };
})()`);

/* 视角俯仰硬限位与 roll 恒为 0。 */
const camera = await evaluate(`(() => {
  const C = window.__PREVIEW__.arcadeControls;
  C.look(0, -100000, 0.0022);
  const up = C.getView();
  C.look(0, 200000, 0.0022);
  const down = C.getView();
  return { up: +(up.pitch * 180 / Math.PI).toFixed(1), down: +(down.pitch * 180 / Math.PI).toFixed(1), roll: window.__PREVIEW__.camera.rotation.z };
})()`);

/* F1 坐标 HUD。 */
await evaluate("document.body.classList.remove('hud-hidden')");
await call('Input.dispatchKeyEvent', { type: 'keyDown', code: 'F1', key: 'F1', windowsVirtualKeyCode: 112 });
await sleep(250);
const hud = await evaluate(`(() => ({
  hidden: document.getElementById('coordHud').hidden,
  scene: document.getElementById('coordScene').textContent,
  x: document.getElementById('coordX').textContent,
  y: document.getElementById('coordY').textContent,
  z: document.getElementById('coordZ').textContent,
  coords: (() => { try { return window.__PREVIEW__ ? '' : ''; } catch { return ''; } })(),
}))()`);
await evaluate("document.body.classList.add('hud-hidden')");

/* 调查代理：材质不参与渲染，但射线仍应命中，保证 F / 点击调查可用。 */
const hotspotRay = await evaluate(`(async () => {
  const THREE = await import('three');
  const P = window.__PREVIEW__;
  P.setView({ x: 4.8, z: 4.26, yaw: 0.3, pitch: -0.012 });
  P.camera.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  ray.setFromCamera({ x: 0, y: 0 }, P.camera);
  const hits = ray.intersectObjects(P.arcade.hotspotMeshes, false);
  return {
    hitCount: hits.length,
    ids: hits.slice(0, 3).map((hit) => hit.object.userData.hotspotId),
    materialVisible: P.arcade.hotspotMeshes[0]?.material?.visible,
  };
})()`);

/* 真实页签切换：离开地下游戏厅再回来，确认场景池和入口姿态没有被破坏。 */
await evaluate("document.querySelector('.scene-tab[data-scene=\"dorm\"]').click()");
let leftArcade = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  await sleep(300);
  leftArcade = await evaluate("window.__PREVIEW__.getScene() === 'dorm'").catch(() => false);
  if (leftArcade) break;
}
await sleep(900); // 等黑屏卡淡出，state.transitioning 复位后再点回。
await evaluate("document.querySelector('.scene-tab[data-scene=\"arcade\"]').click()");
let returned = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  await sleep(300);
  returned = await evaluate("window.__PREVIEW__.getScene() === 'arcade'").catch(() => false);
  if (returned) break;
}
const nav = { leftArcade, returned, activeTab: await evaluate("document.querySelector('.scene-tab.is-active')?.dataset.scene ?? null") };

if (shotPath) {
  await evaluate("window.__PREVIEW__.setView({ x: 4.8, z: 4.26, yaw: 0.3, pitch: -0.012 })");
  await sleep(600);
  const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await fs.writeFile(new URL(`../${shotPath}`, import.meta.url), Buffer.from(shot.data, 'base64'));
}

if (uiShotPath) {
  await evaluate("document.body.classList.remove('hud-hidden')");
  await evaluate("window.__PREVIEW__.setView({ x: 4.8, z: 4.26, yaw: 0.3, pitch: -0.012 })");
  await sleep(800);
  const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await fs.writeFile(new URL(`../${uiShotPath}`, import.meta.url), Buffer.from(shot.data, 'base64'));
}

const results = { info, input: { yBefore, walking, stopped, moved: Math.hypot(walking.x - 4.8, walking.z - 4.26) }, collision, camera, hud, hotspotRay, nav, errors };
console.log(JSON.stringify(results, null, 2));
await fs.writeFile(new URL('../preview/hub-report.json', import.meta.url), JSON.stringify(results, null, 2));

const inside = (v, ax, az) => Math.abs(v.x) < ax && Math.abs(v.z) < az;
const fail =
  info.scene !== 'arcade' ||
  info.stats.calls > 100 ||
  info.instance?.cabinets !== 15 ||
  info.instance?.racers !== 2 ||
  info.instance?.claws !== 3 ||
  !inside(collision.northWall, 9.31, 5.01) ||
  collision.northCabinets.z < -4.5 ||
  collision.centralCabinets.z < 2.4 ||
  collision.westCabinets.x < -8.9 ||
  collision.racers.z < -1.95 ||
  collision.dance.z < -2.45 ||
  collision.claws.x > 8.4 ||
  Math.abs(camera.roll) > 0.0001 ||
  camera.up > 82.1 || camera.down < -82.1 ||
  results.input.moved < 0.5 ||
  hud.hidden ||
  hud.scene !== 'arcade' ||
  hotspotRay.hitCount < 1 || hotspotRay.materialVisible !== false ||
  !nav.leftArcade || !nav.returned || nav.activeTab !== 'arcade' ||
  errors.length > 0;
console.log(fail ? 'FAIL' : 'PASS');
ws.close();
process.exit(fail ? 1 : 0);
