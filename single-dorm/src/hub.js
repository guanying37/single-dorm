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
import { ArcadeScene } from '../arcade/src/scene.js';
import { ArcadeControls } from '../arcade/src/player.js';
import { START as ARCADE_START } from '../arcade/src/config.js';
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
 * One page, eleven scenes — a small pool instead of eleven resident rooms.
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
const dialogue = document.getElementById('dialogue');
const dialogueBox = document.getElementById('dialogueBox');
const dialogueName = document.getElementById('dialogueName');
const dialogueRole = document.getElementById('dialogueRole');
const dialogueText = document.getElementById('dialogueText');
const dialogueOptions = document.getElementById('dialogueOptions');
const dialoguePage = document.getElementById('dialoguePage');
const dialogueHistory = document.getElementById('dialogueHistory');
const historyList = document.getElementById('historyList');
const historyClose = document.getElementById('historyClose');
const controlsOverlay = document.getElementById('controlsOverlay');
const controlsClose = document.getElementById('controlsClose');
const interactFx = document.getElementById('interactFx');
const interactMark = document.getElementById('interactMark');
const actionHint = document.getElementById('actionHint');
const dialogueEditor = document.getElementById('dialogueEditor');
const editorPortraitMode = document.getElementById('editorPortraitMode');
const editorPortraitScale = document.getElementById('editorPortraitScale');
const editorOffsetX = document.getElementById('editorOffsetX');
const editorOffsetY = document.getElementById('editorOffsetY');
const editorName = document.getElementById('editorName');
const editorRole = document.getElementById('editorRole');
const editorText = document.getElementById('editorText');
const editorChoices = document.getElementById('editorChoices');
const editorThought = document.getElementById('editorThought');
const editorStatus = document.getElementById('editorStatus');
const editorApply = document.getElementById('editorApply');
const editorReset = document.getElementById('editorReset');
const editorCopy = document.getElementById('editorCopy');
const editorClose = document.getElementById('editorClose');
const editorFold = document.getElementById('editorFold');
const editorPreset = document.getElementById('editorPreset');
const editorOpenPreset = document.getElementById('editorOpenPreset');
const editorGrid = document.getElementById('editorGrid');
const editorDiag = document.getElementById('editorDiag');
const portraitImage = document.getElementById('portraitImage');
const portraitTag = document.querySelector('.portrait-tag');
const helpButton = document.getElementById('helpButton');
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
  dialogueOpen: false,
  dialogue: null,
  dialogueHadPointerLock: false,
  doorFocus: null,
  controlsOpen: false,
  historyOpen: false,
};

