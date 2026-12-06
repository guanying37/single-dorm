import * as THREE from 'three';
import {
  WALL_ART, CRTS, CAMERAS, SECURITY_RACK, RACK_CRTS, MESH_WALL, COLORS,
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
 * 墙面叙事层：霓虹像素图案、轨道 / 爆裂几何、封窗与破损金属网、
 * CRT 墙屏、四路天花板监控、东南角监控墙。
 *
 * 所有 CRT 屏幕合并进一个 ShaderMaterial，各自的花屏相位由世界坐标
 * 生成；四个摄像头红灯共用一颗脉冲材质。
 * ------------------------------------------------------------------ */

const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);

function frameMatrix(x, y, z, yaw = 0, pitch = 0) {
  _euler.set(pitch, yaw, 0, 'YXZ');
  _quat.setFromEuler(_euler);
  _pos.set(x, y, z);
  return new THREE.Matrix4().compose(_pos, _quat, _scale);
}

function addLocal(builder, key, geometry, frame, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const local = trs(x, y, z, ry, 1, 1, 1, rx, rz);
  builder.add(key, geometry, frame.clone().multiply(local));
}

function addLocalRod(builder, key, frame, from, to, radius = 0.02) {
  builder.add(key, rodGeometry(from, to, radius, 8), frame.clone());
}

function addNeonRod(builder, material, from, to, radius = 0.018) {
  builder.add(material, rodGeometry(from, to, radius, 6));
}

function addNeonJoint(builder, material, point, radius = 0.026) {
  builder.add(material, sphereGeometry(radius, 8, 6), trs(point[0], point[1], point[2]));
}

function addNeonPixel(builder, material, x, y, z, size, depth = 0.035) {
  const r = 0.017;
  const half = size / 2;
  addNeonRod(builder, material, [x - half, y + half, z], [x + half, y + half, z], r);
  addNeonRod(builder, material, [x - half, y - half, z], [x + half, y - half, z], r);
  addNeonRod(builder, material, [x - half, y - half, z], [x - half, y + half, z], r);
  addNeonRod(builder, material, [x + half, y - half, z], [x + half, y + half, z], r);
  addNeonJoint(builder, material, [x - half, y + half, z], r * 1.2);
  addNeonJoint(builder, material, [x + half, y + half, z], r * 1.2);
  // 侧向散热的小支撑。
  builder.add('darkMetal', boxGeometry(0.018, 0.018, depth), trs(x, y, z - depth / 2));
}

function addPixelCreature(builder) {
  const art = WALL_ART.pixelCreature;
  const pattern = [
    '....#...#....',
    '...#.#.#.#...',
    '..#..###..#..',
    '.##.#####.##.',
    '##..#####..##',
    '#.#.#####.#.#',
    '....#.#.#....',
    '...#.....#...',
  ];
  const width = art.cols * art.cell;
  const height = art.rows * art.cell;
  const z = art.z + 0.03;
  const startX = art.x - width / 2 + art.cell / 2;
  const startY = art.y + height / 2 - art.cell / 2;
  for (let row = 0; row < art.rows; row += 1) {
    for (let col = 0; col < art.cols; col += 1) {
      if (pattern[row][col] !== '#') continue;
      const px = startX + col * art.cell;
      const py = startY - row * art.cell;
      const palette = art.palette[(col + row) % art.palette.length];
      const key = palette === 'cyan' ? 'neonCyan' : 'neonPink';
      addNeonPixel(builder, key, px, py, z, art.cell * 0.72);
    }
  }
  // 背后极淡的加色光晕，给像素虫一个“亮起来”的底。
  builder.add('glowPink', planeGeometry(width + 1.0, height + 0.8), trs(art.x, art.y - 0.03, art.z + 0.005, 0));
  // 连接线：从图案下缘下垂到北墙机柜上，像是后期私接的。
  addNeonRod(builder, 'neonPink', [art.x - 1.05, art.y - height / 2 - 0.02, z], [art.x - 1.05, art.y - height / 2 - 0.55, z], 0.012);
  addNeonRod(builder, 'neonCyan', [art.x + 1.1, art.y - height / 2 - 0.02, z], [art.x + 1.1, art.y - height / 2 - 0.35, z], 0.01);
}

