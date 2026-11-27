/* Temp smoke: every portal spawn override still lands where the caller asked. */
const CDP_PORT = process.env.CDP_PORT ?? '9222';
const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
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
  }
  if (message.method === 'Runtime.exceptionThrown') events.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') events.push(message.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
});
const call = (method, params = {}) => {
  const rid = id++;
  ws.send(JSON.stringify({ id: rid, method, params }));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), 30000);
    pending.set(rid, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
  });
};
const evaluate = async (expression) => {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const cases = [
  { from: 'dining', to: 'residence', spawn: { x: 46.98, z: 7.1, yaw: 0, pitch: -0.020943951023931952 }, name: 'dining main door -> residence' },
  { from: 'residence', to: 'dorm', spawn: { x: 0.02, z: 0.92, yaw: -0.19, pitch: -0.055 }, name: 'residence -> dorm' },
  { from: 'dorm', to: 'residence', spawn: { x: 46.98, z: 7.1, yaw: 0, pitch: -0.020943951023931952 }, name: 'dorm -> residence' },
  { from: 'residence', to: 'storage', spawn: { x: 0.3, z: 1.9, yaw: 0.03, pitch: -0.02 }, name: 'residence -> storage' },
  { from: 'storage', to: 'residence', spawn: { x: 54.0, z: 7.1, yaw: 0, pitch: -0.020943951023931952 }, name: 'storage -> residence' },
  { from: 'residence', to: 'lounge', spawn: { x: -15.25, z: 0, yaw: -Math.PI / 2, pitch: -0.020943951023931952 }, name: 'residence -> lounge' },
  { from: 'lounge', to: 'residence', spawn: { x: 50.7, z: 15.5, yaw: Math.PI / 2, pitch: -0.020943951023931952 }, name: 'lounge -> residence' },
  { from: 'kitchen', to: 'dining', spawn: { x: 16.7, z: 6.3, yaw: Math.PI / 2, pitch: 0 }, name: 'kitchen -> dining' },
];

await call('Runtime.enable');
await call('Page.enable');
await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await call('Page.navigate', { url: `http://127.0.0.1:8123/?scene=dining&resident=2&v=${Date.now()}` });
for (let i = 0; i < 120; i += 1) {
  await sleep(250);
  if (await evaluate('Boolean(window.__PREVIEW_READY__)').catch(() => false)) break;
}
await sleep(900);
let failures = 0;
for (const testCase of cases) {
  await evaluate(`window.__PREVIEW__.setScene(${JSON.stringify(testCase.from)})`);
  await sleep(500);
  await evaluate(`window.__PREVIEW__.transitionToScene(${JSON.stringify(testCase.to)}, 'test', ${JSON.stringify(testCase.spawn)})`);
  const arrived = (() => {
    const start = Date.now();
    return new Promise((resolve) => {
      const tick = async () => {
        if (await evaluate(`window.__PREVIEW__.getScene() === ${JSON.stringify(testCase.to)}`).catch(() => false)) resolve(true);
        else if (Date.now() - start > 12000) resolve(false);
        else setTimeout(tick, 120);
      };
      tick();
    });
  })();
  const ok = await arrived;
  await sleep(800);
  const view = ok ? await evaluate('window.__PREVIEW__.getView()') : null;
  const close = view && Math.abs(view.x - testCase.spawn.x) < 0.35 && Math.abs(view.z - testCase.spawn.z) < 0.35;
  console.log(`${ok && close ? 'ok  ' : 'FAIL'} ${testCase.name} -> ${JSON.stringify(view && { x: +view.x.toFixed(2), z: +view.z.toFixed(2) })}`);
  if (!ok || !close) failures += 1;
  await sleep(500);
}
console.log('events', events.length ? events : '(none)');
console.log(failures ? `${failures} FAILURE(S)` : 'ALL PORTAL SPAWNS OK');
ws.close();