let dialogueHistoryEntries = [];
let interactFxTimer = 0;
/* 键位面板打开前的冻结状态，关闭后原样恢复。 */
let controlsPreviousFrozen = false;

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
let arcadeScene = null;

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
let arcadeControls = null;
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
  'arcade',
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
  arcade: {
    code: '11', en: 'UNDERGROUND ARCADE',
    title: '地下游戏厅', eyebrow: "Hope's Peak · Arcade B2F", hash: '#arcade',
    fov: ARCADE_START.fov, near: 0.04, far: 60, exposure: 1.16, rayFar: 4.2,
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
  arcade: toView(ARCADE_START),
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
  arcade: toView(ARCADE_START),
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
  arcade: ArcadeControls,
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
  arcade: '__ARCADE_READY__',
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

const FULLSCREEN_HINT = '全屏模式';
const LOCK_FALLBACK = '点击画面捕获鼠标';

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

function activeHotspotMeshes() {
  return activeInstance()?.hotspotMeshes ?? [];
}

function activeHotspot(id) {
  return activeInstance()?.hotspotById?.get(id) ?? null;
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
    if (announce) showToast('实时坐标已显示', 1200);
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
    case 'arcade': return new ArcadeScene(options);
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
  else if (id === 'arcade') arcadeScene = instance;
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
  else if (id === 'arcade') arcadeControls = controls;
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
/* --- Generic furniture investigation hotspots --------------------- */

const HOTSPOT_RULES = Object.freeze([
  { match: /^single-bed$/i, label: '床铺', text: '床铺整理得很整齐，被角没有一丝褶皱。', detail: '枕边有一道浅浅的压痕，像有人在这里坐过。' },
  { match: /^desk-and-props$/i, label: '书桌', text: '书桌上摆着旧台灯、笔记本和一只笔筒。', detail: '笔记本的最后一页被撕掉了。' },
  { match: /^wall-gallery$/i, label: '墙上的画', text: '三幅画框挂在墙上，画的是学园的徽记和空白的画布。', detail: '其中一幅画背后似乎有轻微的划痕。' },
  { match: /^sealed-window-assembly$/i, label: '窗户与窗帘', text: '窗帘拉得严严实实，窗户被木板封死了。', detail: '木板钉得很牢，缝里漏不进一点风。' },
  { match: /^air-conditioner$/i, label: '空调', text: '空调还在低声运转，出风口有一点凉意。' },
  { match: /^air-vent$/i, label: '通风口', text: '通风口的格栅上积着一层薄灰。' },
  { match: /^crt-and-cctv$|^surveillance-rig$|^crt-monitor$/i, label: '监控屏幕', text: 'CRT 屏幕里映着房间的角落。', detail: '画面偶尔跳一下，像是接触不良。' },
  { match: /^pendant-lamp$/i, label: '吊灯', text: '吊灯罩里积着细小的飞虫。' },
  { match: /^entry-rug$/i, label: '门口地毯', text: '地毯边缘沾着一点干掉的泥。' },
  { match: /^pendulum-clock$/i, label: '挂钟', text: '钟摆还在缓慢摆动。', detail: '钟面停在十点十分。' },
  { match: /^wall-crt-monitor$|^floor-crt-monitor$|^cold-store-wall-crt$/i, label: '监控屏幕', text: '屏幕亮着，画面里是空荡荡的房间。' },
  { match: /^evaporator-fan$/i, label: '蒸发器', text: '冷库的蒸发器发出低低的嗡鸣。' },
  { match: /^garbage-monitor$/i, label: '监视器', text: '监视器上落着灰，画面有些发白。' },
  { match: /^garbage-recorder$/i, label: '录音机', text: '一台旧录音机，磁带还在缓慢转动。', detail: '按下播放键，只有沙沙的底噪。' },
  { match: /^garbage-cables$/i, label: '电缆堆', text: '墙边堆着一团缠在一起的电缆。' },
  { match: /^garbage-tin-dustpan$|^garbage-dustpan$/i, label: '簸箕', text: '簸箕里还剩着一点碎屑。' },
  { match: /^garbage-bin-bin\.a$/i, label: '工业垃圾桶', text: '工业垃圾桶的盖子没有盖严。' },
  { match: /^coat-rack$/i, label: '衣帽架', text: '衣帽架上挂着几件旧外套。' },
  { match: /^globe-meridian$|^globe-spin$/i, label: '地球仪', text: '地球仪的轴有些歪，海面被磨得发白。' },
  { match: /^wall-clock$/i, label: '挂钟', text: '挂钟的秒针走得很慢。' },
  { match: /^fan\./i, label: '吊扇', text: '吊扇在头顶慢慢转着。' },
  { match: /^storage-camera-head$|^storage-camera-casing$/i, label: '监控摄像头', text: '摄像头的红点一闪一闪。' },
]);

const HOTSPOT_SKIP = /wardrobe|shoe-cabinet|sideboard|toolbox|light-switch|readingroom-light-switch|door|gate|reader|curtain|cabinet|waste-bin|ladder|bin\.b|storage-switch|garbage-switch/i;

const MANUAL_HOTSPOTS = Object.freeze({
  dining: [
    { label: '餐桌', text: '绿白格桌布上摆着餐具。', detail: '餐具摆得很整齐，但没有人用过。', center: [3.1, 0.78, -3.4], size: [2.6, 1.6, 2.2] },
    { label: '餐桌', text: '桌布上有一小片水渍。', detail: '水渍已经干了，边缘发白。', center: [-3.1, 0.78, 3.4], size: [2.6, 1.6, 2.2] },
    { label: '窗边餐桌', text: '靠窗的桌子被阳光照得发亮。', center: [9.3, 0.78, 3.4], size: [2.6, 1.6, 2.2] },
    { label: '餐厅植物', text: '盆栽的叶子被擦得很干净。', center: [13.8, 1.0, 0], size: [1.4, 2.0, 1.4] },
  ],
  kitchen: [
    { label: '中央料理岛', text: '料理岛上的不锈钢台面映着灯光。', detail: '台面有一道新划痕。', center: [0, 0.92, 0], size: [3.2, 1.3, 1.4] },
    { label: '灶台', text: '灶台上的锅具已经冷透了。', center: [-4.6, 0.95, 0], size: [1.6, 1.4, 7.5] },
    { label: '水槽', text: '水槽里还挂着几滴水。', center: [4.6, 0.95, 0], size: [1.6, 1.4, 7.5] },
    { label: '备餐台', text: '备餐台上整齐地码着几只盘子。', center: [0, 0.95, 8.4], size: [7.0, 1.4, 1.4] },
  ],
  coldstore: [
    { label: '左侧货架', text: '货架上码着贴了标签的箱子。', detail: '其中一只箱子的封条被撕开过。', center: [-1.05, 1.0, 0], size: [0.7, 2.2, 4.8] },
    { label: '右侧货架', text: '货架上结着一层薄霜。', center: [1.05, 1.0, 0], size: [0.7, 2.2, 4.8] },
    { label: '冷库推车', text: '推车上放着几只空筐。', center: [0, 0.5, 2.0], size: [1.0, 1.1, 1.2] },
  ],
  storage: [
    { label: '五层钢架', text: '钢架上塞满了清洁用品和纸箱。', detail: '最上层的箱子没有贴标签。', center: [-0.82, 1.0, 0], size: [0.7, 2.2, 3.8] },
    { label: '杂物堆', text: '墙角的杂物堆得快要碰到天花板。', detail: '袋子后面好像压着什么东西。', center: [0.65, 0.6, 1.2], size: [0.9, 1.2, 1.6] },
    { label: '纸箱', text: '纸箱受潮变软了，箱口敞着。', center: [0.55, 0.35, -1.2], size: [0.8, 0.7, 0.8] },
  ],
  garbage: [
    { label: '垃圾袋堆', text: '垃圾袋堆在墙边，散出一股闷味。', detail: '最上面的袋子没有扎紧。', center: [-1.45, 0.45, 0.5], size: [1.5, 1.1, 3.0] },
    { label: '工业垃圾桶', text: '两只工业垃圾桶并排停着。', detail: '桶盖边缘沾着深色的污渍。', center: [1.65, 0.9, -0.8], size: [1.2, 1.8, 2.6] },
    { label: '置物架', text: '生锈的置物架上挂着几样工具。', center: [-1.5, 1.2, -2.1], size: [1.0, 1.8, 1.4] },
  ],
  readingroom: [
    { label: '阅览桌', text: '阅览桌上摊着几本翻开的书。', detail: '书页间夹着一张空白的借书卡。', center: [0, 0.8, 0], size: [3.4, 1.3, 2.0] },
    { label: '书架', text: '书架上的书按编号排得很整齐。', center: [-2.5, 1.2, -0.8], size: [1.0, 2.2, 4.0] },
    { label: '阅读灯', text: '绿色的阅读灯罩上有一道裂纹。', center: [2.0, 1.0, -2.0], size: [0.8, 1.2, 0.8] },
  ],
  lounge: [
    { label: '沙发区', text: '沙发上的靠垫被压出了浅坑。', detail: '缝隙里掉着一枚硬币。', center: [0, 0.55, 0], size: [8.0, 1.3, 4.0] },
    { label: '茶几', text: '茶几上摆着几只空杯子。', center: [5.2, 0.55, 0], size: [3.0, 1.2, 3.0] },
    { label: '休息区绿植', text: '绿植的叶尖有一点发黄。', center: [-8.0, 1.0, 2.8], size: [1.6, 2.2, 1.6] },
  ],
  infirmary: [
    { label: '病床', text: '病床的床单换得很整齐。', detail: '床头的病历夹是空的。', center: [0, 0.6, -2.0], size: [2.0, 1.0, 3.0] },
    { label: '病床', text: '床边的帘子拉了一半。', center: [0, 0.6, 2.0], size: [2.0, 1.0, 3.0] },
    { label: '医疗推车', text: '推车上放着消毒水和棉签。', center: [2.0, 0.8, -1.0], size: [1.0, 1.2, 1.4] },
  ],
  residence: [
    { label: '走廊长椅', text: '长椅的漆面被磨得发亮。', center: [46.0, 0.5, 15.0], size: [3.0, 1.0, 1.2] },
  ],
  arcade: [
    { label: '北墙街机排', text: '五台新机台并排亮着，摇杆和按键的背光颜色各不相同。', detail: '每台前面都摆着一张干净的街机凳。', center: [-4.2, 1.0, -4.55], size: [5.2, 1.85, 1.0] },
    { label: '岛式街机排', text: '这一排街机的背面也缠着霓虹灯带，漆面没有一丝划痕。', center: [0.8, 1.0, 1.86], size: [5.2, 1.85, 1.0] },
    { label: '西墙街机', text: '西墙的街机外壳是刚做好的亮面漆，屏幕稳定地亮着。', detail: '摇杆回中利落，没有使用留下的油光。', center: [-8.7, 1.0, -1.4], size: [1.1, 1.85, 4.6] },
    { label: '跳舞机', text: '金属扶手只围在两侧和后侧，正前方留出一个出入口。', detail: '踏板四角的指示灯一轮一轮地亮。', center: [-4.72, 1.25, -2.02], size: [2.2, 2.7, 2.5] },
    { label: '赛车模拟器', text: '两套赛车模拟器的座椅、方向盘、排挡和踏板都像刚装好。', detail: '座舱里没有横杆穿过座椅。', center: [3.3, 1.0, -3.1], size: [4.2, 1.75, 2.2] },
    { label: '抓娃娃机', text: '玻璃门做了磨砂处理，看不清里面的奖品。', detail: '只能看到一团团被玻璃柔化的颜色。', center: [8.9, 1.0, -1.3], size: [1.2, 2.1, 4.1] },
    { label: '复古点唱机', text: '弧形外壳里透出暖色的光，一张黑胶唱片和唱臂清晰可见。', detail: '唱片纹路在玻璃后面慢慢转。', center: [-1.2, 0.95, 4.4], size: [1.4, 1.9, 1.0] },
    { label: '皮沙发', text: '两张沙发的皮面平整，靠枕摆得整整齐齐。', center: [-4.86, 0.55, 4.65], size: [2.8, 1.1, 1.2] },
    { label: '金属茶几', text: '茶几上摆着空易拉罐、一叠干净杯垫和一个空瓶。', center: [-4.86, 0.5, 3.28], size: [1.4, 0.9, 0.95] },
    { label: '收银台', text: '收银台上没有价目表，显示器屏幕端正地朝向柜台外。', center: [8.2, 1.15, 4.25], size: [2.3, 1.5, 1.0] },
    { label: '监控墙', text: '三台 CRT 挂在同一只角钢架子上，红色指示灯一起一伏。', detail: '画面里能看到正门、两侧机列和收银台。', center: [9.0, 2.38, 4.6], size: [1.3, 1.5, 1.1] },
    { label: '正门', text: '厚重的金属防爆门关着，门头霓虹灯把地面照成粉红色。', center: [4.8, 1.5, 5.2], size: [2.8, 2.9, 0.5] },
  ],
});

function addHotspotProxy(instance, spot) {
  if (!instance?.scene || !spot) return;
  const geometry = new THREE.BoxGeometry(
    Math.max(0.08, spot.size?.[0] ?? 0.2),
    Math.max(0.08, spot.size?.[1] ?? 0.2),
    Math.max(0.08, spot.size?.[2] ?? 0.2),
  );
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: false,
    colorWrite: false,
    /* 射线检测仍会命中 Mesh；把材质本身从渲染 pass 里摘掉，
       避免每块调查代理都占一次 draw call。 */
    visible: false,
  });
  const proxy = new THREE.Mesh(geometry, material);
  proxy.position.set(spot.center?.[0] ?? 0, spot.center?.[1] ?? 0, spot.center?.[2] ?? 0);
  proxy.name = `hotspot:${spot.id}`;
  proxy.userData.hotspotId = spot.id;
  proxy.renderOrder = -10;
  proxy.frustumCulled = false;
  proxy.updateMatrixWorld(true);
  instance.scene.add(proxy);
  spot.kind = 'hotspot';
  spot.meshes = [proxy];
  instance.hotspotMeshes.push(proxy);
  instance.hotspotById.set(spot.id, spot);
}

