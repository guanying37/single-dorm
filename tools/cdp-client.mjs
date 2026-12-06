/* 极简 CDP 客户端：连上已用 --remote-debugging-port 打开的 Edge，
 * 提供 call / evaluate / sleep 与统一的「干净缓存 + 固定视口」准备步骤。
 *
 *   const { call, evaluate, close } = await connect();
 *   await prepare({ call }, 1600, 900);
 */

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function connect({ cdpPort = process.env.CDP_PORT ?? '9222', match = null } = {}) {
  const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
  const page = match
    ? list.find((entry) => entry.type === 'page' && entry.url.includes(match))
    : list.find((entry) => entry.type === 'page');
  if (!page) throw new Error(`port ${cdpPort} 上没有可用的 page target`);

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));

  let nextId = 1;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  });
  const call = (method, params = {}) => {
    const id = nextId++;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  };
  const evaluate = async (expression) => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  };

  await call('Page.enable');
  await call('Runtime.enable');
  return { call, evaluate, close: () => ws.close() };
}

/** 固定视口、绕过 HTTP 缓存（否则改完源码刷新拿到的还是旧模块）。 */
export async function prepare({ call }, width = 1600, height = 900) {
  await call('Network.enable');
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await call('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
  await call('Page.bringToFront');
}

/** 导航并等到场景池就绪（window.__PREVIEW_READY__）。 */
export async function openScene({ call, evaluate }, url, { readyTimeout = 32000 } = {}) {
  await call('Page.navigate', { url });
  const deadline = Date.now() + readyTimeout;
  while (Date.now() < deadline) {
    await sleep(400);
    if (await evaluate('Boolean(window.__PREVIEW_READY__)').catch(() => false)) return true;
  }
  const state = await evaluate(`JSON.stringify({
    visibility: document.visibilityState,
    loader: (document.getElementById('loader')?.innerText || '').trim().slice(0, 160),
  })`).catch(() => '{}');
  throw new Error(`场景未在 ${readyTimeout}ms 内就绪：${state}`);
}

/** 在页面里量一段真实 rAF 帧间隔。 */
export const measureExpression = (ms) => `new Promise((resolve) => {
  const deltas = [];
  let last = performance.now();
  const start = last;
  function step(now) {
    deltas.push(now - last);
    last = now;
    if (now - start < ${ms}) requestAnimationFrame(step);
    else {
      const use = deltas.slice(2).sort((a, b) => a - b);
      const pick = (q) => use[Math.min(use.length - 1, Math.floor(use.length * q))];
      const mean = use.reduce((a, b) => a + b, 0) / use.length;
      resolve({
        frames: use.length,
        fps: Math.round((1000 / mean) * 10) / 10,
        p50: Math.round(pick(0.5) * 10) / 10,
        p95: Math.round(pick(0.95) * 10) / 10,
        maxMs: Math.round(use[use.length - 1] * 10) / 10,
        dropped: Math.round((use.filter((d) => d > 20).length / use.length) * 100),
      });
    }
  }
  requestAnimationFrame(step);
})`;
