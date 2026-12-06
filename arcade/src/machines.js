import * as THREE from 'three';
import {
  CABINETS, DANCE, RACERS, CLAWS, CLAW, JUKEBOX, SOFAS, TABLE,
  CASHIER, CHANGER, TRASH, COLORS,
} from './config.js';
import {
  boxGeometry,
  cylinderGeometry,
  planeGeometry,
  rodGeometry,
  roundedBoxGeometry,
  sphereGeometry,
  torusGeometry,
  trs,
} from '../../shared/utils.js';

/* ------------------------------------------------------------------ *
 * 家具与游戏设备。
 *
 * 全部为程序化几何：15 台街机柜、2 台赛车模拟器、1 台跳舞机、3 台
 * 抓娃娃机、1 台复古点唱机，以及售票收银台、全新皮沙发和金属茶几。
 * 屏幕共用一张 4 格程序化图集，因此 15 块屏幕只消耗一次绘制。
 * ------------------------------------------------------------------ */

const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);

function frameMatrix(x, y, z, yaw = 0) {
  _euler.set(0, yaw, 0, 'YXZ');
  _quat.setFromEuler(_euler);
  _pos.set(x, y, z);
  return new THREE.Matrix4().compose(_pos, _quat, _one);
}

function addLocal(builder, key, geometry, frame, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  builder.add(key, geometry, frame.clone().multiply(trs(x, y, z, ry, 1, 1, 1, rx, rz)));
}

function atlasPlane(width, height, tile, tiles = 4) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setX(i, (uv.getX(i) + (tile % tiles)) / tiles);
  }
  uv.needsUpdate = true;
  return geometry;
}

function addRod(builder, key, from, to, radius = 0.025, frame = null) {
  const geometry = rodGeometry(from, to, radius, 8);
  if (frame) builder.add(key, geometry, frame.clone());
  else builder.add(key, geometry);
}

function addLocalRod(builder, key, frame, from, to, radius = 0.025) {
  const localFrom = new THREE.Vector3(...from);
  const localTo = new THREE.Vector3(...to);
  const geometry = rodGeometry(localFrom.toArray(), localTo.toArray(), radius, 8);
  builder.add(key, geometry, frame.clone());
}

function localPoint(frame, x, y, z) {
  return new THREE.Vector3(x, y, z).applyMatrix4(frame);
}

/* --- 15 台街机柜 --------------------------------------------------- */

const CABINET_NEON = {
  0: { strip: 'neonPink', glow: 'screenGlowPink', button: 'ledPink' },
  1: { strip: 'neonCyan', glow: 'screenGlowBlue', button: 'ledCyan' },
  2: { strip: 'neonViolet', glow: 'screenGlowViolet', button: 'ledBlue' },
};

function addCabinet(builder, spec, index) {
  const frame = frameMatrix(spec.x, 0, spec.z, spec.rot);
  const bodyKey = ['cabinetA', 'cabinetB', 'cabinetC'][spec.variant];
  const neon = CABINET_NEON[spec.variant];
  const w = spec.width;
  const d = spec.depth;
  const h = 1.82;

  // 底座、下柜体、侧板和顶部。
  addLocal(builder, 'blackMetal', boxGeometry(w, 0.11, d * 0.94), frame, 0, 0.055, 0);
  addLocal(builder, bodyKey, boxGeometry(w - 0.04, 0.76, d * 0.86), frame, 0, 0.52, -0.02);
  addLocal(builder, 'blackMetal', boxGeometry(w + 0.005, 0.07, d * 0.92), frame, 0, 0.16, -0.01);
  addLocal(builder, bodyKey, boxGeometry(w, 0.08, d * 0.94), frame, 0, 1.79, 0);
  addLocal(builder, bodyKey, boxGeometry(0.035, h, d * 0.92), frame, -w / 2, h / 2, 0);
  addLocal(builder, bodyKey, boxGeometry(0.035, h, d * 0.92), frame, w / 2, h / 2, 0);
  // 背部检修盖。
  addLocal(builder, 'darkMetal', boxGeometry(w * 0.76, 0.92, 0.035), frame, 0, 0.57, -d * 0.45);
  for (let i = 0; i < 5; i += 1) {
    addLocal(builder, 'blackMetal', boxGeometry(w * 0.55, 0.012, 0.012), frame, 0, 0.8 - i * 0.075, -d * 0.47);
  }
  // 屏幕斜面与前框。
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.89, 0.58, 0.09), frame, 0, 1.43, 0.285, 0, -0.08);
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.82, 0.52, 0.035), frame, 0, 1.43, 0.333, 0, -0.08);
  addLocal(builder, neon.strip, boxGeometry(w * 0.82, 0.014, 0.014), frame, 0, 1.15, 0.36);
  addLocal(builder, neon.strip, boxGeometry(w * 0.82, 0.014, 0.014), frame, 0, 1.71, 0.36);
  addLocal(builder, 'ledWhite', boxGeometry(0.02, 0.02, 0.01), frame, w * 0.32, 1.16, 0.352);

  // 屏幕图集：lit 取 0-4，最后一台循环回第 0 格。
  addLocal(builder, 'arcadeScreen', atlasPlane(w * 0.7, 0.4, spec.lit), frame, 0, 1.45, 0.377, 0, -0.08);
  addLocal(builder, neon.glow, planeGeometry(w * 1.02, 0.72), frame, 0, 1.45, 0.4, 0, -0.08);
  addLocal(builder, 'screenGlass', planeGeometry(w * 0.7, 0.4), frame, 0, 1.45, 0.385, 0, -0.08);

  // 操作台：倾斜面板、加大并抬高的一体式街机摇杆、6 个背光按钮。
  addLocal(builder, 'darkMetal', boxGeometry(w * 0.9, 0.1, 0.6), frame, 0, 1.01, 0.2, 0, 0.1);
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.84, 0.018, 0.52), frame, 0, 1.068, 0.2, 0, 0.1);
  addLocal(builder, 'cleanSteel', cylinderGeometry(0.1, 0.1, 0.008, 20), frame, -w * 0.23, 1.07, 0.45);
  addLocal(builder, 'blackMetal', cylinderGeometry(0.08, 0.095, 0.065, 16), frame, -w * 0.23, 1.095, 0.45);
  addLocal(builder, 'chrome', torusGeometry(0.08, 0.012, 5, 18), frame, -w * 0.23, 1.13, 0.45, 0, Math.PI / 2);
  addLocal(builder, 'cleanSteel', cylinderGeometry(0.022, 0.026, 0.2, 10), frame, -w * 0.23, 1.195, 0.45);
  addLocal(builder, 'ledPink', sphereGeometry(0.062, 12, 10), frame, -w * 0.23, 1.305, 0.45);
  addLocal(builder, 'blackMetal', sphereGeometry(0.02, 8, 6), frame, -w * 0.23, 1.365, 0.45);
  for (let i = 0; i < 6; i += 1) {
    const bx = -0.06 + (i % 3) * 0.11;
    const bz = 0.34 + Math.floor(i / 3) * 0.08;
    addLocal(builder, i % 3 === 0 ? neon.button : 'ledWhite', cylinderGeometry(0.037, 0.04, 0.032, 14), frame, bx + 0.04, 1.085, bz, 0, Math.PI / 2);
  }
  // 新机台：干净的下柜踢板、投币门。
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.3, 0.25, 0.035), frame, 0.08, 0.48, 0.345);
  addLocal(builder, 'chrome', boxGeometry(0.06, 0.12, 0.012), frame, 0.08, 0.48, 0.367);
  addLocal(builder, 'ledGreen', boxGeometry(0.018, 0.018, 0.01), frame, 0.18, 0.56, 0.367);
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.82, 0.07, 0.02), frame, 0, 0.2, 0.346);

  // 每台机柜配一张固定式弧形街机凳：坐垫、低背、脚踏环。
  const seatZ = d * 0.5 + 0.12;
  addLocal(builder, 'blackMetal', cylinderGeometry(0.19, 0.21, 0.035, 18), frame, 0, 0.018, seatZ);
  addLocal(builder, 'cleanSteel', cylinderGeometry(0.024, 0.032, 0.42, 10), frame, 0, 0.25, seatZ);
  addLocal(builder, 'chrome', torusGeometry(0.135, 0.011, 5, 20), frame, 0, 0.25, seatZ, 0, Math.PI / 2);
  addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.37, 0.085, 0.34, 0.045, 3), frame, 0, 0.51, seatZ);
  addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.31, 0.23, 0.075, 0.04, 2), frame, 0, 0.66, seatZ + 0.13, 0, -0.13);
  for (const side of [-1, 1]) {
    addLocal(builder, 'cleanSteel', cylinderGeometry(0.011, 0.011, 0.24, 6), frame, side * 0.12, 0.43, seatZ + 0.1, 0, 0.22, 0);
  }

  // 顶部灯箱。
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.9, 0.15, 0.17), frame, 0, 1.88, 0.16, 0, 0.14);
  addLocal(builder, 'marquee', atlasPlane(w * 0.8, 0.23, spec.lit + spec.variant), frame, 0, 1.88, 0.265, 0, 0.14);
  addLocal(builder, 'glowPink', planeGeometry(w * 1.1, 0.42), frame, 0, 1.88, 0.27, 0, 0.14);

  // 侧面霓虹灯管与散热孔。
  for (const side of [-1, 1]) {
    addLocal(builder, neon.strip, boxGeometry(0.014, 0.84, 0.014), frame, side * (w / 2 + 0.005), 0.78, 0.1);
    for (let i = 0; i < 4; i += 1) {
      addLocal(builder, 'blackMetal', boxGeometry(0.012, 0.16, 0.018), frame, side * (w / 2 + 0.008), 0.5 + i * 0.03, -0.21);
    }
  }

  // 背面的霓虹条，让中岛机柜的背面也能映在地砖上。
  addLocal(builder, neon.strip, boxGeometry(w * 0.5, 0.014, 0.014), frame, 0, 0.68, -d * 0.47);
  addLocal(builder, 'ledBlue', boxGeometry(0.02, 0.02, 0.01), frame, -w * 0.25, 0.38, -d * 0.47);
  addLocal(builder, 'cable', cylinderGeometry(0.012, 0.012, 0.34, 5), frame, -w * 0.32, 0.2, -d * 0.47, 0, 0.1, 0.2);

  // 后脚垫。
  addLocal(builder, 'rubber', boxGeometry(0.07, 0.05, 0.05), frame, -w * 0.36, 0.025, -d * 0.36);
  addLocal(builder, 'rubber', boxGeometry(0.07, 0.05, 0.05), frame, w * 0.36, 0.025, -d * 0.36);
}

