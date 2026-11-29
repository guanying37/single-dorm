import fs from 'node:fs/promises';
import path from 'node:path';
import { connect, openScene, prepare, sleep, measureExpression } from './cdp-client.mjs';

/* ------------------------------------------------------------------ *
 * HUD acceptance harness for the single-dorm investigation terminal.
 *
 *   node tools/hud-verify.mjs
 *
 * Needs Edge running with --remote-debugging-port=9222 and the project
 * served on http://127.0.0.1:8123/. Writes screenshots + a JSON report
 * under preview/.
 * ------------------------------------------------------------------ */

const WIDTH = 1600;
const HEIGHT = 900;
const URL = `http://127.0.0.1:8123/?hudverify=${Date.now()}`;
const OUT_DIR = 'preview';

const SCENES = [
  { id: 'dorm', code: '01', title: '单人宿舍', en: 'DORMITORY', strip: 'dormControls' },
  { id: 'dining', code: '02', title: '学生餐厅', en: 'DINING HALL', strip: 'diningControls' },
  { id: 'kitchen', code: '03', title: '餐厅后厨', en: 'KITCHEN', strip: 'kitchenControls' },
  { id: 'coldstore', code: '04', title: '冷库储藏室', en: 'COLD STORAGE', strip: 'coldstoreControls' },
  { id: 'storage', code: '05', title: '杂物间', en: 'STORAGE', strip: 'storageControls' },
  { id: 'garbage', code: '06', title: '垃圾处理场', en: 'REFUSE YARD', strip: 'garbageControls' },
  { id: 'readingroom', code: '07', title: '阅览室', en: 'READING ROOM', strip: 'readingroomControls' },
  { id: 'lounge', code: '08', title: '二层休息厅', en: 'LOUNGE 2F', strip: 'loungeControls' },
  { id: 'infirmary', code: '09', title: '医务室', en: 'INFIRMARY', strip: 'infirmaryControls' },
  { id: 'residence', code: '10', title: '住宿区 2F', en: 'RESIDENCE 2F', strip: 'residenceControls' },
];

const results = {
  url: URL,
  screenshots: [],
  checks: {},
  errors: [],
};

const cdp = await connect();
const { call, evaluate } = cdp;

await prepare(cdp, WIDTH, HEIGHT);
await call('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__hudErrors = [];
    window.addEventListener('error', (e) => { window.__hudErrors.push('error: ' + (e.message || e.error)); });
    window.addEventListener('unhandledrejection', (e) => { window.__hudErrors.push('rejection: ' + (e.reason?.message || e.reason)); });
    (function () {
      const originalError = console.error;
      console.error = function (...args) {
        window.__hudErrors.push('console.error: ' + args.map((value) => {
          if (value instanceof Error) return value.message;
          if (typeof value === 'object') { try { return JSON.stringify(value); } catch { return String(value); } }
          return String(value);
        }).join(' '));
        return originalError.apply(this, args);
      };
    })();`,
});

async function screenshot(name) {
  const shot = await call('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const file = path.join(OUT_DIR, name);
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(file, Buffer.from(shot.data, 'base64'));
  results.screenshots.push(file);
  return file;
}

async function waitFor(expression, timeout = 12000, interval = 100) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await evaluate(expression).catch(() => false)) return true;
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for: ${expression}`);
}

async function clickSelector(selector) {
  const point = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  if (!point) throw new Error(`No element for ${selector}`);
  await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
  await call('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', buttons: 1, clickCount: 1 });
  await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
  return point;
}

async function pressKey(key, code, keyCode) {
  const params = {
    key,
    code,
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
  };
  await call('Input.dispatchKeyEvent', { type: 'keyDown', ...params, ...(key.length === 1 ? { text: key } : {}) });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
}

function overlap(a, b, tolerance = 0.5) {
  if (!a || !b) return false;
  return (
    a.left < b.right - tolerance &&
    b.left < a.right - tolerance &&
    a.top < b.bottom - tolerance &&
    b.top < a.bottom - tolerance
  );
}

