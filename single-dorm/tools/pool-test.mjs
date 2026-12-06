/* Scene-pool validation for the multi-room hub.
 *
 * Verifies that:
 *   - only the requested room is built at boot,
 *   - top-bar tabs use the same black transit card as doors and land on
 *     the room's default door pose,
 *   - the pool never holds more than its budget once a switch settles,
 *   - rooms that leave the pool really release GPU resources,
 *   - a door portal still changes rooms,
 *   - the predicted next room is pre-warmed in the background.
 *
 * Usage: start Edge/Chrome with --remote-debugging-port=9222 and the
 * preview on http://127.0.0.1:8123, then:
 *   node tools/pool-test.mjs [budget]
 */

const budget = Number(process.argv[2] ?? 2);
const CDP_PORT = process.env.CDP_PORT ?? '9222';
const BASE = 'http://127.0.0.1:8123/';
const TABS = [
  'dining', 'kitchen', 'coldstore', 'storage', 'garbage',
  'readingroom', 'lounge', 'infirmary', 'residence', 'arcade', 'dorm',
];

const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
if (!target) {
  console.error('No page target found');
  process.exit(2);
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));

let id = 1;
const pending = new Map();
const events = [];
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
    const details = message.params.exceptionDetails;
    events.push(`EXCEPTION: ${details.exception?.description || details.text}`);
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    events.push(`CONSOLE ERROR: ${message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')}`);
  }
});

const call = (method, params = {}) => {
  const rid = id++;
  ws.send(JSON.stringify({ id: rid, method, params }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(rid);
      reject(new Error(`CDP ${method} timed out`));
    }, 30000);
    pending.set(rid, {
      resolve: (value) => { clearTimeout(timer); resolve(value); },
      reject: (error) => { clearTimeout(timer); reject(error); },
    });
  });
};
const evaluate = async (expression) => {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) {
    const details = result.exceptionDetails;
    throw new Error(`${details.exception?.description || details.text}\n  while evaluating: ${expression.slice(0, 180)}`);
  }
  return result.result.value;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (expression, timeout = 15000, step = 100) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(expression).catch(() => false)) return true;
    await sleep(step);
  }
  return false;
};

const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) console.log(`  PASS  ${name}`);
  else {
    failures.push(name);
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
};
const approx = (a, b, epsilon = 1e-3) => Math.abs(a - b) <= epsilon;
const snapshot = () => evaluate(`(() => {
  const p = window.__PREVIEW__;
  return {
    scene: p.getScene(),
    resident: p.residentScenes(),
    view: p.getView(),
    memory: p.memory(),
    residentInfo: p.getStats().resident,
  };
})()`);

const navigate = async (query) => {
  await call('Page.navigate', { url: `${BASE}?${query}&v=${Date.now()}` });
  if (!(await waitFor('Boolean(window.__PREVIEW_READY__)', 40000, 250))) {
    console.log('NOT READY');
    console.log(events.join('\n'));
    process.exit(3);
  }
};

