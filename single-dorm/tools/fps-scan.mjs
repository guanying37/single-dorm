/* 逐场景验收帧率：一次启动，按顺序切进每个房间，各量一段真实 rAF 帧间隔。
 * 同时回报绘制调用、三角形数、贴图数、像素比，用来确认「画面能不能稳 60」。
 *
 * 用法（先按 README 的「验收」一节开一个带调试端口的 Edge）：
 *   node tools/fps-scan.mjs http://127.0.0.1:8123/
 *   node tools/fps-scan.mjs http://127.0.0.1:8123/ 3000
 *   CDP_PORT=9224 node tools/fps-scan.mjs http://127.0.0.1:8123/  # 无头实例
 */
import { connect, measureExpression, openScene, prepare, sleep } from './cdp-client.mjs';

const base = process.argv[2] ?? 'http://127.0.0.1:8123/';
const scenes = (process.argv[3] ?? 'dorm,dining,kitchen,coldstore,storage,garbage,readingroom,lounge,infirmary,residence,arcade')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const sampleMs = Number(process.argv[4] ?? '2500');
const settleMs = 3000;

const session = await connect();
await prepare(session);
await openScene(session, base);
await sleep(4000);

const rows = [];
for (const id of scenes) {
  try {
    await session.evaluate(`window.__PREVIEW__.setScene(${JSON.stringify(id)})`);
  } catch (error) {
    rows.push({ scene: id, error: String(error).slice(0, 140) });
    continue;
  }
  await sleep(settleMs);
  const timing = await session.evaluate(measureExpression(sampleMs));
  const info = await session.evaluate(`(() => {
    const s = window.__PREVIEW__.getStats();
    return {
      calls: s.renderer.calls,
      tris: s.renderer.triangles,
      tex: s.memory.textures,
      quality: Math.round(s.quality * 100) / 100,
      label: document.getElementById('fpsValue')?.textContent,
      qualityLabel: document.getElementById('qualityLabel')?.textContent,
      resident: window.__PREVIEW__.residentScenes(),
      warm: s.prewarm,
      active: window.__PREVIEW__.getScene(),
    };
  })()`);
  rows.push({ scene: id, ...timing, ...info });
  console.log(JSON.stringify(rows[rows.length - 1]));
  await sleep(1200);
}

console.log('\n=== 汇总 ===');
console.log('scene        fps   p50   p95   drop%  calls  tris     tex  像素比');
for (const row of rows) {
  if (row.error) {
    console.log(`${row.scene.padEnd(12)} ERROR ${row.error}`);
    continue;
  }
  console.log(
    `${String(row.scene).padEnd(12)} ${String(row.fps).padStart(4)}  ${String(row.p50).padStart(4)}  ${String(row.p95).padStart(5)}  ${String(row.dropped).padStart(4)}  ${String(row.calls).padStart(5)}  ${String(row.tris).padStart(7)}  ${String(row.tex).padStart(4)}  ${row.quality}`,
  );
}
session.close();