async function layoutSnapshot() {
  return evaluate(`(() => {
    const rect = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const tabs = [...document.querySelectorAll('.scene-tab')].map((tab) => ({
      scene: tab.dataset.scene,
      active: tab.classList.contains('is-active'),
      rect: rect('[data-scene="' + tab.dataset.scene + '"]'),
    }));
    const strip = document.querySelector('.control-strip:not(.is-hidden)');
    const status = document.querySelector('.scene-file-status');
    return {
      viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
      card: rect('.scene-file'),
      tabsBar: rect('.scene-switch'),
      actions: rect('.top-actions'),
      bottomBar: rect('.bottom-bar'),
      status: status ? { ...rect('.scene-file-status'), scrollWidth: status.scrollWidth, clientWidth: status.clientWidth } : null,
      coordHud: rect('#coordHud'),
      toast: rect('#toast'),
      crosshair: rect('#crosshair'),
      tabs,
      tabRows: [...new Set(tabs.map((tab) => Math.round(tab.rect.top)))],
      visibleStrip: strip?.id ?? null,
      bodyScroll: { width: document.body.scrollWidth, height: document.body.scrollHeight },
      docScroll: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight },
    };
  })()`);
}

function checkLayout(label, layout, mode) {
  const failures = [];
  const { card, tabsBar, actions, bottomBar } = layout;
  if (!card || !tabsBar || !actions || !bottomBar) failures.push('missing top/bottom HUD rects');

  if (mode === 'wide') {
    if (card && tabsBar && card.right > tabsBar.left + 1) failures.push(`card overlaps tabs (${card.right} > ${tabsBar.left})`);
    if (tabsBar && actions && tabsBar.right > actions.left + 1) failures.push(`tabs overlap actions (${tabsBar.right} > ${actions.left})`);
    if (layout.tabRows.length !== 1) failures.push(`tabs wrap into ${layout.tabRows.length} rows`);
  } else {
    if (overlap(card, tabsBar)) failures.push('card overlaps tabs');
    if (overlap(tabsBar, actions)) failures.push('tabs overlap actions');
    if (overlap(card, actions)) failures.push('card overlaps actions');
  }

  if (layout.viewport.width <= 900) {
    if (layout.docScroll.width > layout.viewport.width + 1) failures.push(`horizontal page overflow ${layout.docScroll.width} > ${layout.viewport.width}`);
    if (layout.docScroll.height > layout.viewport.height + 1) failures.push(`vertical page overflow ${layout.docScroll.height} > ${layout.viewport.height}`);
  }
  for (const [name, rect] of Object.entries({ card, tabsBar, actions, bottomBar })) {
    if (rect && (rect.left < -1 || rect.top < -1 || rect.right > layout.viewport.width + 1 || rect.bottom > layout.viewport.height + 1)) {
      failures.push(`${name} outside viewport`);
    }
  }
  if (bottomBar && bottomBar.top < layout.viewport.height * 0.72) failures.push('bottom bar rises into centre');
  if (card && card.bottom > layout.viewport.height * 0.24) failures.push('archive card reaches into centre');
  if (layout.status && layout.status.scrollWidth > layout.status.clientWidth + 1) {
    failures.push(`status row overflows (${layout.status.scrollWidth} > ${layout.status.clientWidth})`);
  }
  results.checks[label] = { mode, failures, layout };
  if (failures.length) throw new Error(`${label}: ${failures.join('; ')}`);
}

async function inspectScene(expected) {
  return evaluate(`(() => {
    const active = document.querySelector('.scene-tab.is-active');
    const visible = [...document.querySelectorAll('.control-strip')]
      .filter((strip) => !strip.classList.contains('is-hidden'))
      .map((strip) => strip.id);
    return {
      previewScene: window.__PREVIEW__.getScene(),
      title: document.getElementById('sceneTitle')?.textContent,
      fileNumber: document.getElementById('sceneFileNumber')?.textContent,
      eyebrow: document.getElementById('sceneEyebrow')?.textContent,
      activeTab: active?.dataset.scene ?? null,
      activeTabLabel: active?.querySelector('.tab-name')?.textContent ?? null,
      selectedStampVisible: active ? getComputedStyle(active.querySelector('.tab-selected')).display !== 'none' : false,
      visibleStrips: visible,
      transitionActive: document.getElementById('sceneTransition')?.classList.contains('is-active') ?? false,
      titleTarget: ${JSON.stringify({ id: expected.id, code: expected.code, title: expected.title, en: expected.en, strip: expected.strip })},
    };
  })()`);
}

