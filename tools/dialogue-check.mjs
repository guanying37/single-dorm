/* 对话 / 立绘回归检查：用 CDP 打开预览页并逐项断言。
 *
 *   node tools/dialogue-check.mjs                       # 默认 1600x900，?edit=1&dlg=door
 *   node tools/dialogue-check.mjs --url=http://127.0.0.1:8123/?dlg=thought
 *   node tools/dialogue-check.mjs --shot=preview/dialogue-check.png
 *   CDP_PORT=9222 node tools/dialogue-check.mjs --width=430 --height=900
 *
 * 依赖：已用 --remote-debugging-port=9222 启动的 Edge/Chrome，以及 8123 预览服务。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const hit = argv.find((item) => item.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const CDP_PORT = process.env.CDP_PORT ?? '9222';
const WIDTH = Number(arg('width', '1600'));
const HEIGHT = Number(arg('height', '900'));
const URL = arg('url', 'http://127.0.0.1:8123/?edit=1&dlg=door');
const SHOT = arg('shot', '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* 按入口 URL 推断初始期望，避免把其它预设 / 移动端当回归失败。 */
const query = new globalThis.URL(URL).searchParams;
const presetId = query.get('dlg') && query.get('dlg') !== '1' ? query.get('dlg') : 'door';
const PRESET_CHOICES = { door: 3, furniture: 3, hotspot: 2, thought: 2, monologue: 0 };
const expectedChoices = PRESET_CHOICES[presetId] ?? 3;
const expectLab = query.get('edit') === '1' || query.get('dialogue-lab') === '1';
const isMobile = WIDTH <= 760;

const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
const target = list.find((entry) => entry.type === 'page');
if (!target) throw new Error(`CDP ${CDP_PORT} 上没有可用的 page target`);

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let nextId = 1;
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
  if (!message.id) events.push(message);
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
await call('Network.enable');
await call('Network.setCacheDisabled', { cacheDisabled: true });
await call('Log.enable');
await call('Emulation.setDeviceMetricsOverride', {
  width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
});
await call('Page.bringToFront');
await call('Page.navigate', { url: URL });

let ready = false;
for (let i = 0; i < 80; i++) {
  await sleep(400);
  ready = await evaluate('Boolean(window.__PREVIEW_READY__)').catch(() => false);
  if (ready) break;
}
await sleep(900);

const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });
const key = (code, keyName) => evaluate(`(() => {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: ${JSON.stringify(code)}, key: ${JSON.stringify(keyName)}, bubbles: true, cancelable: true }));
  return true;
})()`);

