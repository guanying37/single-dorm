import * as THREE from 'three';
import {
  StaticBuilder,
  boxGeometry,
  uvScaledPlane,
  planeGeometry,
  cylinderGeometry,
  sphereGeometry,
  trs,
  mergeGeometries,
} from '../../shared/utils.js';
import {
  SHELL,
  X,
  Z,
  ROOM,
  BOYS,
  GIRLS,
  DORM_DOORS,
  SUITES,
  LIFT,
  STAIR,
  STORAGE,
  GATES,
  LOUNGE_PORTALS,
  CORRIDOR,
  FIXTURES,
} from './config.js';
import { addFace, addWall, addBands, addCasing, addFloor, addCeiling, H, IT, T } from './build.js';
import { buildCore, coreColliders } from './core.js';

/* ------------------------------------------------------------------ *
 * 住宿区 2F 的走廊壳、宿舍门、休息室入口、灯具、光池与拾取体。
 * 湿区在 suites.js，楼梯/电梯/铁栅栏/N 杂物间在 core.js。
 * ------------------------------------------------------------------ */

const MARBLE_TILE = 1.2;
const WALL_TILE = 1.4;

function corridorFloors(builder) {
  addFloor(builder, 'marble', X.west, X.east, Z.corridorNorth, Z.corridorSouth, 0.001, MARBLE_TILE);
  // 南走廊地面到楼梯间西口为止；x 51.9–56.1 是楼梯间自己的平台/开井。
  addFloor(builder, 'marble', X.west, STAIR.x0, Z.southCorridor, Z.girlsNorth, 0.001, MARBLE_TILE);
  addFloor(builder, 'marble', X.eastCorridorWest, X.eastCorridorEast, Z.corridorSouth, Z.southCorridor, 0.001, MARBLE_TILE);
  builder.addBox('marbleTrim', 0.12, 0.012, STAIR.z1 - STAIR.z0, STAIR.x0, 0.006, (STAIR.z0 + STAIR.z1) / 2);
  for (const door of [SUITES.male.shower, SUITES.male.wc, SUITES.female.shower, SUITES.female.wc]) {
    builder.addBox('marbleTrim', 1.08, 0.012, IT + 0.04, door.doorX, 0.006, door.doorZ + (door.side === 'north' ? 0.02 : -0.02));
  }
  for (const portal of LOUNGE_PORTALS) {
    builder.addBox('marbleTrim', portal.width + 0.1, 0.012, 0.22, portal.x, 0.006, portal.z + (portal.wall === 'north' ? -0.02 : 0.02));
  }
  for (const door of DORM_DOORS) {
    builder.addBox('marbleTrim', door.width + 0.04, 0.012, 0.14, door.x, 0.006, door.z + (door.wall === 'boys' ? -0.02 : 0.02));
  }
}

function corridorCeilings(builder) {
  addCeiling(builder, 'ceiling', X.west, X.east, Z.corridorNorth, Z.corridorSouth, H, 2.4);
  addCeiling(builder, 'ceiling', X.west, STAIR.x0, Z.southCorridor, Z.girlsNorth, H, 2.4);
  addCeiling(builder, 'ceiling', X.eastCorridorWest, X.eastCorridorEast, Z.corridorSouth, Z.southCorridor, H, 2.4);
}

/* --- 预留房间门（只做门，不做门后空间） ---------------------------- */

function buildFacilityDoor(builder, { x, z, normal }) {
  // 门叶贴走廊面；门后只放一块黑背板，不建淋浴/厕所内部。
  const faceZ = z + normal * 0.03;
  const width = 1.0;
  const height = 2.2;
  builder.addBox('doorSuite', width - 0.03, height - 0.02, 0.05, x, height / 2, faceZ);
  builder.addBox('doorSuite', width - 0.2, 0.62, 0.012, x, 0.55, faceZ + normal * 0.035);
  builder.addBox('doorSuite', width - 0.2, 0.54, 0.012, x, 1.42, faceZ + normal * 0.035);
  builder.addBox('metalDark', width - 0.26, 0.34, 0.018, x, 1.78, faceZ + normal * 0.04);
  builder.addBox('glass', width - 0.34, 0.24, 0.01, x, 1.78, faceZ + normal * 0.048, 0, { cast: false });
  builder.addBox('black', width - 0.3, 0.2, 0.012, x, 1.78, faceZ + normal * 0.02);
  for (const side of [-1, 1]) {
    builder.addBox('metalDark', 0.035, 0.34, 0.02, x + side * (width / 2 - 0.14), 1.78, faceZ + normal * 0.045);
  }
  builder.add('chrome', cylinderGeometry(0.026, 0.026, 0.05, 10), trs(x + 0.32, 1.03, faceZ + normal * 0.05, 0, 1, 1, 1, Math.PI / 2, 0));
  builder.add('chrome', boxGeometry(0.13, 0.026, 0.035), trs(x + 0.26, 1.03, faceZ + normal * 0.075));
  builder.addBox('brassDark', 0.3, 0.09, 0.014, x, 1.94, faceZ + normal * 0.03);
  builder.addBox('metalDark', width - 0.06, 0.2, 0.02, x, 0.14, faceZ + normal * 0.035);
  builder.addBox('black', width + 0.08, height + 0.08, 0.03, x, height / 2, z - normal * 0.09);
  builder.addBox('underGlow', width - 0.16, 0.008, 0.02, x, 0.008, z + normal * 0.06);
}