await call('Runtime.enable');
await call('Page.enable');
await call('Network.enable');
await call('Network.setCacheDisabled', { cacheDisabled: true });
await call('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
await call('Page.bringToFront');

/* ------------------------------------------------------------------ *
 * A. Deterministic pool behaviour (background pre-warm disabled)
 * ------------------------------------------------------------------ */
await navigate(`scene=dorm&resident=${budget}&prewarm=0`);
await sleep(900);
events.length = 0;

console.log(`\n== boot (resident=${budget}, prewarm off) ==`);
const boot = await snapshot();
console.log(JSON.stringify(boot, null, 2));
check('boot builds only the requested room', boot.resident.length === 1 && boot.resident[0] === 'dorm', JSON.stringify(boot.resident));
check('boot scene is dorm', boot.scene === 'dorm');

console.log('\n== top-bar switch (dorm -> dining) ==');
await evaluate(`document.querySelector('.scene-tab[data-scene="dining"]').click()`);
await sleep(120);
const card = await evaluate(`(() => {
  const el = document.getElementById('sceneTransition');
  return { active: el.classList.contains('is-active'), title: document.getElementById('sceneTransitionTitle').textContent };
})()`);
check('transit card is shown immediately', card.active, JSON.stringify(card));
check('transit card names the destination', card.title.includes('学生餐厅'), card.title);

const arrived = await waitFor('window.__PREVIEW__.getScene() === "dining"', 12000);
await sleep(900);
const dining = await snapshot();
const cardHidden = await evaluate(`!document.getElementById('sceneTransition').classList.contains('is-active')`);
console.log(JSON.stringify(dining, null, 2));
check('switched to dining', arrived && dining.scene === 'dining');
check('transit card hidden after arrival', cardHidden === true);
check('lands at the dining main-door pose',
  approx(dining.view.x, 3.5, 0.06) && approx(dining.view.z, 7.4, 0.06) && approx(dining.view.yaw, (10 * Math.PI) / 180, 0.01),
  JSON.stringify(dining.view));
check(`pool settled within budget ${budget}`, dining.resident.length <= budget, JSON.stringify(dining.resident));

console.log('\n== cycle every tab through the transit card ==');
const cycle = [];
for (const tab of TABS) {
  await evaluate(`document.querySelector('.scene-tab[data-scene="${tab}"]').click()`);
  const ok = await waitFor(`window.__PREVIEW__.getScene() === "${tab}"`, 15000, 120);
  await sleep(420);
  const shot = await snapshot();
  cycle.push({ tab, ok, ...shot });
}
for (const row of cycle) {
  console.log(`${row.ok ? 'ok  ' : 'FAIL'} ${row.tab.padEnd(12)} resident=${JSON.stringify(row.resident)} textures=${row.memory.textures} shadows=${row.memory.shadowMaps} geometries=${row.memory.geometries}`);
}
check('all tabs switch successfully', cycle.every((row) => row.ok && row.scene === row.tab));
check(`pool never exceeds ${budget} while idle`, cycle.every((row) => row.resident.length <= budget));
check('shadow maps never exceed one per pooled room', cycle.every((row) => row.memory.shadowMaps <= budget), JSON.stringify(cycle.map((row) => row.memory.shadowMaps)));

/* ------------------------------------------------------------------ *
 * B. Door portal still works (cold store heavy door -> kitchen)
 * ------------------------------------------------------------------ */
console.log('\n== door portal (coldstore -> kitchen) ==');
await evaluate(`window.__PREVIEW__.setScene('coldstore')`);
await sleep(600);
await evaluate('window.__PREVIEW__.setView({x:0.3,z:1.45,yaw:Math.PI,pitch:0})');
await sleep(700);
await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 800, y: 450 });
await sleep(400);
const prompt = await evaluate('document.getElementById("interactionText")?.textContent ?? ""');
check('door is pickup-able', prompt.length > 0, prompt);
await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: 800, y: 450, button: 'left', clickCount: 1 });
await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 800, y: 450, button: 'left', clickCount: 1 });
await sleep(260);
const doorCard = await evaluate('document.getElementById("sceneTransitionTitle")?.textContent ?? ""');
check('door transition names the kitchen', doorCard.includes('后厨'), doorCard);
const moved = await waitFor('window.__PREVIEW__.getScene() === "kitchen"', 12000);
await sleep(900);
const after = await snapshot();
console.log(JSON.stringify(after, null, 2));
check('door portal moves to the kitchen', moved && after.scene === 'kitchen');
check('door portal lands inside the kitchen door', approx(after.view.x, 4.6, 0.2) && approx(after.view.z, -10.15, 0.2), JSON.stringify(after.view));

/* ------------------------------------------------------------------ *
 * C. Release: ten visited rooms must not pile up
 * ------------------------------------------------------------------ */