function addOrbitArt(builder) {
  const art = WALL_ART.orbit;
  const z = art.z - 0.03;
  const yaw = Math.PI;
  const frame = frameMatrix(art.x, art.y, z, yaw);
  const colors = ['neonPink', 'neonViolet', 'neonPink'];
  [0.42, 0.66, 0.9].forEach((radius, i) => {
    addLocal(builder, colors[i], torusGeometry(radius, 0.016, 6, 56), frame, 0, 0, 0);
    for (let j = 0; j < 8; j += 1) {
      const a = (j / 8) * Math.PI * 2 + i * 0.22;
      addLocal(builder, 'neonCyan', sphereGeometry(0.03, 6, 4), frame, Math.cos(a) * radius, Math.sin(a) * radius, 0);
    }
  });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r1 = 0.95;
    const r2 = 1.24;
    addNeonRod(
      builder,
      i % 2 ? 'neonBlue' : 'neonViolet',
      [art.x + Math.cos(a) * r1, art.y + Math.sin(a) * r1, z],
      [art.x + Math.cos(a) * r2, art.y + Math.sin(a) * r2, z],
      0.012,
    );
  }
  addLocal(builder, 'neonWhite', sphereGeometry(0.075, 10, 8), frame, 0, 0, 0.02);
  builder.add('glowViolet', planeGeometry(2.7, 2.7), trs(art.x, art.y, z + 0.02, Math.PI));
}

function addBurstArt(builder) {
  const art = WALL_ART.burst;
  const x = art.x - 0.04;
  const frame = frameMatrix(x, art.y, art.z, -Math.PI / 2);
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const r1 = 0.24;
    const r2 = 0.78 + (i % 3) * 0.12;
    addLocal(
      builder,
      i % 2 ? 'neonCyan' : 'neonBlue',
      rodGeometry([Math.cos(a) * r1, Math.sin(a) * r1, 0], [Math.cos(a) * r2, Math.sin(a) * r2, 0], 0.015, 5),
      frame,
    );
  }
  addLocal(builder, 'neonPink', torusGeometry(0.32, 0.018, 6, 32), frame);
  addLocal(builder, 'neonViolet', torusGeometry(0.52, 0.014, 6, 36), frame);
  addLocal(builder, 'neonWhite', sphereGeometry(0.09, 8, 6), frame, 0, 0, 0.02);
  builder.add('glowBlue', planeGeometry(2.4, 2.4), trs(x - 0.01, art.y, art.z, -Math.PI / 2));
}

function addMainGateSign(builder) {
  const sign = WALL_ART.mainGate;
  const z = sign.z - 0.055;
  const x = sign.x;
  const y = sign.y;
  // 背后的枪灰色招牌底板。
  builder.addBox('blackMetal', sign.width + 0.28, 0.62, 0.08, x, y, z + 0.05);
  builder.addBox('rust', sign.width + 0.06, 0.48, 0.04, x, y, z + 0.01);
  // 抽象的三段拱门 / 街机币形状，无文字。
  const archY = y - 0.08;
  addNeonRod(builder, 'neonPink', [x - 1.1, archY - 0.15, z], [x - 1.1, archY + 0.13, z], 0.022);
  addNeonRod(builder, 'neonPink', [x - 1.1, archY + 0.13, z], [x - 0.95, archY + 0.23, z], 0.022);
  addNeonRod(builder, 'neonPink', [x - 0.95, archY + 0.23, z], [x - 0.02, archY + 0.23, z], 0.022);
  addNeonRod(builder, 'neonBlue', [x - 0.02, archY + 0.23, z], [x + 0.13, archY + 0.13, z], 0.022);
  addNeonRod(builder, 'neonBlue', [x + 0.13, archY + 0.13, z], [x + 0.13, archY - 0.15, z], 0.022);
  addNeonRod(builder, 'neonBlue', [x - 1.1, archY - 0.15, z], [x + 0.13, archY - 0.15, z], 0.022);
  // 右侧三个菱形像素块，作为无字招牌的图形重心。
  for (let i = 0; i < 3; i += 1) {
    const cx = x + 0.42 + i * 0.27;
    const cy = y - 0.03 + (i % 2 ? 0.07 : -0.04);
    const r = 0.1;
    addNeonRod(builder, i === 1 ? 'neonBlue' : 'neonPink', [cx, cy + r, z], [cx + r, cy, z], 0.017);
    addNeonRod(builder, i === 1 ? 'neonBlue' : 'neonPink', [cx + r, cy, z], [cx, cy - r, z], 0.017);
    addNeonRod(builder, i === 1 ? 'neonBlue' : 'neonPink', [cx, cy - r, z], [cx - r, cy, z], 0.017);
    addNeonRod(builder, i === 1 ? 'neonBlue' : 'neonPink', [cx - r, cy, z], [cx, cy + r, z], 0.017);
  }
  builder.add('glowPink', planeGeometry(sign.width + 0.9, 1.2), trs(x, y, z + 0.005, Math.PI));
  builder.add('glowBlue', planeGeometry(1.4, 0.9), trs(x + 0.65, y, z + 0.01, Math.PI));
}

