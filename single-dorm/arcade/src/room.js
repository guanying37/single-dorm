import * as THREE from 'three';
import {
  ROOM, DOORS, SEALED_WINDOWS, CEILING, WALL_ART, MESH_WALL,
} from './config.js';
import {
  boxGeometry,
  cylinderGeometry,
  planeGeometry,
  rodGeometry,
  sphereGeometry,
  torusGeometry,
  trs,
  uvScaledPlane,
} from '../../shared/utils.js';

/* ------------------------------------------------------------------ *
 * 房间壳、主门、封窗与裸顶设备。
 *
 * 所有静态几何按材质塞进 StaticBuilder；这里只额外返回地砖面、镜面
 * 反射层需要的材质来源和灯位。北墙保持完整实墙，不设后门或卫生间门。
 * ------------------------------------------------------------------ */

const HALF_W = ROOM.width / 2;
const HALF_D = ROOM.depth / 2;
const CEIL = ROOM.height;

function addTexturedPlane(builder, key, width, height, x, y, z, ry = 0, rx = 0, tile = 2.2, options = {}) {
  const geometry = uvScaledPlane(width, height, tile);
  builder.add(key, geometry, trs(x, y, z, ry, 1, 1, 1, rx), options);
}

function addWallSegment(builder, key, wall, from, to, bottom, top, tile = 2.4, offset = 0) {
  const width = Math.abs(to - from);
  const height = top - bottom;
  const center = (from + to) / 2;
  const y = bottom + height / 2;
  if (width <= 0.001 || height <= 0.001) return;
  if (wall === 'south') {
    addTexturedPlane(builder, key, width, height, center, y, HALF_D - 0.002 - offset, Math.PI, 0, tile);
  } else if (wall === 'north') {
    addTexturedPlane(builder, key, width, height, center, y, -HALF_D + 0.002 + offset, 0, 0, tile);
  } else if (wall === 'west') {
    addTexturedPlane(builder, key, width, height, -HALF_W + 0.002 + offset, y, center, Math.PI / 2, 0, tile);
  } else {
    addTexturedPlane(builder, key, width, height, HALF_W - 0.002 - offset, y, center, -Math.PI / 2, 0, tile);
  }
}

function addPipe(builder, axis, cross, y, radius, length, material = 'rust') {
  if (axis === 'x') {
    builder.add(material, cylinderGeometry(radius, radius, length, 10), trs(0, y, cross, 0, 1, 1, 1, 0, Math.PI / 2));
  } else {
    builder.add(material, cylinderGeometry(radius, radius, length, 10), trs(cross, y, 0, 0, 1, 1, 1, Math.PI / 2, 0));
  }
}

function addPipeFlanges(builder, axis, cross, y, radius, length, step = 1.8) {
  const h = length / 2;
  for (let p = -h + step * 0.5; p <= h; p += step) {
    if (axis === 'x') {
      builder.add('darkMetal', torusGeometry(radius * 1.28, radius * 0.2, 5, 12), trs(p, y, cross, 0, 1, 1, 1, 0, Math.PI / 2));
    } else {
      builder.add('darkMetal', torusGeometry(radius * 1.28, radius * 0.2, 5, 12), trs(cross, y, p, Math.PI / 2, 1, 1, 1, 0, 0));
    }
  }
}

function addHelixNeon(builder, axis, cross, y, pipeRadius, length, turns, material, radius = 0.017, phase = 0) {
  const points = [];
  const half = length / 2;
  const count = 140;
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const along = -half + t * length;
    const angle = t * Math.PI * 2 * turns + phase;
    const offsetY = Math.cos(angle) * (pipeRadius + 0.026);
    const offsetCross = Math.sin(angle) * (pipeRadius + 0.026);
    if (axis === 'x') points.push(new THREE.Vector3(along, y + offsetY, cross + offsetCross));
    else points.push(new THREE.Vector3(cross + offsetCross, y + offsetY, along));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 220, radius, 5, false);
  builder.add(material, geometry);
}

function addCableRun(builder, from, to, sag, radius = 0.018, material = 'cable') {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  mid.y -= sag;
  const curve = new THREE.CatmullRomCurve3([
    a,
    a.clone().lerp(mid, 0.42),
    mid,
    b.clone().lerp(mid, 0.42),
    b,
  ]);
  builder.add(material, new THREE.TubeGeometry(curve, 26, radius, 5, false));
}