if (!ready) {
  check('页面就绪 __PREVIEW_READY__', false, '等待超时');
} else {
  check('页面就绪 __PREVIEW_READY__', true);

  const boot = await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    return {
      api: Boolean(d),
      presets: d ? d.presets().map((p) => p.id) : [],
      state: d ? d.state() : null,
      dialogueHidden: document.getElementById('dialogue').hidden,
      portraitLoaded: d ? d.state().portraitLoaded : false,
      naturalWidth: document.getElementById('portraitImage')?.naturalWidth || 0,
      naturalHeight: document.getElementById('portraitImage')?.naturalHeight || 0,
      optionCount: document.querySelectorAll('.dialogue-option').length,
      labOpen: document.body.classList.contains('is-lab-open'),
    };
  })()`);
  check('__DIALOGUE_DEBUG__ 调试 API 已安装', boot.api);
  check('示例对话预设齐备', boot.presets.length >= 5, boot.presets.join(','));
  check('?dlg= 自动打开对话', boot.state?.open === true && boot.dialogueHidden === false,
    `source=${boot.state?.source}`);
  check('立绘图片加载成功', boot.portraitLoaded && boot.naturalWidth > 0,
    `${boot.naturalWidth}x${boot.naturalHeight}`);
  check(`${presetId} 预设渲染 ${expectedChoices} 个选项`, boot.optionCount === expectedChoices,
    `实际 ${boot.optionCount}`);
  check(expectLab ? '?edit=1 展开 DIALOGUE LAB' : '未带 edit 时 DIALOGUE LAB 保持关闭',
    boot.labOpen === expectLab, `labOpen=${boot.labOpen}`);

  /* 后续布局 / 交互断言统一在「lab 展开 + 门对话」状态下执行，与入口 URL 无关。 */
  await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.lab(true); d.fold(false); d.open('door');
  })()`);
  await sleep(200);

  /* 选项可见性：取每个选项中心点做命中测试，确认没有被 z-index 95 的面板盖住。 */
  const visibility = await evaluate(`(() => {
    const nodes = [...document.querySelectorAll('.dialogue-option')];
    return nodes.map((node) => {
      const r = node.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return {
        label: node.textContent.trim().slice(0, 20),
        rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
        inViewport: r.width > 0 && r.height > 0 && r.x >= 0 && r.y >= 0
          && r.right <= innerWidth && r.bottom <= innerHeight,
        hittable: Boolean(hit && (hit === node || node.contains(hit))),
        hitTag: hit ? hit.className || hit.tagName : null,
      };
    });
  })()`);
  check('选项全部在视口内', visibility.every((v) => v.inViewport),
    JSON.stringify(visibility.map((v) => v.rect)));
  check('选项全部可点击（未被调试面板遮挡）', visibility.every((v) => v.hittable),
    JSON.stringify(visibility.map((v) => ({ label: v.label, hit: v.hitTag }))));

  /* 折叠后选项应回到右侧原位（x 明显增大）。 */
  const beforeX = visibility[0]?.rect.x ?? 0;
  await evaluate('window.__DIALOGUE_DEBUG__.fold(true)');
  await sleep(200);
  const folded = await evaluate(`(() => {
    const n = document.querySelector('.dialogue-option');
    const r = n.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      folded: document.querySelector('#dialogueEditor').classList.contains('is-collapsed'),
      labOpen: document.body.classList.contains('is-lab-open'),
      hittable: (() => { const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return Boolean(h && (h === n || n.contains(h))); })(),
    };
  })()`);
  if (isMobile) {
    check('折叠面板后选项保持可点击（移动端文档流）', folded.folded && folded.hittable,
      `x: ${beforeX} -> ${folded.x}`);
  } else {
    check('折叠面板后选项回到右侧', folded.folded && !folded.labOpen && folded.x > beforeX,
      `x: ${beforeX} -> ${folded.x}`);
  }
  check('折叠状态选项仍可点击', folded.hittable);
  await evaluate('window.__DIALOGUE_DEBUG__.fold(false)');
  await sleep(150);

  /* 对话中按 Tab 不应弹出全屏键位面板。 */
  await key('Tab', 'Tab');
  await sleep(150);
  const tabInDialogue = await evaluate(`({
    controlsOpen: window.__DIALOGUE_DEBUG__.state().controlsOpen,
    overlayHidden: document.getElementById('controlsOverlay').hidden,
    dialogueOpen: window.__DIALOGUE_DEBUG__.state().open,
  })`);
  check('对话中 Tab 不弹出键位面板',
    tabInDialogue.controlsOpen === false && tabInDialogue.overlayHidden === true && tabInDialogue.dialogueOpen === true,
    JSON.stringify(tabInDialogue));

  /* 内心独白预设 + 立绘居中 + 校准网格。 */
  const variants = await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.open('thought');
    const thought = {
      open: d.state().open,
      thought: d.state().thought,
      isThoughtClass: document.getElementById('dialogueText').classList.contains('is-thought'),
      role: document.getElementById('dialogueRole').textContent,
      choices: document.querySelectorAll('.dialogue-option').length,
    };
    d.portrait({ mode: 'center', scale: 1.2, x: 4, y: -3 });
    const portrait = {
      center: document.getElementById('dialogue').classList.contains('portrait-center'),
      settings: d.state().portrait,
    };
    d.grid(true);
    const grid = document.body.classList.contains('is-portrait-grid');
    d.grid(false);
    d.portrait({ mode: 'left', scale: 1.06, x: 0, y: 0 });
    return { thought, portrait, grid };
  })()`);
  check('thought 预设为蓝字内心独白',
    variants.thought.open && variants.thought.thought && variants.thought.isThoughtClass && variants.thought.choices === 2,
    JSON.stringify(variants.thought));
  check('portrait() 切换立绘居中与缩放',
    variants.portrait.center && variants.portrait.settings.scale === 1.2,
    JSON.stringify(variants.portrait.settings));
  check('grid() 开启立绘校准网格', variants.grid === true);

  /* 分支台词推进后面板同步，长台词可滚动不溢出视口。 */
  const branch = await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.lab(true);
    d.fold(false);
    d.open('door');
    const before = document.getElementById('editorText').value;
    d.select(1);
    d.confirm();
    const after = document.getElementById('editorText').value;
    d.open('monologue');
    const t = document.getElementById('dialogueText');
    const box = document.getElementById('dialogueBox').getBoundingClientRect();
    const img = document.querySelector('.portrait-image').getBoundingClientRect();
    return {
      synced: before !== after,
      scrollable: t.scrollHeight >= t.clientHeight,
      textBottom: Math.round(t.getBoundingClientRect().bottom),
      boxTop: Math.round(box.top),
      portraitBottom: Math.round(img.bottom),
      layout: d.layout(),
    };
  })()`);
  check('分支台词推进后调试面板同步', branch.synced);
  check('长台词限制在对话框内（可滚动）',
    branch.textBottom <= branch.boxTop + branch.layout.box.h + 2,
    `textBottom=${branch.textBottom} box=${branch.boxTop}+${branch.layout.box.h}`);
  check('立绘不被对话框覆盖', branch.portraitBottom <= branch.boxTop + 2,
    `portraitBottom=${branch.portraitBottom} boxTop=${branch.boxTop}`);

  /* 关闭对话后 Tab / ESC 的键位面板行为与冻结恢复。 */
  const panel = await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.close();
    const before = d.state();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab', key: 'Tab', bubbles: true, cancelable: true }));
    const openState = d.state();
    const opened = {
      controlsOpen: openState.controlsOpen,
      hidden: document.getElementById('controlsOverlay').hidden,
      frozen: openState.frozen,
      walking: openState.walkingControlsEnabled,
    };
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }));
    const after = d.state();
    const closed = {
      controlsOpen: after.controlsOpen,
      hidden: document.getElementById('controlsOverlay').hidden,
      frozen: after.frozen,
      walking: after.walkingControlsEnabled,
    };
    return { beforeFrozen: before.frozen, beforeWalking: before.walkingControlsEnabled, opened, closed };
  })()`);
  check('非对话状态 Tab 打开键位面板',
    panel.opened.controlsOpen === true && panel.opened.hidden === false, JSON.stringify(panel.opened));
  check('ESC 关闭键位面板', panel.closed.controlsOpen === false && panel.closed.hidden === true,
    JSON.stringify(panel.closed));
  check('键位面板期间冻结视角',
    panel.opened.frozen === true && panel.opened.walking !== true, JSON.stringify(panel.opened));
  check('关闭后冻结状态与行走控制恢复',
    panel.closed.frozen === panel.beforeFrozen && panel.closed.walking === panel.beforeWalking,
    `frozen ${panel.beforeFrozen}->${panel.opened.frozen}->${panel.closed.frozen}, walking ${panel.beforeWalking}->${panel.closed.walking}`);

  /* F2 随时开关调试面板。 */
  const f2 = await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.lab(false);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F2', key: 'F2', bubbles: true, cancelable: true }));
    const on = d.state().labOpen;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F2', key: 'F2', bubbles: true, cancelable: true }));
    const off = d.state().labOpen;
    d.lab(true);
    return { on, off };
  })()`);
  check('F2 开关 DIALOGUE LAB', f2.on === true && f2.off === false, JSON.stringify(f2));

  /* 恢复成便于截图的门对话。 */
  await evaluate(`(() => {
    const d = window.__DIALOGUE_DEBUG__;
    d.grid(false); d.fold(false); d.lab(true);
    d.portrait({ mode: 'left', scale: 1.06, x: 0, y: 0 });
    d.open('door');
  })()`);
  await sleep(300);
}

