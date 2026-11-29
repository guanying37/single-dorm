/* 跟踪自适应分辨率状态机：先看稳定期，再切一个房间，每 400ms 打一行内部状态。
 * 用来确认「切场卡顿」不会再被算成低帧率，也不会把像素比永久压低。
 *
 * 用法：node tools/fps-trace.mjs http://127.0.0.1:8123/ residence
 */
import { connect, openScene, prepare, sleep } from './cdp-client.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:8123/';
const scene = process.argv[3] ?? 'dining';

const session = await connect();
await prepare(session);
await openScene(session, url);
await sleep(5000);

const line = async (tag) => {
  const raw = await session.evaluate(`JSON.stringify({
    ...window.__PREVIEW__.fpsDiagnostics(),
    label: document.getElementById('fpsValue')?.textContent,
    qualityLabel: document.getElementById('qualityLabel')?.textContent,
  })`);
  const d = JSON.parse(raw);
  console.log(
    `${tag.padEnd(12)} t=${Math.round(d.now / 100) / 10}s  smooth=${d.smoothFps.toFixed(1).padStart(5)}  pixelRatio=${d.quality.toFixed(2)}  基准=${d.baseQuality}  坏窗=${d.badWindows} 好窗=${d.goodWindows}  跳过=${Math.max(0, Math.round(d.skipUntil - d.now))}ms  读数=${d.label} ${d.qualityLabel}`,
  );
};

console.log('--- 稳定期 ---');
for (let i = 0; i < 8; i += 1) {
  await line('idle');
  await sleep(400);
}

console.log(`--- 切到 ${scene} ---`);
await session.evaluate(`window.__PREVIEW__.setScene(${JSON.stringify(scene)})`);
for (let i = 0; i < 24; i += 1) {
  await line('after-switch');
  await sleep(400);
}
session.close();