function addConduits(builder) {
  // 墙上横纵明管、接线盒、断掉的卡箍。
  builder.add('rust', cylinderGeometry(0.035, 0.035, 15.8, 8), trs(0, 2.95, -5.26, 0, 1, 1, 1, 0, Math.PI / 2));
  builder.add('rust', cylinderGeometry(0.028, 0.028, 15.8, 8), trs(0, 3.11, -5.24, 0, 1, 1, 1, 0, Math.PI / 2));
  builder.add('blackMetal', cylinderGeometry(0.055, 0.055, 9.6, 8), trs(-9.24, 2.92, 0, 0, 1, 1, 1, Math.PI / 2, 0));
  for (let i = 0; i < 8; i += 1) {
    builder.add('darkMetal', torusGeometry(0.055, 0.012, 5, 10), trs(-7.8 + i * 2.1, 2.96, -5.25, 0, 1, 1, 1, 0, Math.PI / 2));
  }
  for (const x of [-7.4, -2.1, 6.35]) {
    builder.addBox('darkMetal', 0.34, 0.42, 0.15, x, 2.65, -5.24);
    builder.add('hazard', planeGeometry(0.26, 0.08), trs(x, 2.76, -5.16));
    builder.add('ledCyan', boxGeometry(0.035, 0.035, 0.018), trs(x + 0.1, 2.55, -5.15));
  }
  // 从摄像头和桥架垂下来的短电缆。
  for (const cam of CAMERAS) {
    const from = [cam.x, cam.y + 0.1, cam.z];
    const to = [cam.x + (cam.id === 'cam.main' ? -1.1 : 0.9), 2.8, cam.z - 0.15];
    const mid = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 0.25, (from[2] + to[2]) / 2];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...from),
      new THREE.Vector3(...mid),
      new THREE.Vector3(...to),
    ]);
    builder.add('cable', new THREE.TubeGeometry(curve, 18, 0.012, 4, false));
  }
}