function buildCabinets(builder) {
  CABINETS.forEach((spec, index) => addCabinet(builder, spec, index));
}

/* --- 跳舞机 ------------------------------------------------------- */

function buildDanceMachine(builder) {
  const frame = frameMatrix(DANCE.x, 0, DANCE.z, DANCE.rot);
  const w = DANCE.width;
  const d = DANCE.depth;

  // 钢制平台与底噪灯槽。
  addLocal(builder, 'blackMetal', boxGeometry(w, 0.16, d * 0.98), frame, 0, 0.08, 0.02);
  addLocal(builder, 'chrome', boxGeometry(w + 0.04, 0.035, 0.05), frame, 0, 0.16, d * 0.47);
  addLocal(builder, 'chrome', boxGeometry(w + 0.04, 0.035, 0.05), frame, 0, 0.16, -d * 0.47);
  addLocal(builder, 'neonPink', boxGeometry(w * 0.9, 0.018, 0.014), frame, 0, 0.045, d * 0.51);
  addLocal(builder, 'neonBlue', boxGeometry(w * 0.9, 0.018, 0.014), frame, 0, 0.045, -d * 0.51);
  // 两块踏板。
  for (const side of [-1, 1]) {
    const px = side * 0.42;
    addLocal(builder, 'darkMetal', boxGeometry(0.76, 0.035, 0.82), frame, px, 0.18, 0.22);
    addLocal(builder, side < 0 ? 'neonPink' : 'neonBlue', boxGeometry(0.64, 0.008, 0.7), frame, px, 0.2, 0.22);
    addLocal(builder, 'blackMetal', boxGeometry(0.66, 0.01, 0.61), frame, px, 0.205, 0.22);
    // 四个方向箭头的抽象三角，不做文字。
    addLocal(builder, side < 0 ? 'ledPink' : 'ledCyan', new THREE.CircleGeometry(0.08, 3), frame, px, 0.215, 0.22, 0, -Math.PI / 2);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      addLocal(builder, dx * dz < 0 ? 'ledPink' : 'ledCyan', sphereGeometry(0.025, 8, 6), frame, dx * 0.84, 0.15, dz * 0.86);
    }
  }
  // 角落 LED 矩阵柱。
  for (const [px, pz] of [[-0.92, -0.88], [0.92, -0.88], [-0.92, 1.02], [0.92, 1.02]]) {
    addLocal(builder, 'chrome', cylinderGeometry(0.045, 0.055, 0.34, 8), frame, px, 0.25, pz);
    addLocal(builder, 'ledPink', sphereGeometry(0.04, 8, 6), frame, px, 0.46, pz);
    addLocal(builder, 'glowPink', planeGeometry(0.4, 0.4), frame, px, 0.46, pz);
  }

  // 后方控制台：大屏幕、音箱和主机箱。
  addLocal(builder, 'blackMetal', boxGeometry(1.58, 0.22, 0.5), frame, 0, 0.33, -0.82);
  addLocal(builder, 'cabinetC', boxGeometry(1.42, 2.2, 0.36), frame, 0, 1.43, -0.9);
  addLocal(builder, 'blackMetal', boxGeometry(1.16, 1.04, 0.05), frame, 0, 1.72, -0.7);
  addLocal(builder, 'cleanSteel', boxGeometry(1.08, 0.96, 0.03), frame, 0, 1.72, -0.665);
  addLocal(builder, 'arcadeScreen', atlasPlane(0.94, 0.76, 2), frame, 0, 1.72, -0.64);
  addLocal(builder, 'screenGlass', planeGeometry(0.94, 0.76), frame, 0, 1.72, -0.625);
  addLocal(builder, 'screenGlowBlue', planeGeometry(1.55, 1.3), frame, 0, 1.72, -0.6);
  addLocal(builder, 'marquee', atlasPlane(1.3, 0.25, 3), frame, 0, 2.32, -0.7);
  addLocal(builder, 'glowPink', planeGeometry(1.8, 0.55), frame, 0, 2.32, -0.64);
  for (const side of [-1, 1]) {
    addLocal(builder, 'blackMetal', boxGeometry(0.26, 0.48, 0.24), frame, side * 0.56, 2.12, -0.65);
    addLocal(builder, 'darkMetal', cylinderGeometry(0.085, 0.085, 0.03, 12), frame, side * 0.56, 2.12, -0.53, 0, Math.PI / 2);
  }
  addLocal(builder, 'neonPink', boxGeometry(1.22, 0.015, 0.015), frame, 0, 0.36, -0.53);
  addLocal(builder, 'neonBlue', boxGeometry(1.22, 0.015, 0.015), frame, 0, 2.46, -0.53);
  addLocal(builder, 'cleanSteel', boxGeometry(0.38, 0.06, 0.02), frame, 0, 0.17, -0.55);

  // 金属安全扶手：两侧长扶手 + 后横杆；前侧完全断开，只留一个出入口。
  const railY = 1.16;
  for (const side of [-1, 1]) {
    const x = side * 0.92;
    addLocalRod(builder, 'chrome', frame, [x, 0.22, -0.74], [x, railY, -0.74], 0.035);
    addLocalRod(builder, 'chrome', frame, [x, 0.22, 0.94], [x, railY, 0.94], 0.035);
    addLocalRod(builder, 'chrome', frame, [x, railY, -0.74], [x, railY, 0.94], 0.038);
    addLocal(builder, 'chrome', sphereGeometry(0.047, 8, 6), frame, x, railY, 0.94);
    addLocal(builder, 'chrome', sphereGeometry(0.047, 8, 6), frame, x, railY, -0.74);
    addLocal(builder, 'neonCyan', boxGeometry(0.012, 0.012, 1.62), frame, x, railY + 0.055, 0.1);
  }
  addLocalRod(builder, 'chrome', frame, [-0.92, 1.16, -0.74], [0.92, 1.16, -0.74], 0.038);
  // 踏板下沿的窄光带；不要再放整面透明光晕，避免看起来像一块玻璃。
  addLocal(builder, 'glowCyan', planeGeometry(1.5, 0.32), frame, 0, 0.24, 0.74, 0, -Math.PI / 2);
}

