import * as THREE from 'three';
import {
  StaticBuilder,
  boxGeometry,
  cylinderGeometry,
  sphereGeometry,
  planeGeometry,
  trs,
} from '../../shared/utils.js';
import { LIFT, STAIR, GATES, X } from './config.js';
import { addFace, addFloor, addCeiling, H } from './build.js';

/* ------------------------------------------------------------------ *
 * 2F 核心筒：
 *   - 两扇全宽水平推拉铁门：双扇滑入两壁暗盒，打开后碰撞完全移走；
 *   - 电梯门 / 呼叫；
 *   - 电梯右手边（南侧）上下双跑楼梯：铁扶手、远端黑色渐变、阴暗；
 *   - 楼梯黑屏交互（礼堂 / 1F）由 scene / hub 承接。
 * ------------------------------------------------------------------ */

let activeBuilder = null;
function box(key, w, h, d, x, y, z, ry = 0) {
  activeBuilder.addBox(key, w, h, d, x, y, z, ry);
}

/* --- 电梯 ---------------------------------------------------------- */

function buildLift() {
  const { x0, doorZ, doorWidth, doorHeight, frameWidth, frameHeight, callX, callY, callZ } = LIFT;
  const frameX = x0 - 0.01;

  box('metalDark', 0.09, 0.06, frameWidth + 0.1, frameX, frameHeight + 0.03, doorZ);
  for (const side of [-1, 1]) {
    box('metalDark', 0.09, frameHeight + 0.06, 0.06, frameX, frameHeight / 2, doorZ + side * (frameWidth / 2 + 0.02));
  }
  box('black', 0.2, frameHeight, frameWidth, x0 + 0.08, frameHeight / 2, doorZ);
  for (const side of [-1, 1]) {
    box('metal', 0.045, doorHeight, doorWidth / 2, frameX - 0.02, doorHeight / 2, doorZ + side * doorWidth / 4);
    for (const groove of [-0.16, 0.16]) {
      box('metalDark', 0.006, doorHeight - 0.16, 0.012, frameX - 0.05, doorHeight / 2, doorZ + side * doorWidth / 4 + groove);
    }
  }
  box('black', 0.008, doorHeight, 0.012, frameX - 0.05, doorHeight / 2, doorZ);
  for (const side of [-1, 1]) {
    box('metalDark', 0.012, 0.02, doorWidth / 2 - 0.08, frameX - 0.06, 0.12, doorZ + side * doorWidth / 4);
  }

  box('metalDark', 0.045, 0.19, 0.5, frameX - 0.02, 2.58, doorZ);
  box('black', 0.014, 0.13, 0.44, frameX - 0.05, 2.58, doorZ);
  box('ledAmber', 0.004, 0.018, 0.11, frameX - 0.06, 2.58, doorZ);
  box('metalDark', 0.004, 0.018, 0.11, frameX - 0.06, 2.58, doorZ - 0.15);
  box('metalDark', 0.004, 0.018, 0.11, frameX - 0.06, 2.58, doorZ + 0.15);
  activeBuilder.add('ledRed', sphereGeometry(0.008, 6, 5), trs(callX, 2.525, doorZ + 0.21));

  box('metal', 0.04, 0.26, 0.12, callX, callY, callZ);
  box('black', 0.012, 0.2, 0.09, callX - 0.026, callY, callZ);
  activeBuilder.add('brass', cylinderGeometry(0.024, 0.024, 0.018, 12), trs(callX - 0.038, callY + 0.055, callZ, 0, 1, 1, 1, 0, Math.PI / 2));
  activeBuilder.add('metalDark', cylinderGeometry(0.022, 0.022, 0.016, 12), trs(callX - 0.038, callY - 0.035, callZ, 0, 1, 1, 1, 0, Math.PI / 2));
  activeBuilder.add('ledRed', sphereGeometry(0.008, 6, 5), trs(callX - 0.04, callY + 0.105, callZ));
}

/* --- 电梯右手边：上下双跑楼梯 -------------------------------------- */