function installSceneHotspots(id, instance) {
  if (!instance?.scene) return;
  instance.hotspotMeshes = [];
  instance.hotspotById = new Map();

  // Named groups still present after static batching are accurate hotspots.
  const candidates = [];
  instance.scene.traverse((object) => {
    if (!object.isGroup || !object.name || HOTSPOT_SKIP.test(object.name)) return;
    const rule = HOTSPOT_RULES.find((entry) => entry.match.test(object.name));
    if (rule) candidates.push({ group: object, rule, name: object.name });
  });

  const isAncestor = (parent, child) => {
    let pointer = child.parent;
    while (pointer) {
      if (pointer === parent) return true;
      pointer = pointer.parent;
    }
    return false;
  };

  const visibleCandidates = candidates.filter((candidate) => !candidates.some(
    (other) => other !== candidate && isAncestor(other.group, candidate.group),
  ));

  visibleCandidates.forEach((candidate, index) => {
    const box = new THREE.Box3().setFromObject(candidate.group);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxSize = Math.max(size.x, size.y, size.z);
    const minSize = Math.min(size.x, size.y, size.z);
    if (maxSize > 10 || maxSize < 0.1) return;
    const duplicate = [...instance.hotspotById.values()].some((existing) => (
      existing.label === candidate.rule.label
      && Math.hypot(
        existing.center[0] - center.x,
        existing.center[1] - center.y,
        existing.center[2] - center.z,
      ) < 1.2
    ));
    if (duplicate) return;
    addHotspotProxy(instance, {
      id: `auto:${id}:${index}`,
      label: candidate.rule.label,
      text: candidate.rule.text,
      detail: candidate.rule.detail || '',
      thought: true,
      center: [center.x, center.y, center.z],
      size: [Math.max(0.12, size.x), Math.max(0.12, size.y), Math.max(0.12, size.z)],
    });
  });

  (MANUAL_HOTSPOTS[id] || []).forEach((spot, index) => {
    addHotspotProxy(instance, {
      ...spot,
      id: `manual:${id}:${index}`,
      thought: true,
    });
  });
}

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
  installSceneHotspots(id, instance);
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
  if (state.dialogueOpen) closeDialogue({ restoreView: false });
  if (state.doorFocus) {
    state.doorFocus = null;
    document.body.classList.remove('is-door-focus');
  }
  if (state.controlsOpen) toggleControlsOverlay(false);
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
  } else if (state.active === 'arcade') {
    arcadeControls.look(deltaX, deltaY, sensitivity);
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
  if (state.active === 'arcade') {
    if (arcadeControls.recenter()) showToast('视野回正', 700);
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
  if (arcadeControls) arcadeControls.setFrozen(state.frozen);
  document.body.classList.toggle('is-view-frozen', state.frozen);
  if (announce) showToast(state.frozen ? '视线已固定' : '视线已解锁', 1200);
  markHoverDirty();
}

/* 旧版「操作手册」浮层已由 controls-overlay 取代；见 toggleControlsOverlay()。 */

/* --- Investigation dialogue / door focus / V3 interaction FX ------ */

function isDoorLike(item) {
  if (!item) return false;
  const id = String(item.id || '');
  const label = String(item.label || '');
  return Boolean(
    item.portal
    || item.sceneId
    || item.choice === 'stair'
    || id.startsWith('door.')
    || id.startsWith('portal.')
    || id.startsWith('transit.')
    || id.startsWith('elevator.')
    || id === 'storage.n'
    || /淋浴室|厕所|电梯/.test(label)
  );
}
/** Cheap sliding/pull cabinet doors, drawers and lids open directly —
 *  no "open / leave" question.  Doors, curtains, beds, piles and other
 *  scene props still use the 七海千秋 dialogue. */
function isSimpleContainer(item) {
  if (!item) return false;
  if (item.kind === 'hotspot' || isDoorLike(item)) return false;
  const id = String(item.id || '');
  return /(drawer|wardrobe-door|shoe-cabinet-door|sideboard\.(door|drawer)|cabinet\.(glass|drawer)|gate\.|storage-toolbox|toolbox|waste\.bin|bin\.)/.test(id);
}

function captureFocusView() {
  if (state.active === 'dorm') {
    return {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
      mode: 'dorm',
    };
  }
  const controls = currentControls();
  const view = controls?.getView?.();
  if (!view) return null;
  return {
    x: view.x,
    y: view.y,
    z: view.z,
    yaw: view.yaw,
    pitch: view.pitch,
    mode: 'walk',
  };
}

function applyFocusPose(pose) {
  if (!pose) return;
  if (state.active === 'dorm') {
    dormYaw = pose.yaw;
    dormPitch = clamp(pose.pitch, -Math.PI / 2 + 0.075, Math.PI / 2 - 0.075);
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(dormPitch, dormYaw, 0, 'YXZ');
    return;
  }
  const controls = currentControls();
  if (!controls) return;
  controls.setView({
    x: pose.x,
    z: pose.z,
    yaw: pose.yaw,
    pitch: pose.pitch,
  });
}

function computeDoorFocusPose(item) {
  const roots = (item?.hitRoots || []).filter(Boolean);
  if (!roots.length || !camera) return null;
  const box = new THREE.Box3();
  for (const root of roots) {
    root.updateWorldMatrix?.(true, true);
    box.expandByObject(root);
  }
  if (box.isEmpty()) return null;
  const center = box.getCenter(new THREE.Vector3());
  const dx = camera.position.x - center.x;
  const dz = camera.position.z - center.z;
  const length = Math.hypot(dx, dz);
  const ux = length > 0.15 ? dx / length : 0;
  const uz = length > 0.15 ? dz / length : 1;
  const distance = 1.35;
  const x = center.x + ux * distance;
  const z = center.z + uz * distance;
  const eyeY = clamp(center.y + 0.45, 1.35, 1.7);
  const yaw = Math.atan2(-(center.x - x), -(center.z - z));
  const horizontal = Math.max(0.2, Math.hypot(center.x - x, center.z - z));
  const pitch = clamp(Math.atan2(center.y - eyeY, horizontal), -0.55, 0.55);
  return { x, y: eyeY, z, yaw, pitch };
}

function lerpFocusPose(a, b, t) {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: a.yaw + shortestAngle(b.yaw - a.yaw) * t,
    pitch: a.pitch + (b.pitch - a.pitch) * t,
  };
}

function beginDoorFocus(item) {
  if (!camera || state.dialogueOpen || state.doorFocus) return false;
  const end = computeDoorFocusPose(item);
  const saved = captureFocusView();
  if (!end || !saved) {
    openDoorDialogue(item);
    return true;
  }

  state.doorFocus = {
    item,
    saved,
    start: { ...saved },
    end,
    phase: 'in',
    t: 0,
    duration: 0.18,
    opened: false,
    after: null,
  };
  state.dragging = false;
  state.hovered = item;
  setPromptItem(null);
  disableWalkingControls();
  setFrozen(true, false);
  document.body.classList.add('is-door-focus');
  applyFocusPose(saved);
  markHoverDirty();
  return true;
}

function startDoorRestore(after = null) {
  const focus = state.doorFocus;
  if (!focus) {
    if (after) after();
    return;
  }
  focus.phase = 'out';
  focus.t = 0;
  focus.duration = 0.16;
  focus.start = captureFocusView() || focus.end;
  focus.end = focus.saved;
  focus.after = after;
}