/* --- 赛车模拟器 --------------------------------------------------- */

function buildRacer(builder, spec, index) {
  const frame = frameMatrix(spec.x, 0, spec.z, spec.rot);
  const accent = index === 0 ? 'neonPink' : 'neonBlue';

  // 底盘与踏板组。
  addLocal(builder, 'blackMetal', boxGeometry(1.26, 0.1, 1.88), frame, 0, 0.06, 0);
  addLocal(builder, 'cleanSteel', boxGeometry(1.18, 0.08, 0.36), frame, 0, 0.15, 0.72);
  addLocal(builder, 'chrome', boxGeometry(0.05, 0.04, 1.7), frame, -0.6, 0.12, -0.05);
  addLocal(builder, 'chrome', boxGeometry(0.05, 0.04, 1.7), frame, 0.6, 0.12, -0.05);
  addLocal(builder, 'rubber', boxGeometry(0.11, 0.08, 0.11), frame, -0.52, 0.07, -0.76);
  addLocal(builder, 'rubber', boxGeometry(0.11, 0.08, 0.11), frame, 0.52, 0.07, -0.76);
  addLocal(builder, 'rubber', boxGeometry(0.11, 0.08, 0.11), frame, -0.52, 0.07, 0.76);
  addLocal(builder, 'rubber', boxGeometry(0.11, 0.08, 0.11), frame, 0.52, 0.07, 0.76);
  addLocal(builder, accent, boxGeometry(0.92, 0.014, 0.014), frame, 0, 0.045, 0.9);
  addLocal(builder, accent, boxGeometry(0.92, 0.014, 0.014), frame, 0, 0.045, -0.9);

  // 新式赛车座舱：低侧舱、滑轨与独立屏幕支架；没有横穿座位的杆件。
  addLocal(builder, 'cabinetA', boxGeometry(0.95, 0.18, 1.12), frame, 0, 0.22, -0.2);
  addLocal(builder, 'cabinetA', boxGeometry(0.24, 0.32, 0.72), frame, -0.53, 0.33, 0.1);
  addLocal(builder, 'cabinetA', boxGeometry(0.24, 0.32, 0.72), frame, 0.53, 0.33, 0.1);
  addLocal(builder, 'blackMetal', boxGeometry(0.92, 0.22, 0.18), frame, 0, 0.42, -0.68);
  addLocal(builder, 'cleanSteel', boxGeometry(0.48, 0.035, 0.9), frame, -0.25, 0.35, -0.28);
  addLocal(builder, 'cleanSteel', boxGeometry(0.48, 0.035, 0.9), frame, 0.25, 0.35, -0.28);
  addLocal(builder, 'blackMetal', boxGeometry(0.86, 0.16, 0.22), frame, 0, 0.55, 0.48, 0, 0.04);
  addLocal(builder, 'darkMetal', boxGeometry(0.72, 0.05, 0.22), frame, 0, 0.6, 0.44);
  // 屏幕独立立柱，只位于座舱两侧，不跨越座椅。
  addLocal(builder, 'blackMetal', boxGeometry(0.055, 1.5, 0.055), frame, -0.58, 0.86, 0.64);
  addLocal(builder, 'blackMetal', boxGeometry(0.055, 1.5, 0.055), frame, 0.58, 0.86, 0.64);

  // 皮革座椅：坐垫、靠背、头枕、侧翼、安全带。
  addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.5, 0.12, 0.48, 0.05, 3), frame, 0, 0.44, -0.32);
  addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.52, 0.62, 0.13, 0.045, 3), frame, 0, 0.77, -0.59, 0, -0.16);
  addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.32, 0.18, 0.12, 0.04, 2), frame, 0, 1.13, -0.66, 0, -0.12);
  for (const side of [-1, 1]) {
    addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.1, 0.25, 0.48, 0.04, 2), frame, side * 0.3, 0.5, -0.32);
    addLocal(builder, 'leatherOxblood', roundedBoxGeometry(0.1, 0.38, 0.18, 0.04, 2), frame, side * 0.29, 0.8, -0.53);
  }
  addLocal(builder, 'darkMetal', boxGeometry(0.03, 0.56, 0.03), frame, -0.56, 0.79, -0.61, 0, -0.16);
  addLocal(builder, 'darkMetal', boxGeometry(0.03, 0.56, 0.03), frame, 0.56, 0.79, -0.61, 0, -0.16);

  // 方向盘：圆环 + 三根辐条 + 中控台。
  addLocal(builder, 'rubber', torusGeometry(0.19, 0.024, 8, 28), frame, 0, 0.91, 0.24, 0, 0.35);
  addLocal(builder, 'blackMetal', cylinderGeometry(0.06, 0.06, 0.05, 12), frame, 0, 0.91, 0.255, 0, 0.35);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
    addLocalRod(builder, 'darkMetal', frame,
      [Math.cos(angle) * 0.055, 0.91 + Math.sin(angle) * 0.055, 0.25],
      [Math.cos(angle) * 0.17, 0.91 + Math.sin(angle) * 0.17, 0.25], 0.018);
  }
  addLocal(builder, 'blackMetal', boxGeometry(0.3, 0.14, 0.08), frame, 0, 0.9, 0.05, 0, 0.2);
  addLocal(builder, accent, boxGeometry(0.12, 0.014, 0.014), frame, 0, 0.94, -0.02, 0, 0.2);
  // 排挡杆：位于方向盘右下侧，同样不穿过座椅。
  addLocal(builder, 'blackMetal', cylinderGeometry(0.018, 0.022, 0.18, 8), frame, 0.34, 0.72, 0.2, 0, 0.18, 0);
  addLocal(builder, 'chrome', sphereGeometry(0.04, 10, 8), frame, 0.34, 0.82, 0.18);
  // 踏板。
  for (const side of [-1, 1]) {
    addLocal(builder, 'cleanSteel', boxGeometry(0.16, 0.03, 0.24), frame, side * 0.15, 0.24, 0.68, 0, -0.6);
    addLocal(builder, 'blackMetal', boxGeometry(0.14, 0.05, 0.18), frame, side * 0.15, 0.13, 0.74, 0, -0.3);
  }

  // 曲面宽屏：屏幕面朝向驾驶者（本机坐标 -Z），转 180° 朝外。
  addLocal(builder, 'blackMetal', boxGeometry(1.2, 0.58, 0.1), frame, 0, 1.35, 0.77, Math.PI, -0.12);
  addLocal(builder, 'cleanSteel', boxGeometry(1.1, 0.49, 0.04), frame, 0, 1.35, 0.72, Math.PI, -0.12);
  addLocal(builder, 'arcadeScreen', atlasPlane(1.03, 0.41, 2), frame, 0, 1.35, 0.695, Math.PI, -0.12);
  addLocal(builder, 'screenGlass', planeGeometry(1.03, 0.41), frame, 0, 1.35, 0.685, Math.PI, -0.12);
  addLocal(builder, 'screenGlowBlue', planeGeometry(1.65, 0.8), frame, 0, 1.35, 0.66, Math.PI, -0.12);
  addLocal(builder, 'marquee', atlasPlane(0.72, 0.17, index + 1), frame, 0, 1.67, 0.56, Math.PI, 0.16);
  addLocal(builder, 'glowPink', planeGeometry(0.9, 0.5), frame, 0, 1.28, 0.2);
}