function assertScene(snapshot, expected, label) {
  const failures = [];
  if (snapshot.previewScene !== expected.id) failures.push(`preview scene ${snapshot.previewScene} != ${expected.id}`);
  if (snapshot.title !== expected.title) failures.push(`title "${snapshot.title}" != "${expected.title}"`);
  if (snapshot.fileNumber !== expected.code) failures.push(`file number "${snapshot.fileNumber}" != "${expected.code}"`);
  if (snapshot.eyebrow !== expected.en) failures.push(`english "${snapshot.eyebrow}" != "${expected.en}"`);
  if (snapshot.activeTab !== expected.id) failures.push(`active tab ${snapshot.activeTab} != ${expected.id}`);
  if (!snapshot.selectedStampVisible) failures.push('SELECTED stamp hidden');
  if (!snapshot.visibleStrips.includes(expected.strip)) failures.push(`visible strips ${snapshot.visibleStrips.join(',')} missing ${expected.strip}`);
  if (snapshot.visibleStrips.length !== 1) failures.push(`expected one control strip, got ${snapshot.visibleStrips.length}`);
  if (snapshot.transitionActive) failures.push('transition still active');
  results.checks[label] = { failures, snapshot };
  if (failures.length) throw new Error(`${label}: ${failures.join('; ')}`);
}

async function findInteraction() {
  const candidates = await evaluate(`(() => {
    const api = window.__PREVIEW__;
    const id = api.getScene();
    const inst = api[id] || api.dorm;
    const meshes = inst?.getInteractableMeshes?.() || inst?.interactiveMeshes || [];
    const cam = api.camera;
    const v = cam.position.clone();
    const seen = new Map();
    for (const m of meshes) {
      if (!m.visible) continue;
      m.getWorldPosition(v);
      const p = v.clone().project(cam);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.z < -1 || p.z > 1) continue;
      const x = (p.x * 0.5 + 0.5) * innerWidth;
      const y = (-p.y * 0.5 + 0.5) * innerHeight;
      if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) continue;
      const key = m.userData.interactiveId ?? m.name ?? '?';
      if (!seen.has(key)) seen.set(key, { id: key, x, y, d: Math.hypot(x - innerWidth / 2, y - innerHeight / 2) });
    }
    return [...seen.values()].sort((a, b) => a.d - b.d).slice(0, 18);
  })()`);

  for (const candidate of candidates) {
    for (const [dx, dy] of [[0, 0], [-18, 0], [18, 0], [0, -18], [0, 18], [-34, 0], [34, 0], [0, -34], [0, 34]]) {
      const x = candidate.x + dx;
      const y = candidate.y + dy;
      if (x < 0 || x > WIDTH || y < 0 || y > HEIGHT) continue;
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await sleep(130);
      const visible = await evaluate(`document.getElementById('interactionBadge')?.classList.contains('visible')`).catch(() => false);
      if (visible) {
        return {
          ...candidate,
          x,
          y,
          text: await evaluate(`document.getElementById('interactionText')?.textContent`),
        };
      }
    }
  }
  return null;
}

async function setViewport(width, height) {
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 760 });
  await sleep(700);
}

// ------------------------------------------------------------------ //
// Boot
// ------------------------------------------------------------------ //

await openScene(cdp, URL, { readyTimeout: 45000 });
await waitFor(`document.getElementById('loader')?.classList.contains('is-hidden')`);
await sleep(2200);
results.checks.consoleErrorsAtBoot = await evaluate(`window.__hudErrors ?? []`);

