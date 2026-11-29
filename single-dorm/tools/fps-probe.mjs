/* 单页帧率探针：打开一个场景，量一段真实 rAF 帧间隔，并回报 GPU、视口、
 * canvas 像素尺寸、绘制调用与像素比。
 *
 * 用法：node tools/fps-probe.mjs http://127.0.0.1:8123/#infirmary 3000
 */
import { connect, measureExpression, openScene, prepare, sleep } from './cdp-client.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:8123/';
const sampleMs = Number(process.argv[3] ?? '3000');

const session = await connect();
await prepare(session);
await openScene(session, url);
await sleep(9000);

const measured = await session.evaluate(`(() => {
  const gl = window.__PREVIEW__?.renderer?.getContext?.();
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  const canvas = document.getElementById('stage');
  window.__probe = { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'n/a', canvas: [canvas?.width, canvas?.height] };
  return true;
})()`);
const timing = await session.evaluate(measureExpression(sampleMs));
const info = await session.evaluate(`(() => {
  const s = window.__PREVIEW__.getStats();
  return {
    active: window.__PREVIEW__.getScene(),
    quality: Math.round(s.quality * 100) / 100,
    calls: s.renderer.calls,
    tris: s.renderer.triangles,
    tex: s.memory.textures,
    geo: s.memory.geometries,
    resident: window.__PREVIEW__.residentScenes(),
    label: document.getElementById('fpsValue')?.textContent,
    qualityLabel: document.getElementById('qualityLabel')?.textContent,
    dpr: window.devicePixelRatio,
    viewport: [window.innerWidth, window.innerHeight],
    gpu: window.__probe.gpu,
    canvas: window.__probe.canvas,
  };
})()`);

console.log(JSON.stringify({ url, ...measured, ...timing, ...info }, null, 2));
session.close();