function addCrt(builder, spec) {
  const size = spec.size;
  const w = size;
  const h = size * 0.78;
  const d = size * 0.68;
  const frame = frameMatrix(spec.x, spec.y, spec.z, spec.rot, spec.tilt ?? 0);

  // 后壳、厚灰白前壳与弧面屏幕。
  addLocal(builder, 'crtShell', roundedBoxGeometry(w * 0.78, h * 0.76, d * 0.86, 0.035, 2), frame, 0, 0, -d * 0.12);
  addLocal(builder, 'crtShell', roundedBoxGeometry(w, h, d * 0.58, 0.055, 3), frame, 0, 0, 0.02);
  addLocal(builder, 'crtShellDark', boxGeometry(w * 0.9, h * 0.2, d * 0.2), frame, 0, -h * 0.42, -d * 0.04);
  addLocal(builder, 'crtShellDark', boxGeometry(w * 0.86, h * 0.12, d * 0.18), frame, 0, h * 0.44, -d * 0.02);
  addLocal(builder, 'rust', boxGeometry(w * 0.78, h * 0.07, d * 0.1), frame, 0, -h * 0.5, -d * 0.08);
  // 前缘的浅倒角。
  addLocal(builder, 'crtShell', boxGeometry(w * 0.94, 0.035, 0.04), frame, 0, h * 0.34, d * 0.31);
  addLocal(builder, 'crtShell', boxGeometry(w * 0.94, 0.035, 0.04), frame, 0, -h * 0.34, d * 0.31);
  addLocal(builder, 'crtShell', boxGeometry(0.038, h * 0.66, 0.04), frame, -w * 0.455, 0, d * 0.31);
  addLocal(builder, 'crtShell', boxGeometry(0.038, h * 0.66, 0.04), frame, w * 0.455, 0, d * 0.31);

  // 弧面屏幕：平面细分后作极浅的球面拱起。
  const screenGeo = new THREE.PlaneGeometry(w * 0.8, h * 0.6, 8, 6);
  const sp = screenGeo.attributes.position;
  for (let i = 0; i < sp.count; i += 1) {
    const nx = sp.getX(i) / (w * 0.4);
    const ny = sp.getY(i) / (h * 0.3);
    sp.setZ(i, (1 - nx * nx * 0.5 - ny * ny * 0.5) * 0.035);
  }
  sp.needsUpdate = true;
  screenGeo.computeVertexNormals();
  addLocal(builder, 'crtScreen', screenGeo, frame, 0, 0, d * 0.32);

  // 控制旋钮、散热格栅、顶部提手与吊架。
  for (let i = 0; i < 2; i += 1) {
    addLocal(builder, 'blackMetal', cylinderGeometry(0.018, 0.018, 0.02, 10), frame, w * 0.31 + i * 0.055, -h * 0.35, d * 0.33, 0, Math.PI / 2);
  }
  addLocal(builder, 'ledGreen', boxGeometry(0.018, 0.018, 0.012), frame, w * 0.25, -h * 0.35, d * 0.33);
  for (let i = 0; i < 4; i += 1) {
    addLocal(builder, 'crtShellDark', boxGeometry(w * 0.65, 0.012, 0.012), frame, 0, h * 0.26 - i * 0.026, -d * 0.42);
  }
  addLocal(builder, 'crtShellDark', boxGeometry(w * 0.28, 0.045, 0.12), frame, 0, h * 0.56, -d * 0.06);
  addLocal(builder, 'rust', boxGeometry(w * 0.15, 0.05, 0.24), frame, 0, -h * 0.53, -d * 0.18);
  addLocal(builder, 'rust', boxGeometry(0.08, 0.09, 0.34), frame, 0, h * 0.07, -d * 0.48);
  if (spec.hang) {
    // 从裸顶垂下的链吊 CRT：钢索 + 顶部旋转云台，不建落地支架。
    const topY = 3.88;
    const lowerY = spec.y + h * 0.48;
    addLocal(builder, 'blackMetal', boxGeometry(w * 0.38, 0.06, 0.08), frame, 0, h * 0.6, -d * 0.1);
    for (const side of [-1, 1]) {
      const px = spec.x + side * w * 0.28;
      const pz = spec.z - d * 0.06;
      builder.add('cable', cylinderGeometry(0.009, 0.009, topY - lowerY, 5), trs(px, (topY + lowerY) / 2, pz));
      builder.add('blackMetal', sphereGeometry(0.022, 6, 4), trs(px, topY - 0.02, pz));
      builder.add('rust', boxGeometry(0.08, 0.04, 0.08), trs(px, topY - 0.04, pz));
      builder.add('cable', cylinderGeometry(0.007, 0.007, 0.2, 4), trs(px + side * 0.02, topY - 0.18, pz));
    }
    addLocal(builder, 'cable', cylinderGeometry(0.01, 0.01, 0.25, 5), frame, -w * 0.2, h * 0.53, -d * 0.16, 0, 0, 0.34);
  } else {
    // 壁挂钢架。
    addLocal(builder, 'blackMetal', boxGeometry(w * 0.42, h * 1.35, 0.035), frame, 0, 0, -d * 0.63);
    for (let i = 0; i < 3; i += 1) {
      addLocal(builder, 'rust', boxGeometry(0.025, 0.025, d * 0.5), frame, -w * 0.22 + i * w * 0.22, -h * 0.15, -d * 0.42);
    }
  }
  // 屏幕前极淡的蓝光。
  addLocal(builder, 'screenGlowBlue', planeGeometry(w * 1.6, h * 1.6), frame, 0, 0, d * 0.37);
}