// 1. Default dorm.
await screenshot('hud-01-dorm-1600.png');
assertScene(await inspectScene(SCENES[0]), SCENES[0], 'scene:dorm');

const initialLayout = await layoutSnapshot();
checkLayout('layout:1600', initialLayout, 'wide');
if (initialLayout.tabRows.length !== 1) throw new Error('tabs are not a single row at 1600x900');
if (initialLayout.visibleStrip !== 'dormControls') throw new Error(`dorm strip not visible: ${initialLayout.visibleStrip}`);

// 2. Interaction badge — face the wardrobe, hover its left door.
await evaluate(`window.__PREVIEW__.setView({ yaw: 1.525, pitch: -0.05 })`);
await sleep(500);
const interaction = await findInteraction();
if (!interaction) throw new Error('could not trigger the interaction badge');
results.checks.interaction = interaction;
await screenshot('hud-02-interaction-1600.png');

// Clear the prompt and restore the authored dorm view.
await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1450, y: 650 });
await evaluate(`window.__PREVIEW__.resetView()`);
await sleep(350);

// 3. Coordinate observation log.
await pressKey('F1', 'F1', 112);
await sleep(350);
const coord = await evaluate(`(() => {
  const hud = document.getElementById('coordHud');
  const values = ['coordX', 'coordY', 'coordZ', 'coordYaw', 'coordPitch'].map((id) => document.getElementById(id)?.textContent);
  return {
    hidden: hud?.hidden,
    visible: hud ? !hud.hidden : false,
    buttonActive: document.getElementById('coordButton')?.classList.contains('is-active'),
    values,
    text: hud?.innerText ?? '',
  };
})()`);
results.checks.coord = coord;
if (!coord.visible || !coord.buttonActive) throw new Error('coordinate HUD did not open');
if (coord.values.some((value) => value === null || value === undefined || value === '')) throw new Error('coordinate fields are empty');
await screenshot('hud-03-coord-1600.png');
await clickSelector('#coordCopy');
await sleep(350);
const copyToast = await evaluate(`document.getElementById('toast')?.textContent`);
results.checks.coordCopy = { toast: copyToast };
if (copyToast !== '坐标已复制') throw new Error(`coordinate copy toast was "${copyToast}"`);
await pressKey('F1', 'F1', 112);
await sleep(250);

// 4. Manual overlay, opened by button; close with H; reopen with H; close with ESC.
await clickSelector('#helpButton');
await sleep(320);
const manualOpen = await evaluate(`(() => {
  const howto = document.getElementById('howto');
  return {
    hidden: howto?.hidden,
    ariaHidden: howto?.getAttribute('aria-hidden'),
    bodyClass: document.body.classList.contains('is-manual-open'),
    uiLayerInert: document.querySelector('.ui-layer')?.inert,
    focus: document.activeElement?.id,
    closeVisible: !document.getElementById('howtoClose')?.hidden,
    blocks: [...document.querySelectorAll('.manual-block')].map((block) => block.innerText.split('\\n').slice(0, 2).join(' ')),
  };
})()`);
results.checks.manual = manualOpen;
if (manualOpen.hidden || manualOpen.ariaHidden !== 'false' || !manualOpen.bodyClass || !manualOpen.uiLayerInert) {
  throw new Error('manual overlay did not open correctly');
}
if (manualOpen.blocks.length !== 4) throw new Error(`expected 4 manual blocks, got ${manualOpen.blocks.length}`);
await screenshot('hud-04-manual-1600.png');
await pressKey('h', 'KeyH', 72);
await sleep(300);
const manualClosedByH = await evaluate(`document.getElementById('howto')?.hidden === true && !document.body.classList.contains('is-manual-open')`);
if (!manualClosedByH) throw new Error('H did not close the manual');
await pressKey('h', 'KeyH', 72);
await sleep(300);
const manualReopened = await evaluate(`document.getElementById('howto')?.hidden === false`);
if (!manualReopened) throw new Error('H did not open the manual');
await pressKey('Escape', 'Escape', 27);
await sleep(300);
const manualClosedByEsc = await evaluate(`document.getElementById('howto')?.hidden === true`);
if (!manualClosedByEsc) throw new Error('ESC did not close the manual');
results.checks.manualKeyboard = { closedByH: manualClosedByH, reopenedByH: manualReopened, closedByEsc: manualClosedByEsc };