function buildFacilityDoors(builder) {
  for (const door of [SUITES.male.shower, SUITES.male.wc]) {
    buildFacilityDoor(builder, { x: door.doorX, z: door.doorZ, normal: -1 });
  }
  for (const door of [SUITES.female.shower, SUITES.female.wc]) {
    buildFacilityDoor(builder, { x: door.doorX, z: door.doorZ, normal: 1 });
  }
}

/* --- 走廊墙体 ------------------------------------------------------ */

function buildNorthCorridorWalls(builder) {
  const boyOpenings = BOYS.map((room) => ({ from: room.doorX - 0.45, to: room.doorX + 0.45, height: 2.1 }));
  const allNorthOpenings = [
    ...boyOpenings,
    { from: STORAGE.doorX - 0.5, to: STORAGE.doorX + 0.5, height: 2.2 },
  ];

  // 北走廊北墙：男生宿舍（10 扇）+ 东段实墙 + N 杂物间门。
  addWall(builder, {
    key: 'wallpaper',
    axis: 'x',
    at: Z.corridorNorth,
    from: X.west,
    to: X.east,
    rotY: 0,
    openings: allNorthOpenings,
    tile: WALL_TILE,
  });
  addBands(builder, {
    axis: 'x',
    at: Z.corridorNorth,
    from: X.west,
    to: X.east,
    normal: 1,
    openings: allNorthOpenings,
  });

  // 北走廊南墙：男淋浴/男厕所两扇门（都朝北走廊） + 休息室门（视觉） + 东段实墙。
  const maleDoors = [
    { from: SUITES.male.shower.doorX - 0.5, to: SUITES.male.shower.doorX + 0.5, height: 2.2 },
    { from: SUITES.male.wc.doorX - 0.5, to: SUITES.male.wc.doorX + 0.5, height: 2.2 },
  ];
  addWall(builder, {
    key: 'wallpaper',
    axis: 'x',
    at: Z.corridorSouth,
    from: X.west,
    to: X.innerEast,
    rotY: Math.PI,
    openings: maleDoors,
    tile: WALL_TILE,
  });
  addWall(builder, {
    key: 'wallpaper',
    axis: 'x',
    at: Z.corridorSouth,
    from: X.eastCorridorEast,
    to: X.east,
    rotY: Math.PI,
    tile: WALL_TILE,
  });
  const lounge = LOUNGE_PORTALS.find((entry) => entry.entrance === 'boys');
  const loungeOpening = { from: lounge.x - lounge.width / 2, to: lounge.x + lounge.width / 2, height: lounge.height };
  addBands(builder, {
    axis: 'x',
    at: Z.corridorSouth,
    from: X.west,
    to: X.innerEast,
    normal: -1,
    openings: [...maleDoors, loungeOpening],
  });
  addBands(builder, {
    axis: 'x',
    at: Z.corridorSouth,
    from: X.eastCorridorEast,
    to: X.east,
    normal: -1,
  });

  for (const door of maleDoors) {
    addCasing(builder, {
      axis: 'x',
      at: Z.corridorSouth,
      center: (door.from + door.to) / 2,
      width: 1.0,
      height: 2.2,
      normal: -1,
      casingKey: 'doorSuite',
      thickness: 0.06,
      proud: 0.025,
    });
  }
  buildFacilityDoors(builder);
  addCasing(builder, {
    axis: 'x',
    at: Z.corridorNorth,
    center: STORAGE.doorX,
    width: 1.0,
    height: 2.2,
    normal: 1,
    casingKey: 'metalDark',
    thickness: 0.07,
    proud: 0.03,
  });

  // 西端 / 东端封墙。
  addWall(builder, { key: 'wallpaper', axis: 'z', at: X.west, from: Z.corridorNorth, to: Z.corridorSouth, rotY: Math.PI / 2, tile: WALL_TILE });
  addBands(builder, { axis: 'z', at: X.west, from: Z.corridorNorth, to: Z.corridorSouth, normal: 1 });
  addWall(builder, { key: 'wallpaper', axis: 'z', at: X.east, from: Z.corridorNorth, to: Z.corridorSouth, rotY: -Math.PI / 2, tile: WALL_TILE });
  addBands(builder, { axis: 'z', at: X.east, from: Z.corridorNorth, to: Z.corridorSouth, normal: -1 });
}