/* --- 抓娃娃机 ----------------------------------------------------- */

function addPlushToy(builder, frame, x, y, z, scale, colorKey, rot = 0) {
  addLocal(builder, colorKey, sphereGeometry(0.12 * scale, 10, 8), frame, x, y, z, rot, 0, 0);
  addLocal(builder, colorKey, sphereGeometry(0.082 * scale, 8, 6), frame, x, y + 0.11 * scale, z, rot);
  for (const side of [-1, 1]) {
    addLocal(builder, colorKey, sphereGeometry(0.047 * scale, 7, 5), frame, x + side * 0.075 * scale, y + 0.19 * scale, z, rot);
    addLocal(builder, colorKey, sphereGeometry(0.04 * scale, 7, 5), frame, x + side * 0.1 * scale, y - 0.02, z + 0.02, rot);
  }
  addLocal(builder, 'blackMetal', sphereGeometry(0.012 * scale, 5, 4), frame, x - 0.03, y + 0.13 * scale, z + 0.075 * scale);
  addLocal(builder, 'blackMetal', sphereGeometry(0.012 * scale, 5, 4), frame, x + 0.035, y + 0.13 * scale, z + 0.075 * scale);
}

function buildClawMachine(builder, spec, index) {
  const frame = frameMatrix(spec.x, 0, spec.z, spec.rot);
  const w = CLAW.width;
  const d = CLAW.depth;
  const h = CLAW.height;
  const tint = [
    { neon: 'neonPink', glow: 'glowPink', led: 'ledPink', plush: ['plushPink', 'plushCream', 'plushViolet'] },
    { neon: 'neonCyan', glow: 'glowBlue', led: 'ledCyan', plush: ['plushBlue', 'plushCream', 'plushLime'] },
    { neon: 'neonViolet', glow: 'glowViolet', led: 'ledBlue', plush: ['plushViolet', 'plushPink', 'plushCream'] },
  ][spec.tint];

  // 底座、踢板、机台框架。
  addLocal(builder, 'blackMetal', boxGeometry(w, 0.72, d), frame, 0, 0.36, 0);
  addLocal(builder, 'cabinetB', boxGeometry(w - 0.08, 0.57, d - 0.06), frame, 0, 0.38, 0.015);
  addLocal(builder, 'blackMetal', boxGeometry(w + 0.02, 0.06, d + 0.02), frame, 0, 0.08, 0);
  addLocal(builder, 'cleanSteel', boxGeometry(w - 0.24, 0.05, 0.06), frame, 0, 0.62, d * 0.47);
  addLocal(builder, 'hazard', boxGeometry(0.42, 0.05, 0.012), frame, 0, 0.17, d * 0.49);
  addLocal(builder, 'chrome', boxGeometry(w + 0.02, 0.035, 0.035), frame, 0, 0.72, d * 0.49);
  // 四根亮铬立柱。
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addLocal(builder, 'chrome', cylinderGeometry(0.028, 0.028, 1.12, 8), frame, sx * (w / 2 - 0.025), 1.24, sz * (d / 2 - 0.025));
  }
  addLocal(builder, 'blackMetal', boxGeometry(w + 0.04, 0.17, d + 0.04), frame, 0, 1.88, 0);
  addLocal(builder, 'cabinetA', boxGeometry(w - 0.02, 0.1, d - 0.02), frame, 0, 1.96, 0);
  addLocal(builder, 'neon' + (index === 1 ? 'Cyan' : index === 2 ? 'Violet' : 'Pink'), boxGeometry(w - 0.14, 0.016, 0.016), frame, 0, 2.0, d * 0.46);
  addLocal(builder, tint.glow, planeGeometry(w * 1.8, 0.7), frame, 0, 2.0, d * 0.25);

  // 玻璃箱：前 / 侧 / 背，共享同一片玻璃材质。
  addLocal(builder, 'frostedGlass', planeGeometry(w - 0.12, 1.08), frame, 0, 1.26, d * 0.47);
  addLocal(builder, 'frostedGlass', planeGeometry(w - 0.12, 1.08), frame, 0, 1.26, -d * 0.47, Math.PI);
  addLocal(builder, 'frostedGlass', planeGeometry(d - 0.1, 1.08), frame, -w * 0.5, 1.26, 0, -Math.PI / 2);
  addLocal(builder, 'frostedGlass', planeGeometry(d - 0.1, 1.08), frame, w * 0.5, 1.26, 0, Math.PI / 2);
  addLocal(builder, 'frostedGlass', planeGeometry(w - 0.14, d - 0.14), frame, 0, 1.74, 0, 0, Math.PI / 2);

  // 内部：背板霓虹、奖品堆、爪架和取物口。
  addLocal(builder, 'blackMetal', boxGeometry(w - 0.18, 0.85, 0.03), frame, 0, 1.18, -d * 0.4);
  addLocal(builder, tint.neon, boxGeometry(w - 0.36, 0.016, 0.012), frame, 0, 1.56, -d * 0.38);
  addLocal(builder, 'ledWarm', sphereGeometry(0.06, 8, 6), frame, 0, 1.81, 0.02);
  addLocal(builder, 'glowWarm', planeGeometry(0.9, 0.55), frame, 0, 1.54, 0.12);
  const plushColors = tint.plush;
  const pile = [
    [-0.33, 0.78, -0.12, 1.0, 0], [-0.1, 0.79, -0.19, 1.05, 1], [0.16, 0.78, -0.08, 0.95, 2],
    [0.33, 0.77, 0.13, 0.9, 0], [-0.2, 0.77, 0.13, 0.95, 1], [0.06, 0.77, 0.19, 0.88, 2],
    [-0.37, 0.91, -0.3, 0.84, 2], [0.0, 0.92, -0.3, 0.82, 0], [0.32, 0.9, -0.27, 0.9, 1],
    [-0.28, 1.02, -0.16, 0.8, 1], [0.2, 1.03, 0.02, 0.78, 2], [-0.02, 1.08, 0.14, 0.76, 0],
    [0.37, 1.02, 0.16, 0.72, 1], [-0.4, 1.06, 0.18, 0.7, 2], [0.12, 1.12, -0.22, 0.7, 1],
    [-0.14, 1.14, -0.02, 0.68, 2], [0.29, 1.15, 0.0, 0.66, 0],
  ];
  pile.forEach(([x, y, z, s, c], i) => {
    addPlushToy(builder, frame, x, y, z, s, plushColors[c], i * 0.8);
  });

  // 爪架与三爪。
  addLocal(builder, 'darkMetal', boxGeometry(w - 0.16, 0.045, 0.045), frame, 0, 1.77, 0.02);
  addLocal(builder, 'blackMetal', boxGeometry(0.16, 0.12, 0.14), frame, 0.03, 1.68, 0.02);
  addLocal(builder, 'cable', cylinderGeometry(0.012, 0.012, 0.34, 6), frame, 0.03, 1.5, 0.02);
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const top = [0.03 + Math.cos(angle) * 0.05, 1.33, 0.02 + Math.sin(angle) * 0.05];
    const mid = [0.03 + Math.cos(angle) * 0.16, 1.2, 0.02 + Math.sin(angle) * 0.16];
    const tip = [0.03 + Math.cos(angle) * 0.1, 1.06, 0.02 + Math.sin(angle) * 0.1];
    addLocalRod(builder, 'chrome', frame, top, mid, 0.012);
    addLocalRod(builder, 'chrome', frame, mid, tip, 0.01);
  }
  addLocal(builder, 'ledRed', sphereGeometry(0.018, 6, 5), frame, 0.13, 1.72, 0.06);

  // 取物口：有金属翻板，不是无底黑洞。
  addLocal(builder, 'blackMetal', boxGeometry(0.36, 0.28, 0.06), frame, -w * 0.24, 0.42, d * 0.49);
  addLocal(builder, 'cleanSteel', boxGeometry(0.32, 0.18, 0.02), frame, -w * 0.24, 0.42, d * 0.525);
  addLocal(builder, 'cabinetGlass', planeGeometry(0.3, 0.17), frame, -w * 0.24, 0.43, d * 0.53, 0, -0.15);
  addLocal(builder, 'neonPink', boxGeometry(0.36, 0.01, 0.01), frame, -w * 0.24, 0.26, d * 0.53);

  // 顶部灯箱与顶部环绕霓虹。
  addLocal(builder, 'marquee', atlasPlane(w * 0.82, 0.28, spec.tint + 1), frame, 0, 2.06, d * 0.2, 0, 0.12);
  addLocal(builder, 'glowCyan', planeGeometry(w * 1.5, 0.6), frame, 0, 2.06, d * 0.24);
  for (let i = 0; i < 4; i += 1) {
    addLocal(builder, tint.neon, boxGeometry(w - 0.14, 0.014, 0.014), frame, 0, 1.8 + i * 0.025, (i % 2 ? -1 : 1) * d * 0.44);
  }
  // 操作侧旋钮与投币口。
  addLocal(builder, 'darkMetal', boxGeometry(0.2, 0.13, 0.06), frame, w * 0.33, 0.93, d * 0.49);
  addLocal(builder, 'chrome', cylinderGeometry(0.025, 0.025, 0.04, 8), frame, w * 0.33, 0.93, d * 0.53, 0, Math.PI / 2);
  addLocal(builder, 'blackMetal', boxGeometry(0.14, 0.2, 0.03), frame, -w * 0.32, 0.3, d * 0.49);
  addLocal(builder, 'ledGreen', boxGeometry(0.018, 0.018, 0.01), frame, -w * 0.28, 0.36, d * 0.51);
  addLocal(builder, 'hazard', boxGeometry(0.3, 0.04, 0.012), frame, 0, 0.85, d * 0.5);
}