function railSegment(x0, y0, x1, y1, z, radius = 0.023) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  activeBuilder.add(
    'metalDark',
    cylinderGeometry(radius, radius, length, 8),
    trs((x0 + x1) / 2, (y0 + y1) / 2, z, 0, 1, 1, 1, 0, Math.PI / 2 - angle),
  );
}

function buildStairFlight(builder, z0, z1, direction) {
  const { landingX, steps, rise, run, lowerY, upperY } = STAIR;
  const width = z1 - z0;
  const centerZ = (z0 + z1) / 2;
  const isUp = direction === 'up';
  const endY = isUp ? upperY : lowerY;

  for (let i = 0; i < steps; i += 1) {
    const x = landingX + i * run;
    const topY = isUp ? (i + 1) * rise : -(i + 1) * rise;
    const bottom = isUp ? 0 : lowerY;
    builder.add(
      'marbleWhite',
      boxGeometry(run, topY - bottom, width),
      trs(x + run / 2, (topY + bottom) / 2, centerZ),
    );
    builder.addBox('brass', run - 0.02, 0.01, width - 0.02, x + run / 2, topY + 0.005, centerZ);
  }

  const flightEndX = landingX + steps * run;
  if (isUp) {
    addFloor(builder, 'marbleWhite', flightEndX, STAIR.x1, z0, z1, upperY + 0.001, 1.2);
  } else {
    addFloor(builder, 'marbleWhite', flightEndX, STAIR.x1, z0, z1, lowerY + 0.001, 1.2);
  }

  const handrailZ = [z0 + 0.04, z1 - 0.04];
  for (const z of handrailZ) {
    railSegment(landingX, 0.92, flightEndX, endY + 0.92, z);
    for (let i = 0; i <= steps; i += 2) {
      const x = landingX + i * run;
      const y = (isUp ? i * rise : -i * rise) + 0.92;
      activeBuilder.add('metalDark', cylinderGeometry(0.013, 0.013, 0.92, 6), trs(x, y - 0.46, z));
    }
  }
  // 中间扶手：两跑之间。
  const centerRailZ = isUp ? z1 + 0.22 : z0 - 0.22;
  railSegment(landingX, 0.86, flightEndX, endY + 0.86, centerRailZ);
  for (let i = 0; i <= steps; i += 2) {
    const x = landingX + i * run;
    const y = (isUp ? i * rise : -i * rise) + 0.86;
    activeBuilder.add('metalDark', cylinderGeometry(0.012, 0.012, 0.86, 6), trs(x, y - 0.43, centerRailZ));
  }
}