console.log('\n== GPU release ==');
const peakTextures = Math.max(...cycle.map((row) => row.memory.textures));
const peakGeometries = Math.max(...cycle.map((row) => row.memory.geometries));
await evaluate(`window.__PREVIEW__.setScene('dorm')`);
await sleep(2600);
const final = await snapshot();
console.log(JSON.stringify(final, null, 2));
check(`pool settled within budget ${budget}`, final.resident.length <= budget, JSON.stringify(final.resident));
check('long-visited rooms were released', !final.resident.includes('garbage') && !final.resident.includes('readingroom'), JSON.stringify(final.resident));
check('textures did not accumulate across ten rooms', final.memory.textures <= peakTextures, `${final.memory.textures} > ${peakTextures}`);
check('geometries did not accumulate across ten rooms', final.memory.geometries <= peakGeometries + 4, `${final.memory.geometries} > ${peakGeometries}`);
// Each pooled room owns one shadow map (dorm 1024², others up to 2048²).
check('shadow maps released with their rooms', final.memory.shadowMaps <= budget && final.memory.shadowPixels <= budget * 4 * 1024 * 1024, JSON.stringify(final.memory));

/* ------------------------------------------------------------------ *
 * D. A room keeps its open/closed state across release + rebuild
 * ------------------------------------------------------------------ */
console.log('\n== interaction state across release ==');
await navigate('scene=storage&resident=1&prewarm=0');
await sleep(1000);
const doorId = await evaluate(`(() => {
  const item = window.__PREVIEW__.getInteractives().find((entry) => entry.open === false && !entry.locked && !entry.sceneId);
  return item ? item.id : null;
})()`);
check('storage has a closable interaction', Boolean(doorId), String(doorId));
if (doorId) {
  await evaluate(`(() => { void window.__PREVIEW__.toggle(${JSON.stringify(doorId)}); return true; })()`);
  await sleep(900);
  const opened = await evaluate(`window.__PREVIEW__.getInteractives().find((entry) => entry.id === ${JSON.stringify(doorId)})?.open === true`);
  check('interaction opens', opened === true);
  await evaluate(`window.__PREVIEW__.setScene('dining')`);
  await sleep(2200);
  const released = await evaluate(`({ resident: window.__PREVIEW__.residentScenes(), hasStorage: Boolean(window.__PREVIEW__.storage) })`);
  check('storage was released before returning', !released.resident.includes('storage') && released.hasStorage === false, JSON.stringify(released));
  await evaluate(`window.__PREVIEW__.setScene('storage')`);
  await sleep(1600);
  const restored = await evaluate(`window.__PREVIEW__.getInteractives().find((entry) => entry.id === ${JSON.stringify(doorId)})?.open === true`);
  check('interaction state survives the rebuild', restored === true);
}

/* ------------------------------------------------------------------ *
 * E. Hash navigation uses the same transit card
 * ------------------------------------------------------------------ */
console.log('\n== hash navigation ==');
await evaluate(`window.location.hash = '#infirmary'`);
await sleep(120);
const hashCard = await evaluate(`document.getElementById('sceneTransition').classList.contains('is-active')`);
check('hash change shows the transit card', hashCard === true);
const hashArrived = await waitFor('window.__PREVIEW__.getScene() === "infirmary"', 12000);
await sleep(700);
check('hash change switches the room', hashArrived);

/* ------------------------------------------------------------------ *
 * F. Background pre-render: the next room is built and warmed
 * ------------------------------------------------------------------ */
console.log('\n== background pre-warm ==');
await navigate('scene=coldstore&resident=2');
await sleep(3200);
const prewarmed = await evaluate(`(() => {
  const p = window.__PREVIEW__;
  const info = p.getStats().resident;
  return {
    scene: p.getScene(),
    resident: p.residentScenes(),
    warmed: info.filter((entry) => entry.warmed).map((entry) => entry.id),
    prewarm: p.getStats().prewarm,
  };
})()`);
console.log(JSON.stringify(prewarmed, null, 2));
check('cold store adds the kitchen to the pool', prewarmed.resident.includes('kitchen'), JSON.stringify(prewarmed.resident));
check('kitchen is pre-rendered', prewarmed.warmed.includes('kitchen'), JSON.stringify(prewarmed.warmed));

console.log('\n== events ==');
console.log(events.length ? events.join('\n') : '(none)');
console.log(`\n${failures.length ? `${failures.length} FAILURE(S)` : 'ALL CHECKS PASSED'}`);
ws.close();
process.exit(failures.length ? 1 : 0);