function finishDoorFocus() {
  const focus = state.doorFocus;
  if (!focus) return;
  const after = focus.after;
  state.doorFocus = null;
  document.body.classList.remove('is-door-focus');
  if (state.ready && !state.transitioning) {
    activateSceneControls(state.active);
    setFrozen(false, false);
    canvas?.focus({ preventScroll: true });
  }
  markHoverDirty();
  if (after) after();
}

function updateDoorFocus(dt) {
  const focus = state.doorFocus;
  if (!focus) return;
  if (focus.phase === 'hold') {
    applyFocusPose(focus.end);
    return;
  }
  focus.t = Math.min(1, focus.t + dt / focus.duration);
  const eased = focus.t * focus.t * (3 - 2 * focus.t);
  applyFocusPose(lerpFocusPose(focus.start, focus.end, eased));
  if (focus.t >= 1) {
    applyFocusPose(focus.end);
    if (focus.phase === 'in') {
      focus.phase = 'hold';
      if (!focus.opened) {
        focus.opened = true;
        openDoorDialogue(focus.item);
      }
    } else if (focus.phase === 'out') {
      finishDoorFocus();
    }
  }
}

function openDoorDialogue(item) {
  const label = item.label || '这扇门';
  const tabletLocked = Boolean(item.requiresTablet) && !isTabletUnlocked();
  const locked = Boolean(item.locked) || tabletLocked;
  const portal = Boolean(item.portal || item.sceneId || item.choice === 'stair'
    || item.id === 'storage.n' || String(item.id).startsWith('portal.') || String(item.id).startsWith('transit.'));

  if (locked) {
    openDialogue({
      kind: 'door',
      item,
      name: '内心',
      role: 'INNER VOICE',
      thought: true,
      text: tabletLocked
        ? '门禁没有反应……也许需要刷学生平板。'
        : '门锁着……似乎打不开，去其他地方看看吧。',
      choices: [{ label: '取消', action: 'leave' }],
    });
    return;
  }

  if (item.choice === 'stair') {
    openDialogue({
      kind: 'door',
      item,
      name: '七海千秋',
      role: 'STAIR CHECK',
      thought: false,
      text: '楼梯间的黑屏已经接通投影。要去哪里？',
      choices: [
        { label: '礼堂', action: 'stair', target: 'auditorium' },
        { label: '1F', action: 'stair', target: 'floor1' },
        { label: '取消', action: 'leave' },
      ],
    });
    return;
  }

  const stairCheck = item.choice === 'stair';
  const leavingRoom = item.sceneId === 'residence' && state.active !== 'residence';
  const enterLabel = leavingRoom ? '离开' : '进入';
  openDialogue({
    kind: 'door',
    item,
    name: '七海千秋',
    role: stairCheck ? 'STAIR CHECK' : 'DOOR CHECK',
    thought: false,
    text: stairCheck
      ? '楼梯间的黑屏已经接通投影。要去哪里？'
      : leavingRoom
        ? `要离开这里，前往「${label}」吗？`
        : `要进入「${label}」吗？`,
    choices: [
      { label: enterLabel, action: 'enter' },
      { label: '取消', action: 'leave' },
    ],
  });
}

function openFurnitureDialogue(item) {
  if (!item) return;
  if (item.kind === 'hotspot') {
    openHotspotDialogue(item);
    return;
  }
  const tabletLocked = Boolean(item.requiresTablet) && !isTabletUnlocked();
  if (item.locked || tabletLocked) {
    openDialogue({
      kind: 'furniture',
      item,
      name: '内心',
      role: 'INNER VOICE',
      thought: true,
      text: tabletLocked ? '这里需要学生平板才能打开。' : '好像打不开……去别处看看吧。',
      choices: [{ label: '取消', action: 'leave' }],
    });
    return;
  }
  const closing = Boolean(item.open || item.target > 0.5);
  openDialogue({
    kind: 'furniture',
    item,
    name: '七海千秋',
    role: 'FURNITURE LOG',
    thought: false,
    text: `要${closing ? '关闭' : '打开'}「${item.label}」吗？`,
    choices: [
      { label: closing ? '关闭' : '打开', action: 'toggle' },
      { label: '取消', action: 'leave' },
    ],
  });
}

function openHotspotDialogue(spot) {
  const detail = spot.detail || '';
  const choices = detail
    ? [{ label: '查看', action: 'detail' }, { label: '取消', action: 'leave' }]
    : [{ label: '取消', action: 'leave' }];
  openDialogue({
    kind: 'hotspot',
    item: spot,
    name: '七海千秋',
    role: 'SCENE NOTE',
    thought: spot.thought !== false,
    text: spot.text || `${spot.label}……看起来没有什么特别的。`,
    choices,
  });
}

function pushDialogueHistory() {
  const entry = state.dialogue;
  if (!entry) return;
  dialogueHistoryEntries.push({
    name: entry.name || '七海千秋',
    text: entry.text || '',
    thought: Boolean(entry.thought),
  });
  if (dialogueHistoryEntries.length > 40) dialogueHistoryEntries.shift();
}

function openDialogue(config) {
  if (!dialogue || !config) return;
  state.dialogueHadPointerLock = document.pointerLockElement === canvas;
  if (document.pointerLockElement) document.exitPointerLock?.();
  state.dialogueOpen = true;
  state.dialogue = {
    ...config,
    source: config.source || config.item?.id || config.item?.label || 'scene',
    selected: 0,
    pages: 1,
    page: 1,
  };
  dialogueHistoryEntries = [];
  state.dragging = false;
  state.hovered = state.hovered || config.item;
  disableWalkingControls();
  setFrozen(true, false);
  setPromptItem(null);
  document.body.classList.add('is-dialogue-open');
  document.body.classList.remove('can-interact', 'is-dragging');
  dialogue.hidden = false;
  dialogue.setAttribute('aria-hidden', 'false');
  dialogue.dataset.source = state.dialogue.source;
  pushDialogueHistory();
  renderDialogue();
  if (dialogueEditor && !dialogueEditor.hidden) syncEditorFromDialogue();
  markHoverDirty();
}

function renderDialogue() {
  const entry = state.dialogue;
  if (!entry || !dialogueText || !dialogueOptions) return;
  if (dialogueName) dialogueName.textContent = entry.name || '七海千秋';
  if (dialogueRole) dialogueRole.textContent = entry.role || 'INVESTIGATION LOG';
  dialogueText.textContent = entry.text || '';
  dialogueText.classList.toggle('is-thought', Boolean(entry.thought));

  dialogueOptions.innerHTML = '';
  const choices = entry.choices || [];
  dialogueOptions.hidden = choices.length === 0;
  choices.forEach((choice, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `dialogue-option${index === entry.selected ? ' is-selected' : ''}`;
    button.dataset.index = String(index);
    button.setAttribute('role', 'option');
    button.setAttribute('aria-selected', index === entry.selected ? 'true' : 'false');
    const number = document.createElement('span');
    number.className = 'option-no';
    number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('span');
    label.className = 'option-label';
    label.textContent = choice.label;
    button.append(number, label);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!state.dialogue) return;
      state.dialogue.selected = index;
      confirmDialogue();
    });
    dialogueOptions.append(button);
  });

  if (dialoguePage) {
    dialoguePage.textContent = `${entry.page || 1} / ${entry.pages || 1}`;
  }
  /* 每句台词（含「仔细看看」等分支）都同步到调试面板，避免显示上一句。 */
  syncEditorFromDialogue();
  updateEditorDiag();
}

function selectDialogueChoice(delta) {
  const entry = state.dialogue;
  if (!entry || !entry.choices?.length) return;
  entry.selected = (entry.selected + delta + entry.choices.length) % entry.choices.length;
  renderDialogue();
}

function setDialogueContent(text, { thought = false, choices = null, role = null } = {}) {
  const entry = state.dialogue;
  if (!entry) return;
  entry.text = text;
  entry.thought = Boolean(thought);
  if (role) entry.role = role;
  if (choices) {
    entry.choices = choices;
    entry.selected = 0;
  }
  pushDialogueHistory();
  renderDialogue();
}

