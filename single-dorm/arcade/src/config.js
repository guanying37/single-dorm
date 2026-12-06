/* ------------------------------------------------------------------ *
 * 地下游戏厅 — 尺寸、陈设、机位与设备布置的唯一事实来源。
 *
 * 19.2 × 10.6 m ≈ 203.5 m²，净高 3.9 m。原点在房间中心：
 * +X 向东，+Z 向南。主入口在南墙偏东；北墙为完整封墙。
 * 所有构建器只读这里的数字。
 * ------------------------------------------------------------------ */

const DEG = Math.PI / 180;

export const ROOM = Object.freeze({
  width: 19.2,
  depth: 10.6,
  height: 3.9,
  wallThickness: 0.32,
  eyeHeight: 1.8,
  playerRadius: 0.3,
  floorY: 0.012,
});

export const START = Object.freeze({
  x: 4.8,
  z: 4.26,
  yaw: 0.3,
  pitch: -0.012,
  fov: 72,
});

export const MOVE = Object.freeze({
  walkSpeed: 3.6,
  runSpeed: 6.8,
  acceleration: 16.0,
  lookSensitivity: 0.0022,
  pitchLimit: 82 * DEG,
  /* 固定眼高，只允许毫米级步伐起伏与横摆；不产生侧倾。 */
  bobHeight: 0.008,
  bobFrequency: 7.2,
  bobSway: 0.006,
});

export const INTERACTION = Object.freeze({ range: 3.6 });

export const DOORS = Object.freeze({
  main: Object.freeze({
    id: 'door.main',
    label: '正门',
    wall: 'south',
    x: 4.8,
    z: ROOM.depth / 2,
    width: 2.6,
    height: 2.72,
    throb: 0.1,
  }),
});

/* 两扇旧采光窗只保留封死的窗框与木板，不透光，也不留室内外可视缝。 */
export const SEALED_WINDOWS = Object.freeze([
  Object.freeze({
    id: 'window.south',
    wall: 'south',
    x: -3.15,
    y: 2.72,
    z: ROOM.depth / 2 - 0.008,
    width: 2.1,
    height: 1.0,
    tilt: -1.5 * DEG,
    planks: 6,
  }),
  Object.freeze({
    id: 'window.east',
    wall: 'east',
    x: ROOM.width / 2 - 0.008,
    y: 2.76,
    z: -4.32,
    width: 1.8,
    height: 0.94,
    tilt: 1.2 * DEG,
    planks: 5,
  }),
]);

const CAB_WIDTH = 0.86;
const CAB_DEPTH = 0.8;

/* 15 台街机柜：北墙 5、西墙 5、中部岛式 5。朝向按 +Z 为正面约定。 */
export const CABINETS = Object.freeze([
  ...[-6.2, -5.2, -4.2, -3.2, -2.2].map((x, index) => Object.freeze({
    id: `cab.n${index + 1}`,
    x,
    z: -4.78,
    rot: 0,
    variant: index % 3,
    lit: index % 5,
    width: CAB_WIDTH,
    depth: CAB_DEPTH,
    row: 'north',
  })),
  ...[-3.4, -2.4, -1.4, -0.4, 0.6].map((z, index) => Object.freeze({
    id: `cab.w${index + 1}`,
    x: -8.98,
    z,
    rot: Math.PI / 2,
    variant: (index + 1) % 3,
    lit: (index + 2) % 5,
    width: CAB_WIDTH,
    depth: CAB_DEPTH,
    row: 'west',
  })),
  ...[-1.2, -0.2, 0.8, 1.8, 2.8].map((x, index) => Object.freeze({
    id: `cab.c${index + 1}`,
    x,
    z: 1.86,
    rot: 0,
    variant: (index + 2) % 3,
    lit: (index + 4) % 5,
    width: CAB_WIDTH,
    depth: CAB_DEPTH,
    row: 'center',
  })),
]);

export const DANCE = Object.freeze({
  id: 'dance',
  x: -4.72,
  z: -2.02,
  rot: 0,
  width: 1.92,
  depth: 2.26,
  height: 2.82,
});

export const RACERS = Object.freeze([
  Object.freeze({
    id: 'racer.left',
    x: 2.0,
    z: -3.12,
    rot: Math.PI,
    width: 1.32,
    depth: 2.02,
  }),
  Object.freeze({
    id: 'racer.right',
    x: 4.65,
    z: -3.12,
    rot: Math.PI,
    width: 1.32,
    depth: 2.02,
  }),
]);