function addRivetLine(builder, material, fromX, toX, y, z, count, radius = 0.016) {
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = fromX + (toX - fromX) * t;
    builder.add(material, sphereGeometry(radius, 6, 4), trs(x, y, z));
  }
}

function addMainDoor(builder, materials) {
  const door = DOORS.main;
  const z = HALF_D - 0.04;
  const x = door.x;
  const recess = 0.12;
  const jambW = 0.18;
  const frameH = door.height + 0.18;

  // 内凹门洞：外侧黑铁套框 + 厚门扇。
  builder.addBox('blackMetal', 0.16, frameH, 0.34, x - door.width / 2 - 0.08, frameH / 2, z + recess - 0.04);
  builder.addBox('blackMetal', 0.16, frameH, 0.34, x + door.width / 2 + 0.08, frameH / 2, z + recess - 0.04);
  builder.addBox('blackMetal', door.width + 0.32, 0.16, 0.34, x, frameH - 0.08, z + recess - 0.04);
  builder.addBox('wornSteel', door.width + 0.06, 0.045, 0.18, x, door.height + 0.04, z + 0.01);

  const leafW = door.width / 2 - 0.018;
  for (const side of [-1, 1]) {
    const leafX = x + side * (leafW / 2 + 0.018);
    builder.addBox('rust', leafW, door.height - 0.06, 0.17, leafX, (door.height - 0.06) / 2, z - 0.015);
    builder.addBox('darkMetal', leafW - 0.12, 0.055, 0.025, leafX, 0.22, z - 0.115);
    builder.addBox('darkMetal', leafW - 0.12, 0.055, 0.025, leafX, door.height - 0.24, z - 0.115);
    // 竖向防爆加强肋。
    for (let i = 0; i < 4; i += 1) {
      const rx = leafX - leafW * 0.36 + (i / 3) * leafW * 0.72;
      builder.addBox('wornSteel', 0.05, door.height - 0.36, 0.035, rx, door.height / 2, z - 0.12);
    }
    addRivetLine(builder, 'darkMetal', leafX - leafW * 0.37, leafX + leafW * 0.37, 0.17, z - 0.13, 6, 0.014);
    addRivetLine(builder, 'darkMetal', leafX - leafW * 0.37, leafX + leafW * 0.37, door.height - 0.18, z - 0.13, 6, 0.014);
    // 内嵌小观察窗，焊死的防爆玻璃。
    builder.addBox('blackMetal', 0.36, 0.25, 0.05, leafX, 1.66, z - 0.11);
    builder.add('screenGlass', planeGeometry(0.27, 0.17), trs(leafX, 1.66, z - 0.145, Math.PI));
  }

  // 门缝、锁盘、辐条与把手。
  builder.addBox('blackMetal', 0.02, door.height - 0.08, 0.22, x, door.height / 2, z - 0.02);
  builder.add('chrome', torusGeometry(0.235, 0.028, 8, 24), trs(x, 1.22, z - 0.17));
  builder.add('chrome', torusGeometry(0.16, 0.014, 6, 20), trs(x, 1.22, z - 0.18));
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    builder.add('chrome', cylinderGeometry(0.018, 0.018, 0.23, 8),
      trs(x + Math.cos(angle) * 0.105, 1.22, z - 0.175, 0, 1, 1, 1, 0, angle));
  }
  builder.add('darkMetal', cylinderGeometry(0.07, 0.07, 0.05, 12), trs(x, 1.22, z - 0.195, 0, 1, 1, 1, Math.PI / 2, 0));
  builder.addBox('wornSteel', 0.18, 0.07, 0.06, x + 0.38, 1.0, z - 0.18);
  builder.addBox('wornSteel', 0.18, 0.07, 0.06, x - 0.38, 1.0, z - 0.18);
  addRivetLine(builder, 'blackMetal', x - 1.2, x + 1.2, 0.09, z - 0.14, 12, 0.017);
  // 地面止挡与黄黑警示条。
  builder.add('hazard', new THREE.PlaneGeometry(3.02, 0.26), trs(x, 0.014, HALF_D - 0.2, 0, 1, 1, 1, -Math.PI / 2, 0));
  builder.addBox('darkMetal', 0.42, 0.08, 0.11, x - door.width / 2 - 0.12, 0.04, z - 0.02);
  builder.addBox('darkMetal', 0.42, 0.08, 0.11, x + door.width / 2 + 0.12, 0.04, z - 0.02);
}

