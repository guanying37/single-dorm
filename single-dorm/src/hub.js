import * as THREE from 'three';
import { SingleDormScene } from './scene.js';
import { DiningHallScene } from '../dining/src/scene.js';
import { FirstPersonControls } from '../dining/src/player.js';
import { START as DINING_START } from '../dining/src/config.js';
import { KitchenScene } from '../kitchen/src/scene.js';
import { KitchenControls } from '../kitchen/src/player.js';
import { START as KITCHEN_START } from '../kitchen/src/config.js';
import { ColdStoreScene } from '../coldstore/src/scene.js';
import { ColdStoreControls } from '../coldstore/src/player.js';
import { START as COLDSTORE_START } from '../coldstore/src/config.js';
import { StorageScene } from '../storage/src/scene.js';
import { StorageControls } from '../storage/src/player.js';
import { START as STORAGE_START } from '../storage/src/config.js';
import { GarbageScene } from '../garbage/src/scene.js';
import { GarbageControls } from '../garbage/src/player.js';
import { START as GARBAGE_START } from '../garbage/src/config.js';
import { LoungeScene } from '../lounge/src/scene.js';
import { LoungeControls } from '../lounge/src/player.js';
import { START as LOUNGE_START } from '../lounge/src/config.js';
import { ReadingRoomScene } from '../readingroom/src/scene.js';
import { ReadingRoomControls } from '../readingroom/src/player.js';
import { START as READINGROOM_START } from '../readingroom/src/config.js';
import { InfirmaryScene } from '../infirmary/src/scene.js';
import { InfirmaryControls } from '../infirmary/src/player.js';
import { START as INFIRMARY_START } from '../infirmary/src/config.js';
import { START as CORRIDOR_START } from '../residence/src/config.js';
import { ResidenceScene } from '../residence/src/scene.js';
import { ResidenceControls } from '../residence/src/player.js';
import { START as RESIDENCE_START } from '../residence/src/config.js';
import {
  getTabletInfo,
  installTabletApi,
  isTabletUnlocked,
  setTabletUnlocked,
  subscribeTablet,
} from './tablet.js';
import {
  disposeSceneInstance,
  restoreInteractionState,
  ScenePrewarmer,
  snapshotInteractionState,
} from './scene-lifecycle.js';
import { clamp } from '../dining/src/utils.js';

/* ------------------------------------------------------------------ *
 * One page, ten scenes — a small pool instead of ten resident rooms.
 *
 * The dorm scene keeps its fixed eye point and look-only interaction;
 * every other room uses a first-person walking controller. Only the room
 * on screen is kept in GPU memory. A room that is asked for is built
 * while the black transit card is up; the most likely next room is
 * pre-warmed one step ahead in the background (shaders compiled plus a
 * 160x90 offscreen frame) and rooms beyond the pool budget are released
 * again. Switching from the top bar therefore goes through exactly the
 * same black card as a door: cover -> teleport -> load -> fade in at the
 * room's default door view.
 *
 * The kitchen cold-room door and the cold store's heavy door are a
 * bidirectional portal pair; the other locked doors are future portals.
 * ------------------------------------------------------------------ */

const canvas = document.getElementById('stage');
const loader = document.getElementById('loader');
const fullscreenButton = document.getElementById('fullscreenButton');
const fpsValue = document.getElementById('fpsValue');
const fpsDot = document.getElementById('fpsDot');
const qualityLabel = document.getElementById('qualityLabel');
const tabletStatus = document.getElementById('tabletStatus');
const stairChoice = document.getElementById('stairChoice');
const stairBlackout = document.getElementById('stairBlackout');
const stairBlackoutTitle = document.getElementById('stairBlackoutTitle');
const stairBlackoutSub = document.getElementById('stairBlackoutSub');
const stairBlackoutBack = document.getElementById('stairBlackoutBack');
const interactionBadge = document.getElementById('interactionBadge');
const interactionText = document.getElementById('interactionText');
const interactionMouseHint = document.getElementById('interactionMouseHint');
const crosshair = document.getElementById('crosshair');
const toast = document.getElementById('toast');
const coordHud = document.getElementById('coordHud');
const coordScene = document.getElementById('coordScene');
const coordResident = document.getElementById('coordResident');
const coordMemory = document.getElementById('coordMemory');
const coordX = document.getElementById('coordX');
const coordY = document.getElementById('coordY');
const coordZ = document.getElementById('coordZ');
const coordYaw = document.getElementById('coordYaw');
const coordPitch = document.getElementById('coordPitch');
const coordButton = document.getElementById('coordButton');
const coordCopy = document.getElementById('coordCopy');
const coordClose = document.getElementById('coordClose');
const lockHint = document.getElementById('lockHint');
const lockHintText = document.getElementById('lockHintText');
const sceneTitle = document.getElementById('sceneTitle');
const sceneEyebrow = document.getElementById('sceneEyebrow');
const sceneFileNumber = document.getElementById('sceneFileNumber');
const sceneTransition = document.getElementById('sceneTransition');
const sceneTransitionTitle = document.getElementById('sceneTransitionTitle');
const sceneTransitionNumber = document.getElementById('sceneTransitionNumber');
const sceneTransitionEn = document.getElementById('sceneTransitionEn');
const helpButton = document.getElementById('helpButton');
const howto = document.getElementById('howto');
const howtoClose = document.getElementById('howtoClose');
const uiLayer = document.querySelector('.ui-layer');
const dormControls = document.getElementById('dormControls');
const diningControlsBar = document.getElementById('diningControls');
const kitchenControlsBar = document.getElementById('kitchenControls');
const coldstoreControlsBar = document.getElementById('coldstoreControls');
const storageControlsBar = document.getElementById('storageControls');
const garbageControlsBar = document.getElementById('garbageControls');
const loungeControlsBar = document.getElementById('loungeControls');
const readingroomControlsBar = document.getElementById('readingroomControls');
const infirmaryControlsBar = document.getElementById('infirmaryControls');
const corridorControlsBar = document.getElementById('corridorControls');
const residenceControlsBar = document.getElementById('residenceControls');
const sceneTabs = Array.from(document.querySelectorAll('.scene-tab'));
const sceneSwitch = document.querySelector('.scene-switch');

const params = new URLSearchParams(window.location.search);
const captureMode = params.has('capture');
const hideHud = params.get('hud') === '0';
if (hideHud) document.body.classList.add('hud-hidden');

const state = {
  active: 'dorm',
  isFullscreen: false,
  pointerLocked: false,
  pointerLockUnavailable: false,
  frozen: false,
  dragging: false,
  dragMoved: 0,
  dragStartTime: 0,
  pointerX: window.innerWidth / 2,
  pointerY: window.innerHeight / 2,
  hasPointerPosition: true,
  hovered: null,
  ready: false,
  recenter: null,
  transitioning: false,
  coordHudVisible: false,
  manualOpen: false,
};

/* Manual-overlay bookkeeping (UI only). */
let manualPreviousFrozen = false;
let manualReturnFocus = null;

let renderer = null;
let camera = null;

/* Scene instances. Only rooms inside the pool are non-null; every reader
 * goes through activeInstance()/residentScenes instead of assuming all
 * ten exist. */
let dormScene = null;
let diningScene = null;
let kitchenScene = null;
let coldStoreScene = null;
let storageScene = null;
let garbageScene = null;
let loungeScene = null;
let readingroomScene = null;
let infirmaryScene = null;
let corridorScene = null;
let residenceScene = null;

/* Controls live for the whole page: attaching the keyboard listeners
 * once per room avoids leaking a listener set every time a room is
 * rebuilt after having been released. */
let diningControls = null;
let kitchenControls = null;
let coldStoreControls = null;
let storageControls = null;
let garbageControls = null;
let loungeControls = null;
let readingroomControls = null;
let infirmaryControls = null;
let corridorControls = null;
let residenceControls = null;
let lastLoungeEntrance = 'main';

let raycaster = null;
let referenceArt = null;
/* Authored dorm eye point. Overwritten with the dorm scene's own
 * cameraHome() as soon as that room is built. */
let dormHome = {
  position: new THREE.Vector3(0.02, 1.855, 0.92),
  yaw: -0.19,
  pitch: -0.055,
  fov: 70,
};
let dormYaw = dormHome.yaw;
let dormPitch = dormHome.pitch;
let rafId = 0;
let toastTimer = 0;
let lastFrameTime = performance.now();
let elapsedTime = 0;
let fpsFrames = 0;
let fpsWindowStart = performance.now();
let smoothFps = 60;
let quality = 1;
/* 首屏的像素比，也是自适应降级后回升的目标值。 */
let baseQuality = 1;
let qualityReductions = 0;
let qualityFloor = 0.7;
let warmupUntil = performance.now() + 3200;
/* 构建 / 编译 / 释放场景会占掉一帧的几百毫秒，这段时间的帧不能进
 * FPS 统计，否则切一次场读数就掉到 30，还会把分辨率永久压低。 */
let fpsSkipUntil = 0;
let badFpsWindows = 0;
let goodFpsWindows = 0;
let hoverDirty = true;
let lastPointerClient = { x: 0, y: 0 };
let statsSnapshot = { calls: 0, triangles: 0 };

/* --- Scene pool ----------------------------------------------------- */

const SCENE_IDS = Object.freeze([
  'dorm',
  'dining',
  'kitchen',
  'coldstore',
  'storage',
  'garbage',
  'readingroom',
  'lounge',
  'infirmary',
  'residence',
]);

/** `start` fields use the authored camera of each room, used by the
 *  `?capture=1` screenshot mode. */