// 5. Dining transition card mid-cut, then dining room.
await clickSelector('.scene-tab[data-scene="dining"]');
await sleep(150);
const transition = await evaluate(`(() => {
  const card = document.getElementById('sceneTransition');
  return {
    active: card?.classList.contains('is-active'),
    number: document.getElementById('sceneTransitionNumber')?.textContent,
    title: document.getElementById('sceneTransitionTitle')?.textContent,
    en: document.getElementById('sceneTransitionEn')?.textContent,
  };
})()`);
results.checks.transition = transition;
if (!transition.active) throw new Error('transition card was not active at 150ms');
if (transition.number !== '02' || transition.title !== '学生餐厅' || transition.en !== 'DINING HALL') {
  throw new Error(`transition card content wrong: ${JSON.stringify(transition)}`);
}
await screenshot('hud-05-transition-1600.png');
await waitFor(`window.__PREVIEW__.getScene() === 'dining' && !document.getElementById('sceneTransition').classList.contains('is-active')`, 20000);
await sleep(600);
await screenshot('hud-06-dining-1600.png');
assertScene(await inspectScene(SCENES[1]), SCENES[1], 'scene:dining');

// 5b. While the manual is open, held movement keys must not move the room.
const viewBeforePause = await evaluate(`window.__PREVIEW__.getView()`);
await pressKey('h', 'KeyH', 72);
await sleep(300);
const pauseOpen = await evaluate(`document.getElementById('howto')?.hidden === false`);
if (!pauseOpen) throw new Error('manual did not open for the input-pause check');
await call('Input.dispatchKeyEvent', {
  type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87, text: 'w',
});
await sleep(600);
await call('Input.dispatchKeyEvent', {
  type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87,
});
await sleep(200);
const viewWhilePaused = await evaluate(`window.__PREVIEW__.getView()`);
const pauseDelta = Math.hypot(viewWhilePaused.x - viewBeforePause.x, viewWhilePaused.z - viewBeforePause.z);
results.checks.manualInputPause = { before: viewBeforePause, whilePaused: viewWhilePaused, delta: pauseDelta };
if (pauseDelta > 0.01) throw new Error(`scene moved while manual was open: ${pauseDelta}`);
await pressKey('h', 'KeyH', 72);
await sleep(300);
const resumed = await evaluate(`document.getElementById('howto')?.hidden === true`);
if (!resumed) throw new Error('manual did not close after the input-pause check');

// 6. Every scene: title / number / tab / control strip.
for (const scene of SCENES) {
  if (scene.id === 'dining') continue;
  await clickSelector(`.scene-tab[data-scene="${scene.id}"]`);
  await waitFor(`window.__PREVIEW__.getScene() === '${scene.id}' && !document.getElementById('sceneTransition').classList.contains('is-active')`, 20000);
  await sleep(250);
  assertScene(await inspectScene(scene), scene, `scene:${scene.id}`);
}

// 7. Fullscreen: only crosshair + interaction + toast survive.
await clickSelector('#fullscreenButton');
await sleep(900);
const fullscreen = await evaluate(`(() => {
  const style = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const computed = getComputedStyle(el);
    return { visibility: computed.visibility, opacity: computed.opacity, display: computed.display };
  };
  return {
    fullscreenElement: document.fullscreenElement?.tagName ?? null,
    bodyClass: document.body.classList.contains('is-fullscreen'),
    topBar: style('.top-bar'),
    bottomBar: style('.bottom-bar'),
    coordHud: style('#coordHud'),
    crosshair: style('#crosshair'),
    interaction: style('#interactionBadge'),
    toast: style('#toast'),
    manualHidden: document.getElementById('howto')?.hidden,
  };
})()`);
results.checks.fullscreen = fullscreen;
if (!fullscreen.fullscreenElement || !fullscreen.bodyClass) throw new Error('fullscreen did not engage');
if (fullscreen.topBar.visibility !== 'hidden' || fullscreen.bottomBar.visibility !== 'hidden') throw new Error('chrome still visible in fullscreen');
if (fullscreen.crosshair.visibility !== 'visible') throw new Error('crosshair hidden in fullscreen');
if (!fullscreen.manualHidden) throw new Error('manual unexpectedly open in fullscreen');
await screenshot('hud-07-fullscreen-1600.png');
await evaluate(`document.exitFullscreen?.()`);
await sleep(700);