function addSealedWindow(builder, window) {
  const { wall } = window;
  const isSouth = wall === 'south';
  const isEast = wall === 'east';
  const x = window.x;
  const y = window.y;
  const z = window.z;
  const w = window.width;
  const h = window.height;
  const inward = isSouth ? -1 : -1;
  const zIn = isSouth ? z - 0.05 : z;
  const xIn = isEast ? x - 0.05 : x;

  const addPlane = (key, pw, ph, px, py, pz, ry, rx = 0) => {
    builder.add(key, planeGeometry(pw, ph), trs(px, py, pz, ry, 1, 1, 1, rx));
  };

  if (isSouth) {
    addPlane('wallDark', w + 0.14, h + 0.14, x, y, z - 0.002, Math.PI);
    builder.addBox('rust', w + 0.22, 0.09, 0.12, x, y + h / 2 + 0.03, z - 0.05);
    builder.addBox('rust', w + 0.22, 0.09, 0.12, x, y - h / 2 - 0.03, z - 0.05);
    builder.addBox('rust', 0.09, h + 0.16, 0.12, x - w / 2 - 0.03, y, z - 0.05);
    builder.addBox('rust', 0.09, h + 0.16, 0.12, x + w / 2 + 0.03, y, z - 0.05);
    for (let i = 0; i < window.planks; i += 1) {
      const py = y - h / 2 + 0.12 + i * ((h - 0.18) / (window.planks - 1));
      const jitter = (i % 2 ? 0.006 : -0.005);
      builder.addBox('board', w - 0.08 + (i % 3 - 1) * 0.12, 0.105, 0.045, x, py + jitter, z - 0.12, 0, 1, 1, 1);
    }
    builder.addBox('wornSteel', 0.08, h - 0.12, 0.035, x - w * 0.26, y, z - 0.17);
    builder.addBox('wornSteel', 0.08, h - 0.12, 0.035, x + w * 0.26, y, z - 0.17);
    builder.add('board', boxGeometry(w * 0.95, 0.1, 0.035), trs(x, y, z - 0.19, 0, 1, 1, 1, 0, 0.43));
    addRivetLine(builder, 'rust', x - w * 0.3, x + w * 0.3, y + h * 0.42, z - 0.2, 5, 0.014);
  } else if (isEast) {
    addPlane('wallDark', w + 0.14, h + 0.14, x, y, z, -Math.PI / 2);
    builder.addBox('rust', 0.12, 0.09, w + 0.22, x - 0.05, y + h / 2 + 0.03, z);
    builder.addBox('rust', 0.12, 0.09, w + 0.22, x - 0.05, y - h / 2 - 0.03, z);
    builder.addBox('rust', 0.12, h + 0.16, 0.09, x - 0.05, y, z - w / 2 - 0.03);
    builder.addBox('rust', 0.12, h + 0.16, 0.09, x - 0.05, y, z + w / 2 + 0.03);
    for (let i = 0; i < window.planks; i += 1) {
      const py = y - h / 2 + 0.12 + i * ((h - 0.18) / (window.planks - 1));
      builder.addBox('board', 0.045, 0.105, w - 0.08 + (i % 3 - 1) * 0.1, x - 0.12, py, z);
    }
    builder.addBox('wornSteel', 0.035, h - 0.12, 0.08, x - 0.17, y, z - w * 0.26);
    builder.addBox('wornSteel', 0.035, h - 0.12, 0.08, x - 0.17, y, z + w * 0.26);
    builder.add('board', boxGeometry(0.035, 0.1, w * 0.95), trs(x - 0.19, y, z, 0, 1, 1, 1, 0.43, 0));
    addRivetLine(builder, 'rust', x - 0.2, x - 0.2, y + h * 0.42, z - w * 0.3, 1, 0.014);
  }
}