function addCrtWall(builder) {
  CRTS.forEach((crt) => addCrt(builder, crt));
}

function addSecurityRack(builder) {
  const rack = SECURITY_RACK;
  const yaw = -3 * Math.PI / 4;
  const frame = frameMatrix(rack.x, rack.y, rack.z, yaw);

  // 角钢框架与两块层板。背板退到 CRT 后面，不做成一整块挡板。
  const backW = 1.16;
  addLocal(builder, 'darkMetal', boxGeometry(backW, 1.3, 0.035), frame, 0, 0.1, -0.18);
  addLocal(builder, 'rust', boxGeometry(backW + 0.12, 0.06, 0.02), frame, 0, 0.72, -0.12);
  addLocal(builder, 'rust', boxGeometry(backW + 0.12, 0.06, 0.02), frame, 0, 0.42, -0.12);
  addLocal(builder, 'darkMetal', boxGeometry(backW + 0.04, 0.05, 0.4), frame, 0, 0.22, 0.17);
  addLocal(builder, 'darkMetal', boxGeometry(backW + 0.04, 0.05, 0.4), frame, 0, -0.42, 0.17);
  addLocal(builder, 'rust', boxGeometry(backW + 0.1, 0.05, 0.32), frame, 0, 1.02, 0.1);
  for (const side of [-1, 1]) {
    addLocal(builder, 'rust', cylinderGeometry(0.02, 0.02, 1.5, 6), frame, side * (backW / 2 - 0.03), 0.2, 0.2);
    // 斜撑接到墙角。
    addLocalRod(builder, 'darkMetal', frame,
      [side * (backW / 2 - 0.03), 0.55, -0.2],
      [side * 1.1, 0.82, -0.4], 0.018);
  }
  // 网格背板上的加强筋与检修孔。
  for (let i = 0; i < 6; i += 1) {
    addLocal(builder, 'darkMetal', boxGeometry(0.018, 0.94, 0.012), frame, -0.44 + i * 0.176, 0.25, -0.158);
  }
  for (let i = 0; i < 4; i += 1) {
    addLocal(builder, 'darkMetal', boxGeometry(backW - 0.1, 0.012, 0.012), frame, 0, -0.04 + i * 0.17, -0.158);
  }

  // 角钢架与东南墙角的实体拉杆：让监控墙明确“挂在墙角”而不是悬空。
  builder.add('darkMetal', rodGeometry([9.58, 2.66, 4.72], [9.18, 2.86, 4.54], 0.018, 6));
  builder.add('darkMetal', rodGeometry([9.22, 2.55, 5.28], [9.02, 2.7, 4.84], 0.018, 6));
  builder.add('rust', boxGeometry(0.08, 0.24, 0.05), trs(9.57, 2.66, 4.72));
  builder.add('rust', boxGeometry(0.08, 0.24, 0.05), trs(9.22, 2.55, 5.27));
  builder.add('cable', cylinderGeometry(0.012, 0.012, 0.55, 5), trs(9.53, 2.35, 4.86, 0, 1, 1, 1, 0.1, 0.55));

  // 三台小 CRT 分别坐在两层架上，正面朝西北。
  RACK_CRTS.forEach((crt) => {
    addCrt(builder, {
      id: crt.id,
      x: crt.x,
      y: crt.y,
      z: crt.z,
      rot: yaw,
      tilt: 0.015,
      size: crt.size,
    });
  });
  // 顶层小型监视器之间的线缆与底部功放、录像机。
  addLocal(builder, 'blackMetal', boxGeometry(0.58, 0.18, 0.34), frame, -0.18, -0.62, 0.12);
  addLocal(builder, 'wornSteel', boxGeometry(0.42, 0.14, 0.3), frame, 0.28, -0.64, 0.11);
  addLocal(builder, 'ledRed', boxGeometry(0.022, 0.022, 0.01), frame, -0.38, -0.6, 0.3);
  addLocal(builder, 'ledGreen', boxGeometry(0.016, 0.016, 0.01), frame, -0.3, -0.6, 0.3);
  for (let i = 0; i < 5; i += 1) {
    addLocal(builder, 'cable', cylinderGeometry(0.009, 0.009, 0.28 + (i % 3) * 0.12, 5), frame, -0.48 + i * 0.07, -0.82, 0.32, 0, 0.3, 0.5 - i * 0.2);
  }
  // 顶部红色报警灯与冷色洗光条。
  addLocal(builder, 'blackMetal', boxGeometry(0.14, 0.08, 0.12), frame, 0.44, 0.93, 0.18);
  addLocal(builder, 'ledRed', sphereGeometry(0.035, 8, 6), frame, 0.44, 0.88, 0.24);
  addLocal(builder, 'neonCyan', boxGeometry(1.0, 0.014, 0.015), frame, 0, 0.86, 0.23);
  addLocal(builder, 'glowCyan', planeGeometry(1.8, 1.5), frame, 0, 0.35, 0.3);
  addLocal(builder, 'glowPink', planeGeometry(1.5, 1.8), frame, 0, 0.3, 0.22);
}