function buildStairShaft(builder) {
  const {
    x0, x1, z0, z1, landingX, landingDepth, upZ0, upZ1, downZ0, downZ1,
    lowerY, steps, run,
  } = STAIR;

  // 加长加高的楼梯井：南北墙贴梯，东墙 / 顶 / 底全部黑色，靠暗光渐变隐藏细节。
  const shaftTop = STAIR.shaftTop;
  const shaftBottom = STAIR.shaftBottom;
  addFace(builder, 'wallpaperDamp', { axis: 'x', at: z0, from: x0, to: x1, y0: shaftBottom, y1: shaftTop, rotY: 0 });
  addFace(builder, 'wallpaperDamp', { axis: 'x', at: z1, from: x0, to: x1, y0: shaftBottom, y1: shaftTop, rotY: Math.PI });
  addFace(builder, 'black', { axis: 'z', at: x1, from: z0, to: z1, y0: shaftBottom, y1: shaftTop, rotY: -Math.PI / 2 });
  addCeiling(builder, 'black', x0, x1, z0, z1, shaftTop, 1.6);
  addFloor(builder, 'black', x0, x1, z0, z1, shaftBottom, 1.6);

  // 梯口平台只保留上行一侧；下行一侧的开井用烟色玻璃地板封住，不再是一口可走进去的黑洞。
  addFloor(builder, 'marbleWhite', x0, landingX, z0, downZ0 - 0.15, 0.002, 1.2);
  builder.addBox('marbleTrim', 0.09, 0.02, downZ0 - 0.15 - z0, landingX - 0.045, 0.011, (z0 + downZ0 - 0.15) / 2);
  const wellZ0 = downZ0 - 0.15;
  const wellZ1 = z1;
  const wellW = landingX - x0;
  const wellD = wellZ1 - wellZ0;
  const wellCx = (x0 + landingX) / 2;
  const wellCz = (wellZ0 + wellZ1) / 2;
  builder.add(
    'glassFloor',
    planeGeometry(wellW, wellD),
    trs(wellCx, 0.006, wellCz, -Math.PI / 2),
    { cast: false, receive: false },
  );
  builder.addBox('metalDark', wellW, 0.03, 0.05, wellCx, 0.015, wellZ0);
  builder.addBox('metalDark', wellW, 0.03, 0.05, wellCx, 0.015, wellZ1);
  builder.addBox('metalDark', 0.05, 0.03, wellD, x0, 0.015, wellCz);
  builder.addBox('metalDark', 0.05, 0.03, wellD, landingX, 0.015, wellCz);
  builder.addBox('metalDark', wellW, 0.018, 0.028, wellCx, 0.012, wellCz);

  buildStairFlight(builder, upZ0, upZ1, 'up');
  buildStairFlight(builder, downZ0, downZ1, 'down');

  // 远端纯黑东墙 + 顶部暗光形成由外到内的明暗渐变，不再额外叠透明层。
  // 近处踏步仍可见，远端墙壁和梯段被黑色吞掉。

  // 楼梯间内极暗的壁灯（点光在 scene 里）。
  builder.addBox('brassDark', 0.06, 0.12, 0.12, x1 - 0.04, 2.05, z0 + 0.62);
  builder.add('fixtureDim', sphereGeometry(0.06, 8, 6), trs(x1 - 0.1, 2.05, z0 + 0.62));
}

/* --- 两扇全宽水平推拉铁门 ------------------------------------------ */

function buildGatePanel(materials, id, width, height) {
  const b = new StaticBuilder();
  for (const y of [0.1, height - 0.1]) {
    b.add('metalDark', boxGeometry(0.055, 0.055, width - 0.03), trs(0, y, width / 2));
  }
  for (const z of [0.035, width / 2, width - 0.035]) {
    b.add('metalDark', boxGeometry(0.055, height, 0.055), trs(0, height / 2, z));
  }
  for (let z = 0.14; z < width - 0.06; z += 0.13) {
    b.add('metalDark', cylinderGeometry(0.014, 0.014, height - 0.2, 6), trs(0, height / 2, z));
  }
  b.add('metalDark', cylinderGeometry(0.015, 0.015, width - 0.12, 6), trs(0, height * 0.52, width / 2, 0, 1, 1, 1, Math.PI / 2));
  b.add('brass', cylinderGeometry(0.03, 0.03, 0.1, 8), trs(0.045, 1.05, width - 0.16, 0, 1, 1, 1, 0, Math.PI / 2));
  b.add('brass', boxGeometry(0.02, 0.02, 0.16), trs(0.07, 1.05, width - 0.24));
  b.add('brassDark', boxGeometry(0.008, 0.22, 0.16), trs(0.03, 1.55, width / 2));
  const group = new THREE.Group();
  group.name = `gate-panel:${id}:${width.toFixed(2)}`;
  b.flush(group, materials, group.name);
  return group;
}