function confirmDialogue() {
  const entry = state.dialogue;
  if (!entry) return;
  if (entry.choices?.length) {
    const choice = entry.choices[entry.selected] || entry.choices[0];
    handleDialogueChoice(choice);
    return;
  }
  closeDialogue();
}

function handleDialogueChoice(choice) {
  const entry = state.dialogue;
  if (!entry) return;
  const item = entry.item;
  if (!choice) return;

  if (choice.action === 'leave') {
    closeDialogue();
    return;
  }
  if (choice.action === 'stair') {
    closeDialogue({
      restoreView: false,
      after: () => enterStairTarget(choice.target),
    });
    return;
  }
  if (choice.action === 'enter') {
    const target = item;
    closeDialogue({
      restoreView: false,
      after: () => performItemAction(target),
    });
    return;
  }
  if (choice.action === 'toggle') {
    const target = item;
    closeDialogue({
      restoreView: true,
      after: () => performItemAction(target),
    });
    return;
  }
  if (choice.action === 'detail') {
    setDialogueContent(
      item?.detail || '再靠近一点，也许能看得更清楚。',
      {
        thought: true,
        role: 'INNER VOICE',
        choices: [{ label: '取消', action: 'leave' }],
      },
    );
    return;
  }
  closeDialogue();
}

function resumeAfterDialogue(after = null) {
  if (state.ready && !state.transitioning) {
    activateSceneControls(state.active);
    setFrozen(false, false);
    canvas?.focus({ preventScroll: true });
  }
  markHoverDirty();
  if (after) after();
}

function closeDialogue({ restoreView = true, after = null } = {}) {
  const resumeLook = state.dialogueHadPointerLock;
  state.dialogueHadPointerLock = false;
  if (!state.dialogueOpen) {
    if (after) after();
    return;
  }
  state.dialogueOpen = false;
  state.dialogue = null;
  if (dialogue) {
    dialogue.hidden = true;
    dialogue.setAttribute('aria-hidden', 'true');
  }
  if (dialogueOptions) dialogueOptions.innerHTML = '';
  document.body.classList.remove('is-dialogue-open');
  closeDialogueHistory(false);
  // We intentionally release pointer lock while the dialogue is open so
  // the options can be clicked.  Put it back on the same gesture that
  // closes the dialogue, otherwise the mouse stops looking around until
  // the player clicks the canvas again.
  if (resumeLook && state.isFullscreen) tryPointerLock(false);

  if (state.doorFocus && restoreView) {
    startDoorRestore(after);
  } else {
    if (state.doorFocus && !restoreView) {
      state.doorFocus = null;
      document.body.classList.remove('is-door-focus');
    }
    resumeAfterDialogue(after);
  }
}

function performItemAction(item) {
  if (!item) return false;
  const previous = state.hovered;
  state.hovered = item;
  const result = toggleHovered();
  state.hovered = previous;
  markHoverDirty();
  return result;
}

function playInteractFx(x = state.pointerX, y = state.pointerY) {
  if (!interactFx || !interactMark) return;
  const px = Math.max(0, Math.min(window.innerWidth, Number.isFinite(x) ? x : window.innerWidth / 2));
  const py = Math.max(0, Math.min(window.innerHeight, Number.isFinite(y) ? y : window.innerHeight / 2));
  interactMark.style.left = `${px}px`;
  interactMark.style.top = `${py}px`;
  const top = interactFx.querySelector('.fx-top');
  const bottom = interactFx.querySelector('.fx-bottom');
  const right = interactFx.querySelector('.fx-right');
  if (top) {
    top.style.left = `${px}px`;
    top.style.height = `${py}px`;
  }
  if (bottom) {
    bottom.style.left = `${px}px`;
    bottom.style.height = `${window.innerHeight - py}px`;
  }
  if (right) {
    right.style.top = `${py}px`;
    right.style.width = `${window.innerWidth - px}px`;
  }
  interactFx.classList.remove('is-playing');
  void interactFx.offsetWidth;
  interactFx.classList.add('is-playing');
  window.clearTimeout(interactFxTimer);
  interactFxTimer = window.setTimeout(() => interactFx.classList.remove('is-playing'), 220);
}

function handleInteract(x = state.pointerX, y = state.pointerY) {
  if (state.dialogueOpen) {
    confirmDialogue();
    return true;
  }
  if (state.doorFocus) return false;
  const item = state.hovered;
  if (!item) return false;
  playInteractFx(
    state.isFullscreen ? window.innerWidth / 2 : x,
    state.isFullscreen ? window.innerHeight / 2 : y,
  );
  if (isSimpleContainer(item)) {
    performItemAction(item);
    return true;
  }
  if (isDoorLike(item)) {
    beginDoorFocus(item);
    return true;
  }
  if (item.kind === 'hotspot') {
    openHotspotDialogue(item);
    return true;
  }
  openFurnitureDialogue(item);
  return true;
}

function toggleControlsOverlay(force = null) {
  if (!controlsOverlay) return;
  const opening = force === null ? !state.controlsOpen : Boolean(force);
  if (opening === state.controlsOpen) return;
  state.controlsOpen = opening;
  controlsOverlay.hidden = !state.controlsOpen;
  controlsOverlay.setAttribute('aria-hidden', state.controlsOpen ? 'false' : 'true');
  document.body.classList.toggle('is-controls-open', state.controlsOpen);
  if (state.controlsOpen) {
    /* 键位面板是模态的：打开期间停止环顾与调查，关闭后恢复原先的冻结状态。 */
    controlsPreviousFrozen = state.frozen;
    setPromptItem(null);
    disableWalkingControls();
    setFrozen(true, false);
    controlsClose?.focus({ preventScroll: true });
  } else {
    /* 打开时禁用了行走控制，关闭必须显式恢复，否则玩家关掉面板后走不动。 */
    if (state.ready && !state.transitioning) activateSceneControls(state.active);
    setFrozen(controlsPreviousFrozen, false);
  }
  markHoverDirty();
}

/* --- Dialogue Lab: portrait placement + current-line tuning -------- */

const PORTRAIT_SETTINGS_KEY = 'dsh-dialogue-lab-portrait-v1';
const PORTRAIT_DEFAULTS = Object.freeze({ mode: 'left', scale: 1.06, x: 0, y: 0 });

function normalizePortraitSettings(value) {
  const mode = ['left', 'center', 'hidden'].includes(value?.mode) ? value.mode : PORTRAIT_DEFAULTS.mode;
  const scale = Number.isFinite(Number(value?.scale)) ? Math.min(1.6, Math.max(0.8, Number(value.scale))) : PORTRAIT_DEFAULTS.scale;
  const x = Number.isFinite(Number(value?.x)) ? Math.min(20, Math.max(-20, Number(value.x))) : 0;
  const y = Number.isFinite(Number(value?.y)) ? Math.min(20, Math.max(-20, Number(value.y))) : 0;
  return { mode, scale, x, y };
}

function readPortraitSettings() {
  try {
    return normalizePortraitSettings(JSON.parse(window.localStorage.getItem(PORTRAIT_SETTINGS_KEY) || 'null'));
  } catch {
    return { ...PORTRAIT_DEFAULTS };
  }
}

function applyPortraitSettings(value) {
  if (!dialogue) return null;
  const settings = normalizePortraitSettings(value);
  dialogue.classList.toggle('portrait-center', settings.mode === 'center');
  dialogue.classList.toggle('portrait-hidden', settings.mode === 'hidden');
  dialogue.style.setProperty('--portrait-scale', String(settings.scale));
  dialogue.style.setProperty('--portrait-x', `${settings.x}px`);
  dialogue.style.setProperty('--portrait-y', `${settings.y}px`);
  return settings;
}

function savePortraitSettings(value) {
  try {
    window.localStorage.setItem(PORTRAIT_SETTINGS_KEY, JSON.stringify(normalizePortraitSettings(value)));
  } catch {
    // Local storage can be unavailable in private embeds; preview still works.
  }
}