function addWallCablesAndGrime(builder) {
  // 南墙：从监控架拖到地面再绕回西墙的旧线束。
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(9.0, 2.2, 4.6),
    new THREE.Vector3(8.4, 1.85, 4.95),
    new THREE.Vector3(7.5, 1.4, 5.2),
    new THREE.Vector3(7.0, 0.6, 5.16),
  ]);
  builder.add('cable', new THREE.TubeGeometry(path, 28, 0.015, 5, false));
  const path2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.4, 2.6, -4.9),
    new THREE.Vector3(-9.1, 1.8, -4.2),
    new THREE.Vector3(-8.9, 0.2, -3.8),
  ]);
  builder.add('cable', new THREE.TubeGeometry(path2, 24, 0.012, 5, false));
  // 墙脚与立柱上的检修贴纸：只用抽象色块，不用文字。
  builder.addBox('hazard', 0.2, 0.38, 0.018, 8.94, 1.48, -4.92);
  builder.addBox('sticker', 0.16, 0.16, 0.01, -9.46, 2.12, 3.4, Math.PI / 2);
  // 一台壁挂旧风扇在西北角。
  builder.add('blackMetal', torusGeometry(0.3, 0.03, 6, 24), trs(-9.42, 2.88, -3.4, Math.PI / 2, 1, 1, 1, 0, 0));
  for (let i = 0; i < 3; i += 1) {
    builder.add('darkMetal', boxGeometry(0.025, 0.5, 0.08), trs(-9.4, 2.88, -3.4, 0, 1, 1, 1, 0, (i / 3) * Math.PI));
  }
  builder.add('rust', cylinderGeometry(0.11, 0.11, 0.16, 12), trs(-9.48, 2.88, -3.4, 0, 1, 1, 1, 0, Math.PI / 2));
}

function addCameraParts(builder, camera) {
  const frame = frameMatrix(camera.x, camera.y, camera.z, camera.yaw, camera.pitch);
  // 吊杆和云台。摄像头朝向：本地 +Z。
  builder.add('darkMetal', cylinderGeometry(0.035, 0.035, 0.28, 8), trs(camera.x, camera.y + 0.15, camera.z));
  builder.add('blackMetal', sphereGeometry(0.075, 10, 8), trs(camera.x, camera.y + 0.01, camera.z));
  addLocal(builder, 'blackMetal', roundedBoxGeometry(0.3, 0.16, 0.42, 0.035, 2), frame);
  addLocal(builder, 'darkMetal', boxGeometry(0.2, 0.08, 0.32), frame, 0, 0.09, -0.02);
  // 遮光罩与镜头筒。
  addLocal(builder, 'blackMetal', boxGeometry(0.38, 0.045, 0.16), frame, 0, 0.09, 0.2);
  addLocal(builder, 'darkMetal', cylinderGeometry(0.075, 0.09, 0.14, 12), frame, 0, 0, 0.27, 0, Math.PI / 2);
  addLocal(builder, 'screenGlass', new THREE.CircleGeometry(0.073, 14), frame, 0, 0, 0.345);
  addLocal(builder, 'blackMetal', cylinderGeometry(0.018, 0.018, 0.06, 8), frame, 0, -0.09, 0.02);
  // 红灯朝向房间，留给 update 进行脉冲。
  addLocal(builder, 'ledRed', sphereGeometry(0.025, 8, 6), frame, 0.11, 0.1, 0.14);
  addLocal(builder, 'cable', cylinderGeometry(0.011, 0.011, 0.26, 5), frame, -0.1, 0.08, -0.24, 0, 0.45, 0.24);
}