export const CLAWS = Object.freeze([
  Object.freeze({
    id: 'claw.1',
    x: 8.98,
    z: -2.92,
    rot: -Math.PI / 2,
    tint: 0,
  }),
  Object.freeze({
    id: 'claw.2',
    x: 8.98,
    z: -1.3,
    rot: -Math.PI / 2,
    tint: 1,
  }),
  Object.freeze({
    id: 'claw.3',
    x: 8.98,
    z: 0.32,
    rot: -Math.PI / 2,
    tint: 2,
  }),
]);

export const CLAW = Object.freeze({
  width: 1.02,
  depth: 0.94,
  height: 2.02,
});

export const JUKEBOX = Object.freeze({
  id: 'jukebox',
  x: -1.2,
  z: 4.42,
  rot: Math.PI,
  width: 1.08,
  depth: 0.72,
  height: 1.66,
});

export const SOFAS = Object.freeze([
  Object.freeze({
    id: 'sofa.south',
    x: -4.8,
    z: 4.66,
    rot: Math.PI,
    width: 2.6,
    depth: 0.96,
    leather: 'oxblood',
  }),
  Object.freeze({
    id: 'sofa.west',
    x: -8.72,
    z: 3.05,
    rot: Math.PI / 2,
    width: 2.05,
    depth: 0.92,
    leather: 'amber',
  }),
]);

export const TABLE = Object.freeze({
  id: 'table.coffee',
  x: -4.86,
  z: 3.28,
  width: 1.28,
  depth: 0.72,
  height: 0.46,
});

export const CHANGER = Object.freeze({
  id: 'token-changer',
  x: 1.42,
  z: 4.7,
  rot: Math.PI,
  width: 0.68,
  depth: 0.46,
  height: 1.72,
});

export const CASHIER = Object.freeze({
  id: 'cashier',
  x: 8.18,
  z: 4.25,
  width: 2.22,
  depth: 0.82,
  height: 1.06,
  rot: Math.PI,
});

export const SECURITY_RACK = Object.freeze({
  x: 9.16,
  y: 2.38,
  z: 4.7,
  rot: -3 * Math.PI / 4,
});

export const CASHIER_CAM = Object.freeze({
  x: 9.08,
  y: 3.52,
  z: 4.62,
  yaw: -1.98,
  pitch: 0.52,
});

/* 四路监控覆盖正门、收银台与两段机列；红灯共享脉冲材质。 */
export const CAMERAS = Object.freeze([
  Object.freeze({
    id: 'cam.main',
    x: 4.8,
    y: 3.58,
    z: 4.96,
    yaw: Math.PI,
    pitch: 0.5,
    label: '主入口',
  }),
  Object.freeze({
    id: 'cam.cashier',
    x: CASHIER_CAM.x,
    y: CASHIER_CAM.y,
    z: CASHIER_CAM.z,
    yaw: CASHIER_CAM.yaw,
    pitch: CASHIER_CAM.pitch,
    label: '收银台',
  }),
  Object.freeze({
    id: 'cam.northwest',
    x: -8.2,
    y: 3.58,
    z: -4.92,
    yaw: 1.15,
    pitch: 0.5,
    label: '北侧机列',
  }),
  Object.freeze({
    id: 'cam.northeast',
    x: 7.4,
    y: 3.58,
    z: -4.92,
    yaw: 0.23,
    pitch: 0.46,
    label: '东侧奖品区',
  }),
]);

export const CEILING = Object.freeze({
  joists: Object.freeze([-3.45, 0, 3.45]),
  acs: Object.freeze([
    Object.freeze({ x: -6.4, z: -3.55 }),
    Object.freeze({ x: 6.4, z: -3.55 }),
    Object.freeze({ x: -6.4, z: 3.55 }),
    Object.freeze({ x: 6.4, z: 3.55 }),
  ]),
  ledSign: Object.freeze({
    x: 0.55,
    y: 3.02,
    z: 0.45,
    width: 3.6,
    height: 0.86,
    tilt: 2 * DEG,
  }),
  ducts: Object.freeze([
    Object.freeze({ id: 'duct.long', axis: 'x', along: 0, cross: 2.82, y: 3.38, width: 0.92, height: 0.62, length: 18.6 }),
    Object.freeze({ id: 'duct.short', axis: 'z', along: -6.98, cross: 0, y: 3.46, width: 0.72, height: 0.46, length: 8.6 }),
  ]),
  pipes: Object.freeze([
    Object.freeze({ id: 'pipe.pink', axis: 'x', cross: -4.72, y: 3.47, radius: 0.082, length: 18.4, neon: 'pink' }),
    Object.freeze({ id: 'pipe.cyan', axis: 'x', cross: 4.78, y: 3.55, radius: 0.064, length: 18.4, neon: 'cyan' }),
    Object.freeze({ id: 'pipe.cross', axis: 'z', cross: -7.72, y: 3.28, radius: 0.07, length: 9.6, neon: 'violet' }),
  ]),
  spotFixtures: Object.freeze([
    Object.freeze({ x: -5.3, z: -1.35, targetX: -5.1, targetZ: -3.9 }),
    Object.freeze({ x: 0.6, z: -0.5, targetX: 0.4, targetZ: 2.0 }),
    Object.freeze({ x: 7.1, z: 0.5, targetX: 8.7, targetZ: -1.3 }),
  ]),
});