/* --- 复古点唱机 --------------------------------------------------- */

function buildJukebox(builder) {
  const frame = frameMatrix(JUKEBOX.x, 0, JUKEBOX.z, JUKEBOX.rot);
  const w = JUKEBOX.width;
  const d = JUKEBOX.depth;
  const h = JUKEBOX.height;

  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0.04);
  shape.lineTo(w / 2, 0.04);
  shape.lineTo(w / 2, 0.88);
  shape.quadraticCurveTo(w / 2, h, 0, h);
  shape.quadraticCurveTo(-w / 2, h, -w / 2, 0.88);
  shape.closePath();
  const bodyGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: d * 0.76,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  bodyGeometry.translate(0, 0, -d * 0.38);
  addLocal(builder, 'board', bodyGeometry, frame, 0, 0, 0);

  // 正面弧形面板、镀铬包边、扬声器网罩。
  addLocal(builder, 'blackMetal', boxGeometry(w - 0.1, 0.56, 0.08), frame, 0, 0.5, d * 0.38);
  addLocal(builder, 'chrome', boxGeometry(w + 0.02, 0.035, 0.04), frame, 0, 0.82, d * 0.4);
  addLocal(builder, 'chrome', boxGeometry(w + 0.02, 0.035, 0.04), frame, 0, 0.18, d * 0.4);
  for (const side of [-1, 1]) {
    const cx = side * w * 0.25;
    addLocal(builder, 'blackMetal', cylinderGeometry(0.21, 0.21, 0.03, 20), frame, cx, 0.48, d * 0.41, 0, Math.PI / 2);
    addLocal(builder, 'chrome', torusGeometry(0.225, 0.02, 6, 24), frame, cx, 0.48, d * 0.43);
    for (let i = 0; i < 5; i += 1) {
      addLocal(builder, 'darkMetal', boxGeometry(0.34, 0.012, 0.012), frame, cx, 0.48 + (i - 2) * 0.045, d * 0.44);
    }
    addLocal(builder, 'ledWarm', sphereGeometry(0.03, 7, 5), frame, cx, 0.28, d * 0.44);
  }

  // 上部展示窗：独立的黑底玻璃柜，里面是一张真正可辨认的黑胶唱片和唱臂。
  // 所有层次沿 Z 分开，避免唱片、背板、灯带与玻璃互相穿插。
  const windowY = 1.18;
  const displayBackZ = d * 0.5 - 0.005;
  const recordZ = displayBackZ + 0.031;
  const glassZ = displayBackZ + 0.085;
  addLocal(builder, 'blackMetal', roundedBoxGeometry(w * 0.82, 0.66, 0.03, 0.02, 2), frame, 0, windowY, displayBackZ);
  addLocal(builder, 'glowWarm', planeGeometry(w * 0.66, 0.48), frame, 0, windowY, displayBackZ + 0.006);
  // 黑胶盘体 + 唱片纹 + 中心标签 + 轴孔与镀铬主轴。
  addLocal(builder, 'vinyl', new THREE.CircleGeometry(0.192, 48), frame, -0.06, windowY, recordZ);
  addLocal(builder, 'chrome', torusGeometry(0.192, 0.007, 5, 44), frame, -0.06, windowY, recordZ + 0.004);
  addLocal(builder, 'cabinetB', new THREE.CircleGeometry(0.064, 28), frame, -0.06, windowY, recordZ + 0.006);
  addLocal(builder, 'blackMetal', new THREE.CircleGeometry(0.012, 14), frame, -0.06, windowY, recordZ + 0.008);
  addLocal(builder, 'chrome', cylinderGeometry(0.006, 0.006, 0.026, 8), frame, -0.06, windowY, recordZ + 0.014, 0, Math.PI / 2);
  // 唱臂：短臂、转轴与唱头，明确是唱片机而不是抽象圆盘。
  addLocalRod(builder, 'chrome', frame, [0.24, 1.35, recordZ + 0.008], [-0.01, 1.17, recordZ + 0.018], 0.011);
  addLocal(builder, 'chrome', cylinderGeometry(0.026, 0.026, 0.022, 10), frame, 0.245, 1.35, recordZ + 0.006, 0, Math.PI / 2);
  addLocal(builder, 'blackMetal', boxGeometry(0.06, 0.024, 0.02), frame, -0.025, 1.163, recordZ + 0.02, 0, 0, -0.32);
  // 展示窗的镀铬边、底部暖色灯带和可读的玻璃。
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.86, 0.024, 0.04), frame, 0, windowY + 0.34, glassZ + 0.002);
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.86, 0.024, 0.04), frame, 0, windowY - 0.34, glassZ + 0.002);
  addLocal(builder, 'cleanSteel', boxGeometry(0.024, 0.68, 0.04), frame, -w * 0.43, windowY, glassZ + 0.002);
  addLocal(builder, 'cleanSteel', boxGeometry(0.024, 0.68, 0.04), frame, w * 0.43, windowY, glassZ + 0.002);
  addLocal(builder, 'neonWarm', boxGeometry(w * 0.78, 0.014, 0.014), frame, 0, 0.84, glassZ + 0.003);
  addLocal(builder, 'neonPink', boxGeometry(w * 0.72, 0.012, 0.014), frame, 0, 1.52, glassZ + 0.003);
  addLocal(builder, 'screenGlass', planeGeometry(w * 0.78, 0.6), frame, 0, windowY, glassZ);

  addLocal(builder, 'chrome', boxGeometry(w * 0.92, 0.05, 0.06), frame, 0, 0.1, d * 0.33);
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.66, 0.14, 0.24), frame, 0, 0.12, d * 0.3);

  // 选歌按键、投币口、侧面装饰。
  for (let i = 0; i < 8; i += 1) {
    addLocal(builder, 'ledWarm', boxGeometry(0.035, 0.025, 0.012), frame, -0.34 + i * 0.095, 0.33, d * 0.43);
  }
  addLocal(builder, 'chrome', boxGeometry(0.16, 0.2, 0.03), frame, w * 0.32, 0.46, d * 0.4);
  addLocal(builder, 'ledGreen', boxGeometry(0.018, 0.018, 0.01), frame, w * 0.32, 0.53, d * 0.42);
  addLocal(builder, 'blackMetal', boxGeometry(0.18, 0.06, 0.03), frame, -w * 0.32, 0.28, d * 0.42);
  addLocal(builder, 'chrome', boxGeometry(0.06, 0.016, 0.018), frame, -w * 0.32, 0.29, d * 0.44);
  addLocal(builder, 'neonWarm', boxGeometry(0.014, 0.72, 0.014), frame, -w * 0.5 - 0.005, 0.6, 0.04);
  addLocal(builder, 'neonWarm', boxGeometry(0.014, 0.72, 0.014), frame, w * 0.5 + 0.005, 0.6, 0.04);
}