function addCeilingCameras(builder) {
  for (const camera of CAMERAS) addCameraParts(builder, camera);
}

function addPendants(builder) {
  // 点唱机上方的暖色搪瓷吊灯。
  const x = -1.2;
  const z = 3.82;
  builder.add('darkMetal', cylinderGeometry(0.014, 0.014, 0.88, 6), trs(x, 3.46, z));
  builder.add('blackMetal', cylinderGeometry(0.18, 0.11, 0.17, 16, true), trs(x, 2.88, z));
  builder.add('rust', torusGeometry(0.11, 0.014, 5, 16), trs(x, 2.79, z, 0, 1, 1, 1, Math.PI / 2));
  builder.add('neonWarm', sphereGeometry(0.075, 12, 8), trs(x, 2.8, z));
  builder.add('glowWarm', planeGeometry(1.4, 1.4), trs(x, 2.8, z + 0.02));
  builder.addBox('blackMetal', 0.12, 0.05, 0.12, x, 3.9, z);

  // 收银台旁边的维修灯。到不了头顶高度，也不产生额外阴影。
  const cx = 7.3;
  const cz = 4.85;
  builder.add('cable', cylinderGeometry(0.012, 0.012, 0.72, 5), trs(cx, 3.52, cz));
  builder.add('darkMetal', cylinderGeometry(0.17, 0.12, 0.16, 16, true), trs(cx, 3.15, cz));
  builder.add('neonCyan', sphereGeometry(0.06, 10, 8), trs(cx, 3.06, cz));
  builder.add('glowCyan', planeGeometry(1.1, 1.1), trs(cx, 3.06, cz + 0.02));
}

function addHangingCables(builder) {
  // 从天花垂到设备背后的零散线缆，增加“临时搭起来”的旧设备感。
  const paths = [
    [[-4.1, 3.8, -4.6], [-4.0, 2.9, -3.7], [-4.8, 1.7, -3.0]],
    [[3.8, 3.82, -4.2], [4.0, 2.95, -3.5], [4.5, 2.0, -2.2]],
    [[8.85, 3.7, 2.2], [8.62, 2.85, 2.1], [8.0, 2.1, 2.5]],
    [[-8.8, 3.7, 3.6], [-8.5, 2.8, 3.0], [-8.1, 2.2, 2.6]],
  ];
  for (const path of paths) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
    builder.add('cable', new THREE.TubeGeometry(curve, 24, 0.012, 5, false));
    builder.add('cableTie', boxGeometry(0.03, 0.02, 0.03), trs(path[1][0], path[1][1], path[1][2]));
  }
}

function addSuspendedProps(builder) {
  // 悬挂在入口上方的金属帘片，故意有一片翘起。
  const x0 = 2.6;
  for (let i = 0; i < 16; i += 1) {
    const x = x0 + i * 0.16;
    const len = 0.42 + (i % 5) * 0.05;
    const tilt = i === 9 ? 0.4 : 0;
    builder.add('wornSteel', boxGeometry(0.11, len, 0.018), trs(x, 3.05 - len / 2, 4.98, 0, 1, 1, 1, 0, tilt));
  }
  builder.add('darkMetal', cylinderGeometry(0.018, 0.018, 2.5, 6), trs(3.8, 3.25, 4.98, 0, 1, 1, 1, 0, Math.PI / 2));
}

export function buildDecor(builder) {
  addPixelCreature(builder);
  addOrbitArt(builder);
  addBurstArt(builder);
  addMainGateSign(builder);
  addConduits(builder);
  addCrtWall(builder);
  addSecurityRack(builder);
  addCeilingCameras(builder);
  addPendants(builder);
  addHangingCables(builder);
  addWallCablesAndGrime(builder);
  addSuspendedProps(builder);
  return {
    crtMaterial: null,
    ledCameraMaterial: 'ledRed',
  };
}

export { addCrt };