function buildSouthCorridorWalls(builder) {
  const girlOpenings = GIRLS.map((room) => ({ from: room.doorX - 0.45, to: room.doorX + 0.45, height: 2.1 }));

  // 南走廊南墙：女生宿舍（8 扇）到楼梯间西口；x 51.9–64 是楼梯井南墙。
  addWall(builder, {
    key: 'wallpaper',
    axis: 'x',
    at: Z.girlsNorth,
    from: X.west,
    to: STAIR.x0,
    rotY: Math.PI,
    openings: girlOpenings,
    tile: WALL_TILE,
  });
  addBands(builder, {
    axis: 'x',
    at: Z.girlsNorth,
    from: X.west,
    to: STAIR.x0,
    normal: -1,
    openings: girlOpenings,
  });

  // 南走廊北墙：女淋浴/女厕所两扇门 + 女生区宿管门（视觉）。
  const girlsLounge = LOUNGE_PORTALS.find((entry) => entry.entrance === 'girls');
  const femaleDoors = [
    { from: SUITES.female.shower.doorX - 0.5, to: SUITES.female.shower.doorX + 0.5, height: 2.2 },
    { from: SUITES.female.wc.doorX - 0.5, to: SUITES.female.wc.doorX + 0.5, height: 2.2 },
  ];
  addWall(builder, {
    key: 'wallpaper',
    axis: 'x',
    at: Z.innerSouth,
    from: X.west,
    to: X.innerEast,
    rotY: 0,
    openings: femaleDoors,
    tile: WALL_TILE,
  });
  addBands(builder, {
    axis: 'x',
    at: Z.innerSouth,
    from: X.west,
    to: X.innerEast,
    normal: 1,
    openings: [...femaleDoors, { from: girlsLounge.x - girlsLounge.width / 2, to: girlsLounge.x + girlsLounge.width / 2, height: girlsLounge.height }],
  });
  for (const door of femaleDoors) {
    addCasing(builder, {
      axis: 'x',
      at: Z.innerSouth,
      center: (door.from + door.to) / 2,
      width: 1.0,
      height: 2.2,
      normal: 1,
      casingKey: 'doorSuite',
      thickness: 0.06,
      proud: 0.025,
    });
  }

  // 西端封墙。东端由楼梯间东墙承担。
  addWall(builder, { key: 'wallpaper', axis: 'z', at: X.west, from: Z.southCorridor, to: Z.girlsNorth, rotY: Math.PI / 2, tile: WALL_TILE });
  addBands(builder, { axis: 'z', at: X.west, from: Z.southCorridor, to: Z.girlsNorth, normal: 1 });
}

function buildEastCorridorWalls(builder) {
  // 西墙：M 大厅/核心筒。休息室主门在 x=49.44、z=15.5，非电梯方向。
  const main = LOUNGE_PORTALS.find((entry) => entry.entrance === 'main');
  addWall(builder, {
    key: 'wallpaper',
    axis: 'z',
    at: X.innerEast,
    from: Z.corridorSouth,
    to: Z.southCorridor,
    rotY: Math.PI / 2,
    tile: WALL_TILE,
  });
  addBands(builder, {
    axis: 'z',
    at: X.innerEast,
    from: Z.corridorSouth,
    to: Z.southCorridor,
    normal: 1,
    openings: [{ from: main.z - main.width / 2, to: main.z + main.width / 2, height: main.height }],
  });

  // 东墙：只到电梯南侧 z = 21.3；再往南是楼梯间开口。
  const liftOpening = {
    from: LIFT.doorZ - LIFT.frameWidth / 2,
    to: LIFT.doorZ + LIFT.frameWidth / 2,
    height: LIFT.frameHeight,
  };
  addWall(builder, {
    key: 'wallpaper',
    axis: 'z',
    at: X.eastCorridorEast,
    from: Z.corridorSouth,
    to: STAIR.z0,
    rotY: -Math.PI / 2,
    openings: [liftOpening],
    tile: WALL_TILE,
  });
  addBands(builder, {
    axis: 'z',
    at: X.eastCorridorEast,
    from: Z.corridorSouth,
    to: STAIR.z0,
    normal: -1,
    openings: [liftOpening],
  });
  addCasing(builder, {
    axis: 'z',
    at: X.eastCorridorEast,
    center: LIFT.doorZ,
    width: LIFT.frameWidth,
    height: LIFT.frameHeight,
    normal: -1,
    casingKey: 'metalDark',
    thickness: 0.08,
    proud: 0.035,
  });
}

/* --- 宿舍门 -------------------------------------------------------- */