function buildGate(config, materials) {
  const { id, x, z0, z1, width, height } = config;
  const centerZ = (z0 + z1) / 2;
  const half = width / 2;
  const pocketDepth = half + 0.12;

  // 门框。
  for (const z of [z0, z1]) {
    box('metalDark', 0.12, 2.72, 0.12, x, 1.36, z);
    box('metalDark', 0.18, 0.1, 0.18, x, 0.05, z);
    box('metalDark', 0.18, 0.1, 0.18, x, 2.62, z);
  }
  box('metalDark', 0.1, 0.12, width, x, 2.66, centerZ);
  box('metalDark', 0.1, 0.06, width, x, 0.03, centerZ);

  // 两侧暗盒：门扇滑进去，外面只能看到金属盒，遮住全部滑动行程。
  const pocketZ = [[z0 - pocketDepth, z0], [z1, z1 + pocketDepth]];
  for (const [pa, pb] of pocketZ) {
    box('metalDark', 0.24, height + 0.12, pb - pa, x, (height + 0.12) / 2, (pa + pb) / 2);
    box('black', 0.25, height - 0.04, pb - pa - 0.06, x, height / 2, (pa + pb) / 2);
    box('brassDark', 0.26, 0.025, pb - pa - 0.02, x, height + 0.05, (pa + pb) / 2);
  }

  // 双扇：关闭时合成 2.4 m 宽，开启时分别滑入左右暗盒。
  const left = buildGatePanel(materials, id, half, height);
  const right = buildGatePanel(materials, id, half, height);
  left.position.set(x, 0, z0);
  right.position.set(x, 0, z1 - half);
  const group = new THREE.Group();
  group.name = `gate-slide:${id}`;
  group.add(left, right);

  const proxy = new THREE.Mesh(boxGeometry(0.16, height + 0.1, width), materials.hit);
  proxy.name = `gate-hit:${id}`;
  proxy.position.set(x, (height + 0.1) / 2, centerZ);
  proxy.userData.hitId = id;

  const reader = new THREE.Group();
  reader.name = `gate-reader:${id}`;
  reader.position.set(config.reader.x, config.reader.y, config.reader.z);
  reader.rotation.y = config.reader.rotY;
  const rb = new StaticBuilder();
  rb.add('black', boxGeometry(0.1, 0.15, 0.014), trs(0, 0, 0));
  rb.add('metalDark', boxGeometry(0.084, 0.132, 0.006), trs(0, 0, 0.008));
  rb.add('screenGlow', planeGeometry(0.06, 0.035), trs(0, 0.01, 0.013), { cast: false });
  rb.flush(reader, materials, `gate-reader-body:${id}`);
  const led = new THREE.Mesh(boxGeometry(0.014, 0.014, 0.005), materials.ledDead);
  led.position.set(0.032, 0.058, 0.017);
  reader.add(led);

  const item = {
    id,
    label: config.label,
    open: false,
    value: 0,
    target: 0,
    locked: false,
    requiresTablet: true,
    message: config.message,
    prompt: '需刷学生平板',
    gateConfig: config,
    leaf: group,
    hitRoots: [group, proxy],
    apply(value) {
      left.position.z = z0 - value * pocketDepth;
      right.position.z = z1 - half + value * pocketDepth;
    },
  };
  item.apply(0);

  return { config, group, proxy, reader, led, item };
}

function buildGates(builder, materials) {
  return GATES.map((config) => buildGate(config, materials));
}

/* --- 楼梯黑屏交互 -------------------------------------------------- */

function buildStairTransit(builder, materials) {
  const proxy = new THREE.Mesh(boxGeometry(0.08, 2.8, 3.0), materials.hit);
  proxy.name = 'hit:transit.stair';
  proxy.position.set(STAIR.x0 + 0.045, 1.9, (STAIR.z0 + STAIR.z1) / 2);
  proxy.userData.hitId = 'transit.stair';
  return {
    proxy,
    item: {
      id: 'transit.stair',
      label: '楼梯间',
      choice: 'stair',
      locked: false,
      hitRoots: [proxy],
      apply() {},
    },
  };
}

export function buildCore(builder, materials) {
  activeBuilder = builder;
  buildLift();
  buildStairShaft(builder);
  const gates = buildGates(builder, materials);
  const stairTransit = buildStairTransit(builder, materials);
  activeBuilder = null;
  return { gates, stairTransit };
}

export function coreColliders() {
  return [];
}