function addMetalMeshWall(builder, materials) {
  const { x, y, z, width, height } = MESH_WALL;
  const left = x - width / 2;
  const right = x + width / 2;
  const bottom = y - height / 2;
  const top = y + height / 2;
  // 背后的红砖补丁：贴得比金属网更靠近墙面，网格才能被看见。
  builder.add('brick', uvScaledPlane(width - 0.1, height - 0.06, 1.35),
    trs(x, y, z + 0.025, Math.PI));
  // 破损的金属网：细杆网格，中间缺一段并轻微弯曲。
  const cell = 0.19;
  for (let gx = left + 0.12; gx <= right - 0.1; gx += cell) {
    const inTear = gx > x + 0.18 && gx < x + 0.8;
    if (inTear) {
      builder.add('rust', boxGeometry(0.018, height * 0.25, 0.018), trs(gx, top - height * 0.14, z - 0.02));
      builder.add('rust', boxGeometry(0.018, height * 0.32, 0.018), trs(gx, bottom + height * 0.16, z - 0.02));
      continue;
    }
    builder.add('wornSteel', boxGeometry(0.023, height - 0.04, 0.023), trs(gx, y, z - 0.02));
  }
  for (let gy = bottom + 0.1; gy <= top - 0.1; gy += cell) {
    const inTear = gy > y - 0.12 && gy < y + 0.32;
    if (inTear) {
      builder.add('wornSteel', boxGeometry(width * 0.34, 0.023, 0.023), trs(x - width * 0.27, gy, z - 0.02));
      builder.add('wornSteel', boxGeometry(width * 0.28, 0.023, 0.023), trs(x + width * 0.3, gy, z - 0.02));
      continue;
    }
    builder.add('wornSteel', boxGeometry(width - 0.06, 0.023, 0.023), trs(x, gy, z - 0.02));
  }
  // 四边的槽钢与断口。
  builder.addBox('darkMetal', 0.08, height, 0.12, left, y, z - 0.02);
  builder.addBox('darkMetal', 0.08, height, 0.12, right, y, z - 0.02);
  builder.addBox('darkMetal', width, 0.08, 0.12, x, top, z - 0.02);
  builder.addBox('darkMetal', width, 0.08, 0.12, x, bottom, z - 0.02);
  for (let i = 0; i < 8; i += 1) {
    const px = x + 0.2 + i * 0.08;
    const py = y + 0.3 - i * 0.05;
    builder.add('rust', boxGeometry(0.04, 0.18 + i * 0.04, 0.02), trs(px, py, z - 0.04, 0, 1, 1, 1, 0, 0.35 - i * 0.1));
  }
  // 贴墙的霓虹检修灯与网板背后的背光，让破口和砖墙从黑暗里透出来。
  builder.add('neonPink', boxGeometry(0.5, 0.028, 0.03), trs(x + 1.08, bottom + 0.18, z - 0.05));
  builder.add('neonBlue', boxGeometry(0.18, 0.028, 0.03), trs(x - 1.2, top - 0.18, z - 0.05));
  builder.add('neonPink', boxGeometry(width - 0.16, 0.016, 0.014), trs(x, y + height * 0.12, z - 0.045));
  builder.add('neonCyan', boxGeometry(width - 0.2, 0.012, 0.014), trs(x, bottom + 0.06, z - 0.045));
  builder.add('glowPink', planeGeometry(1.5, 1.8), trs(x + 0.45, y + 0.22, z - 0.055, Math.PI));
  builder.add('glowViolet', planeGeometry(1.2, 1.5), trs(x - 0.7, y - 0.05, z - 0.06, Math.PI));
}