function buildDormDoor(builder, door) {
  const isBoys = door.wall === 'boys';
  const normal = isBoys ? 1 : -1; // 朝走廊
  const wallZ = door.z;
  const faceZ = wallZ + normal * 0.057;
  const leafZ = wallZ + normal * 0.03;
  const width = door.width;
  const height = door.height;

  builder.addBox('wood', width - 0.02, height - 0.02, 0.05, door.x, height / 2, leafZ);
  for (const panel of [
    { y: 0.92, h: 0.66 },
    { y: 1.68, h: 0.48 },
  ]) {
    builder.addBox('woodDark', width - 0.16, panel.h, 0.012, door.x, panel.y, faceZ + normal * 0.006);
    builder.addBox('wood', width - 0.24, panel.h - 0.05, 0.008, door.x, panel.y, faceZ + normal * 0.012);
  }
  for (const zz of [-width / 2 + 0.08, width / 2 - 0.08]) {
    builder.addBox('woodDark', 0.09, height - 0.22, 0.01, door.x + zz, height / 2, faceZ + normal * 0.008);
  }
  for (const yy of [0.18, height - 0.12]) {
    builder.addBox('woodDark', width - 0.14, 0.12, 0.01, door.x, yy, faceZ + normal * 0.008);
  }
  builder.add('brass', cylinderGeometry(0.028, 0.028, 0.05, 12), trs(door.x + 0.31, 1.03, faceZ + normal * 0.025, 0, 1, 1, 1, Math.PI / 2, 0));
  builder.add('brass', boxGeometry(0.13, 0.028, 0.036), trs(door.x + 0.25, 1.03, faceZ + normal * 0.05));
  builder.add('brassDark', boxGeometry(0.06, 0.09, 0.014), trs(door.x + 0.31, 1.55, faceZ + normal * 0.016));
  builder.add('black', cylinderGeometry(0.013, 0.013, 0.02, 8), trs(door.x + 0.31, 1.68, faceZ + normal * 0.014, 0, 1, 1, 1, Math.PI / 2, 0));
  for (const hy of [0.32, 1.05, 1.78]) {
    builder.add('metalDark', boxGeometry(0.03, 0.1, 0.014), trs(door.x - width / 2 + 0.03, hy, faceZ + normal * 0.004));
  }
  // 门洞背板（房间未建，关门后看不到；防止斜看穿帮）。
  builder.addBox('black', width, height, 0.02, door.x, height / 2, wallZ - normal * 0.07);

  addCasing(builder, {
    axis: 'x',
    at: wallZ,
    center: door.x,
    width,
    height,
    normal,
    casingKey: 'woodDark',
    thickness: 0.07,
    proud: 0.03,
  });
}

/* --- 休息室入口 ---------------------------------------------------- */