// 7b. Crosshair target + frozen states, still in fullscreen.
await evaluate(`window.__PREVIEW__.transitionToScene('dorm')`);
await sleep(1500);
await evaluate(`window.__PREVIEW__.setView({ yaw: 1.525, pitch: -0.05 })`);
await sleep(400);
await clickSelector('#fullscreenButton');
await sleep(900);
await evaluate(`window.__PREVIEW__.setView({ yaw: 1.525, pitch: -0.05 })`);
await sleep(450);
const crosshairTarget = await evaluate(`(() => ({
  fullscreen: Boolean(document.fullscreenElement),
  hasTarget: document.getElementById('crosshair')?.classList.contains('has-target'),
  color: getComputedStyle(document.getElementById('crosshair')).color,
  transform: getComputedStyle(document.getElementById('crosshair')).transform,
  interaction: document.getElementById('interactionBadge')?.classList.contains('visible'),
}))()`);
results.checks.crosshairTarget = crosshairTarget;
if (!crosshairTarget.fullscreen || !crosshairTarget.hasTarget) throw new Error(`crosshair target state failed: ${JSON.stringify(crosshairTarget)}`);
if (crosshairTarget.color !== 'rgb(72, 224, 255)') throw new Error('target crosshair is not V3 cyan');
await screenshot('hud-13-crosshair-target.png');

await evaluate(`window.__PREVIEW__.setFrozen(true)`);
await sleep(350);
const crosshairFrozen = await evaluate(`(() => {
  const ring = document.querySelector('#crosshair .v3-cursor-ring');
  return {
    bodyClass: document.body.classList.contains('is-view-frozen'),
    ringBorderStyle: ring ? getComputedStyle(ring).borderTopStyle : null,
    ringShadow: ring ? getComputedStyle(ring).boxShadow : null,
    color: getComputedStyle(document.getElementById('crosshair')).color,
  };
})()`);
results.checks.crosshairFrozen = crosshairFrozen;
if (!crosshairFrozen.bodyClass || crosshairFrozen.ringBorderStyle !== 'dashed') throw new Error('frozen crosshair dashed state failed');
await screenshot('hud-14-crosshair-frozen.png');
await evaluate(`window.__PREVIEW__.setFrozen(false)`);
await evaluate(`document.exitFullscreen?.()`);
await sleep(700);
await evaluate(`window.__PREVIEW__.resetView()`);
await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 20, y: 520 });
await sleep(400);

// 7c. Reduced motion switches off pulses, scanline loops and jitter.
await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await sleep(250);
const reducedMotion = await evaluate(`(() => ({
  recPulse: getComputedStyle(document.querySelector('.rec-dot')).animationName,
  loaderBar: getComputedStyle(document.querySelector('.loader-line'), '::after').animationName,
  badgeTransition: getComputedStyle(document.getElementById('interactionBadge')).transitionDuration,
  sysTransition: getComputedStyle(document.querySelector('.sys-button')).transitionDuration,
}))()`);
results.checks.reducedMotion = reducedMotion;
if (reducedMotion.recPulse !== 'none' || reducedMotion.loaderBar !== 'none') throw new Error('reduced-motion animations still active');
await call('Emulation.setEmulatedMedia', { features: [] });