function portraitSettingsFromEditor() {
  return normalizePortraitSettings({
    mode: editorPortraitMode?.value,
    scale: editorPortraitScale?.value,
    x: editorOffsetX?.value,
    y: editorOffsetY?.value,
  });
}

function syncEditorFromDialogue({ force = false } = {}) {
  if (!dialogueEditor || dialogueEditor.hidden) return;
  /* 正在面板里打字时不要覆盖输入；打开新对话时才强制同步。 */
  const focused = document.activeElement;
  if (!force && focused && dialogueEditor.contains(focused)
      && ['INPUT', 'TEXTAREA', 'SELECT'].includes(focused.tagName)) return;
  const settings = readPortraitSettings();
  if (editorPortraitMode) editorPortraitMode.value = settings.mode;
  if (editorPortraitScale) editorPortraitScale.value = String(settings.scale);
  if (editorOffsetX) editorOffsetX.value = String(settings.x);
  if (editorOffsetY) editorOffsetY.value = String(settings.y);
  const entry = state.dialogue;
  if (editorName) editorName.value = entry?.name || '七海千秋';
  if (editorRole) editorRole.value = entry?.role || '超高校级的游戏玩家';
  if (editorText) editorText.value = entry?.text || '';
  if (editorChoices) editorChoices.value = (entry?.choices || []).map((choice) => choice.label).join('\n');
  if (editorThought) editorThought.checked = Boolean(entry?.thought);
}

function updatePortraitFromEditor() {
  const settings = portraitSettingsFromEditor();
  applyPortraitSettings(settings);
  savePortraitSettings(settings);
  if (editorStatus) editorStatus.textContent = `立绘 ${settings.mode} · ${Math.round(settings.scale * 100)}%`;
}

function applyDialogueFromEditor() {
  if (!state.dialogue) {
    if (editorStatus) editorStatus.textContent = '先打开一个互动对话';
    return;
  }
  const entry = state.dialogue;
  if (editorName) entry.name = editorName.value.trim() || '七海千秋';
  if (editorRole) entry.role = editorRole.value.trim() || 'DIALOGUE';
  if (editorText) entry.text = editorText.value;
  if (editorChoices) {
    const labels = editorChoices.value.split('\n').map((line) => line.trim()).filter(Boolean);
    const previous = entry.choices || [];
    /* 允许清空：留空即移除全部选项，方便单独调试纯台词。 */
    entry.choices = labels.map((label, index) => ({
      ...(previous[index] || { action: 'leave' }),
      label,
    }));
    entry.selected = Math.min(entry.selected || 0, Math.max(0, entry.choices.length - 1));
  }
  if (editorThought) entry.thought = editorThought.checked;
  renderDialogue();
  if (editorStatus) editorStatus.textContent = '当前对话已应用';
}

/* ------------------------------------------------------------------ *
 * 可直开的示例对话：?dlg=<id>、面板下拉、__DIALOGUE_DEBUG__.open() 共用。
 * 选项只使用 detail / leave，不依赖真实场景物件，任何房间都能复现。
 * ------------------------------------------------------------------ */

const DIALOGUE_PRESETS = Object.freeze({
  door: {
    label: '门 · 三选项',
    name: '七海千秋',
    role: '超高校级的游戏玩家',
    text: '这扇门……好像被谁从另一侧锁上了。要不要再检查一下门把手的痕迹？',
    item: { detail: '门缝里透出的风带着一点铁锈味。这个时间点，应该没人来过才对。' },
    choices: [
      { label: '进入', action: 'detail' },
      { label: '仔细看看', action: 'detail' },
      { label: '取消', action: 'leave' },
    ],
  },
  furniture: {
    label: '家具 · 开合与查看',
    name: '七海千秋',
    role: 'INVESTIGATION LOG',
    text: '柜门关得很整齐，但最下层有一道新鲜的擦痕。',
    item: { detail: '擦痕的方向是从里往外的……像是有人从这里把什么东西拖了出去。' },
    choices: [
      { label: '打开柜门', action: 'detail' },
      { label: '仔细看看', action: 'detail' },
      { label: '离开', action: 'leave' },
    ],
  },
  hotspot: {
    label: '现场痕迹 · 分支台词',
    name: '七海千秋',
    role: '超高校级的游戏玩家',
    text: '地板上有一小片反光。不蹲下来的话，大概会直接漏掉。',
    item: { detail: '是碎掉的玻璃，边缘还沾着一点蓝色涂料。和这间房间的配色不一样。' },
    choices: [
      { label: '记录线索', action: 'detail' },
      { label: '暂不处理', action: 'leave' },
    ],
  },
  thought: {
    label: '内心独白 · 蓝字',
    name: '七海千秋',
    role: 'INNER VOICE',
    text: '（……如果那时候我没有停下来，是不是就不会变成这样了。）',
    thought: true,
    item: { detail: '（现在想这些也没用。先把能确认的东西一件件确认掉。）' },
    choices: [
      { label: '继续想', action: 'detail' },
      { label: '回到现场', action: 'leave' },
    ],
  },
  monologue: {
    label: '长台词 · 溢出滚动',
    name: '七海千秋',
    role: '超高校级的游戏玩家',
    text: '我把今天看到的东西按时间顺序排了一遍：早上门禁记录没有异常，厨房的灯是后来才开的，冷库地面的水痕却已经干了。'
      + '\n也就是说，有人在我们到达之前，至少提前了半个小时进过这里。'
      + '\n……而且那个人很清楚监控的盲区在哪。',
    thought: false,
    item: { detail: '（推理到这里，还缺一块最关键的东西。）' },
    choices: [],
  },
});

function buildDialoguePreset(id, textOverride = null) {
  const key = Object.prototype.hasOwnProperty.call(DIALOGUE_PRESETS, id) ? id : 'door';
  const { label, ...config } = DIALOGUE_PRESETS[key];
  config.source = `preset:${key}`;
  config.choices = (config.choices || []).map((choice) => ({ ...choice }));
  config.item = { ...(config.item || {}) };
  if (textOverride) config.text = textOverride;
  return config;
}

function portraitIsLoaded() {
  return Boolean(portraitImage && portraitImage.complete && portraitImage.naturalWidth > 0);
}

function rectOf(node) {
  const el = typeof node === 'string' ? document.querySelector(node) : node;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
}

/** 各对话层的实时几何，供回归脚本与面板状态区读取。 */
function dialogueLayout() {
  return {
    viewport: { w: window.innerWidth, h: window.innerHeight },
    portrait: rectOf('.dialogue-portrait'),
    portraitImage: rectOf(portraitImage),
    box: rectOf(dialogueBox),
    options: rectOf(dialogueOptions),
    editor: rectOf(dialogueEditor),
    history: rectOf(dialogueHistory),
  };
}

function refreshPortraitStatus() {
  if (portraitTag) {
    const loaded = portraitIsLoaded();
    portraitTag.textContent = loaded
      ? `七海千秋 / ${portraitImage.naturalWidth}x${portraitImage.naturalHeight} / PORTRAIT`
      : '立绘未加载 · 检查 assets/art/nanami-portrait.png';
    portraitTag.classList.toggle('is-error', !loaded);
  }
  updateEditorDiag();
}

function updateEditorDiag() {
  if (!editorDiag || !dialogueEditor || dialogueEditor.hidden) return;
  const settings = readPortraitSettings();
  const layout = dialogueLayout();
  const fmt = (r) => (r ? `${r.x},${r.y} ${r.w}x${r.h}` : '—');
  const entry = state.dialogue;
  editorDiag.textContent = [
    `VIEWPORT  ${layout.viewport.w} x ${layout.viewport.h}`,
    `PORTRAIT  ${portraitIsLoaded()
      ? `${portraitImage.naturalWidth}x${portraitImage.naturalHeight} OK`
      : 'NOT LOADED'}  ${settings.mode} ${settings.scale.toFixed(2)} (${settings.x}, ${settings.y})`,
    `BOX       ${fmt(layout.box)}`,
    `OPTIONS   ${fmt(layout.options)}`,
    `LAB       ${fmt(layout.editor)}${dialogueEditor.classList.contains('is-collapsed') ? ' [folded]' : ''}`,
    `LINE      ${entry
      ? `${entry.source} · ${(entry.choices || []).length} opts · ${dialogueHistoryEntries.length} log`
      : 'closed'}`,
  ].join('\n');
}