/* --- 沙发 / 茶几 / 售票台 ----------------------------------------- */

function buildSofa(builder, spec) {
  const frame = frameMatrix(spec.x, 0, spec.z, spec.rot);
  const w = spec.width;
  const d = spec.depth;
  const leather = spec.leather === 'amber' ? 'leatherAmber' : 'leatherOxblood';

  addLocal(builder, 'blackMetal', boxGeometry(w * 0.9, 0.1, d * 0.82), frame, 0, 0.25, 0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addLocal(builder, 'chrome', cylinderGeometry(0.022, 0.022, 0.2, 8), frame, sx * w * 0.4, 0.12, sz * d * 0.32);
  }
  addLocal(builder, leather, roundedBoxGeometry(w * 0.92, 0.16, d * 0.7, 0.07, 3), frame, 0, 0.37, 0.02);
  addLocal(builder, leather, roundedBoxGeometry(w * 0.14, 0.38, d * 0.82, 0.06, 3), frame, -w * 0.43, 0.48, 0);
  addLocal(builder, leather, roundedBoxGeometry(w * 0.14, 0.38, d * 0.82, 0.06, 3), frame, w * 0.43, 0.48, 0);
  addLocal(builder, leather, roundedBoxGeometry(w * 0.92, 0.55, 0.13, 0.06, 3), frame, 0, 0.63, -d * 0.32, 0, -0.12);
  addLocal(builder, 'darkMetal', boxGeometry(w * 0.82, 0.035, 0.035), frame, 0, 0.82, -d * 0.38);
  // 新沙发的座垫分缝与干净滚边；没有裂纹、烟洞和贴纸。
  for (let i = 0; i < 3; i += 1) {
    const px = -w * 0.31 + i * w * 0.31;
    addLocal(builder, leather, roundedBoxGeometry(w * 0.28, 0.09, d * 0.64, 0.045, 2), frame, px, 0.43, 0.03);
    addLocal(builder, 'blackMetal', boxGeometry(0.018, 0.018, d * 0.57), frame, px - w * 0.145, 0.41, 0.05);
  }
  // 两只干净的同色靠枕，让休息区像刚布置好的展示间。
  for (const side of [-1, 1]) {
    addLocal(builder, leather, roundedBoxGeometry(0.34, 0.3, 0.11, 0.06, 2), frame, side * w * 0.26, 0.61, -d * 0.18, 0, -0.26, side * 0.08);
  }
}

function circleGeometry(radius, segments) {
  return new THREE.CircleGeometry(radius, segments);
}

function buildCoffeeTable(builder) {
  const frame = frameMatrix(TABLE.x, 0, TABLE.z, 0);
  const w = TABLE.width;
  const d = TABLE.depth;
  const topY = TABLE.height;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    addLocal(builder, 'tableMetal', cylinderGeometry(0.025, 0.03, topY - 0.045, 10), frame, sx * (w / 2 - 0.07), (topY - 0.045) / 2, sz * (d / 2 - 0.07));
  }
  addLocal(builder, 'tableMetal', boxGeometry(w - 0.04, 0.035, d - 0.04), frame, 0, topY, 0);
  addLocal(builder, 'blackMetal', boxGeometry(w - 0.14, 0.02, d - 0.14), frame, 0, topY - 0.03, 0);
  for (let i = 0; i < 10; i += 1) {
    addLocal(builder, 'tableMetal', boxGeometry(w - 0.12, 0.012, 0.018), frame, 0, topY + 0.022, -d * 0.36 + i * (d * 0.72 / 9));
  }
  addLocal(builder, 'chrome', boxGeometry(w - 0.1, 0.02, 0.035), frame, 0, 0.2, -d / 2 + 0.06);
  addLocal(builder, 'chrome', boxGeometry(w - 0.1, 0.02, 0.035), frame, 0, 0.2, d / 2 - 0.06);

  // 易拉罐与一只空瓶；不放烟灰缸、烟头或任何吸烟相关道具。
  TRASH.forEach((item, index) => {
    if (index === 3) {
      addLocal(builder, 'bottleGlass', cylinderGeometry(0.036, 0.04, 0.21, 10), frame, item.x - TABLE.x, topY + 0.11, item.z - TABLE.z, item.ry);
      addLocal(builder, 'bottleGlass', cylinderGeometry(0.015, 0.02, 0.12, 8), frame, item.x - TABLE.x, topY + 0.25, item.z - TABLE.z, item.ry);
      addLocal(builder, 'ledGreen', cylinderGeometry(0.012, 0.012, 0.04, 6), frame, item.x - TABLE.x, topY + 0.32, item.z - TABLE.z);
      return;
    }
    const key = index === 0 ? 'canTeal' : index === 1 ? 'canRed' : 'canSilver';
    addLocal(builder, key, cylinderGeometry(0.031, 0.034, 0.12, 10), frame, item.x - TABLE.x, topY + 0.06, item.z - TABLE.z, item.ry, index === 2 ? Math.PI / 2 : 0.08, 0);
    addLocal(builder, 'chrome', torusGeometry(0.031, 0.006, 4, 12), frame, item.x - TABLE.x, topY + 0.12, item.z - TABLE.z, item.ry);
    addLocal(builder, 'blackMetal', circleGeometry(0.021, 8), frame, item.x - TABLE.x, topY + 0.121, item.z - TABLE.z, item.ry, Math.PI / 2, 0);
  });
  // 一小叠干净杯垫，替代原先的烟灰缸位置。
  for (let i = 0; i < 3; i += 1) {
    addLocal(builder, 'cleanSteel', cylinderGeometry(0.058, 0.058, 0.009, 18), frame, 0.23, topY + 0.018 + i * 0.01, -0.1);
  }
}

