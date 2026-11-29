/* 走一遍真实切场路径（黑屏卡 + 构建 + 后台预热 + 预算淘汰），
 * 每次切换后看 FPS 读数与像素比有没有被「切场卡顿」带偏。
 *
 * 用法：node tools/fps-flow.mjs http://127.0.0.1:8123/
 */
import { connect, openScene, prepare, sleep } from './cdp-client.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:8123/';
const route = (process.argv[3] ?? 'dining,kitchen,dining,lounge,residence,infirmary,dorm')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const session = await connect();
await prepare(session);
await openScene(session, url);
await sleep(5000);

const sample = async () => {
  const raw = await session.evaluate(`JSON.stringify({
    ...window.__PREVIEW__.fpsDiagnostics(),
    active: window.__PREVIEW__.getScene(),
    label: document.getElementById('fpsValue')?.textContent,
    qualityLabel: document.getElementById('qualityLabel')?.textContent,
    resident: window.__PREVIEW__.residentScenes(),
    transitioning: window.__PREVIEW__ ? undefined : undefined,
  })`);
  return JSON.parse(raw);
};

let worstLabel = 999;
let lowestPixelRatio = 1;
console.log('step            room           读数   像素比  好窗  坏窗  场景池');
for (const room of route) {
  await session.evaluate(`window.__PREVIEW__.transitionToScene(${JSON.stringify(room)}, ${JSON.stringify(room)})`);
  // 切场动画约 0.42s 盖屏 + 0.34s 淡出，再给后台预热留 1.2s。
  await sleep(3000);
  const d = await sample();
  worstLabel = Math.min(worstLabel, Number(d.label));
  lowestPixelRatio = Math.min(lowestPixelRatio, d.quality);
  console.log(
    `switch-in      ${String(d.active).padEnd(14)} ${String(d.label).padStart(4)}  ${d.quality.toFixed(2).padStart(5)}  ${String(d.goodWindows).padStart(4)}  ${String(d.badWindows).padStart(4)}  [${d.resident.join(', ')}]`,
  );
  await sleep(1500);
  const again = await sample();
  worstLabel = Math.min(worstLabel, Number(again.label));
  lowestPixelRatio = Math.min(lowestPixelRatio, again.quality);
  console.log(
    `settled        ${String(again.active).padEnd(14)} ${String(again.label).padStart(4)}  ${again.quality.toFixed(2).padStart(5)}  ${String(again.goodWindows).padStart(4)}  ${String(again.badWindows).padStart(4)}  [${again.resident.join(', ')}]`,
  );
}

console.log(`\n最差读数 ${worstLabel} fps · 最低像素比 ${lowestPixelRatio}`);
session.close();
