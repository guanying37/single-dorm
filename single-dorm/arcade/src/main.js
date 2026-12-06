import * as THREE from 'three';
import { START, INTERACTION } from './config.js';
import { ArcadeScene } from './scene.js';
import { ArcadeControls } from './player.js';

/* ------------------------------------------------------------------ *
 * 地下游戏厅独立预览。
 *
 * 只做渲染器、第一人称输入、FPS / 坐标 HUD、全屏与指针锁定。场景本体
 * 与同页切换的 hub 共用 ArcadeScene / ArcadeControls；本文件不产生任何
 * 音效，也不依赖外部字体或网络。
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('stage');
const loader = document.getElementById('loader');
const fullscreenButton = document.getElementById('fullscreenButton');
const helpButton = document.getElementById('helpButton');
const fpsValue = document.getElementById('fpsValue');
const fpsDot = document.getElementById('fpsDot');
const qualityLabel = document.getElementById('qualityLabel');
const crosshair = document.getElementById('crosshair');
const toast = document.getElementById('toast');
const lockHint = document.getElementById('lockHint');
const lockHintText = document.getElementById('lockHintText');
const coordHud = document.getElementById('coordHud');
const coordX = document.getElementById('coordX');
const coordY = document.getElementById('coordY');
const coordZ = document.getElementById('coordZ');
const coordYaw = document.getElementById('coordYaw');
const coordPitch = document.getElementById('coordPitch');
const coordEye = document.getElementById('coordEye');
const coordCopy = document.getElementById('coordCopy');
const coordClose = document.getElementById('coordClose');

const params = new URLSearchParams(window.location.search);
const captureMode = params.has('capture');
const hideHud = params.get('hud') === '0';
if (hideHud) document.body.classList.add('hud-hidden');

const state = {
  isFullscreen: false,
  pointerLocked: false,
  pointerLockUnavailable: false,
  frozen: false,
  dragging: false,
  dragMoved: 0,
  dragStartTime: 0,
  hasPointer: true,
  ready: false,
  coordHudVisible: false,
};

let renderer = null;
let arcade = null;
let camera = null;
let controls = null;
let rafId = 0;
let toastTimer = 0;
let lastFrameTime = performance.now();
let elapsedTime = 0;
let fpsFrames = 0;
let fpsWindowStart = performance.now();
let smoothFps = 60;
let quality = 1;
let baseQuality = 1;
let qualityReductions = 0;
let qualityFloor = 0.7;
let warmupUntil = performance.now() + 3200;
let badFpsWindows = 0;
let goodFpsWindows = 0;
let statsSnapshot = { calls: 0, triangles: 0 };

const HOME = { x: START.x, z: START.z, yaw: START.yaw, pitch: START.pitch, fov: START.fov };

function showToast(message, duration = 2200) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  if (duration > 0) toastTimer = window.setTimeout(() => toast.classList.remove('visible'), duration);
}

function syncLockHint() {
  if (!lockHint) return;
  const visible = !state.pointerLocked && !captureMode;
  lockHint.classList.toggle('visible', visible);
  lockHint.setAttribute('aria-hidden', visible ? 'false' : 'true');
  if (lockHintText) {
    lockHintText.textContent = state.pointerLockUnavailable
      ? '鼠标锁定不可用 · 按住左键拖动环顾 · 右键冻结视线'
      : '点击画面捕获鼠标 · 按住左键拖动也可环顾 · 右键冻结视线';
  }
}

function updateProjection() {
  if (!camera || !renderer) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / Math.max(1, height);
  camera.aspect = aspect;
  camera.fov = aspect < 0.85 ? 78 : HOME.fov;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(quality);
  renderer.setSize(width, height, false);
}

function setFrozen(value, announce = false) {
  state.frozen = Boolean(value);
  controls?.setFrozen(state.frozen);
  document.body.classList.toggle('is-view-frozen', state.frozen);
  if (announce) showToast(state.frozen ? '视线已固定 · 右键解锁' : '视线已解锁', 1200);
}

function recenterView() {
  if (controls?.recenter()) showToast('视野回正', 700);
}

async function tryPointerLock(userInitiated = false) {
  if (!canvas || captureMode) return false;
  if (document.pointerLockElement === canvas) return true;
  try {
    const result = canvas.requestPointerLock();
    if (result && typeof result.catch === 'function') {
      await result.catch(() => {
        if (userInitiated) {
          state.pointerLockUnavailable = true;
          showToast('未捕获鼠标：按住左键仍可拖动环顾。', 2400);
        }
        syncLockHint();
      });
    }
    const locked = document.pointerLockElement === canvas;
    if (userInitiated && !locked) state.pointerLockUnavailable = true;
    if (locked) state.pointerLockUnavailable = false;
    syncLockHint();
    return locked;
  } catch {
    if (userInitiated) {
      state.pointerLockUnavailable = true;
      showToast('未捕获鼠标：按住左键仍可拖动环顾。', 2400);
    }
    syncLockHint();
    return false;
  }
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (!document.fullscreenEnabled) {
      showToast('当前环境不允许网页全屏，可尝试按 F11。', 2600);
      return;
    }
    try {
      const lockAttempt = tryPointerLock(false);
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      state.isFullscreen = Boolean(document.fullscreenElement);
      document.body.classList.toggle('is-fullscreen', state.isFullscreen);
      await lockAttempt;
      if (!state.pointerLocked) await tryPointerLock(false);
    } catch {
      if (document.pointerLockElement) document.exitPointerLock();
      showToast('浏览器未允许全屏，可尝试 F11。', 2600);
    }
  } else {
    try {
      await document.exitFullscreen();
    } catch {
      // Already leaving.
    }
  }
}

function setCoordHud(visible, announce = true) {
  state.coordHudVisible = Boolean(visible);
  if (coordHud) coordHud.hidden = !state.coordHudVisible;
  helpButton?.classList.toggle('is-active', state.coordHudVisible);
  if (state.coordHudVisible) {
    updateCoordHud();
    if (announce) showToast('实时坐标已显示 · 再次按 F1 关闭', 1500);
  }
}

function normalizeDegrees(value) {
  return ((value * 180 / Math.PI + 360) % 360);
}

function currentPose() {
  if (!controls) return null;
  const view = controls.getView();
  return { x: view.x, y: view.y, z: view.z, yaw: view.yaw, pitch: view.pitch };
}

function buildCoordText() {
  const pose = currentPose();
  if (!pose) return '';
  return `scene=arcade mode=walk x=${pose.x.toFixed(2)} y=${pose.y.toFixed(2)} z=${pose.z.toFixed(2)} yaw=${normalizeDegrees(pose.yaw).toFixed(1)}° pitch=${(pose.pitch * 180 / Math.PI).toFixed(1)}°`;
}

function updateCoordHud() {
  if (!state.coordHudVisible) return;
  const pose = currentPose();
  if (!pose) return;
  if (coordX) coordX.textContent = pose.x.toFixed(2);
  if (coordY) coordY.textContent = pose.y.toFixed(2);
  if (coordZ) coordZ.textContent = pose.z.toFixed(2);
  if (coordYaw) coordYaw.textContent = `${normalizeDegrees(pose.yaw).toFixed(1)}°`;
  if (coordPitch) coordPitch.textContent = `${(pose.pitch * 180 / Math.PI).toFixed(1)}°`;
  if (coordEye) coordEye.textContent = (pose.y).toFixed(2);
}

function copyCoordText() {
  const text = buildCoordText();
  if (!text) return;
  const done = () => showToast('坐标已复制', 1200);
  const fallback = () => {
    try {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      document.body.removeChild(field);
      done();
    } catch {
      showToast('复制失败，请手动选中坐标', 1800);
    }
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(fallback);
  } else {
    fallback();
  }
}

function updateFps(now, frameMs = 0) {
  if (frameMs > 250) {
    fpsWindowStart = now;
    fpsFrames = 0;
    return;
  }
  fpsFrames += 1;
  const elapsed = now - fpsWindowStart;
  if (elapsed < 500) return;
  const measured = (fpsFrames * 1000) / elapsed;
  smoothFps = smoothFps * 0.55 + measured * 0.45;
  const display = Math.max(0, Math.min(999, Math.round(smoothFps)));
  if (fpsValue) fpsValue.textContent = String(display);
  if (fpsDot) {
    fpsDot.classList.toggle('warn', display < 52 && display >= 30);
    fpsDot.classList.toggle('bad', display < 30);
  }
  fpsFrames = 0;
  fpsWindowStart = now;
  if (captureMode) return;

  badFpsWindows = smoothFps < 44 ? badFpsWindows + 1 : 0;
  goodFpsWindows = smoothFps >= 57 ? goodFpsWindows + 1 : 0;
  if (now > warmupUntil && badFpsWindows >= 2 && qualityReductions < 4 && quality > qualityFloor) {
    quality = Math.max(qualityFloor, quality - 0.14);
    qualityReductions += 1;
    badFpsWindows = 0;
    warmupUntil = now + 3000;
    updateProjection();
  } else if (quality < baseQuality - 0.001 && goodFpsWindows >= 6) {
    quality = Math.min(baseQuality, quality + 0.14);
    qualityReductions = Math.max(0, qualityReductions - 1);
    goodFpsWindows = 0;
    updateProjection();
  }
  if (qualityLabel) qualityLabel.textContent = quality < baseQuality - 0.001 ? '自适应' : '实时';
}

function animate(now) {
  rafId = requestAnimationFrame(animate);
  const frameMs = Math.max(0, now - lastFrameTime);
  const dt = Math.min(0.05, frameMs / 1000);
  lastFrameTime = now;
  elapsedTime += dt;

  controls.update(dt);
  arcade.update(dt, elapsedTime);
  updateCoordHud();
  renderer.render(arcade.scene, camera);
  updateFps(now, frameMs);

  if (!statsSnapshot.calls || elapsedTime - (statsSnapshot.at || 0) > 1) {
    statsSnapshot = {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
      quality,
      at: elapsedTime,
    };
  }
}

function onPointerDown(event) {
  if (!arcade || captureMode) return;
  if (event.button === 1) {
    event.preventDefault();
    recenterView();
    return;
  }
  if (event.button === 2) {
    event.preventDefault();
    setFrozen(!state.frozen, true);
    if (!state.pointerLocked) tryPointerLock(true);
    return;
  }
  if (event.button !== 0) return;
  event.preventDefault();
  canvas.focus({ preventScroll: true });
  state.dragging = true;
  state.dragMoved = 0;
  state.dragStartTime = performance.now();
  if (!state.pointerLocked && !state.pointerLockUnavailable) {
    tryPointerLock(true);
  }
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // Not critical.
  }
  document.body.classList.add('is-dragging');
}

function onPointerMove(event) {
  if (!arcade || captureMode) return;
  if (state.pointerLocked) {
    if (!state.frozen) controls.look(event.movementX || 0, event.movementY || 0);
    return;
  }
  if (!state.dragging) return;
  const dx = event.movementX || 0;
  const dy = event.movementY || 0;
  state.dragMoved += Math.abs(dx) + Math.abs(dy);
  if (state.dragMoved > 2) controls.look(dx, dy, 0.0027);
}

function endDrag(event) {
  if (!state.dragging) return;
  state.dragging = false;
  document.body.classList.remove('is-dragging');
  try {
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  } catch {
    // Ignore.
  }
}

function onKeyDown(event) {
  if (event.code === 'F1') {
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) setCoordHud(!state.coordHudVisible);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c' && state.coordHudVisible) {
    event.preventDefault();
    copyCoordText();
    return;
  }
  if (event.key === 'F11') {
    if (event.repeat) return;
    const wasFullscreen = Boolean(document.fullscreenElement);
    window.setTimeout(() => {
      if (Boolean(document.fullscreenElement) === wasFullscreen) toggleFullscreen();
    }, 120);
  }
}

function onFullscreenChange() {
  state.isFullscreen = Boolean(document.fullscreenElement);
  document.body.classList.toggle('is-fullscreen', state.isFullscreen);
  if (state.isFullscreen) {
    setFrozen(false);
    state.pointerLockUnavailable = false;
    tryPointerLock(true);
  } else {
    setFrozen(false);
    state.pointerLockUnavailable = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  syncLockHint();
}

function onPointerLockChange() {
  state.pointerLocked = document.pointerLockElement === canvas;
  if (state.pointerLocked) state.pointerLockUnavailable = false;
  if (state.pointerLocked) {
    showToast('鼠标已捕获 · 右键冻结视线 · ESC 释放', 2000);
  }
  syncLockHint();
}

function attachEvents() {
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', updateProjection);
  fullscreenButton?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleFullscreen();
  });
  helpButton?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    setCoordHud(!state.coordHudVisible);
  });
  coordClose?.addEventListener('click', () => setCoordHud(false, false));
  coordCopy?.addEventListener('click', copyCoordText);
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  document.addEventListener('contextmenu', (event) => {
    if (event.target === canvas || state.isFullscreen || state.pointerLocked) event.preventDefault();
  });
  document.addEventListener('mousedown', (event) => {
    if (event.button === 1) event.preventDefault();
  });
  document.addEventListener('auxclick', (event) => {
    if (event.button === 1) event.preventDefault();
  });
  window.addEventListener('beforeunload', () => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    cancelAnimationFrame(rafId);
  });
}

function setView(view) {
  if (!controls) return null;
  controls.setView(view);
  return controls.getView();
}

function resetView() {
  return setView({ x: HOME.x, z: HOME.z, yaw: HOME.yaw, pitch: HOME.pitch });
}

function readNumber(name, fallback) {
  const raw = params.get(name);
  if (raw === null) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

async function boot() {
  if (window.location.protocol === 'file:') return;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      preserveDrawingBuffer: captureMode,
    });
  } catch (error) {
    console.error(error);
    loader.innerHTML = '<div class="loader-inner"><p class="loader-title">无法启动 3D 预览</p><p class="loader-subtitle">请确认浏览器已启用 WebGL</p></div>';
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  quality = captureMode
    ? Math.min(1.25, window.devicePixelRatio || 1)
    : Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
  baseQuality = quality;
  renderer.setPixelRatio(quality);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  try {
    arcade = new ArcadeScene({ renderer, maxAnisotropy: renderer.capabilities.getMaxAnisotropy() });
  } catch (error) {
    console.error(error);
    loader.innerHTML = '<div class="loader-inner"><p class="loader-title">场景构建失败</p><p class="loader-subtitle">请打开控制台查看详细错误</p></div>';
    return;
  }

  camera = new THREE.PerspectiveCamera(HOME.fov, window.innerWidth / Math.max(1, window.innerHeight), 0.04, 60);
  camera.rotation.order = 'YXZ';

  controls = new ArcadeControls(camera, arcade.collision);
  controls.attach(window);
  controls.setView({ x: HOME.x, z: HOME.z, yaw: HOME.yaw, pitch: HOME.pitch });

  updateProjection();
  attachEvents();
  syncLockHint();

  if (captureMode) {
    controls.setView({
      x: readNumber('x', HOME.x),
      z: readNumber('z', HOME.z),
      yaw: readNumber('yaw', HOME.yaw * 180 / Math.PI) * Math.PI / 180,
      pitch: readNumber('pitch', HOME.pitch * 180 / Math.PI) * Math.PI / 180,
    });
  }

  arcade.scene.updateMatrixWorld(true);
  try {
    renderer.compile(arcade.scene, camera);
  } catch (error) {
    console.warn('Shader precompile skipped:', error);
  }

  renderer.shadowMap.needsUpdate = true;
  renderer.render(arcade.scene, camera);
  state.ready = true;
  lastFrameTime = performance.now();
  fpsWindowStart = lastFrameTime;
  warmupUntil = lastFrameTime + 3200;
  if (qualityLabel) qualityLabel.textContent = '实时';

  loader?.classList.add('is-hidden');
  window.setTimeout(() => loader?.setAttribute('aria-hidden', 'true'), 800);

  window.__ARCADE__ = {
    scene: arcade.scene,
    camera,
    renderer,
    arcade,
    arcadeControls: controls,
    setView,
    getView: () => controls.getView(),
    resetView,
    setFrozen: (value) => setFrozen(Boolean(value), true),
    setCoordHud,
    getCoordinates: () => buildCoordText(),
    getStats: () => ({
      ...statsSnapshot,
      ...arcade.getStats(),
      quality,
      fps: smoothFps,
      renderer: renderer.info.render,
      memory: renderer.info.memory,
    }),
    dispose: () => arcade.dispose(),
  };
  window.__ARCADE_READY__ = true;

  requestAnimationFrame(animate);
}

boot();

export { state as viewerState, setView, resetView };