// 7d. Hover state of an inactive evidence tag.
await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 650, y: 45 });
await sleep(250);
const tabHover = await evaluate(`(() => {
  const style = getComputedStyle(document.querySelector('.scene-tab[data-scene="dining"]'));
  return { color: style.color, boxShadow: style.boxShadow, background: style.backgroundColor };
})()`);
results.checks.tabHover = tabHover;
if (tabHover.color !== 'rgb(255, 255, 255)' || !tabHover.boxShadow.includes('72, 224, 255')) {
  throw new Error(`tab hover state failed: ${JSON.stringify(tabHover)}`);
}

// 8. Responsive layouts.
await setViewport(1366, 768);
const layout1366 = await layoutSnapshot();
checkLayout('layout:1366', layout1366, 'wide');
await screenshot('hud-08-1366x768.png');

await setViewport(1280, 720);
const layout1280 = await layoutSnapshot();
checkLayout('layout:1280', layout1280, 'wide');
await screenshot('hud-09-1280x720.png');

await setViewport(390, 844);
const layout390 = await layoutSnapshot();
checkLayout('layout:390', layout390, 'stacked');
await screenshot('hud-10-mobile-390x844.png');

// Mobile manual sanity check.
await clickSelector('#helpButton');
await sleep(350);
const mobileManual = await evaluate(`(() => {
  const card = document.querySelector('.manual-card');
  const r = card?.getBoundingClientRect();
  return { hidden: document.getElementById('howto')?.hidden, rect: r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom } : null, scrollWidth: card?.scrollWidth, clientWidth: card?.clientWidth };
})()`);
results.checks.mobileManual = mobileManual;
if (mobileManual.hidden || !mobileManual.rect) throw new Error('mobile manual did not open');
if (mobileManual.rect.right > 391 || mobileManual.rect.left < -1) throw new Error('mobile manual horizontally overflows');
await screenshot('hud-11-mobile-manual.png');
await pressKey('Escape', 'Escape', 27);
await sleep(250);

await setViewport(1600, 900);
await sleep(700);
const finalLayout = await layoutSnapshot();
checkLayout('layout:1600-final', finalLayout, 'wide');

// 9. Loader (forced visible again after boot so it can be inspected).
await evaluate(`(() => {
  const loader = document.getElementById('loader');
  loader.classList.remove('is-hidden');
  loader.removeAttribute('aria-hidden');
})()`);
await sleep(350);
await screenshot('hud-12-loader-1600.png');
const loaderState = await evaluate(`(() => {
  const loader = document.getElementById('loader');
  return {
    visible: !loader.classList.contains('is-hidden'),
    title: loader.querySelector('.loader-title')?.textContent,
    subtitle: loader.querySelector('.loader-subtitle')?.textContent,
    mark: Boolean(loader.querySelector('.loader-mark svg')),
    line: Boolean(loader.querySelector('.loader-line')),
  };
})()`);
results.checks.loader = loaderState;
if (!loaderState.visible || !loaderState.mark || loaderState.title !== '正在布置现场') throw new Error('loader state failed');
await evaluate(`document.getElementById('loader').classList.add('is-hidden')`);
await sleep(450);

const fps = await evaluate(measureExpression(3000));
results.checks.fps = fps;
results.checks.finalScene = await evaluate(`window.__PREVIEW__.getScene()`);
results.errors = await evaluate(`window.__hudErrors ?? []`);

const reportPath = path.join(OUT_DIR, 'hud-verify.json');
await fs.writeFile(reportPath, JSON.stringify(results, null, 2));
console.log(JSON.stringify({
  ok: results.errors.length === 0,
  screenshots: results.screenshots,
  report: reportPath,
  fps,
  finalScene: results.checks.finalScene,
  errors: results.errors,
  sceneChecks: Object.keys(results.checks).filter((key) => key.startsWith('scene:')),
  interaction: results.checks.interaction,
  transition: results.checks.transition,
  fullscreen: results.checks.fullscreen,
  layouts: ['layout:1600', 'layout:1366', 'layout:1280', 'layout:390', 'layout:1600-final'].map((key) => ({
    key,
    rows: results.checks[key]?.layout?.tabRows,
    failures: results.checks[key]?.failures,
  })),
}, null, 2));

cdp.close();
