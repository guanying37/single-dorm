/* 单房间独立页面的启动 / 帧率验收：等就绪标记，量一段 rAF，回报读数与像素比。
 *
 * 用法：node tools/page-check.mjs http://127.0.0.1:8123/dining/ __DINING_READY__
 */
import { connect, measureExpression, prepare, sleep } from './cdp-client.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:8123/dorm.html';
const flag = process.argv[3] ?? '__DORM_READY__';
const sampleMs = Number(process.argv[4] ?? '2500');

const session = await connect();
await prepare(session);
await session.call('Page.navigate', { url });

let ready = false;
const deadline = Date.now() + 32000;
while (Date.now() < deadline) {
  await sleep(400);
  ready = await session.evaluate(`Boolean(window[${JSON.stringify(flag)}])`).catch(() => false);
  if (ready) break;
}
if (!ready) {
  const state = await session.evaluate(`JSON.stringify({
    loader: (document.getElementById('loader')?.innerText || '').trim().slice(0, 160),
    vis: document.visibilityState,
  })`).catch(() => '{}');
  console.error(`${flag} 未就绪：${state}`);
  process.exit(1);
}

await sleep(5000);
const timing = await session.evaluate(measureExpression(sampleMs));
const info = await session.evaluate(`(() => {
  const canvas = document.getElementById('stage');
  return {
    label: document.getElementById('fpsValue')?.textContent,
    qualityLabel: document.getElementById('qualityLabel')?.textContent,
    dpr: window.devicePixelRatio,
    viewport: [window.innerWidth, window.innerHeight],
    canvas: [canvas?.width, canvas?.height],
  };
})()`);
console.log(JSON.stringify({ url, ready, ...timing, ...info }, null, 2));
session.close();