function buildTokenChanger(builder) {
  const frame = frameMatrix(CHANGER.x, 0, CHANGER.z, CHANGER.rot);
  const w = CHANGER.width;
  const d = CHANGER.depth;
  const h = CHANGER.height;
  addLocal(builder, 'blackMetal', boxGeometry(w, h, d), frame, 0, h / 2, 0);
  addLocal(builder, 'cabinetC', boxGeometry(w - 0.06, h - 0.14, 0.035), frame, 0, h / 2, d / 2 + 0.005);
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.74, 0.4, 0.05), frame, 0, 1.1, d / 2 + 0.03);
  addLocal(builder, 'arcadeScreen', atlasPlane(0.36, 0.25, 2), frame, 0, 1.11, d / 2 + 0.062);
  addLocal(builder, 'screenGlass', planeGeometry(0.36, 0.25), frame, 0, 1.11, d / 2 + 0.07);
  addLocal(builder, 'glowBlue', planeGeometry(0.7, 0.55), frame, 0, 1.11, d / 2 + 0.06);
  addLocal(builder, 'chrome', boxGeometry(w * 0.65, 0.045, 0.035), frame, 0, 0.9, d / 2 + 0.04);
  addLocal(builder, 'neonPink', boxGeometry(w * 0.85, 0.014, 0.014), frame, 0, 1.56, d / 2 + 0.035);
  addLocal(builder, 'neonCyan', boxGeometry(w * 0.85, 0.014, 0.014), frame, 0, 0.62, d / 2 + 0.035);
  addLocal(builder, 'blackMetal', boxGeometry(w * 0.56, 0.3, 0.08), frame, 0, 0.46, d / 2 + 0.03);
  addLocal(builder, 'darkMetal', boxGeometry(w * 0.42, 0.18, 0.02), frame, 0, 0.45, d / 2 + 0.075);
  addLocal(builder, 'ledGreen', boxGeometry(0.02, 0.02, 0.01), frame, w * 0.25, 0.76, d / 2 + 0.06);
  addLocal(builder, 'neonWarm', sphereGeometry(0.028, 8, 6), frame, -w * 0.25, 1.34, d / 2 + 0.05);
  addLocal(builder, 'marquee', atlasPlane(w * 0.82, 0.2, 1), frame, 0, 1.64, d / 2 + 0.04);
  addLocal(builder, 'glowPink', planeGeometry(1.0, 0.5), frame, 0, 1.66, d / 2 + 0.05);
  // 底座和落地脚。
  addLocal(builder, 'rubber', boxGeometry(w, 0.08, d * 0.9), frame, 0, 0.04, 0);
  addLocal(builder, 'cleanSteel', boxGeometry(w * 0.75, 0.06, 0.02), frame, 0, 0.18, d / 2 + 0.025);
}

function buildCashier(builder) {
  const frame = frameMatrix(CASHIER.x, 0, CASHIER.z, CASHIER.rot);
  const w = CASHIER.width;
  const d = CASHIER.depth;
  const h = CASHIER.height;

  addLocal(builder, 'blackMetal', boxGeometry(w, h - 0.08, d), frame, 0, (h - 0.08) / 2, 0);
  addLocal(builder, 'cleanSteel', boxGeometry(w + 0.15, 0.06, d + 0.18), frame, 0, h, 0.05);
  addLocal(builder, 'cabinetB', boxGeometry(w - 0.1, h - 0.18, 0.04), frame, 0, (h - 0.08) / 2, d / 2 - 0.005);
  addLocal(builder, 'neonViolet', boxGeometry(w - 0.26, 0.018, 0.012), frame, 0, 0.35, d / 2 + 0.016);
  addLocal(builder, 'blackMetal', boxGeometry(0.5, 0.24, 0.03), frame, -0.5, 0.72, d / 2 + 0.025);
  for (let i = 0; i < 4; i += 1) {
    addLocal(builder, 'ledGreen', boxGeometry(0.12, 0.012, 0.006), frame, -0.64 + i * 0.09, 0.78, d / 2 + 0.045);
  }
  addLocal(builder, 'chrome', boxGeometry(0.22, 0.14, 0.02), frame, 0.55, 0.7, d / 2 + 0.03);
  addLocal(builder, 'cleanSteel', boxGeometry(0.5, 0.035, 0.012), frame, 0, 0.14, d / 2 + 0.015);

  // 收银机、键盘、交易终端与 CRT。
  addLocal(builder, 'darkMetal', boxGeometry(0.62, 0.22, 0.42), frame, -0.35, h + 0.14, 0.05);
  addLocal(builder, 'blackMetal', boxGeometry(0.48, 0.035, 0.3), frame, -0.35, h + 0.045, 0.16);
  for (let i = 0; i < 12; i += 1) {
    addLocal(builder, 'ledWhite', boxGeometry(0.045, 0.012, 0.028), frame, -0.56 + (i % 4) * 0.09, h + 0.07, 0.09 + Math.floor(i / 4) * 0.065);
  }
  addLocal(builder, 'ledGreen', boxGeometry(0.05, 0.02, 0.012), frame, -0.17, h + 0.12, 0.26);
  // 收银显示器：屏幕平面沿显示器法线精确落在厚壳前表面，避免错位/浮空。
  const monitorX = 0.48;
  const monitorZ = -0.02;
  const monitorY = h + 0.25;
  const monitorYaw = 0.28;
  const monitorDepth = 0.24;
  const screenOffset = monitorDepth / 2 + 0.004;
  const screenX = monitorX + Math.sin(monitorYaw) * screenOffset;
  const screenZ = monitorZ + Math.cos(monitorYaw) * screenOffset;
  addLocal(builder, 'cleanSteel', boxGeometry(0.26, 0.03, 0.22), frame, monitorX, h + 0.03, monitorZ);
  addLocal(builder, 'blackMetal', boxGeometry(0.09, 0.2, 0.09), frame, monitorX, h + 0.12, monitorZ);
  addLocal(builder, 'crtShell', roundedBoxGeometry(0.42, 0.34, monitorDepth, 0.025, 2), frame, monitorX, monitorY, monitorZ, monitorYaw);
  addLocal(builder, 'blackMetal', boxGeometry(0.36, 0.28, 0.022), frame, screenX, monitorY, screenZ, monitorYaw);
  addLocal(builder, 'crtScreen', planeGeometry(0.31, 0.23), frame, screenX + Math.sin(monitorYaw) * 0.012, monitorY, screenZ + Math.cos(monitorYaw) * 0.012, monitorYaw);
  addLocal(builder, 'screenGlowBlue', planeGeometry(0.62, 0.62), frame, screenX + Math.sin(monitorYaw) * 0.016, monitorY, screenZ + Math.cos(monitorYaw) * 0.016, monitorYaw);
  addLocal(builder, 'darkMetal', boxGeometry(0.18, 0.06, 0.24), frame, 0.07, h + 0.06, 0.08, -0.3);
  addLocal(builder, 'ledCyan', boxGeometry(0.03, 0.012, 0.01), frame, 0.07, h + 0.095, 0.18);
  addLocal(builder, 'blackMetal', boxGeometry(0.2, 0.017, 0.15), frame, 0.65, h + 0.02, 0.25);
  addLocal(builder, 'ledRed', sphereGeometry(0.018, 7, 5), frame, -0.85, h + 0.04, 0.2);

  // 台后奖池 / 代币盒与线缆。
  addLocal(builder, 'darkMetal', boxGeometry(w * 0.6, 0.22, 0.32), frame, 0, 0.28, -d * 0.2);
  for (let i = 0; i < 7; i += 1) {
    addLocal(builder, 'chrome', cylinderGeometry(0.025, 0.025, 0.012, 10), frame, -0.5 + i * 0.16, 0.42, -d * 0.2, 0, Math.PI / 2);
  }
  addLocal(builder, 'cable', cylinderGeometry(0.012, 0.012, 0.8, 5), frame, -0.7, 0.4, -d * 0.38, 0, 0.2, 0.3);

  // 收银台上方的小型霓虹灯牌：抽象代币 / 兑换图形，无字。
  // 收银台整体旋转 180° 面向大厅，灯牌挂在离地更高的位置，避免挡住监控墙。
  addLocal(builder, 'blackMetal', boxGeometry(1.1, 0.36, 0.06), frame, 0, 3.14, 0.16);
  addLocal(builder, 'cleanSteel', boxGeometry(0.98, 0.28, 0.018), frame, 0, 3.14, 0.195);
  addLocal(builder, 'neonPink', torusGeometry(0.14, 0.016, 6, 22), frame, -0.28, 3.15, 0.22);
  addLocal(builder, 'neonCyan', torusGeometry(0.19, 0.013, 6, 24), frame, 0.22, 3.15, 0.22);
  for (let i = 0; i < 3; i += 1) {
    addLocal(builder, 'neonViolet', boxGeometry(0.04, 0.18, 0.018), frame, 0.42 + i * 0.07, 3.15, 0.22);
  }
  addLocal(builder, 'glowPink', planeGeometry(1.5, 0.8), frame, 0, 3.14, 0.24);
  addLocal(builder, 'glowCyan', planeGeometry(0.9, 0.7), frame, 0.18, 3.14, 0.23);
  // 墙面固定杆。
  addLocal(builder, 'darkMetal', cylinderGeometry(0.018, 0.018, 0.3, 6), frame, -0.4, 3.36, 0.36, 0, 0.3, 0);
  addLocal(builder, 'darkMetal', cylinderGeometry(0.018, 0.018, 0.3, 6), frame, 0.4, 3.36, 0.36, 0, 0.3, 0);
}