function buildLoungePortal(builder, portal) {
  const isNorth = portal.wall === 'north';
  const normal = isNorth ? -1 : 1; // 朝走廊
  const faceZ = portal.z + normal * 0.012;
  const leafW = portal.width / 2;
  const height = portal.height;

  if (portal.kind === 'side') {
    // 与休息室内部宿管门同尺寸、同款、反向的 1.0 × 2.2 m 门。
    const isNorth = portal.wall === 'north';
    const normal = isNorth ? -1 : 1;
    const leafZ = portal.z + normal * 0.03;
    const faceZ = leafZ + normal * 0.03;
    const x = portal.x;
    const w = portal.width;
    const h = portal.height;

    builder.addBox('oakShadow', w - 0.02, h - 0.02, 0.05, x, h / 2, leafZ);
    for (const panel of [
      { y: 0.82, h: 0.6 },
      { y: 1.72, h: 0.5 },
    ]) {
      builder.addBox('oakPale', w - 0.3, panel.h, 0.012, x, panel.y, faceZ + normal * 0.006);
      builder.addBox('oakShadow', w - 0.4, panel.h - 0.05, 0.008, x, panel.y, faceZ + normal * 0.012);
    }
    builder.addBox('brassDark', 0.23, 0.29, 0.02, x, 1.72, faceZ + normal * 0.02);
    builder.addBox('frostedDoor', 0.19, 0.25, 0.012, x, 1.72, faceZ + normal * 0.028);
    builder.addBox('brassDark', 0.2, 0.02, 0.02, x, 1.72, faceZ + normal * 0.034);
    // 反向：休息室内部门把手在 -x，这里镜像到 +x。
    builder.addBox('brass', 0.34, 0.05, 0.03, x + 0.18, 1.06, faceZ + normal * 0.045);
    builder.add('brass', cylinderGeometry(0.028, 0.028, 0.05, 12), trs(x + 0.34, 1.06, faceZ + normal * 0.045, 0, 1, 1, 1, Math.PI / 2));
    builder.addBox('brass', 0.12, 0.28, 0.008, x - 0.34, 1.9, faceZ + normal * 0.02);
    builder.addBox('brassDark', w - 0.1, 0.12, 0.012, x, 0.07, faceZ + normal * 0.006);

    addCasing(builder, {
      axis: 'x',
      at: portal.z,
      center: x,
      width: w,
      height: h,
      normal,
      casingKey: 'oakShadow',
      thickness: 0.07,
      proud: 0.03,
    });

    // 同款刷卡板：绿色 LED 表示已临时解锁。
    const r = portal.reader;
    const rn = isNorth ? -1 : 1;
    builder.addBox('black', 0.17, 0.26, 0.035, r.x, r.y, r.z, r.rotY);
    builder.addBox('metalDark', 0.145, 0.225, 0.012, r.x, r.y, r.z + rn * 0.024, r.rotY);
    builder.addBox('screenGlow', 0.11, 0.028, 0.005, r.x, r.y + 0.06, r.z + rn * 0.032, r.rotY);
    builder.addBox('ledGreen', 0.016, 0.016, 0.006, r.x + 0.04, r.y - 0.075, r.z + rn * 0.033);
    builder.addBox('metalDark', 0.026, 0.012, 0.006, r.x - 0.04, r.y + 0.068, r.z + rn * 0.033);
    builder.addBox('metalDark', 0.026, 0.012, 0.006, r.x - 0.04, r.y + 0.042, r.z + rn * 0.033);
    return;
  }

  if (portal.wall === 'east') {
    const faceX = portal.x + 0.012;
    for (const side of [-1, 1]) {
      const center = portal.z + side * leafW / 2;
      builder.addBox('wood', 0.06, 1.05, leafW, faceX, 0.525, center);
      builder.addBox('wood', 0.06, 0.15, leafW, faceX, 1.125, center);
      builder.addBox('wood', 0.06, 0.15, leafW, faceX, height - 0.075, center);
      for (const zz of [-leafW / 2 + 0.075, leafW / 2 - 0.075]) {
        builder.addBox('wood', 0.06, 1.05, 0.15, faceX, 1.725, center + zz);
      }
      builder.addBox('woodDark', 0.012, 0.68, leafW - 0.32, faceX + 0.035, 0.55, center);
      builder.addBox('wood', 0.008, 0.6, leafW - 0.42, faceX + 0.042, 0.55, center);
      builder.addBox('frostedWarm', 0.014, 1.04, leafW - 0.3, faceX + 0.03, 1.74, center, 0, { cast: false });
      for (const zz of [-leafW / 2 + 0.32, 0, leafW / 2 - 0.32]) {
        builder.addBox('woodDark', 0.02, 1.04, 0.032, faceX + 0.04, 1.74, center + zz);
      }
      builder.addBox('woodDark', 0.02, 0.032, leafW - 0.3, faceX + 0.04, 1.74, center);
      builder.addBox('woodDark', 0.02, 0.032, leafW - 0.3, faceX + 0.04, 1.48, center);
      builder.add('warmPanel', planeGeometry(leafW - 0.34, 0.96), trs(faceX + 0.01, 1.74, center, Math.PI / 2));
      builder.add('brass', cylinderGeometry(0.026, 0.026, 0.62, 10), trs(faceX + 0.09, 1.1, center + side * (leafW / 2 - 0.2)));
      builder.add('brassDark', boxGeometry(0.02, 0.7, 0.06), trs(faceX + 0.065, 1.1, center + side * (leafW / 2 - 0.2)));
      builder.add('brass', cylinderGeometry(0.021, 0.021, leafW - 0.34, 10), trs(faceX + 0.07, 1.02, center, 0, 1, 1, 1, Math.PI / 2));
      builder.add('brassDark', boxGeometry(0.04, 0.09, 0.016), trs(faceX + 0.045, 1.0, center + side * (leafW / 2 - 0.11)));
      builder.addBox('brassDark', 0.012, 0.16, leafW - 0.34, faceX + 0.035, 0.18, center);
    }
    builder.addBox('black', 0.012, height - 0.05, 0.012, faceX - 0.012, height / 2, portal.z);
    builder.addBox('brassDark', 0.05, 0.16, 0.5, faceX + 0.01, height + 0.12, portal.z);
    addCasing(builder, {
      axis: 'z',
      at: portal.x,
      center: portal.z,
      width: portal.width,
      height,
      normal: 1,
      casingKey: 'wood',
      thickness: 0.12,
      proud: 0.045,
    });
    return;
  }

  for (const side of [-1, 1]) {
    const center = portal.x + side * leafW / 2;
    // 门框：下裙板、中横档、上横档、两侧竖梃。
    builder.addBox('wood', leafW, 1.05, 0.06, center, 0.525, faceZ);
    builder.addBox('wood', leafW, 0.15, 0.06, center, 1.125, faceZ);
    builder.addBox('wood', leafW, 0.15, 0.06, center, height - 0.075, faceZ);
    for (const zz of [-leafW / 2 + 0.075, leafW / 2 - 0.075]) {
      builder.addBox('wood', 0.15, 1.05, 0.06, center + zz, 1.725, faceZ);
    }
    builder.addBox('woodDark', leafW - 0.32, 0.68, 0.012, center, 0.55, faceZ + normal * 0.035);
    builder.addBox('wood', leafW - 0.42, 0.6, 0.008, center, 0.55, faceZ + normal * 0.042);
    builder.addBox('frostedWarm', leafW - 0.3, 1.04, 0.014, center, 1.74, faceZ + normal * 0.03, 0, { cast: false });
    for (const zz of [-leafW / 2 + 0.32, 0, leafW / 2 - 0.32]) {
      builder.addBox('woodDark', 0.032, 1.04, 0.02, center + zz, 1.74, faceZ + normal * 0.04);
    }
    builder.addBox('woodDark', leafW - 0.3, 0.032, 0.02, center, 1.74, faceZ + normal * 0.04);
    builder.addBox('woodDark', leafW - 0.3, 0.032, 0.02, center, 1.48, faceZ + normal * 0.04);
    builder.add('warmPanel', planeGeometry(leafW - 0.34, 0.96), trs(center, 1.74, faceZ + normal * 0.01, isNorth ? Math.PI : 0));
    builder.add('brass', cylinderGeometry(0.026, 0.026, 0.62, 10), trs(center + side * (leafW / 2 - 0.2), 1.1, faceZ + normal * 0.09));
    builder.add('brassDark', boxGeometry(0.06, 0.7, 0.02), trs(center + side * (leafW / 2 - 0.2), 1.1, faceZ + normal * 0.065));
    builder.add('brass', cylinderGeometry(0.021, 0.021, leafW - 0.34, 10), trs(center, 1.02, faceZ + normal * 0.07, 0, 1, 1, 1, 0, Math.PI / 2));
    builder.add('brassDark', boxGeometry(0.016, 0.09, 0.04), trs(center + side * (leafW / 2 - 0.11), 1.0, faceZ + normal * 0.045));
    builder.addBox('brassDark', leafW - 0.34, 0.16, 0.012, center, 0.18, faceZ + normal * 0.035);
  }
  builder.addBox('black', 0.012, height - 0.05, 0.012, portal.x, height / 2, faceZ - normal * 0.012);
  builder.addBox('brassDark', 0.5, 0.16, 0.05, portal.x, height + 0.12, faceZ + normal * 0.01);

  addCasing(builder, {
    axis: 'x',
    at: portal.z,
    center: portal.x,
    width: portal.width,
    height,
    normal,
    casingKey: 'wood',
    thickness: 0.12,
    proud: 0.045,
  });
}