const SCENE_META = Object.freeze({
  dorm: {
    code: '01', en: 'DORMITORY',
    title: '单人宿舍', eyebrow: "Hope's Peak · Dormitory", hash: '#dorm',
    fov: 70, near: 0.035, far: 45, exposure: 1.02, rayFar: 12,
  },
  dining: {
    code: '02', en: 'DINING HALL',
    title: '学生餐厅', eyebrow: "Hope's Peak · Dining Hall", hash: '#dining',
    fov: DINING_START.fov, near: 0.05, far: 90, exposure: 1.02, rayFar: 4.2,
  },
  kitchen: {
    code: '03', en: 'KITCHEN',
    title: '餐厅后厨', eyebrow: "Hope's Peak · Kitchen", hash: '#kitchen',
    fov: KITCHEN_START.fov, near: 0.04, far: 60, exposure: 0.96, rayFar: 4.2,
  },
  coldstore: {
    code: '04', en: 'COLD STORAGE',
    title: '冷库储藏室', eyebrow: "Hope's Peak · Cold Store", hash: '#coldstore',
    fov: COLDSTORE_START.fov, near: 0.03, far: 20, exposure: 0.85, rayFar: 3.6,
  },
  storage: {
    code: '05', en: 'STORAGE',
    title: '杂物间', eyebrow: "Hope's Peak · Storage Room", hash: '#storage',
    fov: STORAGE_START.fov, near: 0.03, far: 20, exposure: 0.9, rayFar: 3.8,
  },
  garbage: {
    code: '06', en: 'REFUSE YARD',
    title: '垃圾处理场', eyebrow: "Hope's Peak · Refuse Yard", hash: '#garbage',
    fov: GARBAGE_START.fov, near: 0.03, far: 20, exposure: 0.96, rayFar: 3.8,
  },
  readingroom: {
    code: '07', en: 'READING ROOM',
    title: '阅览室', eyebrow: "Hope's Peak · Reading Room", hash: '#readingroom',
    fov: READINGROOM_START.fov, near: 0.03, far: 26, exposure: 1.16, rayFar: 4.2,
  },
  lounge: {
    code: '08', en: 'LOUNGE 2F',
    title: '二层休息厅', eyebrow: "Hope's Peak · Living Area 2F Lounge", hash: '#lounge',
    fov: LOUNGE_START.fov, near: 0.04, far: 80, exposure: 1.04, rayFar: 3.8,
  },
  infirmary: {
    code: '09', en: 'INFIRMARY',
    title: '医务室', eyebrow: "Hope's Peak · Infirmary", hash: '#infirmary',
    fov: INFIRMARY_START.fov, near: 0.03, far: 26, exposure: 0.96, rayFar: 3.9,
  },
  residence: {
    code: '10', en: 'RESIDENCE 2F',
    title: '住宿区 2F', eyebrow: "Hope's Peak · Residence 2F", hash: '#residence',
    fov: RESIDENCE_START.fov, near: 0.03, far: 70, exposure: 1.08, rayFar: 3.4,
  },
});

const toView = (start) => Object.freeze({
  x: start.x,
  z: start.z,
  yaw: start.yaw,
  pitch: start.pitch,
});

/** Default entry pose used by the top-bar tabs: just inside the room's
 *  front door, facing into the room. Rooms with several doors use the
 *  main entrance; the kitchen, cold store and residence reuse the same
 *  door-inside poses as the portal transitions. */
const ENTRY_SPAWNS = Object.freeze({
  dorm: null,
  // Main double doors on the south wall, facing the hall.
  dining: toView(DINING_START),
  // Inside the door back to the dining hall, facing the cooking line.
  kitchen: Object.freeze({ x: 4.7, z: -7.0, yaw: Math.PI / 2, pitch: 0 }),
  // Inside the one heavy door, facing up the single aisle.
  coldstore: Object.freeze({ x: COLDSTORE_START.x, z: 2.3, yaw: COLDSTORE_START.yaw, pitch: COLDSTORE_START.pitch }),
  storage: toView(STORAGE_START),
  garbage: toView(GARBAGE_START),
  readingroom: toView(READINGROOM_START),
  // Main west door of the long lounge, facing the round table.
  lounge: toView(LOUNGE_START),
  infirmary: toView(INFIRMARY_START),
  residence: toView(RESIDENCE_START),
});

/** Authored starts, kept separately for `?capture=1` reproductions. */
const VIEW_STARTS = Object.freeze({
  dining: toView(DINING_START),
  kitchen: toView(KITCHEN_START),
  coldstore: toView(COLDSTORE_START),
  storage: toView(STORAGE_START),
  garbage: toView(GARBAGE_START),
  readingroom: toView(READINGROOM_START),
  lounge: toView(LOUNGE_START),
  infirmary: toView(INFIRMARY_START),
  residence: toView(RESIDENCE_START),
});

/** Most likely next room when the current one has a working door. */
const PRIMARY_PORTAL = Object.freeze({
  dining: 'kitchen',
  kitchen: 'dining',
  coldstore: 'kitchen',
  residence: 'lounge',
});

const CONTROL_CLASSES = Object.freeze({
  dining: FirstPersonControls,
  kitchen: KitchenControls,
  coldstore: ColdStoreControls,
  storage: StorageControls,
  garbage: GarbageControls,
  readingroom: ReadingRoomControls,
  lounge: LoungeControls,
  infirmary: InfirmaryControls,
  residence: ResidenceControls,
});

const READY_FLAGS = Object.freeze({
  dorm: '__DORM_READY__',
  dining: '__DINING_READY__',
  kitchen: '__KITCHEN_READY__',
  coldstore: '__COLDSTORE_READY__',
  storage: '__STORAGE_READY__',
  garbage: '__GARBAGE_READY__',
  readingroom: '__READINGROOM_READY__',
  lounge: '__LOUNGE_READY__',
  infirmary: '__INFIRMARY_READY__',
  residence: '__RESIDENCE_READY__',
});

const residentScenes = new Map();
const savedViews = new Map();
const savedInteraction = new Map();
const controlPool = new Map();

function readBudget() {
  const raw = params.get('resident');
  const value = raw === null ? NaN : Number(raw);
  const fallback = 2;
  if (!Number.isFinite(value)) return fallback;
  return Math.min(5, Math.max(1, Math.round(value)));
}

/** How many rooms may stay in GPU memory at once. One on screen plus one
 *  pre-warmed neighbour by default; `?resident=1` forces a strictly
 *  single-room pool and `?resident=3` keeps more browsing history. */
const residentBudget = readBudget();
const prewarmEnabled = params.get('prewarm') !== '0' && !captureMode;

let prewarmTimer = 0;
let prewarmTargetId = null;
let prewarmer = null;
let lastSceneId = null;
let lastInputAt = performance.now();

const FULLSCREEN_HINT = '移动鼠标环顾 · 右键固定视线 · 中键回正 · E 互动 · ESC 退出';
const LOCK_FALLBACK = '点击画面捕获鼠标 · 右键固定视野 · 中键回正';

function normalizeSceneId(name) {
  if (name === 'corridor') return 'residence';
  return SCENE_IDS.includes(name) ? name : 'dorm';
}

function activeInstance() {
  return residentScenes.get(state.active)?.instance ?? null;
}

function activeScene() {
  return activeInstance()?.scene ?? null;
}

function activeMeshes() {
  const instance = activeInstance();
  if (!instance) return [];
  if (typeof instance.getInteractableMeshes === 'function') {
    return instance.getInteractableMeshes();
  }
  return instance.interactiveMeshes ?? [];
}

function activeItem(id) {
  const instance = activeInstance();
  if (!instance) return null;
  return instance.interactiveById?.get(id) ?? null;
}

function showToast(message, duration = 2200) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  if (duration > 0) {
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), duration);
  }
}

let stairBlackoutTimer = 0;
let stairEnterTimer = 0;

function showStairChoice() {
  if (!stairChoice) return;
  stairChoice.classList.remove('is-hidden');
  document.exitPointerLock?.();
  setFrozen(true);
  markHoverDirty();
}

function hideStairChoice() {
  stairChoice?.classList.add('is-hidden');
  setFrozen(false);
  markHoverDirty();
}

function showStairBlackout(target) {
  const label = target === 'floor1' ? '1F' : '礼堂';
  const is1F = target === 'floor1';
  stairChoice?.classList.add('is-hidden');
  if (!stairBlackout) {
    setFrozen(false);
    return;
  }
  window.clearTimeout(stairEnterTimer);
  stairBlackout.classList.remove('is-hidden');
  if (stairBlackoutTitle) stairBlackoutTitle.textContent = label;
  if (stairBlackoutSub) stairBlackoutSub.textContent = is1F ? '正在切入 1F……' : '正在切入……';
  window.clearTimeout(stairBlackoutTimer);
  if (!is1F) {
    stairBlackoutTimer = window.setTimeout(() => {
      if (stairBlackoutSub) stairBlackoutSub.textContent = `${label} · 场景尚未接入`;
    }, 1100);
  }
}

function enterStairTarget(target) {
  showStairBlackout(target);
  if (target !== 'floor1') return;
  window.clearTimeout(stairEnterTimer);
  stairEnterTimer = window.setTimeout(() => {
    hideStairBlackout();
    transitionToScene('dining', '学生餐厅 · 1F', DOOR_SPAWNS.stair1F);
  }, 900);
}

function hideStairBlackout() {
  window.clearTimeout(stairBlackoutTimer);
  window.clearTimeout(stairEnterTimer);
  stairBlackout?.classList.add('is-hidden');
  setFrozen(false);
  markHoverDirty();
}

/* --- Live coordinate debug (F1) ------------------------------------ */

function currentControls() {
  return controlPool.get(state.active) ?? null;
}

function getDebugPose() {
  if (!camera) return null;
  if (state.active === 'dorm') {
    return {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      yaw: dormYaw,
      pitch: dormPitch,
    };
  }
  const controls = currentControls();
  if (!controls || typeof controls.getView !== 'function') return null;
  const view = controls.getView();
  return {
    x: view.x,
    y: camera.position.y,
    z: view.z,
    yaw: view.yaw,
    pitch: view.pitch,
  };
}

function normalizeDegrees(radians) {
  if (typeof radians !== 'number' || !Number.isFinite(radians)) return 0;
  return ((radians * 180) / Math.PI + 360) % 360;
}

function buildCoordText() {
  const pose = getDebugPose();
  if (!pose) return '';
  return [
    `scene=${state.active}`,
    `x=${pose.x.toFixed(2)}`,
    `y=${pose.y.toFixed(2)}`,
    `z=${pose.z.toFixed(2)}`,
    `yaw=${normalizeDegrees(pose.yaw).toFixed(1)}°`,
    `pitch=${((pose.pitch * 180) / Math.PI).toFixed(1)}°`,
  ].join(' ');
}

function updateCoordHud() {
  if (!state.coordHudVisible || !coordHud) return;
  const pose = getDebugPose();
  if (!pose) return;
  if (coordScene) coordScene.textContent = state.active;
  if (coordX) coordX.textContent = pose.x.toFixed(2);
  if (coordY) coordY.textContent = pose.y.toFixed(2);
  if (coordZ) coordZ.textContent = pose.z.toFixed(2);
  if (coordYaw) coordYaw.textContent = `${normalizeDegrees(pose.yaw).toFixed(1)}°`;
  if (coordPitch) coordPitch.textContent = `${((pose.pitch * 180) / Math.PI).toFixed(1)}°`;
  if (coordResident) {
    const warm = prewarmTargetId && prewarmTargetId !== state.active
      ? ` · 预热 ${SCENE_META[prewarmTargetId]?.title ?? prewarmTargetId}`
      : '';
    coordResident.textContent = `${residentScenes.size} / ${residentBudget}${warm}`;
  }
  if (coordMemory && renderer) {
    const memory = memoryInfo();
    coordMemory.textContent = `${memory.textures} 贴图 · ${memory.shadowMaps} 阴影 · ${memory.geometries} 几何`;
  }
}