function buildPrizeShelf(builder) {
  const frame = frameMatrix(9.16, 0, 2.42, -Math.PI / 2);
  addLocal(builder, 'blackMetal', boxGeometry(1.12, 2.1, 0.36), frame, 0, 1.08, -0.04);
  addLocal(builder, 'cabinetGlass', planeGeometry(1.02, 1.72), frame, 0, 1.18, 0.15);
  addLocal(builder, 'cabinetB', boxGeometry(1.02, 0.08, 0.32), frame, 0, 1.98, 0.02);
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 0.55 + shelf * 0.5;
    addLocal(builder, 'cleanSteel', boxGeometry(1.0, 0.035, 0.3), frame, 0, y, 0.02);
    for (let i = 0; i < 4; i += 1) {
      addPlushToy(builder, frame, -0.36 + i * 0.25, y + 0.17, 0.04, 0.72, ['plushPink', 'plushBlue', 'plushCream', 'plushViolet'][(shelf + i) % 4], i * 0.5);
    }
  }
  addLocal(builder, 'neonPink', boxGeometry(1.04, 0.014, 0.014), frame, 0, 2.06, 0.16);
  addLocal(builder, 'glowPink', planeGeometry(1.8, 1.5), frame, 0, 1.2, 0.18);
}

function buildFloorProps(builder) {
  // 收银台边的垃圾桶与散落代币。
  const binFrame = frameMatrix(8.62, 0, 3.36, 0.2);
  addLocal(builder, 'darkMetal', cylinderGeometry(0.23, 0.2, 0.7, 14), binFrame, 0, 0.35, 0);
  addLocal(builder, 'blackMetal', torusGeometry(0.23, 0.018, 5, 18), binFrame, 0, 0.71, 0);
  addLocal(builder, 'cleanSteel', cylinderGeometry(0.22, 0.21, 0.02, 14), binFrame, 0, 0.7, 0);
  addLocal(builder, 'ledRed', boxGeometry(0.04, 0.02, 0.01), binFrame, 0.18, 0.55, 0.15);
  for (let i = 0; i < 8; i += 1) {
    const x = -7.4 + (i * 1.71) % 15;
    const z = -2.7 + (i * 2.73) % 7.2;
    addLocal(builder, 'chrome', cylinderGeometry(0.028, 0.028, 0.006, 12), frameMatrix(x, 0.03, z, i * 0.7));
  }
  // 墙脚散落的线缆。
  for (let i = 0; i < 4; i += 1) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.2 + i * 2.3, 0.04, 4.85 - i * 0.1),
      new THREE.Vector3(-5.6 + i * 2.2, 0.035, 4.5 + i * 0.08),
      new THREE.Vector3(-4.9 + i * 2.1, 0.04, 4.2 + i * 0.16),
    ]);
    builder.add('cable', new THREE.TubeGeometry(curve, 16, 0.014, 5, false));
  }
}

export function buildMachines(builder) {
  buildCabinets(builder);
  buildDanceMachine(builder);
  RACERS.forEach((spec, index) => buildRacer(builder, spec, index));
  CLAWS.forEach((spec, index) => buildClawMachine(builder, spec, index));
  buildJukebox(builder);
  SOFAS.forEach((spec) => buildSofa(builder, spec));
  buildCoffeeTable(builder);
  buildTokenChanger(builder);
  buildCashier(builder);
  buildPrizeShelf(builder);
  buildFloorProps(builder);
}

export function machineColliders() {
  const colliders = [];
  CABINETS.forEach((spec) => {
    // 街机凳只向前伸出，碰撞盒也随之前移，不占用机柜背后的走道。
    const seatForward = 0.16;
    colliders.push({
      x: spec.x + Math.sin(spec.rot) * seatForward,
      z: spec.z + Math.cos(spec.rot) * seatForward,
      hx: spec.width / 2 + 0.025,
      hz: spec.depth / 2 + 0.16,
      rot: spec.rot,
    });
  });
  // 跳舞机前侧留出入口：只挡两侧扶手和后方控制台，玩家可以从正面走上踏板。
  colliders.push(
    { x: DANCE.x - 0.92, z: DANCE.z + 0.1, hx: 0.06, hz: 0.84, rot: 0 },
    { x: DANCE.x + 0.92, z: DANCE.z + 0.1, hx: 0.06, hz: 0.84, rot: 0 },
    { x: DANCE.x, z: DANCE.z - 0.9, hx: 0.8, hz: 0.3, rot: 0 },
  );
  RACERS.forEach((spec) => colliders.push({
    x: spec.x, z: spec.z, hx: spec.width / 2 + 0.03, hz: spec.depth / 2 + 0.04, rot: spec.rot,
  }));
  CLAWS.forEach((spec) => colliders.push({
    x: spec.x, z: spec.z, hx: CLAW.width / 2 + 0.02, hz: CLAW.depth / 2 + 0.03, rot: spec.rot,
  }));
  colliders.push({ x: JUKEBOX.x, z: JUKEBOX.z, hx: JUKEBOX.width / 2 + 0.02, hz: JUKEBOX.depth / 2 + 0.02, rot: JUKEBOX.rot });
  SOFAS.forEach((spec) => colliders.push({
    x: spec.x, z: spec.z, hx: spec.width / 2 + 0.02, hz: spec.depth / 2 + 0.02, rot: spec.rot,
  }));
  colliders.push({ x: TABLE.x, z: TABLE.z, hx: TABLE.width / 2 + 0.01, hz: TABLE.depth / 2 + 0.02, rot: 0 });
  colliders.push({ x: CHANGER.x, z: CHANGER.z, hx: CHANGER.width / 2 + 0.02, hz: CHANGER.depth / 2 + 0.02, rot: CHANGER.rot });
  colliders.push({ x: CASHIER.x, z: CASHIER.z, hx: CASHIER.width / 2 + 0.02, hz: CASHIER.depth / 2 + 0.05, rot: CASHIER.rot });
  colliders.push({ x: 9.16, z: 2.42, hx: 0.36, hz: 0.56, rot: 0 });
  colliders.push({ x: 8.62, z: 3.36, hx: 0.24, hz: 0.24, rot: 0.2 });
  return colliders;
}