/* --- 灯具 / 光池 --------------------------------------------------- */

function buildFixtures(builder) {
  for (const fixture of FIXTURES) {
    const alongZ = Math.abs(fixture.x - 50.7) < 0.6 && fixture.z > 10;
    const length = alongZ ? 2.0 : 2.2;
    const width = 0.22;
    builder.addBox('metalDark', alongZ ? width : length, 0.06, alongZ ? length : width, fixture.x, H - 0.05, fixture.z);
    builder.add(
      'fixtureGlow',
      uvScaledPlane(alongZ ? 0.12 : length - 0.12, alongZ ? length - 0.12 : 0.12, 1),
      trs(fixture.x, H - 0.085, fixture.z, 0, 1, 1, 1, Math.PI / 2),
      { cast: false },
    );
    for (const side of [-1, 1]) {
      builder.add('metalDark', cylinderGeometry(0.006, 0.006, 0.05, 5), trs(
        fixture.x + (alongZ ? 0 : side * (length / 2 - 0.1)),
        H - 0.085,
        fixture.z + (alongZ ? side * (length / 2 - 0.1) : 0),
      ));
    }
  }

  // 电梯厅小灯（门内空间不建）。
  builder.addBox('metalDark', 0.36, 0.04, 0.16, 50.7, H - 0.03, LIFT.doorZ);
  builder.add('fixtureWarm', planeGeometry(0.3, 0.1), trs(50.7, H - 0.055, LIFT.doorZ, 0, 1, 1, 1, Math.PI / 2), { cast: false });

  // 楼梯间顶灯（黑色渐变前最后一盏可见灯）。
  builder.addBox('metalDark', 0.3, 0.05, 0.3, 54.0, H - 0.04, 22.8);
  builder.add('fixtureWarm', planeGeometry(0.22, 0.22), trs(54.0, H - 0.07, 22.8, 0, 1, 1, 1, Math.PI / 2), { cast: false });
}