function syncLabBodyClass() {
  if (!dialogueEditor) return;
  const expanded = !dialogueEditor.hidden && !dialogueEditor.classList.contains('is-collapsed');
  /* 面板展开时把对话选项挪到左侧，避免 z-index 95 的面板盖住它们。 */
  document.body.classList.toggle('is-lab-open', expanded);
}

function setDialogueLabVisible(show) {
  if (!dialogueEditor) return false;
  const visible = Boolean(show);
  dialogueEditor.hidden = !visible;
  dialogueEditor.setAttribute('aria-hidden', visible ? 'false' : 'true');
  syncLabBodyClass();
  if (visible) {
    syncEditorFromDialogue({ force: true });
    refreshPortraitStatus();
  }
  return visible;
}

function setDialogueLabFolded(folded) {
  if (!dialogueEditor) return;
  const next = Boolean(folded);
  dialogueEditor.classList.toggle('is-collapsed', next);
  if (editorFold) {
    editorFold.textContent = next ? '+' : '−';
    editorFold.setAttribute('aria-label', next ? '展开调试面板' : '折叠调试面板');
  }
  syncLabBodyClass();
  updateEditorDiag();
}

function setPortraitGrid(on) {
  const next = Boolean(on);
  document.body.classList.toggle('is-portrait-grid', next);
  if (editorGrid) editorGrid.checked = next;
  updateEditorDiag();
}

/** URL 直达：?edit=1 / ?dlg=door / ?dlg=thought&text=... / ?grid=1 */
function applyDebugQuery() {
  const labParam = params.get('edit') === '1' || params.get('dialogue-lab') === '1';
  if (labParam) setDialogueLabVisible(true);
  if (params.get('grid') === '1') setPortraitGrid(true);
  const dlg = params.get('dlg');
  if (dlg) openDialogue(buildDialoguePreset(dlg === '1' ? 'door' : dlg, params.get('text')));
}

/** 控制台 / CDP 调试入口，无需真的走到家具前即可复现任意对话。 */
function installDialogueDebugApi() {
  const api = {
    presets: () => Object.entries(DIALOGUE_PRESETS).map(([id, preset]) => ({ id, label: preset.label })),
    open: (preset = 'door', extra = {}) => {
      const config = typeof preset === 'string'
        ? buildDialoguePreset(preset, extra.text || null)
        : { ...preset, source: preset.source || 'debug-api' };
      if (extra.text && typeof preset !== 'string') config.text = extra.text;
      openDialogue(config);
      return api.state();
    },
    close: () => { closeDialogue(); return api.state(); },
    confirm: () => { confirmDialogue(); return api.state(); },
    select: (index) => {
      const choices = state.dialogue?.choices || [];
      if (choices.length) {
        const n = Number(index) || 0;
        state.dialogue.selected = ((n % choices.length) + choices.length) % choices.length;
        renderDialogue();
      }
      return api.state();
    },
    state: () => ({
      open: state.dialogueOpen,
      source: state.dialogue?.source ?? null,
      name: state.dialogue?.name ?? null,
      role: state.dialogue?.role ?? null,
      text: state.dialogue?.text ?? null,
      thought: Boolean(state.dialogue?.thought),
      choices: (state.dialogue?.choices || []).map((choice) => ({ ...choice })),
      selected: state.dialogue?.selected ?? null,
      history: dialogueHistoryEntries.slice(),
      portrait: readPortraitSettings(),
      portraitLoaded: portraitIsLoaded(),
      labOpen: dialogueEditor ? !dialogueEditor.hidden : false,
      labFolded: dialogueEditor?.classList.contains('is-collapsed') ?? false,
      grid: document.body.classList.contains('is-portrait-grid'),
      controlsOpen: state.controlsOpen,
      frozen: state.frozen,
      /* null 表示该场景是固定机位、没有行走控制器。 */
      walkingControlsEnabled: controlPool.has(state.active)
        ? Boolean(controlPool.get(state.active)?.enabled)
        : null,
      historyOpen: state.historyOpen,
    }),
    portrait: (settings) => {
      const applied = applyPortraitSettings(settings);
      if (applied) savePortraitSettings(applied);
      syncEditorFromDialogue({ force: true });
      updateEditorDiag();
      return applied;
    },
    lab: (show = true) => setDialogueLabVisible(show),
    fold: (folded = true) => setDialogueLabFolded(folded),
    grid: (on = true) => setPortraitGrid(on),
    layout: dialogueLayout,
    history: () => dialogueHistoryEntries.slice(),
    json: () => JSON.stringify({
      url: window.location.href,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      portrait: readPortraitSettings(),
      portraitLoaded: portraitIsLoaded(),
      layout: dialogueLayout(),
      state: api.state(),
    }, null, 2),
  };
  window.__DIALOGUE_DEBUG__ = api;
  return api;
}

function initDialogueLab() {
  applyPortraitSettings(readPortraitSettings());
  if (!dialogueEditor) return;

  editorPreset?.append(...Object.entries(DIALOGUE_PRESETS).map(([id, preset]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = preset.label;
    return option;
  }));
  if (editorPreset) editorPreset.value = 'door';

  for (const control of [editorPortraitMode, editorPortraitScale, editorOffsetX, editorOffsetY]) {
    control?.addEventListener('input', updatePortraitFromEditor);
    control?.addEventListener('change', updatePortraitFromEditor);
  }
  editorApply?.addEventListener('click', applyDialogueFromEditor);
  editorReset?.addEventListener('click', () => {
    const settings = applyPortraitSettings({ ...PORTRAIT_DEFAULTS });
    savePortraitSettings(settings);
    syncEditorFromDialogue({ force: true });
    if (editorStatus) editorStatus.textContent = '立绘已重置';
    updateEditorDiag();
  });
  editorClose?.addEventListener('click', () => setDialogueLabVisible(false));
  editorFold?.addEventListener('click', () => {
    setDialogueLabFolded(!dialogueEditor.classList.contains('is-collapsed'));
  });
  editorOpenPreset?.addEventListener('click', () => {
    const id = editorPreset?.value || 'door';
    openDialogue(buildDialoguePreset(id));
    if (editorStatus) editorStatus.textContent = `已打开示例对话：${id}`;
  });
  editorGrid?.addEventListener('change', () => setPortraitGrid(editorGrid.checked));
  editorCopy?.addEventListener('click', async () => {
    const text = (window.__DIALOGUE_DEBUG__ || installDialogueDebugApi()).json();
    try {
      await navigator.clipboard.writeText(text);
      if (editorStatus) editorStatus.textContent = '配置 JSON 已复制';
    } catch {
      if (editorStatus) editorStatus.textContent = '复制失败，请查看控制台';
      console.log(text);
    }
  });
  portraitImage?.addEventListener('load', refreshPortraitStatus);
  portraitImage?.addEventListener('error', refreshPortraitStatus);
  window.addEventListener('resize', updateEditorDiag);
  refreshPortraitStatus();
}

function renderDialogueHistory() {
  if (!historyList) return;
  historyList.innerHTML = '';
  for (const entry of dialogueHistoryEntries) {
    const row = document.createElement('div');
    row.className = `history-entry${entry.thought ? ' is-thought' : ''}`;
    const name = document.createElement('span');
    name.className = 'history-name';
    name.textContent = entry.name;
    const text = document.createElement('p');
    text.className = 'history-text';
    text.textContent = entry.text;
    row.append(name, text);
    historyList.append(row);
  }
  historyList.scrollTop = historyList.scrollHeight;
}

function openDialogueHistory() {
  if (!state.dialogueOpen || !dialogueHistory) return;
  renderDialogueHistory();
  state.historyOpen = true;
  dialogueHistory.hidden = false;
  dialogueHistory.setAttribute('aria-hidden', 'false');
}