/* --- 墙面装饰位置 -------------------------------------------------- */

export const WALL_ART = Object.freeze({
  pixelCreature: Object.freeze({
    wall: 'north',
    x: -4.55,
    y: 2.47,
    z: -5.275,
    cell: 0.135,
    cols: 13,
    rows: 8,
    palette: ['pink', 'cyan'],
  }),
  orbit: Object.freeze({
    wall: 'south',
    x: -7.3,
    y: 2.88,
    z: 5.275,
    radius: 0.76,
    palette: ['violet', 'pink'],
  }),
  burst: Object.freeze({
    wall: 'east',
    x: 9.575,
    y: 2.72,
    z: -1.35,
    radius: 0.9,
    palette: ['cyan', 'blue'],
  }),
  mainGate: Object.freeze({
    wall: 'south',
    x: 4.8,
    y: 3.22,
    z: 5.245,
    width: 2.8,
  }),
});

export const MESH_WALL = Object.freeze({
  wall: 'south',
  x: -7.55,
  y: 1.28,
  z: 5.26,
  width: 3.02,
  height: 1.86,
});

export const CRTS = Object.freeze([
  Object.freeze({ id: 'crt.n1', wall: 'north', x: -7.18, y: 2.06, z: -5.24, size: 0.72, rot: 0, tilt: -0.02 }),
  Object.freeze({ id: 'crt.n2', wall: 'north', x: -1.18, y: 1.98, z: -5.24, size: 0.58, rot: 0, tilt: 0.03 }),
  Object.freeze({ id: 'crt.w1', wall: 'west', x: -9.54, y: 2.3, z: -4.12, size: 0.64, rot: Math.PI / 2, tilt: -0.02 }),
  Object.freeze({ id: 'crt.s1', wall: 'south', x: -0.82, y: 2.2, z: 5.24, size: 0.62, rot: Math.PI, tilt: 0.025 }),
  Object.freeze({ id: 'crt.e1', wall: 'east', x: 9.54, y: 2.42, z: 1.56, size: 0.7, rot: -Math.PI / 2, tilt: -0.02 }),
  Object.freeze({ id: 'crt.hang1', wall: 'hang', x: -1.45, y: 2.42, z: -1.72, size: 0.56, rot: 0.34, tilt: 0.02, hang: true }),
  Object.freeze({ id: 'crt.hang2', wall: 'hang', x: 6.28, y: 2.34, z: 1.68, size: 0.5, rot: -0.62, tilt: -0.015, hang: true }),
]);

/* 沿墙 CRT / 监控屏挂架高度与俯角，供贴墙安装辅助函数使用。 */
export const RACK_CRTS = Object.freeze([
  Object.freeze({ id: 'rack.1', x: 9.238, y: 2.78, z: 4.382, size: 0.48 }),
  Object.freeze({ id: 'rack.2', x: 8.832, y: 2.78, z: 4.788, size: 0.46 }),
  Object.freeze({ id: 'rack.3', x: 9.035, y: 2.12, z: 4.585, size: 0.42 }),
]);

export const TRASH = Object.freeze([
  Object.freeze({ id: 'can.1', x: -4.58, y: TABLE.height + 0.002, z: 3.19, ry: 0.4, color: 0x87b5b0 }),
  Object.freeze({ id: 'can.2', x: -4.98, y: TABLE.height + 0.002, z: 3.34, ry: -0.7, color: 0xb07d68 }),
  Object.freeze({ id: 'can.3', x: -4.2, y: TABLE.height + 0.002, z: 3.42, ry: 1.2, color: 0xa0a3ab }),
  Object.freeze({ id: 'bottle.1', x: -5.3, y: TABLE.height + 0.002, z: 3.15, ry: 0.2 }),
]);

export const FLOOR = Object.freeze({
  tile: 1.2,
  seamGlow: 0x7b33ff,
  reflectionOpacity: 0.74,
});

export const COLORS = Object.freeze({
  pink: 0xff2f8e,
  blue: 0x22c8ff,
  cyan: 0x55f4ff,
  violet: 0xa34dff,
  acid: 0xb6ff3a,
  warm: 0xffa13d,
  red: 0xff2a2a,
});