function addCeiling(builder) {
  // 天花板。
  addTexturedPlane(builder, 'ceiling', ROOM.width, ROOM.depth, 0, CEIL - 0.001, 0, 0, Math.PI / 2, 3.0);

  // 工字钢主梁与横向次梁。
  for (const z of CEILING.joists) {
    builder.addBox('rust', ROOM.width, 0.045, 0.26, 0, 3.67, z);
    builder.addBox('rust', ROOM.width, 0.045, 0.26, 0, 3.47, z);
    builder.addBox('rust', ROOM.width, 0.2, 0.075, 0, 3.57, z);
    for (let x = -8.8; x <= 8.8; x += 2.2) {
      builder.add('darkMetal', boxGeometry(0.18, 0.24, 0.32), trs(x, 3.44, z));
    }
  }
  for (const x of [-8.96, 8.96]) {
    builder.addBox('darkMetal', 0.13, 3.84, 0.13, x, 1.92, 0);
  }

  // 空调冷媒管、桥架与电缆。
  for (const pipe of CEILING.pipes) {
    addPipe(builder, pipe.axis, pipe.cross, pipe.y, pipe.radius, pipe.length);
    addPipeFlanges(builder, pipe.axis, pipe.cross, pipe.y, pipe.radius, pipe.length, 2.1);
    if (pipe.neon === 'pink') addHelixNeon(builder, pipe.axis, pipe.cross, pipe.y, pipe.radius, pipe.length - 0.4, 23, 'neonPink', 0.018, 0.2);
    if (pipe.neon === 'cyan') addHelixNeon(builder, pipe.axis, pipe.cross, pipe.y, pipe.radius, pipe.length - 1.1, 17, 'neonCyan', 0.015, 1.7);
    if (pipe.neon === 'violet') addHelixNeon(builder, pipe.axis, pipe.cross, pipe.y, pipe.radius, pipe.length - 0.6, 13, 'neonViolet', 0.017, 0.8);
  }
  addPipe(builder, 'x', -3.4, 3.58, 0.048, 18.2);
  addPipe(builder, 'x', 3.48, 3.49, 0.038, 18.2);
  addPipe(builder, 'z', 8.42, 3.36, 0.052, 9.8);
  for (const pipe of CEILING.pipes) {
    for (let i = -8.5; i <= 8.5; i += 2.8) {
      if (pipe.axis === 'x') {
        builder.add('darkMetal', boxGeometry(0.035, 0.32, 0.035), trs(i, pipe.y + 0.2, pipe.cross));
      }
    }
  }

  // 方形锈蚀送风管。
  for (const duct of CEILING.ducts) {
    const length = duct.length;
    if (duct.axis === 'x') {
      builder.addBox('rust', length, duct.height, duct.width, duct.along, duct.y, duct.cross);
      for (let x = -length / 2 + 1; x < length / 2; x += 1.45) {
        builder.addBox('darkMetal', 0.06, duct.height + 0.04, duct.width + 0.06, duct.along + x, duct.y, duct.cross);
      }
      for (let i = 0; i < 6; i += 1) {
        builder.add('blackMetal', boxGeometry(0.65, 0.035, 0.52), trs(-5.8 + i * 2.3, duct.y + duct.height / 2 + 0.005, duct.cross));
        for (let j = 0; j < 4; j += 1) {
          builder.add('darkMetal', boxGeometry(0.52, 0.012, 0.035), trs(-5.8 + i * 2.3, duct.y + duct.height / 2 + 0.03, duct.cross - 0.18 + j * 0.12));
        }
      }
    } else {
      builder.addBox('rust', duct.width, duct.height, length, duct.cross, duct.y, duct.along);
      for (let z = -length / 2 + 1; z < length / 2; z += 1.45) {
        builder.addBox('darkMetal', duct.width + 0.06, duct.height + 0.04, 0.06, duct.cross, duct.y, duct.along + z);
      }
    }
    // 吊杆。
    for (let i = -length / 2 + 1.2; i <= length / 2 - 1; i += 3.1) {
      if (duct.axis === 'x') {
        builder.add('darkMetal', cylinderGeometry(0.016, 0.016, 0.45, 6), trs(duct.along + i, duct.y + duct.height / 2 + 0.23, duct.cross + 0.28));
      } else {
        builder.add('darkMetal', cylinderGeometry(0.016, 0.016, 0.35, 6), trs(duct.cross + 0.24, duct.y + duct.height / 2 + 0.18, duct.along + i));
      }
    }
  }

  // 吊挂的冷色 LED 矩阵灯牌。
  const sign = CEILING.ledSign;
  builder.addBox('blackMetal', sign.width + 0.12, sign.height + 0.12, 0.08, sign.x, sign.y, sign.z, 0, 1, 1, 1);
  builder.add('ledMatrix', new THREE.PlaneGeometry(sign.width, sign.height), trs(sign.x, sign.y, sign.z - 0.045, 0, 1, 1, 1, 0, 0));
  builder.add('ledMatrix', new THREE.PlaneGeometry(sign.width, sign.height), trs(sign.x, sign.y, sign.z + 0.045, Math.PI, 1, 1, 1, 0, 0));
  for (const side of [-1, 1]) {
    builder.add('darkMetal', cylinderGeometry(0.018, 0.018, 0.82, 6), trs(sign.x + side * sign.width * 0.36, sign.y + 0.82, sign.z));
    builder.add('blackMetal', boxGeometry(0.1, 0.09, 0.12), trs(sign.x + side * sign.width * 0.36, sign.y + 0.41, sign.z));
  }
  builder.addBox('blackMetal', sign.width + 0.24, 0.035, 0.12, sign.x, sign.y - sign.height / 2 - 0.08, sign.z);
  builder.add('neonBlue', boxGeometry(sign.width * 0.92, 0.02, 0.02), trs(sign.x, sign.y - sign.height / 2 - 0.1, sign.z - 0.04));
  builder.add('neonPink', boxGeometry(sign.width * 0.52, 0.018, 0.018), trs(sign.x - sign.width * 0.13, sign.y - sign.height / 2 - 0.13, sign.z - 0.05));

  // 四台天花嵌入式空调。
  for (const ac of CEILING.acs) {
    builder.addBox('palePlastic', 0.98, 0.22, 0.98, ac.x, 3.55, ac.z);
    builder.addBox('darkMetal', 0.84, 0.025, 0.84, ac.x, 3.43, ac.z);
    builder.add('blackMetal', planeGeometry(0.58, 0.58), trs(ac.x, 3.425, ac.z, 0, 1, 1, 1, Math.PI / 2, 0));
    for (let i = 0; i < 5; i += 1) {
      builder.add('darkMetal', boxGeometry(0.5, 0.012, 0.032), trs(ac.x, 3.414, ac.z - 0.2 + i * 0.1));
    }
    builder.add('ledCyan', boxGeometry(0.045, 0.012, 0.02), trs(ac.x + 0.34, 3.49, ac.z + 0.39));
    for (let i = 0; i < 4; i += 1) {
      const px = ac.x + (i % 2 ? 1 : -1) * 0.52;
      const pz = ac.z + (i > 1 ? 1 : -1) * 0.52;
      builder.add('darkMetal', cylinderGeometry(0.013, 0.013, 0.42, 6), trs(px, 3.75, pz));
    }
  }

  // 桥架 / 电缆。
  builder.addBox('darkMetal', 0.46, 0.055, 18.1, 7.85, 3.55, 0, Math.PI / 2);
  for (const z of [-8.8, -6.2, -3.6, -1.0, 1.6, 4.2, 6.8, 9.0]) {
    builder.addBox('darkMetal', 0.5, 0.05, 0.04, 7.85, 3.55, z);
  }
  addCableRun(builder, [-9.1, 3.67, -4.98], [8.9, 3.67, -4.5], 0.25, 0.022, 'cable');
  addCableRun(builder, [-9.1, 3.64, 4.88], [-0.5, 3.64, 3.9], 0.3, 0.018, 'cable');
  addCableRun(builder, [-8.4, 3.52, -4.0], [-1.4, 3.52, 4.8], 0.4, 0.014, 'cable');
  addCableRun(builder, [8.8, 3.58, 4.75], [6.2, 3.58, 3.4], 0.12, 0.016, 'cable');

  // 三盏射灯灯具（真正灯光在 scene.js 中创建）。
  for (const fixture of CEILING.spotFixtures) {
    builder.add('blackMetal', cylinderGeometry(0.15, 0.12, 0.23, 12, true), trs(fixture.x, 3.55, fixture.z, 0, 1, 1, 1, 0.3, 0));
    builder.add('darkMetal', cylinderGeometry(0.04, 0.04, 0.48, 6), trs(fixture.x, 3.76, fixture.z));
    builder.add('neonWhite', new THREE.CircleGeometry(0.085, 16), trs(fixture.x, 3.43, fixture.z, 0, 1, 1, 1, Math.PI / 2, 0));
  }

  // 天花垂下的零散线束、标签牌预留（无字，只用形状）。
  for (let i = 0; i < 9; i += 1) {
    const x = -8.4 + i * 2.05;
    builder.add('darkMetal', cylinderGeometry(0.01, 0.01, 0.22 + (i % 3) * 0.12, 5), trs(x, 3.82 - (i % 3) * 0.05, 0.65 + (i % 2) * 0.4));
  }

  // 冷白 LED 灯管：把裸顶和机柜上缘从纯黑里拉出来，也给地砖制造反射。
  for (const x of [-6.25, 0, 6.25]) {
    const z = 2.86;
    builder.addBox('darkMetal', 2.5, 0.075, 0.18, x, 3.61, z);
    builder.addBox('blackMetal', 2.38, 0.045, 0.045, x, 3.56, z - 0.055);
    builder.addBox('blackMetal', 2.38, 0.045, 0.045, x, 3.56, z + 0.055);
    builder.add('neonWhite', boxGeometry(2.3, 0.018, 0.018), trs(x, 3.545, z - 0.04));
    builder.add('neonCyan', boxGeometry(2.3, 0.018, 0.018), trs(x, 3.545, z + 0.04));
    builder.add('glowCool', new THREE.PlaneGeometry(2.8, 1.1), trs(x, 3.52, z, 0, 1, 1, 1, Math.PI / 2, 0));
    for (let i = 0; i < 5; i += 1) {
      builder.add('darkMetal', cylinderGeometry(0.006, 0.006, 0.09, 5), trs(x - 1.05 + i * 0.525, 3.47, z - 0.04));
    }
    builder.add('darkMetal', cylinderGeometry(0.012, 0.012, 0.24, 6), trs(x - 0.95, 3.77, z));
    builder.add('darkMetal', cylinderGeometry(0.012, 0.012, 0.24, 6), trs(x + 0.95, 3.77, z));
  }

  // 北墙与南墙各一条贴墙洗墙灯，让砖墙与金属网有可读的轮廓。
  for (const wall of ['north', 'south']) {
    const z = wall === 'north' ? -5.18 : 5.18;
    for (const x of [-7.2, 0.6, 7.0]) {
      builder.addBox('blackMetal', 1.2, 0.065, 0.09, x, 3.2, z);
      builder.add('neonCyan', boxGeometry(1.05, 0.018, 0.018), trs(x, 3.17, z + (wall === 'north' ? 0.04 : -0.04)));
    }
  }
}