function setCoordHud(visible, announce = true) {
  state.coordHudVisible = Boolean(visible);
  if (coordHud) coordHud.hidden = !state.coordHudVisible;
  coordButton?.classList.toggle('is-active', state.coordHudVisible);
  if (state.coordHudVisible) {
    updateCoordHud();
    if (announce) showToast('实时坐标已显示 · F1 关闭', 1200);
  } else if (announce) {
    showToast('实时坐标已隐藏', 900);
  }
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

function markHoverDirty() {
  hoverDirty = true;
}

function syncTabletUI() {
  const info = getTabletInfo();
  if (tabletStatus) {
    tabletStatus.textContent = info.unlocked ? '平板 · 已解锁' : '平板 · 未解锁';
    tabletStatus.classList.toggle('is-unlocked', info.unlocked);
    tabletStatus.classList.toggle('is-locked', !info.unlocked);
    tabletStatus.title = info.unlocked ? '学生平板已验证：可开启铁栅栏门' : '学生平板未验证：铁栅栏门锁定';
  }
  markHoverDirty();
}

function updateProjection() {
  if (!camera || !renderer) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / Math.max(1, height);
  const meta = SCENE_META[state.active] ?? SCENE_META.dorm;
  const baseFov = state.active === 'dorm' ? dormHome.fov : meta.fov;
  camera.aspect = aspect;
  camera.fov = aspect < 0.85 ? 78 : baseFov;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(quality);
  renderer.setSize(width, height, false);
  noteHeavyWork(150);
}

function applyDormCamera() {
  if (!dormHome) return;
  camera.position.copy(dormHome.position);
  camera.rotation.set(dormPitch, dormYaw, 0, 'YXZ');
}

function shortestAngle(delta) {
  const twoPi = Math.PI * 2;
  return ((delta + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
}

/* --- Scene pool ------------------------------------------------------ *
 * Build on demand, warm the likely next room, release the rest.
 * -------------------------------------------------------------------- */

function buildSceneInstance(id) {
  const options = {
    renderer,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
  };
  switch (id) {
    case 'dining': return new DiningHallScene(options);
    case 'kitchen': return new KitchenScene(options);
    case 'coldstore': return new ColdStoreScene(options);
    case 'storage': return new StorageScene(options);
    case 'garbage': return new GarbageScene(options);
    case 'readingroom': return new ReadingRoomScene(options);
    case 'lounge': return new LoungeScene(options);
    case 'infirmary': return new InfirmaryScene(options);
    case 'residence': return new ResidenceScene(options);
    case 'dorm':
    default:
      return new SingleDormScene({ ...options, referenceArt });
  }
}

function setSceneRefs(id, instance) {
  if (id === 'dorm') dormScene = instance;
  else if (id === 'dining') diningScene = instance;
  else if (id === 'kitchen') kitchenScene = instance;
  else if (id === 'coldstore') coldStoreScene = instance;
  else if (id === 'storage') storageScene = instance;
  else if (id === 'garbage') garbageScene = instance;
  else if (id === 'readingroom') readingroomScene = instance;
  else if (id === 'lounge') loungeScene = instance;
  else if (id === 'infirmary') infirmaryScene = instance;
  else if (id === 'residence') {
    residenceScene = instance;
    corridorScene = instance;
  }
}

function setControlsRefs(id, controls) {
  if (id === 'dining') diningControls = controls;
  else if (id === 'kitchen') kitchenControls = controls;
  else if (id === 'coldstore') coldStoreControls = controls;
  else if (id === 'storage') storageControls = controls;
  else if (id === 'garbage') garbageControls = controls;
  else if (id === 'readingroom') readingroomControls = controls;
  else if (id === 'lounge') loungeControls = controls;
  else if (id === 'infirmary') infirmaryControls = controls;
  else if (id === 'residence') {
    residenceControls = controls;
    corridorControls = controls;
  }
}

/** Controls are created once and reused across room rebuilds so their
 *  window key listeners never accumulate. */
function ensureControl(id) {
  const Ctor = CONTROL_CLASSES[id];
  if (!Ctor || !camera) return null;
  let controls = controlPool.get(id);
  if (!controls) {
    controls = new Ctor(camera, null);
    controls.attach(window);
    controls.enabled = false;
    controls.keys.clear();
    controlPool.set(id, controls);
    setControlsRefs(id, controls);
  }
  return controls;
}

function markSceneReady(id) {
  const flag = READY_FLAGS[id];
  if (flag) window[flag] = true;
}

/** Builds a room if it is not already in the pool and returns it. */
function ensureScene(name) {
  const id = normalizeSceneId(name);
  const existing = residentScenes.get(id);
  if (existing) {
    existing.lastUsed = performance.now();
    return existing.instance;
  }

  const startedAt = performance.now();
  let instance = null;
  try {
    instance = buildSceneInstance(id);
  } catch (error) {
    console.error(`Could not build the "${id}" scene:`, error);
    throw error;
  }

  instance?.scene?.updateMatrixWorld?.(true);
  setSceneRefs(id, instance);

  const controls = ensureControl(id);
  if (controls) controls.collision = instance.collision ?? null;
  const saved = savedInteraction.get(id);
  if (saved?.length) restoreInteractionState(instance, saved);

  residentScenes.set(id, {
    id,
    instance,
    controls,
    builtAt: startedAt,
    buildMs: performance.now() - startedAt,
    lastUsed: performance.now(),
    warmed: false,
  });

  if (id === 'dorm' && instance?.cameraHome) {
    dormHome = {
      position: instance.cameraHome.position.clone(),
      yaw: instance.cameraHome.yaw,
      pitch: instance.cameraHome.pitch,
      fov: instance.cameraHome.fov,
    };
    dormYaw = dormHome.yaw;
    dormPitch = dormHome.pitch;
  }

  if (renderer) renderer.shadowMap.needsUpdate = true;
  markSceneReady(id);
  markHoverDirty();
  invalidateRenderTargetCache();
  noteHeavyWork(300);
  return instance;
}

function saveActiveView() {
  if (state.active === 'dorm') return;
  const controls = controlPool.get(state.active);
  if (controls?.getView) {
    try {
      savedViews.set(state.active, controls.getView());
    } catch {
      // A half-built controller has nothing worth saving.
    }
  }
}

function disableWalkingControls() {
  for (const controls of controlPool.values()) {
    controls.enabled = false;
    controls.keys.clear();
  }
}

/** Drops a room from GPU memory. Never releases the room on screen. */
function releaseScene(name) {
  const id = normalizeSceneId(name);
  if (id === state.active) return false;
  const entry = residentScenes.get(id);
  if (!entry) return false;

  // Keep lamp/wardrobe/hatch state so re-entering the room feels stable.
  const snapshot = snapshotInteractionState(entry.instance);
  if (snapshot?.length) savedInteraction.set(id, snapshot);
  else savedInteraction.delete(id);

  const { instance, controls } = entry;
  if (controls) {
    controls.enabled = false;
    controls.keys.clear();
    controls.setFrozen?.(false);
    controls.collision = null;
  }

  residentScenes.delete(id);
  setSceneRefs(id, null);
  savedViews.delete(id);

  try {
    disposeSceneInstance(instance, { renderer });
  } catch (error) {
    console.warn(`Releasing the "${id}" scene failed:`, error);
  }

  if (prewarmTargetId === id) prewarmTargetId = null;
  invalidateRenderTargetCache();
  markHoverDirty();
  noteHeavyWork(200);
  return true;
}

/** Releases least-recently-used rooms until the pool fits its budget. */
function enforceResidentBudget() {
  if (residentScenes.size <= residentBudget) return;
  const guarded = new Set([state.active]);
  if (prewarmTargetId) guarded.add(prewarmTargetId);
  const candidates = [...residentScenes.entries()]
    .filter(([id]) => !guarded.has(id))
    .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
  while (residentScenes.size > residentBudget && candidates.length > 0) {
    const [id] = candidates.shift();
    releaseScene(id);
  }
}

let budgetSweepTimer = 0;

function scheduleBudgetSweep(delay = 1500) {
  window.clearTimeout(budgetSweepTimer);
  budgetSweepTimer = window.setTimeout(() => {
    budgetSweepTimer = 0;
    enforceResidentBudget();
  }, delay);
}

function predictNextScene() {
  const portal = PRIMARY_PORTAL[state.active];
  if (portal) return portal;
  if (lastSceneId && lastSceneId !== state.active) return lastSceneId;
  return null;
}

function schedulePrewarm(targetId = null, delay = 1200, immediate = false) {
  if (!prewarmEnabled || !state.ready) return;
  window.clearTimeout(prewarmTimer);
  const run = () => {
    if (!immediate && performance.now() - lastInputAt < 1200) {
      // Do not build a room while the player is still looking around; a
      // build blocks the frame it lands in.
      prewarmTimer = window.setTimeout(run, 700);
      return;
    }
    if (document.hidden) {
      prewarmTimer = window.setTimeout(run, 1200);
      return;
    }
    prewarmTimer = 0;
    const wanted = targetId ?? predictNextScene();
    if (!wanted || state.transitioning) return;
    prewarmScene(wanted);
  };
  prewarmTimer = window.setTimeout(run, delay);
}

/**
 * Builds the destination room in the background and renders one 160x90
 * frame into a throw-away target so its shaders, textures and buffers
 * are already on the GPU when the black card lifts.
 */
function prewarmScene(name) {
  if (!prewarmEnabled || !renderer || !state.ready) return false;
  const id = normalizeSceneId(name);
  if (id === state.active || state.transitioning) return false;

  const existing = residentScenes.get(id);
  if (existing?.warmed) {
    prewarmTargetId = id;
    return true;
  }
  // A strictly single-room pool never speculatively builds a second room.
  if (!existing && residentBudget < 2) return false;
  if (!existing && residentScenes.size >= residentBudget + 1) return false;

  let instance = existing?.instance ?? null;
  if (!instance) {
    try {
      instance = ensureScene(id);
    } catch {
      return false;
    }
  }
  const entry = residentScenes.get(id);
  if (!entry) return false;

  prewarmTargetId = id;
  if (!prewarmer) prewarmer = new ScenePrewarmer(renderer);
  const meta = SCENE_META[id] ?? SCENE_META.dorm;
  const ok = prewarmer.render(instance, {
    view: id === 'dorm' ? null : ENTRY_SPAWNS[id],
    cameraHome: id === 'dorm' ? dormHome : null,
    fov: id === 'dorm' ? dormHome.fov : meta.fov,
    near: meta.near,
    far: meta.far,
    exposure: meta.exposure,
    aspect: camera?.aspect ?? 16 / 9,
  });
  entry.warmed = ok;
  entry.lastUsed = performance.now();
  invalidateRenderTargetCache();
  enforceResidentBudget();
  noteHeavyWork(300);
  return ok;
}

function setScene(name, { updateHash = true, resetView = false } = {}) {
  const next = normalizeSceneId(name);
  if (state.active === next && state.ready) {
    return;
  }

  const previous = state.active;
  // At boot there is no previous pose worth remembering; the first room
  // always opens at its door.
  if (state.ready) saveActiveView();
  disableWalkingControls();

  const instance = ensureScene(next);
  if (!instance) return;

  state.active = next;
  state.recenter = null;
  state.frozen = false;
  if (resetView) {
    savedViews.delete(next);
    if (next === 'dorm') {
      dormYaw = dormHome.yaw;
      dormPitch = dormHome.pitch;
    }
  }
  state.hovered = null;
  state.dragging = false;
  document.body.classList.remove('is-dragging', 'can-interact');
  setFrozen(false);
  setPromptItem(null);

  const meta = SCENE_META[next] ?? SCENE_META.dorm;
  camera.near = meta.near;
  camera.far = meta.far;
  camera.fov = meta.fov;
  camera.updateProjectionMatrix();

  if (next === 'dorm') {
    applyDormCamera();
  } else {
    const controls = controlPool.get(next);
    if (controls) {
      if (instance.collision) controls.collision = instance.collision;
      controls.enabled = true;
      controls.keys.clear();
      controls.setFrozen?.(false);
      const view = savedViews.get(next) ?? ENTRY_SPAWNS[next] ?? VIEW_STARTS[next];
      if (view) controls.setView(view);
    }
  }

  updateProjection();
  if (renderer) {
    renderer.toneMappingExposure = meta.exposure;
    renderer.shadowMap.needsUpdate = true;
  }
  updateSceneUI();
  statsSnapshot = { calls: 0, triangles: 0, active: next };
  try {
    renderer.compile(instance.scene, camera);
  } catch (error) {
    console.warn('Shader precompile skipped:', error);
  }
  noteHeavyWork(300);
  markHoverDirty();

  if (updateHash) {
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${meta.hash}`);
    } catch {
      // Hash-only updates can be blocked in exotic embeds; no matter.
    }
  }
  if (window.__PREVIEW__) window.__PREVIEW__.scene = instance.scene;
  if (previous !== next) lastSceneId = previous;
  // Never let a burst of programmatic switches grow the pool without
  // bound; the delayed sweep only trims the last extra room.
  if (residentScenes.size > residentBudget + 1) enforceResidentBudget();
  scheduleBudgetSweep();
}

/* Door-specific spawn points just inside each portal, facing into the
 * destination room with a level pitch. The cold store and the kitchen
 * share two doors, so the kitchen has a second spawn for the return
 * trip. */
const DOOR_SPAWNS = Object.freeze({
  // Dining kitchen door is on the east wall, south end, close to the main entrance.
  dining: { x: 16.7, z: 6.3, yaw: Math.PI / 2, pitch: 0 },
  kitchen: { x: 4.7, z: -7.0, yaw: Math.PI / 2, pitch: 0 },
  // Just south of the kitchen cold-room door, facing back into the room.
  kitchenFromCold: { x: 4.6, z: -10.15, yaw: Math.PI, pitch: 0 },
  // Just inside the cold-store door, facing up the single aisle.
  coldstore: { x: COLDSTORE_START.x, z: 2.3, yaw: 0, pitch: -0.02 },
  // Just inside the storage door, facing the five-tier shelf.
  // Single dorm room (the existing model) and the N storage room.
  dorm: { x: 0.02, z: 0.92, yaw: -0.19, pitch: -0.055 },
  storage: { x: STORAGE_START.x, z: STORAGE_START.z, yaw: STORAGE_START.yaw, pitch: STORAGE_START.pitch },
  // Stair black-screen 1F exit: the existing 1F dining hall, at its entrance.
  stair1F: { x: DINING_START.x, z: DINING_START.z, yaw: DINING_START.yaw, pitch: DINING_START.pitch },
  // Return from the single dorm / N storage to the corresponding 2F door.
  residenceDorm: { x: 46.98, z: 7.1, yaw: 0, pitch: (-1.2 * Math.PI) / 180 },
  residenceStorage: { x: 54.0, z: 7.1, yaw: 0, pitch: (-1.2 * Math.PI) / 180 },
  // Just inside the garbage-room door, facing the working aisle.
  garbage: { x: GARBAGE_START.x, z: GARBAGE_START.z, yaw: GARBAGE_START.yaw, pitch: GARBAGE_START.pitch },
  // Just inside the reading-room door, facing the reading tables.
  readingroom: { x: READINGROOM_START.x, z: READINGROOM_START.z, yaw: READINGROOM_START.yaw, pitch: READINGROOM_START.pitch },
  // Just inside the infirmary door, facing the bed row.
  infirmary: { x: INFIRMARY_START.x, z: INFIRMARY_START.z, yaw: INFIRMARY_START.yaw, pitch: INFIRMARY_START.pitch },
  // South end of the corridor, facing the stairwell.
  corridor: { x: CORRIDOR_START.x, z: CORRIDOR_START.z, yaw: CORRIDOR_START.yaw, pitch: CORRIDOR_START.pitch },
  // North corridor of the residence floor, facing east.
  residence: { x: RESIDENCE_START.x, z: RESIDENCE_START.z, yaw: RESIDENCE_START.yaw, pitch: RESIDENCE_START.pitch },
  // Enter the lounge in front of the matching door (main / boys side / girls side).
  'loungeFromResidence.main': { x: -15.25, z: 0, yaw: -Math.PI / 2, pitch: (-1.2 * Math.PI) / 180 },
  'loungeFromResidence.boys': { x: -4.4, z: -4.2, yaw: Math.PI, pitch: (-1.2 * Math.PI) / 180 },
  'loungeFromResidence.girls': { x: -4.4, z: 4.2, yaw: 0, pitch: (-1.2 * Math.PI) / 180 },
  // Backwards-compatible alias for the main door.
  loungeFromResidence: { x: -15.25, z: 0, yaw: -Math.PI / 2, pitch: (-1.2 * Math.PI) / 180 },
  // Return from the lounge main door to the corresponding residence entrance.
  'loungeReturn.main': { x: 50.7, z: 15.5, yaw: Math.PI / 2, pitch: (-1.2 * Math.PI) / 180 },
  'loungeReturn.boys': { x: 28.0, z: 7.1, yaw: Math.PI, pitch: (-1.2 * Math.PI) / 180 },
  'loungeReturn.girls': { x: 28.0, z: 23.3, yaw: 0, pitch: (-1.2 * Math.PI) / 180 },
});

const TRANSITION_COVER_MS = 420;
const TRANSITION_FADE_MS = 340;

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => {
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    resolve();
  };
  // A hidden tab stops rAF; the timeout keeps a transition from wedging.
  requestAnimationFrame(finish);
  window.setTimeout(finish, 140);
});

function setTransitionCard(visible, label = '', sceneId = null) {
  if (!sceneTransition) return;
  if (visible) {
    const meta = SCENE_META[normalizeSceneId(sceneId || state.active)] ?? SCENE_META.dorm;
    if (sceneTransitionNumber) sceneTransitionNumber.textContent = meta.code;
    if (sceneTransitionTitle) sceneTransitionTitle.textContent = label || meta.title;
    if (sceneTransitionEn) sceneTransitionEn.textContent = meta.en;
  }
  sceneTransition.classList.toggle('is-active', visible);
  sceneTransition.setAttribute('aria-hidden', visible ? 'false' : 'true');
}

function activateSceneControls(id) {
  const controls = controlPool.get(id);
  if (!controls) return;
  controls.enabled = true;
  controls.keys.clear();
  controls.setFrozen?.(false);
  markHoverDirty();
}

/**
 * The one and only way a room is entered: black card with the
 * destination name, build the room while it is covered, teleport to the
 * door-inside pose, draw a first frame, then fade in. Used both by doors
 * and by the top-bar tabs.
 */
async function transitionToScene(nextName, label, spawnOverride = null) {
  const next = normalizeSceneId(nextName);
  if (!state.ready || state.transitioning || state.active === next) return;
  if (state.manualOpen) setManualOpen(false, { restoreFocus: false });
  state.transitioning = true;
  state.recenter = null;
  state.hovered = null;
  state.frozen = false;
  setPromptItem(null);
  disableWalkingControls();
  setTransitionCard(true, label || SCENE_META[next].title, next);

  // Let the card finish fading in before the (possibly slow) build.
  await wait(TRANSITION_COVER_MS);
  if (!state.transitioning) return;

  try {
    ensureScene(next);
  } catch (error) {
    console.error(error);
    state.transitioning = false;
    setTransitionCard(false);
    activateSceneControls(state.active);
    showToast('场景加载失败，请刷新页面后重试', 3200);
    return;
  }

  setScene(next, { resetView: true });
  const spawn = spawnOverride || ENTRY_SPAWNS[next];
  if (spawn) setView(spawn);

  // Two frames: one to draw the new room, one to guarantee the compositor
  // has it before the card starts fading out.
  await nextFrame();
  await nextFrame();

  setTransitionCard(false);
  await wait(TRANSITION_FADE_MS);

  state.transitioning = false;
  activateSceneControls(state.active);
  enforceResidentBudget();
  schedulePrewarm(null, 900);
}

function updateSceneUI() {
  const meta = SCENE_META[state.active] ?? SCENE_META.dorm;
  if (sceneTitle) sceneTitle.textContent = meta.title;
  if (sceneEyebrow) sceneEyebrow.textContent = meta.en;
  if (sceneFileNumber) sceneFileNumber.textContent = meta.code;
  const bars = {
    dining: diningControlsBar,
    kitchen: kitchenControlsBar,
    coldstore: coldstoreControlsBar,
    storage: storageControlsBar,
    garbage: garbageControlsBar,
    readingroom: readingroomControlsBar,
    lounge: loungeControlsBar,
    infirmary: infirmaryControlsBar,
    residence: residenceControlsBar,
  };
  if (dormControls) dormControls.classList.toggle('is-hidden', state.active !== 'dorm');
  for (const [id, bar] of Object.entries(bars)) {
    bar?.classList.toggle('is-hidden', state.active !== id);
  }
  sceneTabs.forEach((tab) => {
    const active = tab.dataset.scene === state.active;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  // On a horizontal-scrolling tab rail (mobile), keep the selected
  // evidence tag in view. The desktop rail never overflows, so this is
  // a no-op there.
  const activeTab = sceneTabs.find((tab) => tab.dataset.scene === state.active);
  if (activeTab && sceneSwitch) {
    const rail = sceneSwitch.getBoundingClientRect();
    const tag = activeTab.getBoundingClientRect();
    if (tag.left < rail.left || tag.right > rail.right) {
      sceneSwitch.scrollLeft += tag.left - rail.left - 12;
    }
  }
  document.title = `${meta.title} · 希望之峰学园 课外调查终端`;
}

function look(deltaX, deltaY, sensitivity) {
  if (state.frozen || state.transitioning) return;
  state.recenter = null;
  if (state.active === 'dining') {
    diningControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'kitchen') {
    kitchenControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'coldstore') {
    coldStoreControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'storage') {
    storageControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'garbage') {
    garbageControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'readingroom') {
    readingroomControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'lounge') {
    loungeControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'infirmary') {
    infirmaryControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'corridor') {
    corridorControls.look(deltaX, deltaY, sensitivity);
  } else if (state.active === 'residence') {
    residenceControls.look(deltaX, deltaY, sensitivity);
  } else {
    dormYaw -= deltaX * sensitivity;
    dormPitch = clamp(dormPitch - deltaY * sensitivity, -Math.PI / 2 + 0.075, Math.PI / 2 - 0.075);
    applyDormCamera();
  }
  markHoverDirty();
}

function recenterView() {
  if (state.transitioning) return;
  if (state.active === 'dining') {
    if (diningControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'kitchen') {
    if (kitchenControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'coldstore') {
    if (coldStoreControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'storage') {
    if (storageControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'garbage') {
    if (garbageControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'readingroom') {
    if (readingroomControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'lounge') {
    if (loungeControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'infirmary') {
    if (infirmaryControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'corridor') {
    if (corridorControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (state.active === 'residence') {
    if (residenceControls.recenter()) showToast('视野回正', 700);
    markHoverDirty();
    return;
  }
  if (!dormHome) return;
  const deltaYaw = shortestAngle(dormHome.yaw - dormYaw);
  const deltaPitch = dormHome.pitch - dormPitch;
  if (Math.abs(deltaYaw) < 0.001 && Math.abs(deltaPitch) < 0.001) {
    dormYaw = dormHome.yaw;
    dormPitch = dormHome.pitch;
    applyDormCamera();
    showToast('视野已回正', 700);
    return;
  }
  state.recenter = {
    elapsed: 0,
    duration: 0.6,
    startYaw: dormYaw,
    startPitch: dormPitch,
    deltaYaw,
    deltaPitch,
  };
}

function updateDormRecenter(dt) {
  const tween = state.recenter;
  if (!tween) return;
  tween.elapsed = Math.min(tween.duration, tween.elapsed + dt);
  const t = tween.elapsed / tween.duration;
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  dormYaw = tween.startYaw + tween.deltaYaw * eased;
  dormPitch = tween.startPitch + tween.deltaPitch * eased;
  applyDormCamera();
  markHoverDirty();
  if (t >= 1) {
    dormYaw = dormHome.yaw;
    dormPitch = dormHome.pitch;
    state.recenter = null;
    applyDormCamera();
    showToast('视野已回正', 800);
  }
}

function setFrozen(value, announce = false) {
  state.frozen = Boolean(value);
  if (diningControls) diningControls.setFrozen(state.frozen);
  if (kitchenControls) kitchenControls.setFrozen(state.frozen);
  if (coldStoreControls) coldStoreControls.setFrozen(state.frozen);
  if (storageControls) storageControls.setFrozen(state.frozen);
  if (garbageControls) garbageControls.setFrozen(state.frozen);
  if (readingroomControls) readingroomControls.setFrozen(state.frozen);
  if (loungeControls) loungeControls.setFrozen(state.frozen);
  if (infirmaryControls) infirmaryControls.setFrozen(state.frozen);
  if (corridorControls) corridorControls.setFrozen(state.frozen);
  if (residenceControls) residenceControls.setFrozen(state.frozen);
  document.body.classList.toggle('is-view-frozen', state.frozen);
  if (announce) showToast(state.frozen ? '视线已固定 · 右键解锁' : '视线已解锁', 1200);
  markHoverDirty();
}

/* --- Field manual overlay (H / ESC) ------------------------------- */

function setManualOpen(open, { restoreFocus = true } = {}) {
  const next = Boolean(open);
  if (!howto || state.manualOpen === next) return;
  state.manualOpen = next;

  if (next) {
    manualReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    manualPreviousFrozen = state.frozen;
    if (document.pointerLockElement) document.exitPointerLock?.();
    state.dragging = false;
    document.body.classList.remove('is-dragging', 'can-interact');
    disableWalkingControls();
    setFrozen(true, false);
    setPromptItem(null);
    document.body.classList.add('is-manual-open');
    document.body.classList.remove('is-cursor-visible');
    if (uiLayer) uiLayer.inert = true;
    if (coordHud) coordHud.inert = true;
    if (canvas) canvas.inert = true;
    howto.hidden = false;
    howto.setAttribute('aria-hidden', 'false');
    howto.classList.add('is-open');
    howtoClose?.focus({ preventScroll: true });
  } else {
    howto.classList.remove('is-open');
    howto.hidden = true;
    howto.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-manual-open');
    if (uiLayer) uiLayer.inert = false;
    if (coordHud) coordHud.inert = false;
    if (canvas) canvas.inert = false;
    if (state.ready && !state.transitioning) {
      activateSceneControls(state.active);
      setFrozen(manualPreviousFrozen, false);
    } else {
      setFrozen(false, false);
    }
    if (restoreFocus && manualReturnFocus && document.contains(manualReturnFocus)) {
      manualReturnFocus.focus({ preventScroll: true });
    }
    manualReturnFocus = null;
  }
  markHoverDirty();
}

function isVisible(object) {
  let pointer = object;
  while (pointer) {
    if (!pointer.visible) return false;
    pointer = pointer.parent;
  }
  return true;
}

function pickAt(clientX, clientY) {
  if (!camera || !raycaster) return null;
  camera.updateMatrixWorld(true);
  const ndcX = state.isFullscreen ? 0 : (clientX / window.innerWidth) * 2 - 1;
  const ndcY = state.isFullscreen ? 0 : -(clientY / window.innerHeight) * 2 + 1;
  raycaster.far = (SCENE_META[state.active] ?? SCENE_META.dorm).rayFar;
  raycaster.setFromCamera({ x: ndcX, y: ndcY }, camera);
  const hits = raycaster.intersectObjects(activeMeshes(), false);
  for (const hit of hits) {
    if (!isVisible(hit.object)) continue;
    if (state.active === 'dining' && hit.distance > 3.9) continue;
    const item = activeItem(hit.object.userData.interactiveId);
    if (item) return item;
  }
  return null;
}

function setPromptItem(item) {
  state.hovered = item;
  if (!interactionBadge || !interactionText) return;
  if (item) {
    if (state.active === 'lounge' && item.id === 'door.main') {
      interactionText.textContent = '返回住宿区';
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    } else if (state.active === 'lounge' && (item.id === 'door.supervisor.male' || item.id === 'reader.male')) {
      interactionText.textContent = '返回男生区';
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    } else if (state.active === 'lounge' && (item.id === 'door.supervisor.female' || item.id === 'reader.female')) {
      interactionText.textContent = '返回女生区';
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    } else if (item.choice === 'stair') {
      interactionText.textContent = '进入礼堂 / 1F';
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    } else if (item.portal) {
      const portalLabel = item.label.endsWith('门') ? item.label.slice(0, -1) : item.label;
      interactionText.textContent = `进入${portalLabel}`;
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    } else if (item.requiresTablet && !isTabletUnlocked()) {
      interactionText.textContent = `${item.label} · 需刷学生平板`;
      crosshair.classList.remove('has-target');
      document.body.classList.remove('can-interact');
    } else if (item.locked) {
      interactionText.textContent = item.prompt ? `${item.label} · ${item.prompt}` : `${item.label} · 暂未开放`;
      crosshair.classList.remove('has-target');
      document.body.classList.remove('can-interact');
    } else {
      const verb = item.target > 0.5 ? '关闭' : '打开';
      interactionText.textContent = `${verb}${item.label}`;
      crosshair.classList.add('has-target');
      if (!state.isFullscreen) document.body.classList.add('can-interact');
    }
    interactionBadge.classList.add('visible');
  } else {
    interactionBadge.classList.remove('visible');
    crosshair.classList.remove('has-target');
    document.body.classList.remove('can-interact');
  }
}

function refreshHover() {
  hoverDirty = false;
  if (state.manualOpen) {
    setPromptItem(null);
    return;
  }
  if (state.dragging) {
    setPromptItem(null);
    return;
  }
  if (!state.isFullscreen && !state.hasPointerPosition) {
    setPromptItem(null);
    return;
  }
  setPromptItem(pickAt(state.pointerX, state.pointerY));
}

function lockResultMessage(item) {
  if (item?.sceneId === 'kitchen') return '后厨 · 暂未开放（已预留入口）';
  if (item?.sceneId === 'residence') return `${item?.label ?? '正门'} · 暂未开放（预留 2F 切换）`;
  return `${item?.label ?? '该区域'} · 暂未开放`;
}

function toggleHovered() {
  if (!state.hovered) return false;
  const item = state.hovered;
  if (state.active === 'dining') {
    const result = diningScene.toggleInteractive(item.id);
    if (result?.sceneId === 'kitchen') {
      transitionToScene('kitchen', '餐厅后厨');
    } else if (result?.locked) {
      showToast(lockResultMessage(result), 2400);
    } else if (result) {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'kitchen') {
    const result = kitchenScene.toggleInteractive(item.id);
    if (result?.sceneId === 'dining') {
      // Return through the same east-wall kitchen door that was used to enter.
      transitionToScene('dining', '学生餐厅', DOOR_SPAWNS.dining);
    } else if (result?.sceneId === 'coldstore') {
      transitionToScene('coldstore', '冷库储藏室');
    } else {
      return false;
    }
  } else if (state.active === 'coldstore') {
    const result = coldStoreScene.toggleInteractive(item.id);
    if (result?.sceneId === 'kitchen') {
      transitionToScene('kitchen', '餐厅后厨', DOOR_SPAWNS.kitchenFromCold);
    } else {
      return false;
    }
  } else if (state.active === 'lounge') {
    const result = loungeScene.toggleInteractive(item.id);
    if (!result) return false;
    if (result.sceneId === 'residence') {
      const entrance = result.entrance || 'main';
      const spawn = DOOR_SPAWNS[`loungeReturn.${entrance}`] || DOOR_SPAWNS['loungeReturn.main'];
      transitionToScene('residence', '住宿区 2F', spawn);
    } else if (result.locked) showToast(result.message || lockResultMessage(result), 2600);
    else showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
  } else if (state.active === 'storage') {
    const result = storageScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.sceneId === 'residence') {
      transitionToScene('residence', '住宿区 2F', DOOR_SPAWNS.residenceStorage);
    } else if (result.locked) {
      showToast(lockResultMessage(result), 2400);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'garbage') {
    const result = garbageScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.locked) {
      showToast(lockResultMessage(result), 2400);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'readingroom') {
    const result = readingroomScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.locked) {
      showToast(lockResultMessage(result), 2400);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'infirmary') {
    const result = infirmaryScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.locked) {
      showToast(lockResultMessage(result), 2400);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'corridor') {
    const result = corridorScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.locked) {
      showToast(result.message || lockResultMessage(result), 2600);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else if (state.active === 'residence') {
    const result = residenceScene.toggleInteractive(item.id);
    if (!result) {
      return false;
    }
    if (result.choice === 'stair') {
      showStairChoice();
    } else if (result.sceneId === 'dorm') {
      transitionToScene('dorm', '单人宿舍', DOOR_SPAWNS.dorm);
    } else if (result.sceneId === 'storage') {
      transitionToScene('storage', '杂物间', DOOR_SPAWNS.storage);
    } else if (result.sceneId === 'lounge') {
      const entrance = result.entrance || 'main';
      const spawn = DOOR_SPAWNS[`loungeFromResidence.${entrance}`] || DOOR_SPAWNS.loungeFromResidence;
      transitionToScene('lounge', '生活区二层休息厅', spawn);
    } else if (result.locked) {
      showToast(result.message || lockResultMessage(result), 2600);
    } else {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  } else {
    const result = dormScene.toggleInteractive(item.id);
    if (result?.sceneId === 'residence') {
      transitionToScene('residence', '住宿区 2F', DOOR_SPAWNS.residenceDorm);
    } else if (result) {
      showToast(`${result.open ? '已打开' : '已关闭'}${result.label}`, 1100);
    }
  }
  markHoverDirty();
  return true;
}

/* --- Fullscreen and pointer lock ---------------------------------- */

function updateFullscreenClass() {
  document.body.classList.toggle('is-fullscreen', state.isFullscreen);
  if (fullscreenButton) fullscreenButton.setAttribute('aria-pressed', state.isFullscreen ? 'true' : 'false');
  if (interactionMouseHint) interactionMouseHint.style.display = state.isFullscreen ? 'none' : '';
  syncLockHint();
  updateProjection();
}

function syncLockHint() {
  if (!lockHint) return;
  const visible = state.isFullscreen && !state.pointerLocked;
  lockHint.classList.toggle('visible', visible);
  lockHint.setAttribute('aria-hidden', visible ? 'false' : 'true');
  if (lockHintText) {
    lockHintText.textContent = state.pointerLockUnavailable
      ? '鼠标锁定不可用 · 按住左键拖动环顾'
      : LOCK_FALLBACK;
  }
}

async function tryPointerLock(userInitiated = false) {
  if (!canvas) return false;
  if (document.pointerLockElement === canvas) return true;
  try {
    const result = canvas.requestPointerLock();
    if (result && typeof result.catch === 'function') {
      await result.catch(() => {
        if (userInitiated) {
          state.pointerLockUnavailable = true;
          showToast('未捕获鼠标：按住左键仍可拖动环顾。', 2600);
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
      showToast('未捕获鼠标：按住左键仍可拖动环顾。', 2600);
    }
    syncLockHint();
    return false;
  }
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (!document.fullscreenEnabled) {
      showToast('当前环境不允许网页全屏，可尝试按 F11。', 3000);
      return;
    }
    try {
      const lockAttempt = tryPointerLock(false);
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      state.isFullscreen = Boolean(document.fullscreenElement);
      updateFullscreenClass();
      await lockAttempt;
      if (!state.pointerLocked) await tryPointerLock(false);
    } catch {
      if (document.pointerLockElement) document.exitPointerLock();
      showToast('浏览器未允许全屏，可尝试按 F11。', 3000);
    }
  } else {
    try {
      await document.exitFullscreen();
    } catch {
      // Already leaving.
    }
  }
}

function onFullscreenChange() {
  state.isFullscreen = Boolean(document.fullscreenElement);
  updateFullscreenClass();
  if (state.isFullscreen) {
    setFrozen(false);
    state.pointerLockUnavailable = false;
    markHoverDirty();
    showToast(FULLSCREEN_HINT, 5200);
  } else {
    setFrozen(false);
    state.pointerLockUnavailable = false;
    if (document.pointerLockElement) document.exitPointerLock();
    document.body.classList.remove('can-interact');
    document.body.classList.remove('is-cursor-visible');
    markHoverDirty();
  }
  syncLockHint();
}

function onPointerLockChange() {
  state.pointerLocked = document.pointerLockElement === canvas;
  state.hasPointerPosition = true;
  if (state.pointerLocked) {
    state.pointerLockUnavailable = false;
    state.pointerX = window.innerWidth / 2;
    state.pointerY = window.innerHeight / 2;
  } else if (state.isFullscreen) {
    setFrozen(false);
  }
  syncLockHint();
  markHoverDirty();
}

/* --- Input --------------------------------------------------------- */

/** Visual-only V3 cursor: keep the existing pointer/raycast control, but
 *  move the custom ring with the mouse over the 3D view.  Real HUD
 *  buttons keep the OS pointer so tabs and panels stay easy to click. */
function updateCursorVisual(event) {
  if (!crosshair) return;
  if (!state.isFullscreen) {
    crosshair.style.setProperty('--cursor-x', `${event.clientX}px`);
    crosshair.style.setProperty('--cursor-y', `${event.clientY}px`);
  }
  const overCanvas = event.target === canvas
    || event.target === document.body
    || event.target === document.documentElement;
  document.body.classList.toggle(
    'is-cursor-visible',
    state.isFullscreen || state.pointerLocked || overCanvas,
  );
}

function onPointerDown(event) {
  lastInputAt = performance.now();
  if (event.target === canvas) crosshair?.classList.add('is-clicking');
  if (!state.ready || state.transitioning || state.manualOpen) return;
  if (event.button === 1) {
    event.preventDefault();
    recenterView();
    return;
  }

  if (state.isFullscreen) {
    if (event.button === 2) {
      event.preventDefault();
      setFrozen(!state.frozen, true);
      if (!state.pointerLocked) tryPointerLock(true);
      return;
    }
    if (event.button !== 0) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    if (!state.pointerLocked && !state.pointerLockUnavailable) {
      tryPointerLock(true);
    } else {
      state.dragging = true;
      state.dragMoved = 0;
      state.dragStartTime = performance.now();
      lastPointerClient = { x: event.clientX, y: event.clientY };
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Not critical.
      }
    }
    markHoverDirty();
    return;
  }

  if (event.button === 2) {
    event.preventDefault();
    setFrozen(!state.frozen, true);
    return;
  }
  if (event.button !== 0) return;
  event.preventDefault();
  state.dragging = true;
  state.dragMoved = 0;
  state.dragStartTime = performance.now();
  state.pointerX = event.clientX;
  state.pointerY = event.clientY;
  state.hasPointerPosition = true;
  lastPointerClient = { x: event.clientX, y: event.clientY };
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // Fine.
  }
  document.body.classList.add('is-dragging');
  markHoverDirty();
}

function onPointerMove(event) {
  lastInputAt = performance.now();
  updateCursorVisual(event);
  state.pointerX = event.clientX;
  state.pointerY = event.clientY;
  state.hasPointerPosition = true;

  if (state.isFullscreen) {
    if (state.pointerLocked) {
      if (!state.frozen) look(event.movementX || 0, event.movementY || 0, 0.00215);
      return;
    }
    if (state.dragging) {
      const dx = event.clientX - lastPointerClient.x;
      const dy = event.clientY - lastPointerClient.y;
      lastPointerClient = { x: event.clientX, y: event.clientY };
      state.dragMoved += Math.abs(dx) + Math.abs(dy);
      if (state.dragMoved > 3) look(dx, dy, 0.0026);
      markHoverDirty();
    }
    return;
  }

  if (state.dragging) {
    const dx = event.movementX || event.clientX - lastPointerClient.x;
    const dy = event.movementY || event.clientY - lastPointerClient.y;
    lastPointerClient = { x: event.clientX, y: event.clientY };
    state.dragMoved += Math.abs(dx) + Math.abs(dy);
    if (state.dragMoved > 3) look(dx, dy, state.active === 'dorm' ? 0.0031 : 0.0028);
  }
  markHoverDirty();
}

function endDrag(event) {
  if (!state.dragging) return;
  const wasDragging = state.dragging;
  const moved = state.dragMoved;
  const duration = performance.now() - state.dragStartTime;
  state.dragging = false;
  document.body.classList.remove('is-dragging');
  try {
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  } catch {
    // Ignore.
  }
  if (wasDragging && !state.isFullscreen && moved < 5 && duration < 700) {
    state.pointerX = event.clientX;
    state.pointerY = event.clientY;
    const item = pickAt(event.clientX, event.clientY);
    if (item) {
      state.hovered = item;
      toggleHovered();
    }
  }
  markHoverDirty();
}

function onKeyDown(event) {
  lastInputAt = performance.now();
  const target = event.target;
  const typing = target instanceof HTMLElement
    && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

  // The field manual owns H and ESC while it is open, and H opens it
  // from normal play. Game keys are ignored until it closes.
  if (!typing && !event.ctrlKey && !event.metaKey && !event.altKey
    && (event.code === 'KeyH' || event.key === 'h' || event.key === 'H')) {
    if (!event.repeat && state.ready && !state.transitioning) {
      event.preventDefault();
      event.stopPropagation();
      setManualOpen(!state.manualOpen);
    }
    return;
  }
  if (state.manualOpen) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setManualOpen(false);
    }
    return;
  }

  if (event.key === 'F1' || event.code === 'F1') {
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
  if (!state.ready || state.transitioning) return;
  if (event.code === 'KeyE' && !event.repeat) {
    if (toggleHovered()) event.preventDefault();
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

/* --- FPS ----------------------------------------------------------- */

/**
 * Marks a main-thread stall that is not a real frame: building a room,
 * compiling shaders, a pre-warm render, releasing GPU memory, or a resize.
 * `updateFps` throws those windows away instead of folding them into the
 * on-screen readout and the adaptive-resolution decision.
 */
function noteHeavyWork(padding = 250) {
  const now = performance.now();
  fpsSkipUntil = Math.max(fpsSkipUntil, now + padding);
  fpsWindowStart = now;
  fpsFrames = 0;
  badFpsWindows = 0;
}

function updateFps(now, frameMs = 0) {
  // A stall (build, tab wake-up, resize) restarts the window instead of
  // counting as a 2 fps frame.
  if (now < fpsSkipUntil || frameMs > 250) {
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

  // Two bad windows in a row before pixels are dropped, six good ones
  // before they are handed back: brief hitches never shrink the canvas,
  // and a machine that recovers gets its sharpness back.
  badFpsWindows = smoothFps < 44 ? badFpsWindows + 1 : 0;
  goodFpsWindows = smoothFps >= 57 ? goodFpsWindows + 1 : 0;
  if (now > warmupUntil && badFpsWindows >= 2 && qualityReductions < 4 && quality > qualityFloor) {
    quality = Math.max(qualityFloor, quality - 0.14);
    qualityReductions += 1;
    badFpsWindows = 0;
    warmupUntil = now + 3000;
    updateProjection();
    noteHeavyWork(400);
  } else if (quality < baseQuality - 0.001 && goodFpsWindows >= 6) {
    quality = Math.min(baseQuality, quality + 0.14);
    qualityReductions = Math.max(0, qualityReductions - 1);
    goodFpsWindows = 0;
    updateProjection();
    noteHeavyWork(400);
  }
  if (qualityLabel) qualityLabel.textContent = quality < baseQuality - 0.001 ? '自适应' : '实时';
}

/* --- Frame loop ---------------------------------------------------- */

function animate(now) {
  rafId = requestAnimationFrame(animate);
  const frameMs = Math.max(0, now - lastFrameTime);
  const dt = Math.min(0.05, frameMs / 1000);
  lastFrameTime = now;
  elapsedTime += dt;

  if (state.active === 'dining') {
    diningControls.update(dt);
    diningScene.update(dt, elapsedTime);
    if (diningControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'kitchen') {
    kitchenControls.update(dt);
    kitchenScene.update(dt, elapsedTime);
    if (kitchenControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'coldstore') {
    coldStoreControls.update(dt);
    coldStoreScene.update(dt, elapsedTime);
    if (coldStoreControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'storage') {
    storageControls.update(dt);
    storageScene.update(dt, elapsedTime);
    if (storageControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'garbage') {
    garbageControls.update(dt);
    garbageScene.update(dt, elapsedTime);
    if (garbageControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'readingroom') {
    readingroomControls.update(dt);
    readingroomScene.update(dt, elapsedTime);
    if (readingroomControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'lounge') {
    loungeControls.update(dt);
    loungeScene.update(dt, elapsedTime);
    if (loungeControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'infirmary') {
    infirmaryControls.update(dt);
    infirmaryScene.update(dt, elapsedTime);
    if (infirmaryControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'corridor') {
    corridorControls.update(dt);
    corridorScene.update(dt, elapsedTime);
    if (corridorControls.getSpeed() > 0.02) markHoverDirty();
  } else if (state.active === 'residence') {
    residenceControls.update(dt);
    residenceScene.update(dt, elapsedTime);
    if (residenceControls.getSpeed() > 0.02) markHoverDirty();
  } else {
    updateDormRecenter(dt);
    dormScene.update(dt, elapsedTime);
  }

  if (state.isFullscreen) markHoverDirty();
  if (hoverDirty) refreshHover();

  updateCoordHud();
  renderer.render(activeScene(), camera);
  updateFps(now, frameMs);

  if (!statsSnapshot.calls || statsSnapshot.active !== state.active || elapsedTime - (statsSnapshot.at || 0) > 1) {
    statsSnapshot = {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
      active: state.active,
      quality,
      at: elapsedTime,
    };
  }
}

/* --- API ----------------------------------------------------------- */

function getView() {
  if (state.active === 'dining') return diningControls.getView();
  if (state.active === 'kitchen') return kitchenControls.getView();
  if (state.active === 'coldstore') return coldStoreControls.getView();
  if (state.active === 'storage') return storageControls.getView();
  if (state.active === 'garbage') return garbageControls.getView();
  if (state.active === 'readingroom') return readingroomControls.getView();
  if (state.active === 'lounge') return loungeControls.getView();
  if (state.active === 'infirmary') return infirmaryControls.getView();
  if (state.active === 'corridor') return corridorControls.getView();
  if (state.active === 'residence') return residenceControls.getView();
  return {
    x: dormHome.position.x,
    z: dormHome.position.z,
    y: dormHome.position.y,
    yaw: dormYaw,
    pitch: dormPitch,
    frozen: state.frozen,
  };
}

function setView(view = {}) {
  if (state.active === 'dining') {
    const current = diningControls.getView();
    diningControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'kitchen') {
    const current = kitchenControls.getView();
    kitchenControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'coldstore') {
    const current = coldStoreControls.getView();
    coldStoreControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'lounge') {
    const current = loungeControls.getView();
    loungeControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'storage') {
    const current = storageControls.getView();
    storageControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'garbage') {
    const current = garbageControls.getView();
    garbageControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'readingroom') {
    const current = readingroomControls.getView();
    readingroomControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'infirmary') {
    const current = infirmaryControls.getView();
    infirmaryControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'corridor') {
    const current = corridorControls.getView();
    corridorControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else if (state.active === 'residence') {
    const current = residenceControls.getView();
    residenceControls.setView({
      x: typeof view.x === 'number' ? view.x : current.x,
      z: typeof view.z === 'number' ? view.z : current.z,
      yaw: typeof view.yaw === 'number' ? view.yaw : current.yaw,
      pitch: typeof view.pitch === 'number' ? view.pitch : current.pitch,
    });
  } else {
    if (typeof view.yaw === 'number') dormYaw = view.yaw;
    if (typeof view.pitch === 'number') {
      dormPitch = clamp(view.pitch, -Math.PI / 2 + 0.075, Math.PI / 2 - 0.075);
    }
    state.recenter = null;
    applyDormCamera();
  }
  markHoverDirty();
  return getView();
}

function resetView() {
  if (state.active === 'dining') {
    diningControls.setView({
      x: DINING_START.x,
      z: DINING_START.z,
      yaw: DINING_START.yaw,
      pitch: DINING_START.pitch,
    });
  } else if (state.active === 'kitchen') {
    kitchenControls.setView({
      x: KITCHEN_START.x,
      z: KITCHEN_START.z,
      yaw: KITCHEN_START.yaw,
      pitch: KITCHEN_START.pitch,
    });
  } else if (state.active === 'coldstore') {
    coldStoreControls.setView({
      x: COLDSTORE_START.x,
      z: COLDSTORE_START.z,
      yaw: COLDSTORE_START.yaw,
      pitch: COLDSTORE_START.pitch,
    });
  } else if (state.active === 'lounge') {
    loungeControls.setView({
      x: LOUNGE_START.x,
      z: LOUNGE_START.z,
      yaw: LOUNGE_START.yaw,
      pitch: LOUNGE_START.pitch,
    });
  } else if (state.active === 'storage') {
    storageControls.setView({
      x: STORAGE_START.x,
      z: STORAGE_START.z,
      yaw: STORAGE_START.yaw,
      pitch: STORAGE_START.pitch,
    });
  } else if (state.active === 'garbage') {
    garbageControls.setView({
      x: GARBAGE_START.x,
      z: GARBAGE_START.z,
      yaw: GARBAGE_START.yaw,
      pitch: GARBAGE_START.pitch,
    });
  } else if (state.active === 'readingroom') {
    readingroomControls.setView({
      x: READINGROOM_START.x,
      z: READINGROOM_START.z,
      yaw: READINGROOM_START.yaw,
      pitch: READINGROOM_START.pitch,
    });
  } else if (state.active === 'infirmary') {
    infirmaryControls.setView({
      x: INFIRMARY_START.x,
      z: INFIRMARY_START.z,
      yaw: INFIRMARY_START.yaw,
      pitch: INFIRMARY_START.pitch,
    });
  } else if (state.active === 'corridor') {
    corridorControls.setView({
      x: CORRIDOR_START.x,
      z: CORRIDOR_START.z,
      yaw: CORRIDOR_START.yaw,
      pitch: CORRIDOR_START.pitch,
    });
  } else if (state.active === 'residence') {
    residenceControls.setView({
      x: RESIDENCE_START.x,
      z: RESIDENCE_START.z,
      yaw: RESIDENCE_START.yaw,
      pitch: RESIDENCE_START.pitch,
    });
  } else {
    dormYaw = dormHome.yaw;
    dormPitch = dormHome.pitch;
    state.recenter = null;
    applyDormCamera();
  }
  markHoverDirty();
  return getView();
}

function getInteractives() {
  const instance = activeInstance();
  return instance?.getInteractiveState?.() ?? [];
}

function residentInfo() {
  return [...residentScenes.values()]
    .sort((a, b) => b.lastUsed - a.lastUsed)
    .map((entry) => ({
      id: entry.id,
      warmed: entry.warmed,
      buildMs: Math.round(entry.buildMs),
    }));
}

/** GPU resources that three's info counters do not include: shadow maps
 *  are render targets, not uploaded textures. Cached for a second so a
 *  visible F1 panel never walks every pooled scene each frame. */
let renderTargetCache = { at: -Infinity, value: null };

function invalidateRenderTargetCache() {
  renderTargetCache = { at: -Infinity, value: null };
}

function renderTargetInfo() {
  const now = performance.now();
  if (renderTargetCache.value && now - renderTargetCache.at < 1000) return renderTargetCache.value;
  let shadowMaps = 0;
  let shadowPixels = 0;
  let environmentTargets = 0;
  for (const entry of residentScenes.values()) {
    entry.instance?.scene?.traverse((object) => {
      if (!object.isLight || !object.shadow) return;
      const map = object.shadow.map;
      if (map) {
        shadowMaps += 1;
        shadowPixels += (map.width ?? 0) * (map.height ?? 0);
      }
    });
    if (entry.instance?.environmentTarget) environmentTargets += 1;
  }
  renderTargetCache = { at: now, value: { shadowMaps, shadowPixels, environmentTargets } };
  return renderTargetCache.value;
}

function memoryInfo() {
  return { ...renderer.info.memory, ...renderTargetInfo() };
}

function getStats() {
  const perScene = {};
  for (const id of SCENE_IDS) {
    perScene[id] = residentScenes.get(id)?.instance?.getStats?.() ?? null;
  }
  return {
    ...statsSnapshot,
    scene: state.active,
    fps: smoothFps,
    quality,
    renderer: renderer.info.render,
    memory: renderer.info.memory,
    resident: residentInfo(),
    residentBudget,
    prewarm: prewarmTargetId,
    ...perScene,
    corridor: perScene.residence,
  };
}

/* --- Boot ---------------------------------------------------------- */

function loadImage(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => {
      console.warn('Reference artwork could not be loaded:', url);
      resolve(null);
    };
    image.src = url;
  });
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
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  quality = captureMode
    ? Math.min(1.25, window.devicePixelRatio || 1)
    : Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
  baseQuality = quality;
  renderer.setPixelRatio(quality);
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / Math.max(1, window.innerHeight), 0.035, 45);
  camera.rotation.order = 'YXZ';

  const [crestImage, monokumaImage] = await Promise.all([
    loadImage('./assets/art/crest.webp'),
    loadImage('./assets/art/monokuma.webp'),
  ]);

  referenceArt = { crestImage, monokumaImage };

  /* Controls are created and attached once. Each room binds its own
   * collision world when it is built, and its key listeners never
   * accumulate across rebuilds. */
  for (const id of SCENE_IDS) {
    if (id === 'dorm') continue;
    ensureControl(id);
  }

  raycaster = new THREE.Raycaster();
  raycaster.near = 0.02;

  stairChoice?.querySelectorAll('[data-stair-target]').forEach((button) => {
    button.addEventListener('click', () => enterStairTarget(button.dataset.stairTarget));
  });
  stairChoice?.querySelector('[data-stair-cancel]')?.addEventListener('click', hideStairChoice);
  stairBlackoutBack?.addEventListener('click', hideStairBlackout);

  const requested = normalizeSceneId(params.get('scene') || window.location.hash.replace('#', ''));
  const tabletParam = (params.get('tablet') || '').toLowerCase();
  if (tabletParam === '1' || tabletParam === 'true' || tabletParam === 'unlocked') setTabletUnlocked(true);
  else if (tabletParam === '0' || tabletParam === 'false' || tabletParam === 'locked') setTabletUnlocked(false);
  syncTabletUI();
  subscribeTablet((value) => {
    syncTabletUI();
    showToast(value ? '学生平板 · 已解锁' : '学生平板 · 已锁定', 1800);
  });

  // Only the requested room is built at boot; everything else is built
  // on demand while a transit card covers the screen.
  try {
    ensureScene(requested);
  } catch (error) {
    console.error(error);
    loader.innerHTML = '<div class="loader-inner"><p class="loader-title">场景构建失败</p><p class="loader-subtitle">请打开控制台查看详细错误</p></div>';
    return;
  }
  setScene(requested, { updateHash: false });
  state.ready = true;

  if (captureMode) {
    const number = (name, fallback) => {
      const raw = params.get(name);
      if (raw === null) return fallback;
      const value = Number(raw);
      return Number.isFinite(value) ? value : fallback;
    };
    const toDegrees = (radians) => (radians * 180) / Math.PI;
    const toRadians = (degrees) => (degrees * Math.PI) / 180;
    const start = VIEW_STARTS[state.active];
    if (start) {
      setView({
        x: number('x', start.x),
        z: number('z', start.z),
        yaw: toRadians(number('yaw', toDegrees(start.yaw))),
        pitch: toRadians(number('pitch', toDegrees(start.pitch))),
      });
    } else {
      setView({
        yaw: toRadians(number('yaw', toDegrees(dormHome.yaw))),
        pitch: toRadians(number('pitch', toDegrees(dormHome.pitch))),
      });
    }
    const openList = params.get('open');
    const instance = activeInstance();
    if (openList && instance) {
      const setter = instance.setInteractive;
      if (typeof setter === 'function' && setter.length >= 2) {
        openList.split(',').forEach((id) => setter.call(instance, id.trim(), true));
      }
    }
  }

  updateProjection();
  attachEvents();
  updateSceneUI();
  canvas.focus({ preventScroll: true });
  if (crosshair) {
    crosshair.style.setProperty('--cursor-x', `${window.innerWidth / 2}px`);
    crosshair.style.setProperty('--cursor-y', `${window.innerHeight / 2}px`);
  }
  document.body.classList.add('is-cursor-visible');

  activeScene()?.updateMatrixWorld(true);
  try {
    renderer.compile(activeScene(), camera);
  } catch (error) {
    console.warn('Shader precompile skipped:', error);
  }

  renderer.render(activeScene(), camera);
  state.ready = true;
  lastFrameTime = performance.now();
  fpsWindowStart = lastFrameTime;
  warmupUntil = lastFrameTime + 3200;
  if (qualityLabel) qualityLabel.textContent = '实时';

  loader.classList.add('is-hidden');
  window.setTimeout(() => loader.setAttribute('aria-hidden', 'true'), 800);

  const tabletApi = installTabletApi(window);
  window.__PREVIEW__ = {
    scene: activeScene(),
    camera,
    renderer,
    tablet: tabletApi,
    /* Rooms are built lazily; these getters return the live instance
     * when the room is inside the pool, or null otherwise. */
    get dorm() { return residentScenes.get('dorm')?.instance ?? null; },
    get dining() { return residentScenes.get('dining')?.instance ?? null; },
    get kitchen() { return residentScenes.get('kitchen')?.instance ?? null; },
    get coldstore() { return residentScenes.get('coldstore')?.instance ?? null; },
    get storage() { return residentScenes.get('storage')?.instance ?? null; },
    get garbage() { return residentScenes.get('garbage')?.instance ?? null; },
    get readingroom() { return residentScenes.get('readingroom')?.instance ?? null; },
    get lounge() { return residentScenes.get('lounge')?.instance ?? null; },
    get infirmary() { return residentScenes.get('infirmary')?.instance ?? null; },
    get corridor() { return residentScenes.get('residence')?.instance ?? null; },
    get residence() { return residentScenes.get('residence')?.instance ?? null; },
    kitchenControls,
    coldStoreControls,
    storageControls,
    garbageControls,
    readingroomControls,
    loungeControls,
    infirmaryControls,
    corridorControls,
    residenceControls,
    getScene: () => state.active,
    setScene: (name) => setScene(name),
    setView,
    getView,
    resetView,
    transitionToScene,
    /* Pool inspection and control — used by the validation tools. */
    ensureScene: (name) => ensureScene(name),
    prewarm: (name) => prewarmScene(name),
    releaseScene: (name) => releaseScene(name),
    residentScenes: () => [...residentScenes.keys()],
    residentBudget: () => residentBudget,
    residentInfo,
    memory: memoryInfo,
    /* 自适应分辨率 / FPS 统计的内部状态，验收与排障用。 */
    fpsDiagnostics: () => ({
      now: performance.now(),
      smoothFps,
      quality,
      baseQuality,
      qualityReductions,
      skipUntil: fpsSkipUntil,
      windowStart: fpsWindowStart,
      framesInWindow: fpsFrames,
      badWindows: badFpsWindows,
      goodWindows: goodFpsWindows,
    }),
    toggle: (id) => activeInstance()?.toggleInteractive?.(id) ?? null,
    interact: (id) => {
      const instance = activeInstance();
      const item = instance?.interactiveById?.get(id) ?? null;
      if (!item) return false;
      const previous = state.hovered;
      state.hovered = item;
      toggleHovered();
      state.hovered = previous;
      markHoverDirty();
      return true;
    },
    setFrozen: (value) => setFrozen(Boolean(value), true),
    setClock: (h, m, s = 0) => (state.active === 'lounge'
      ? loungeScene?.setClock?.(h, m, s)
      : diningScene?.setClock?.(h, m, s)),
    getInteractives,
    getStats,
  };
  window.__PREVIEW_READY__ = true;
  requestAnimationFrame(animate);

  // Warm the room behind the current one once the first seconds of input
  // have settled, so the first door or tab switch is already prepared.
  schedulePrewarm(null, 1800);
}

function attachEvents() {
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  window.addEventListener('pointerup', () => crosshair?.classList.remove('is-clicking'));
  window.addEventListener('pointercancel', () => crosshair?.classList.remove('is-clicking'));
  document.addEventListener('pointerleave', () => {
    document.body.classList.remove('is-cursor-visible');
    crosshair?.classList.remove('is-clicking');
  });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', updateProjection);
  window.addEventListener('beforeunload', () => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });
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
  if (fullscreenButton) {
    fullscreenButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleFullscreen();
    });
  }
  if (helpButton) {
    helpButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setManualOpen(!state.manualOpen);
    });
  }
  if (howtoClose) {
    howtoClose.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setManualOpen(false);
    });
  }
  if (howto) {
    howto.addEventListener('click', (event) => {
      if (event.target === howto) setManualOpen(false);
    });
  }
  if (coordButton) {
    coordButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setCoordHud(!state.coordHudVisible);
    });
  }
  if (coordClose) {
    coordClose.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      setCoordHud(false);
    });
  }
  if (coordCopy) {
    coordCopy.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      copyCoordText();
    });
  }
  sceneTabs.forEach((tab) => {
    const id = normalizeSceneId(tab.dataset.scene);
    tab.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (state.transitioning || state.active === id) return;
      // Exactly the door behaviour: black card, teleport, load, fade in
      // at the room's default door view.
      transitionToScene(id, SCENE_META[id].title);
    });
    // Hovering a tab is a strong hint; build that room in the background
    // before the click lands.
    const warm = () => {
      if (state.transitioning || state.active === id) return;
      schedulePrewarm(id, 140, true);
    };
    tab.addEventListener('pointerenter', warm);
    tab.addEventListener('focus', warm);
  });
  window.addEventListener('hashchange', () => {
    const requested = window.location.hash.replace('#', '');
    if (SCENE_IDS.includes(requested) || requested === 'corridor') {
      const id = normalizeSceneId(requested);
      if (id === state.active) return;
      transitionToScene(id, SCENE_META[id].title);
    }
  });
}

boot();