function buildGlows(builder) {
  const floorGlow = (key, x, z, width, depth) => {
    builder.add(key, planeGeometry(width, depth), trs(x, 0.006, z, 0, 1, 1, 1, -Math.PI / 2), { cast: false, receive: false });
  };
  for (const fixture of FIXTURES) {
    if (fixture.kind === 'warm') floorGlow('warmGlow', fixture.x, fixture.z, 2.2, 3.0);
    else floorGlow('coolGlow', fixture.x, fixture.z, 2.4, 2.4);
  }
  for (const portal of LOUNGE_PORTALS) {
    if (portal.wall === 'east') {
      floorGlow('warmGlow', portal.x + 0.55, portal.z, 1.6, 2.8);
    } else {
      floorGlow('warmGlow', portal.x, portal.z + (portal.wall === 'north' ? -0.55 : 0.55), 2.8, 1.6);
    }
  }
  floorGlow('warmGlow', 50.7, LIFT.doorZ, 1.4, 1.4);
}

/* --- 代理 / 交互物 -------------------------------------------------- */

function addProxy(materials, hits, { id, x, y, z, hx, hy, hz, ry = 0 }) {
  const mesh = new THREE.Mesh(boxGeometry(hx * 2, hy * 2, hz * 2), materials.hit);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.name = `hit:${id}`;
  mesh.userData.hitId = id;
  hits.add(mesh);
  return mesh;
}

export /* --- N 杂物间门（接入已有的 storage 场景） ------------------------- */

function buildStorageDoor(builder) {
  const { doorX, width, height } = STORAGE;
  const z = Z.storageSouth;
  builder.addBox('black', width - 0.04, height - 0.04, 0.02, doorX, height / 2, z - 0.06);
  builder.addBox('metal', width - 0.04, height - 0.06, 0.05, doorX, height / 2, z + 0.03);
  for (const y of [0.75, 1.45]) {
    builder.addBox('metalDark', width - 0.16, 0.025, 0.012, doorX, y, z + 0.06);
  }
  builder.addBox('metalDark', width - 0.16, 0.18, 0.01, doorX, 0.14, z + 0.06);
  builder.addBox('metalDark', 0.06, 0.06, 0.08, doorX + width / 2 - 0.14, 1.03, z + 0.07);
  builder.addBox('metalDark', 0.12, 0.03, 0.03, doorX + width / 2 - 0.14, 1.0, z + 0.09);
  builder.addBox('metalDark', 0.12, 0.03, 0.03, doorX + width / 2 - 0.14, 1.06, z + 0.09);
  builder.addBox('brassDark', 0.22, 0.1, 0.02, doorX, 1.74, z + 0.06);
}

export function buildRoom(builder, materials) {
  corridorFloors(builder);
  corridorCeilings(builder);
  buildNorthCorridorWalls(builder);
  buildSouthCorridorWalls(builder);
  buildEastCorridorWalls(builder);

  for (const door of DORM_DOORS) buildDormDoor(builder, door);
  for (const portal of LOUNGE_PORTALS) buildLoungePortal(builder, portal);

  buildFixtures(builder);
  buildGlows(builder);
  buildStorageDoor(builder);
  const core = buildCore(builder, materials);

  const hits = new THREE.Group();
  hits.name = 'residence-hits';
  const proxies = [];

  for (const door of DORM_DOORS) {
    const isBoys = door.wall === 'boys';
    const portal = Boolean(door.portal);
    proxies.push({
      id: door.id,
      label: door.label,
      locked: Boolean(door.locked),
      portal,
      sceneId: door.sceneId,
      entrance: portal ? 'b10' : undefined,
      message: door.message,
      prompt: portal ? '进入宿舍' : '暂未开放',
      mesh: addProxy(materials, hits, {
        id: door.id,
        x: door.x,
        y: 1.05,
        z: door.z + (isBoys ? 0.09 : -0.09),
        hx: door.width / 2,
        hy: 1.05,
        hz: 0.04,
      }),
    });
  }
  proxies.push({
    id: STORAGE.id,
    label: STORAGE.label,
    locked: false,
    portal: true,
    sceneId: 'storage',
    entrance: 'north',
    message: '进入 N 杂物间',
    prompt: '进入杂物间',
    mesh: addProxy(materials, hits, {
      id: STORAGE.id,
      x: STORAGE.doorX,
      y: 1.1,
      z: STORAGE.z1 + 0.09,
      hx: STORAGE.width / 2,
      hy: 1.1,
      hz: 0.05,
    }),
  });
  for (const door of [SUITES.male.shower, SUITES.male.wc, SUITES.female.shower, SUITES.female.wc]) {
    const isNorth = door.side === 'north';
    proxies.push({
      id: `door.${door.id}`,
      label: door.label,
      locked: true,
      message: `${door.label} · 预留空间，暂未开放`,
      prompt: '预留空间',
      mesh: addProxy(materials, hits, {
        id: `door.${door.id}`,
        x: door.doorX,
        y: 1.1,
        z: door.doorZ + (isNorth ? -0.09 : 0.09),
        hx: 0.5,
        hy: 1.1,
        hz: 0.05,
      }),
    });
  }
  proxies.push({
    id: 'elevator.call',
    label: '电梯呼叫面板',
    locked: true,
    message: '电梯 · 需管理员刷卡',
    prompt: '需刷卡',
    mesh: addProxy(materials, hits, {
      id: 'elevator.call',
      x: LIFT.callX - 0.04,
      y: LIFT.callY,
      z: LIFT.callZ,
      hx: 0.05,
      hy: 0.14,
      hz: 0.08,
    }),
  });
  for (const portal of LOUNGE_PORTALS) {
    const east = portal.wall === 'east';
    const isNorth = portal.wall === 'north';
    proxies.push({
      id: portal.id,
      label: portal.label,
      entrance: portal.entrance,
      locked: false,
      portal: true,
      sceneId: 'lounge',
      message: '进入休息室',
      mesh: addProxy(materials, hits, {
        id: portal.id,
        x: portal.x + (east ? 0.06 : 0),
        y: portal.height / 2,
        z: portal.z + (east ? 0 : (isNorth ? -0.06 : 0.06)),
        hx: east ? 0.05 : portal.width / 2,
        hy: portal.height / 2,
        hz: east ? portal.width / 2 : 0.05,
      }),
    });
  }

  return {
    hits,
    proxies,
    gates: core.gates,
    stairTransit: core.stairTransit,
    interactables: [core.stairTransit.item],
  };
}