const errors = [];
for (const event of events) {
  if (event.method === 'Runtime.exceptionThrown') {
    errors.push('EXCEPTION: ' + (event.params.exceptionDetails.exception?.description || event.params.exceptionDetails.text));
  }
  if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') {
    errors.push('CONSOLE: ' + event.params.args.map((a) => a.value ?? a.description).join(' '));
  }
  if (event.method === 'Log.entryAdded' && event.params.entry.level === 'error') {
    errors.push('LOG: ' + event.params.entry.text);
  }
  if (event.method === 'Network.loadingFailed' && !/favicon/.test(event.params.errorText || '')) {
    errors.push('NETWORK: ' + event.params.errorText);
  }
}
check('无运行时异常 / 资源加载失败', errors.length === 0, errors.slice(0, 4).join(' | '));

let screenshot = null;
if (SHOT) {
  const out = path.isAbsolute(SHOT) ? SHOT : path.join(ROOT, SHOT);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  screenshot = out;
}

const passed = checks.filter((c) => c.ok).length;
const failed = checks.length - passed;
console.log(JSON.stringify({
  url: URL,
  viewport: { w: WIDTH, h: HEIGHT },
  summary: { total: checks.length, passed, failed },
  checks,
  errors,
  screenshot,
}, null, 2));
ws.close();
process.exit(failed > 0 ? 1 : 0);