function addBaseboards(builder) {
  const add = (x, z, width, depth, ry = 0) => {
    builder.addBox('darkMetal', width, 0.12, depth, x, 0.065, z, ry);
  };
  // 南墙（避开正门）。
  add(-3.05, HALF_D - 0.07, 13.1, 0.14);
  add(7.85, HALF_D - 0.07, 3.5, 0.14);
  // 北墙为完整封墙。
  add(0, -HALF_D + 0.07, 19.2, 0.14);
  // 东西墙。
  add(-HALF_W + 0.07, 0, 10.6, 0.14, Math.PI / 2);
  add(HALF_W - 0.07, 0, 10.6, 0.14, Math.PI / 2);
}

export function buildRoom(builder) {
  const root = new THREE.Group();
  root.name = 'arcade-room';

  // 外壳背板，保证门洞、墙角和镜面反射不会漏出场景外。
  builder.addBox('wallDark', ROOM.width + 0.7, CEIL + 0.8, ROOM.wallThickness, 0, CEIL / 2 - 0.4, -HALF_D - ROOM.wallThickness / 2);
  builder.addBox('wallDark', ROOM.width + 0.7, CEIL + 0.8, ROOM.wallThickness, 0, CEIL / 2 - 0.4, HALF_D + ROOM.wallThickness / 2);
  builder.addBox('wallDark', ROOM.wallThickness, CEIL + 0.8, ROOM.depth, -HALF_W - ROOM.wallThickness / 2, CEIL / 2 - 0.4, 0);
  builder.addBox('wallDark', ROOM.wallThickness, CEIL + 0.8, ROOM.depth, HALF_W + ROOM.wallThickness / 2, CEIL / 2 - 0.4, 0);
  builder.addBox('wallDark', ROOM.width + 0.7, 0.34, ROOM.depth + 0.5, 0, CEIL + 0.17, 0);

  const southOpen = 3.5;
  const southOpenTo = 6.1;
  addWallSegment(builder, 'wall', 'south', -HALF_W, southOpen, 0, CEIL);
  addWallSegment(builder, 'wall', 'south', southOpenTo, HALF_W, 0, CEIL);
  addWallSegment(builder, 'wall', 'south', southOpen, southOpenTo, DOORS.main.height, CEIL);
  // 门边的红砖裸露带。
  addWallSegment(builder, 'brick', 'south', -9.2, -6.0, 0, 0.95, 1.25, 0.006);
  addWallSegment(builder, 'brick', 'south', 7.0, 9.4, 0, 1.1, 1.3, 0.006);

  // 北墙不再设置后门与卫生间门，保持完整连续。
  addWallSegment(builder, 'wall', 'north', -HALF_W, HALF_W, 0, CEIL);
  addWallSegment(builder, 'brick', 'north', -9.1, -6.9, 0, 1.55, 1.25, 0.006);
  addWallSegment(builder, 'brick', 'north', 8.2, 9.4, 0, 1.35, 1.3, 0.006);

  addWallSegment(builder, 'wall', 'west', -HALF_D, HALF_D, 0, CEIL);
  addWallSegment(builder, 'wall', 'east', -HALF_D, HALF_D, 0, CEIL);
  // 侧墙也补一些砖块和锈板。
  addWallSegment(builder, 'brick', 'west', 2.0, 4.85, 0, 1.5, 1.3, 0.006);
  addWallSegment(builder, 'brick', 'east', -4.8, -2.2, 0, 1.2, 1.3, 0.006);

  addBaseboards(builder);
  addMainDoor(builder);
  for (const window of SEALED_WINDOWS) addSealedWindow(builder, window);
  addMetalMeshWall(builder);
  addCeiling(builder);

  // 南墙墙脚的检修盒。
  for (const x of [-9.1, 6.5]) {
    builder.addBox('darkMetal', 0.28, 0.36, 0.14, x, 1.7, HALF_D - 0.16);
    builder.add('hazard', new THREE.PlaneGeometry(0.24, 0.08), trs(x, 1.7, HALF_D - 0.24, Math.PI));
    builder.add('ledCyan', boxGeometry(0.04, 0.018, 0.012), trs(x, 1.55, HALF_D - 0.24));
  }

  // 反光黑色地砖：UV 按米计，贴图 repeat 与世界砖缝对齐。
  const floorGeometry = new THREE.PlaneGeometry(ROOM.width, ROOM.depth, 1, 1);
  floorGeometry.rotateX(-Math.PI / 2);
  const position = floorGeometry.attributes.position;
  const uv = floorGeometry.attributes.uv;
  for (let i = 0; i < position.count; i += 1) {
    uv.setXY(i, position.getX(i), position.getZ(i));
  }
  uv.needsUpdate = true;
  floorGeometry.computeBoundingBox();
  floorGeometry.computeBoundingSphere();
  const floor = new THREE.Mesh(floorGeometry, null);
  floor.name = 'arcade-floor';
  floor.position.y = ROOM.floorY;
  floor.receiveShadow = true;
  floor.castShadow = false;
  floor.renderOrder = 1;
  root.add(floor);

  // 镜下黑底，避免透过半透明地砖看到网页清屏色。
  const bottom = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width + 2, ROOM.depth + 2), new THREE.MeshBasicMaterial({ color: 0x020105 }));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -3.8;
  bottom.name = 'arcade-underfloor';
  root.add(bottom);

  return {
    root,
    floor,
    floorMaterial: null,
    openings: {
      south: [southOpen, southOpenTo],
    },
    neonSources: ['static:neonPink', 'static:neonBlue', 'static:neonViolet', 'static:neonCyan', 'static:neonWarm', 'static:ledMatrix'],
  };
}

export function roomColliders() {
  const t = ROOM.wallThickness;
  return [
    { x: 0, z: HALF_D + t / 2, hx: HALF_W + t, hz: t / 2 + 0.1 },
    { x: 0, z: -HALF_D - t / 2, hx: HALF_W + t, hz: t / 2 + 0.1 },
    { x: -HALF_W - t / 2, z: 0, hx: t / 2 + 0.1, hz: HALF_D + t },
    { x: HALF_W + t / 2, z: 0, hx: t / 2 + 0.1, hz: HALF_D + t },
    // 正门锁闭，用门扇本身作为边界；北墙没有门。
    { x: DOORS.main.x, z: HALF_D - 0.02, hx: DOORS.main.width / 2, hz: 0.1 },
  ];
}

export const ROOM_BOUNDS = Object.freeze({
  halfWidth: HALF_W,
  halfDepth: HALF_D,
  height: CEIL,
});