function closeDialogueHistory(clear = true) {
  state.historyOpen = false;
  if (dialogueHistory) {
    dialogueHistory.hidden = true;
    dialogueHistory.setAttribute('aria-hidden', 'true');
  }
  if (clear && !state.dialogueOpen) {
    dialogueHistoryEntries = [];
  }
}

function toggleDialogueHistory() {
  if (!state.dialogueOpen) return;
  if (state.historyOpen) closeDialogueHistory(false);
  else openDialogueHistory();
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
  const meshes = activeMeshes().concat(activeHotspotMeshes());
  const hits = raycaster.intersectObjects(meshes, false);
  let best = null;
  for (const hit of hits) {
    if (!isVisible(hit.object)) continue;
    if (state.active === 'dining' && hit.distance > 3.9) continue;
    const item = activeItem(hit.object.userData.interactiveId)
      || activeHotspot(hit.object.userData.hotspotId);
    if (!item) continue;
    // Doors and explicit props win when they are effectively in the same
    // plane as a large furniture proxy; a genuinely nearer hotspot (the
    // storage pile in front of a toolbox, for example) still wins.
    if (!best || hit.distance < best.distance - 0.18) {
      best = { item, distance: hit.distance };
    }
  }
  return best?.item ?? null;
}

function actionHintFor(item) {
  if (!item) return '';
  if (item.requiresTablet && !isTabletUnlocked()) return '需要平板';
  if (item.locked) return '锁着';
  if (item.kind === 'hotspot') return '查看';
  if (isSimpleContainer(item)) {
    const closing = Boolean(item.open || item.target > 0.5);
    return `${closing ? '关闭' : '打开'} ${item.label || ''}`.trim();
  }
  if (isDoorLike(item)) return item.choice === 'stair' ? '前往' : '进入';
  return '调查';
}

function setPromptItem(item) {
  state.hovered = item;
  if (!crosshair) return;
  if (item) {
    crosshair.classList.add('has-target');
    if (!state.isFullscreen) document.body.classList.add('can-interact');
    if (actionHint) {
      actionHint.textContent = actionHintFor(item);
      const x = state.isFullscreen ? window.innerWidth / 2 : state.pointerX;
      const y = state.isFullscreen ? window.innerHeight / 2 : state.pointerY;
      actionHint.style.left = `${x + 34}px`;
      actionHint.style.top = `${y - 64}px`;
      actionHint.classList.toggle('is-below', y < 64);
      actionHint.classList.add('visible');
    }
  } else {
    crosshair.classList.remove('has-target');
    document.body.classList.remove('can-interact');
    actionHint?.classList.remove('visible');
  }
}

function refreshHover() {
  hoverDirty = false;
  if (state.controlsOpen || state.dialogueOpen || state.doorFocus) {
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
      // Enter the kitchen at its dining-return door, not at the scene's
      // generic start pose, so the two rooms read as one doorway.
      transitionToScene('kitchen', '餐厅后厨', DOOR_SPAWNS.kitchen);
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
      transitionToScene('coldstore', '冷库储藏室', DOOR_SPAWNS.coldstore);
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
      ? '鼠标锁定不可用'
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
          showToast('未捕获鼠标，仍可拖动环顾。', 2600);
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
      showToast('未捕获鼠标，仍可拖动环顾。', 2600);
    }
    syncLockHint();
    return false;
  }
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (!document.fullscreenEnabled) {
      showToast('当前环境不允许网页全屏。', 3000);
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
      showToast('浏览器未允许全屏。', 3000);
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
  if (state.dialogueOpen) {
    if (event.button === 1) {
      event.preventDefault();
      toggleDialogueHistory();
    }
    return;
  }
  if (state.doorFocus) return;
  if (!state.ready || state.transitioning || state.controlsOpen) return;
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

  if (state.dialogueOpen || state.doorFocus) return;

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
  if (state.dialogueOpen || state.doorFocus) return;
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
      handleInteract(event.clientX, event.clientY);
    }
  }
  markHoverDirty();
}

function onKeyDown(event) {
  lastInputAt = performance.now();
  /* F2 随时开关 DIALOGUE LAB，对话中也能用；不占用字符输入。 */
  if (event.code === 'F2' && !event.repeat) {
    event.preventDefault();
    event.stopPropagation();
    if (dialogueEditor) setDialogueLabVisible(dialogueEditor.hidden);
    return;
  }
  const target = event.target;
  const typing = target instanceof HTMLElement
    && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

  if (typing) return;

  if (state.dialogueOpen) {
    /* 对话期间吞掉 Tab：否则会弹出全屏键位面板盖住对话与选项。 */
    if (event.code === 'Tab') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    let handled = true;
    if (event.code === 'KeyW' || event.code === 'ArrowUp') selectDialogueChoice(-1);
    else if (event.code === 'KeyS' || event.code === 'ArrowDown') selectDialogueChoice(1);
    else if (event.code === 'KeyF' || event.code === 'KeyE' || event.code === 'Space' || event.code === 'Enter') confirmDialogue();
    else if (event.code === 'Escape') {
      if (state.historyOpen) closeDialogueHistory(false);
      else closeDialogue();
    } else handled = false;
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
    return;
  }

  if (event.code === 'Tab') {
    event.preventDefault();
    event.stopPropagation();
    toggleControlsOverlay();
    return;
  }

  if (state.controlsOpen && event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    toggleControlsOverlay(false);
    return;
  }

  if (state.doorFocus) return;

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
  if ((event.code === 'KeyF' || event.code === 'KeyE') && !event.repeat) {
    if (handleInteract()) event.preventDefault();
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
  updateDoorFocus(dt);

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
  } else if (state.active === 'arcade') {
    arcadeControls.update(dt);
    arcadeScene.update(dt, elapsedTime);
    if (arcadeControls.getSpeed() > 0.02) markHoverDirty();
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
  if (state.active === 'arcade') return arcadeControls.getView();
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
  } else if (state.active === 'arcade') {
    const current = arcadeControls.getView();
    arcadeControls.setView({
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
  } else if (state.active === 'arcade') {
    arcadeControls.setView({
      x: ARCADE_START.x,
      z: ARCADE_START.z,
      yaw: ARCADE_START.yaw,
      pitch: ARCADE_START.pitch,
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
  initDialogueLab();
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
    get arcade() { return residentScenes.get('arcade')?.instance ?? null; },
    kitchenControls,
    coldStoreControls,
    storageControls,
    garbageControls,
    readingroomControls,
    loungeControls,
    infirmaryControls,
    corridorControls,
    residenceControls,
    arcadeControls,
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
  installDialogueDebugApi();
  window.__PREVIEW_READY__ = true;
  /* URL 直达放在 ready 之后：?dlg= 需要场景控制已就绪才能安全冻结/恢复。 */
  applyDebugQuery();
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
    if (state.dialogueOpen) {
      event.preventDefault();
      closeDialogue();
      return;
    }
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
      toggleControlsOverlay(!state.controlsOpen);
    });
  }
  if (dialogueBox) {
    dialogueBox.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      confirmDialogue();
    });
    dialogueBox.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      closeDialogue();
    });
    dialogueBox.addEventListener('pointerdown', (event) => {
      if (event.button === 1) {
        event.preventDefault();
        toggleDialogueHistory();
      }
    });
  }
  if (dialogueOptions) {
    dialogueOptions.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      closeDialogue();
    });
    dialogueOptions.addEventListener('pointerdown', (event) => {
      if (event.button === 1) {
        event.preventDefault();
        toggleDialogueHistory();
      }
    });
  }
  if (controlsClose) {
    controlsClose.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleControlsOverlay(false);
    });
  }
  if (historyClose) {
    historyClose.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeDialogueHistory(false);
    });
  }
  window.addEventListener('wheel', (event) => {
    if (!state.dialogueOpen) return;
    if (event.target instanceof Node && dialogueHistory?.contains(event.target)) return;
    event.preventDefault();
    if (!state.historyOpen) openDialogueHistory();
    if (historyList) historyList.scrollTop += event.deltaY;
  }, { passive: false });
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