/* --- 碰撞 ---------------------------------------------------------- */

export function roomColliders() {
  const boxes = [];
  const box = (x, z, hx, hz, rot = 0) => boxes.push({ x, z, hx, hz, rot });

  // 北走廊北墙：B10 与 N 杂物间门都关闭；B10 / 杂物间通过场景门进入。
  box((X.west + X.east) / 2, Z.corridorNorth + 0.06, (X.east - X.west) / 2, 0.06);
  // 北走廊南墙：男淋浴/男厕门全部关闭，整面实墙；49.44–51.9 是东走廊开口。
  box((X.west + X.innerEast) / 2, Z.corridorSouth - 0.06, (X.innerEast - X.west) / 2, 0.06);
  box((X.eastCorridorEast + X.east) / 2, Z.corridorSouth - 0.06, (X.east - X.eastCorridorEast) / 2, 0.06);

  // 南走廊北墙：女淋浴/女厕门关闭，整面实墙；49.44–51.9 是东走廊开口。
  // x 51.9–56.1 不再有北墙，那里是楼梯间。
  box((X.west + X.innerEast) / 2, Z.innerSouth + 0.06, (X.innerEast - X.west) / 2, 0.06);

  // 南走廊南墙：女生门全部关闭；x 51.9–64 是楼梯井南墙。
  box((X.west + STAIR.x0) / 2, Z.girlsNorth + 0.06, (STAIR.x0 - X.west) / 2, 0.06);
  box((STAIR.x0 + STAIR.x1) / 2, Z.girlsNorth + 0.06, (STAIR.x1 - STAIR.x0) / 2, 0.06);

  // 东走廊西墙、东墙（电梯门关闭；z 21.3–24.5 是楼梯间开口）。
  box(X.innerEast - 0.06, (Z.corridorSouth + Z.innerSouth) / 2, 0.06, (Z.innerSouth - Z.corridorSouth) / 2);
  box(X.eastCorridorEast + 0.06, (Z.corridorSouth + STAIR.z0) / 2, 0.06, (STAIR.z0 - Z.corridorSouth) / 2);

  // 铁门两侧暗盒：防止玩家从侧面穿过滑动机构。
  for (const gate of GATES) {
    const depth = gate.width / 2 + 0.12;
    box(gate.x, gate.z0 - depth / 2, 0.12, depth / 2);
    box(gate.x, gate.z1 + depth / 2, 0.12, depth / 2);
  }



  // 楼梯井：北墙（电梯南侧到东端）、东墙、梯口第一级踏步。
  box((X.eastCorridorEast + STAIR.x1) / 2, STAIR.z0 + 0.06, (STAIR.x1 - X.eastCorridorEast) / 2, 0.06);
  box(STAIR.x1 + 0.06, (STAIR.z0 + STAIR.z1) / 2, 0.06, (STAIR.z1 - STAIR.z0) / 2);
  box(STAIR.landingX, (STAIR.z0 + STAIR.z1) / 2, 0.05, (STAIR.z1 - STAIR.z0) / 2);

  // 西端封墙；南走廊东端由楼梯间东墙承担。
  box(X.west - 0.06, (Z.corridorNorth + Z.corridorSouth) / 2, 0.06, (Z.corridorSouth - Z.corridorNorth) / 2);
  box(X.west - 0.06, (Z.southCorridor + Z.girlsNorth) / 2, 0.06, (Z.girlsNorth - Z.southCorridor) / 2);
  box(X.east + 0.06, (Z.corridorNorth + Z.corridorSouth) / 2, 0.06, (Z.corridorSouth - Z.corridorNorth) / 2);

  return [...boxes, ...coreColliders()];
}

export { buildCore, coreColliders };
export { addProxy };
