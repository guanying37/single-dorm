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
import { addFace, addWall, addFloor, addCeiling, H, IT } from './build.js';

/* ------------------------------------------------------------------ *
 * 2F 核心筒二期：
 *   - 两扇全宽铁门（男生区/杂物间、女生区/楼梯间），整扇门都有命中体；
 *   - 电梯门/呼叫；
 *   - 电梯北侧的大理石楼梯间：玻璃封住不可进入，上方黑屏可交互；
 *   - N 杂物间与开放宿舍在 rooms.js 内建内部。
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

/* --- 电梯北侧大理石楼梯间 ------------------------------------------ */

function buildStairShaft(builder) {
  const { x0, x1, z0, z1, landingDepth, steps, rise, run, lowerY } = STAIR;
  const stairWidth = x1 - x0 - 0.2;
  const stairBottom = lowerY - 0.14;
  const firstNoseZ = z0 + landingDepth;
  const lastNoseZ = firstNoseZ + steps * run;

  // 东 / 北 / 南墙和地顶。西侧由东走廊玻璃墙封住，玩家不可进入。
  for (const [axis, at, from, to, rotY] of [
    ['z', x1, z0, z1, -Math.PI / 2],
    ['x', z0, x0, x1, 0],
    ['x', z1, x0, x1, Math.PI],
  ]) {
    addFace(builder, 'plaster', { axis, at, from, to, y0: lowerY - 0.14, y1: H, rotY });
  }
  addFloor(builder, 'marbleWhite', x0, x1, z0, firstNoseZ, 0.002, 1.2);
  addFloor(builder, 'marbleWhite', x0, x1, lastNoseZ, z1, lowerY + 0.001, 1.2);
  addCeiling(builder, 'ceilingWhite', x0, x1, z0, z1, H, 2.0);

  // 白色大理石踏步，铜色防滑条。
  for (let i = 0; i < steps; i += 1) {
    const topY = -(i + 1) * rise;
    const noseZ = firstNoseZ + i * run;
    builder.add('marbleWhite', boxGeometry(stairWidth, topY - stairBottom, run), trs((x0 + x1) / 2, (topY + stairBottom) / 2, noseZ + run / 2));
    builder.addBox('brass', stairWidth - 0.03, 0.012, 0.018, (x0 + x1) / 2, topY + 0.006, noseZ + 0.009);
  }

  // 玻璃前的地面过门石与扶手。
  builder.addBox('marbleTrim', 0.22, 0.012, z1 - z0, x0 + 0.11, 0.006, (z0 + z1) / 2);
  activeBuilder.add('brass', cylinderGeometry(0.025, 0.025, z1 - z0 - 0.3, 10), trs(x0 + 0.16, 1.05, (z0 + z1) / 2, 0, 1, 1, 1, Math.PI / 2));
  for (const z of [z0 + 0.4, z1 - 0.4]) {
    activeBuilder.add('metalDark', cylinderGeometry(0.013, 0.013, 1.0, 6), trs(x0 + 0.16, 0.55, z));
  }

  // 上方黑屏（从东走廊透过玻璃看到），黑中带一条很弱的扫描光。
  builder.addBox('black', 0.06, 0.82, 1.5, x1 - 0.04, STAIR.blackY, STAIR.blackZ);
  builder.add('screenGlow', planeGeometry(1.32, 0.62), trs(x1 - 0.08, STAIR.blackY, STAIR.blackZ, -Math.PI / 2), { cast: false });
  builder.addBox('metalDark', 0.08, 0.06, 1.64, x1 - 0.04, STAIR.blackY + 0.44, STAIR.blackZ);
  builder.addBox('metalDark', 0.08, 0.06, 1.64, x1 - 0.04, STAIR.blackY - 0.44, STAIR.blackZ);
  for (const z of [STAIR.blackZ - 0.78, STAIR.blackZ + 0.78]) {
    builder.addBox('metalDark', 0.08, 0.94, 0.06, x1 - 0.04, STAIR.blackY, z);
  }

  // 楼梯间内的壁灯。
  builder.addBox('brassDark', 0.06, 0.14, 0.14, x1 - 0.03, 1.55, z0 + 0.55);
  builder.add('fixtureWarm', sphereGeometry(0.07, 10, 8), trs(x1 - 0.1, 1.55, z0 + 0.55));
}

/* --- 两扇全宽铁门 -------------------------------------------------- */

function buildGate(config, materials) {
  const { id, x, z0, z1, width, height } = config;
  const centerZ = (z0 + z1) / 2;

  // 门框：两侧立柱 + 顶梁，固定在走廊两壁和天花。
  for (const z of [z0, z1]) {
    box('metalDark', 0.12, 2.72, 0.12, x, 1.36, z);
    box('metalDark', 0.18, 0.1, 0.18, x, 0.05, z);
    box('metalDark', 0.18, 0.1, 0.18, x, 2.62, z);
  }
  box('metalDark', 0.1, 0.12, width, x, 2.66, centerZ);
  box('metalDark', 0.1, 0.06, width, x, 0.03, centerZ);

  // 整扇门叶：从 z0 向 +z 长 2.4 m，绕立柱转开。
  const group = new THREE.Group();
  group.name = `gate-leaf:${id}`;
  group.position.set(x, 0, z0);
  const leaf = new StaticBuilder();
  for (const y of [0.1, height - 0.1]) {
    leaf.add('metalDark', boxGeometry(0.055, 0.055, width - 0.04), trs(0, y, width / 2));
  }
  for (const z of [0.05, width / 2, width - 0.05]) {
    leaf.add('metalDark', boxGeometry(0.055, height, 0.055), trs(0, height / 2, z));
  }
  for (let z = 0.16; z < width - 0.08; z += 0.135) {
    leaf.add('metalDark', cylinderGeometry(0.014, 0.014, height - 0.2, 6), trs(0, height / 2, z));
  }
  leaf.add('metalDark', cylinderGeometry(0.015, 0.015, width - 0.14, 6), trs(0, height * 0.52, width / 2, 0, 1, 1, 1, Math.PI / 2));
  leaf.add('brass', cylinderGeometry(0.03, 0.03, 0.1, 8), trs(0.045, 1.05, width - 0.22, 0, 1, 1, 1, 0, Math.PI / 2));
  leaf.add('brass', boxGeometry(0.02, 0.02, 0.16), trs(0.07, 1.05, width - 0.3));
  leaf.add('brassDark', boxGeometry(0.008, 0.22, 0.16), trs(0.03, 1.55, width / 2));
  leaf.flush(group, materials, `gate-leaf:${id}`);

  // 整扇门模型的命中体：不靠某根栏杆才能触发。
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
      group.rotation.y = value * config.openAngle;
    },
  };
  item.apply(0);

  return { config, group, proxy, reader, led, item };
}

function buildGates(builder, materials) {
  return GATES.map((config) => buildGate(config, materials));
}

/* --- 黑屏交互 ------------------------------------------------------ */

function buildStairTransit(builder, materials) {
  const proxy = new THREE.Mesh(boxGeometry(0.08, 0.86, 3.2), materials.hit);
  proxy.name = 'hit:transit.stair';
  proxy.position.set(X.eastCorridorEast - 0.03, STAIR.blackY, STAIR.blackZ);
  proxy.userData.hitId = 'transit.stair';
  return {
    proxy,
    item: {
      id: 'transit.stair',
      label: '楼梯间黑屏',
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
  // 楼梯间玻璃/墙体、电梯和门框的碰撞都在 room.js / scene 的连续墙体里。
  return [];
}
