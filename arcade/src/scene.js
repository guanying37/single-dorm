import * as THREE from 'three';
import { ROOM, START, CEILING, CABINETS, RACERS, CLAWS, DANCE, JUKEBOX, SOFAS, TABLE, CASHIER, CHANGER } from './config.js';
import { CollisionWorld } from '../../shared/collision.js';
import { disposeObject } from '../../shared/utils.js';
import { createTextureSet } from './textures.js';
import { createMaterials } from './materials.js';
import { buildRoom, roomColliders } from './room.js';
import { buildDecor } from './decor.js';
import { buildMachines, machineColliders } from './machines.js';
import { StaticBuilder } from '../../shared/utils.js';

/* ------------------------------------------------------------------ *
 * 地下游戏厅 —— 场景工厂。
 *
 * 负责：房间 / 设备 / 装饰几何装配；黑铁、水泥与霓虹的灯光和反射；
 * 地砖的镜面反射层；碰撞体；屏幕 / 监控灯 / 尘埃动画；资源回收。
 * 不拥有 DOM，也不产生音频。
 * ------------------------------------------------------------------ */

const NON_CASTING = /^static:(wall|wallDark|ceiling|brick|arcadeScreen|marquee|cabinetGlass|frostedGlass|screenGlass|crtScreen|screenGlow|glow|neon|led)/;
const TRANSPARENT_OVERLAY = /^static:(glow|screenGlow|cabinetGlass|frostedGlass|screenGlass)/;

const MIRROR_SOURCES = [
  ['static:neonPink', 0.66],
  ['static:neonBlue', 0.59],
  ['static:neonCyan', 0.56],
  ['static:neonViolet', 0.61],
  ['static:neonWarm', 0.49],
  ['static:ledMatrix', 0.33],
  ['static:arcadeScreen', 0.37],
];

export class ArcadeScene {
  constructor({ renderer = null, maxAnisotropy = 8 } = {}) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050409);
    this.scene.fog = new THREE.FogExp2(0x07050c, 0.022);
    this.root = new THREE.Group();
    this.root.name = 'underground-arcade';
    this.scene.add(this.root);

    this.textures = createTextureSet(maxAnisotropy);
    this.materials = createMaterials(this.textures);

    this.builder = new StaticBuilder();
    this.room = buildRoom(this.builder);
    this.root.add(this.room.root);
    buildMachines(this.builder);
    this.decor = buildDecor(this.builder);

    this.batches = this.builder.flush(this.root, this.materials, 'arcade-static');
    this.room.floor.material = this.materials.floor;
    this._configureMeshes();
    this._buildMirrorLayer();

    this._setupEnvironment();
    this._setupLights();
    this._setupCollision();
    this._setupContactShadows();
    this._setupDust();

    this.shadowDirty = true;
    this.elapsed = 0;
    this._flickerSeed = 0;
    this.scene.updateMatrixWorld(true);

    if (this.renderer) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.cameraHome = {
      x: START.x,
      y: ROOM.eyeHeight,
      z: START.z,
      yaw: START.yaw,
      pitch: START.pitch,
      fov: START.fov,
    };

    this.interactables = [];
    this.interactiveById = new Map();
    this.interactiveMeshes = [];
    this.hotspotMeshes = [];
    this.hotspotById = new Map();

    this.stats = {
      batches: this.batches.group.children.length,
      triangles: this.batches.triangles + this.mirrorTriangles,
      lights: this.lights.all.length,
      cabinets: CABINETS.length,
      racers: RACERS.length,
      claws: CLAWS.length,
    };
  }

  _configureMeshes() {
    for (const mesh of this.batches.group.children) {
      const name = mesh.name || '';
      if (NON_CASTING.test(name)) mesh.castShadow = false;
      if (TRANSPARENT_OVERLAY.test(name) || name === 'static:arcadeScreen') {
        mesh.renderOrder = 5;
      }
      if (name === 'static:cabinetGlass' || name === 'static:frostedGlass' || name === 'static:screenGlass') {
        mesh.renderOrder = 4;
        mesh.castShadow = false;
      }
      if (name === 'static:crtScreen') {
        mesh.castShadow = false;
      }
      if (name.includes('glow') && mesh.material) {
        mesh.material.depthWrite = false;
        mesh.castShadow = false;
      }
      if (name === 'static:ledMatrix' || name === 'static:arcadeScreen' || name === 'static:marquee') {
        mesh.castShadow = false;
      }
    }
    this.room.floor.renderOrder = 1;
    this.room.floor.castShadow = false;
    this.room.floor.receiveShadow = true;
  }

  /**
   * 地砖反射：把几条最亮的霓虹 / 屏幕几何沿地砖平面镜像到地下，
   * 半透明黑地砖叠在上面。比全屏 Reflector 便宜，也比环境贴图更接近
   * “霓虹落进地面”的方向感。
   */
  _buildMirrorLayer() {
    this.reflectionRoot = new THREE.Group();
    this.reflectionRoot.name = 'arcade-floor-reflection';
    let mirrorTriangles = 0;

    for (const [name, opacity] of MIRROR_SOURCES) {
      const source = this.batches.group.getObjectByName(name);
      if (!source?.geometry || !source?.material) continue;
      const material = new THREE.MeshBasicMaterial({
        color: source.material.color ? source.material.color.clone() : new THREE.Color(0xffffff),
        map: source.material.map ?? null,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: true,
      });
      const mirror = new THREE.Mesh(source.geometry, material);
      mirror.name = `reflection:${name}`;
      mirror.scale.y = -1;
      mirror.position.y = ROOM.floorY * 2;
      mirror.matrixAutoUpdate = true;
      mirror.castShadow = false;
      mirror.receiveShadow = false;
      mirror.renderOrder = 0;
      mirror.frustumCulled = false;
      this.reflectionRoot.add(mirror);
      const indexCount = source.geometry.index ? source.geometry.index.count : source.geometry.attributes.position.count;
      mirrorTriangles += indexCount / 3;
    }

    this.root.add(this.reflectionRoot);
    this.mirrorTriangles = mirrorTriangles;
  }

  _setupEnvironment() {
    if (!this.renderer) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    this.environmentTarget = pmrem.fromEquirectangular(this.textures.environment);
    this.scene.environment = this.environmentTarget.texture;
    this.scene.environmentIntensity = 0.95;
    pmrem.dispose();
  }

  _setupLights() {
    const lights = new THREE.Group();
    lights.name = 'arcade-lights';
    const all = [];

    const hemisphere = new THREE.HemisphereLight(0x77658e, 0x120811, 0.64);
    const ambient = new THREE.AmbientLight(0x584a69, 0.48);
    lights.add(hemisphere, ambient);
    all.push(hemisphere, ambient);

    // 唯一的投影主光：顶棚正上方垂直向下，影子落在设备脚下。
    const key = new THREE.DirectionalLight(0xd6e9ff, 1.28);
    key.position.set(0, 20, 0);
    key.target.position.set(0, 0, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -11.5;
    key.shadow.camera.right = 11.5;
    key.shadow.camera.top = 7.2;
    key.shadow.camera.bottom = -7.2;
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 34;
    key.shadow.camera.up.set(0, 0, 1);
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.025;
    lights.add(key, key.target);
    all.push(key, key.target);

    const pointPink = new THREE.PointLight(0xff2f8e, 36, 9.2, 1.7);
    pointPink.position.set(-5.8, 2.55, -1.25);
    const pointCyan = new THREE.PointLight(0x2bd7ff, 27, 8.4, 1.65);
    pointCyan.position.set(7.5, 2.25, -1.0);
    const pointViolet = new THREE.PointLight(0xa34dff, 30, 8.8, 1.7);
    pointViolet.position.set(0.4, 2.6, 1.2);
    const pointWarm = new THREE.PointLight(0xffa13d, 23, 5.6, 1.8);
    pointWarm.position.set(-1.2, 2.6, 3.9);
    const pointCool = new THREE.PointLight(0x8cecff, 21, 6.6, 1.65);
    pointCool.position.set(0.55, 2.48, 0.45);
    const pointEntrance = new THREE.PointLight(0xff5fa8, 18, 5.6, 1.8);
    pointEntrance.position.set(4.8, 2.5, 4.7);
    // 两侧洗光只保留两盏，覆盖砖墙、休息区、抓娃娃机与收银角；
    // 其余区域由主霓虹与自发光材质承担，控制前向渲染的灯光循环开销。
    const pointWestFill = new THREE.PointLight(0x9d7bff, 30, 8.0, 1.7);
    pointWestFill.position.set(-8.15, 2.2, 2.2);
    const pointEastFill = new THREE.PointLight(0x72e4ff, 27, 7.6, 1.65);
    pointEastFill.position.set(8.2, 2.25, 2.0);
    lights.add(
      pointPink, pointCyan, pointViolet, pointWarm, pointCool, pointEntrance,
      pointWestFill, pointEastFill,
    );
    all.push(
      pointPink, pointCyan, pointViolet, pointWarm, pointCool, pointEntrance,
      pointWestFill, pointEastFill,
    );

    // 天花射灯：只提供光池，不投影；影子仍只由主光给出。
    const spots = [];
    for (const fixture of CEILING.spotFixtures) {
      const spot = new THREE.SpotLight(0xe2efff, 18, 8.5, 0.7, 0.88, 1.8);
      spot.position.set(fixture.x, 3.34, fixture.z);
      spot.target.position.set(fixture.targetX, 0, fixture.targetZ);
      spot.castShadow = false;
      lights.add(spot, spot.target);
      all.push(spot, spot.target);
      spots.push(spot);
    }

    this.lights = {
      hemisphere,
      ambient,
      key,
      points: {
        pointPink, pointCyan, pointViolet, pointWarm, pointCool, pointEntrance,
        pointWestFill, pointEastFill,
      },
      spots,
      all,
    };
    this.scene.add(lights);
  }

  _setupCollision() {
    this.collision = new CollisionWorld();
    for (const box of roomColliders()) this.collision.addBox(box);
    for (const collider of machineColliders()) {
      this.collision.addBox({
        x: collider.x,
        z: collider.z,
        hx: collider.hx,
        hz: collider.hz,
        rot: collider.rot ?? 0,
      });
    }
  }

  _setupContactShadows() {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.62,
      color: 0x030206,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.NormalBlending,
    });
    const shadows = [
      ...CABINETS.map((spec) => ({ x: spec.x, z: spec.z, sx: 1.35, sz: 1.28, rot: spec.rot })),
      ...RACERS.map((spec) => ({ x: spec.x, z: spec.z, sx: 1.9, sz: 2.5, rot: spec.rot })),
      { x: DANCE.x, z: DANCE.z, sx: 2.7, sz: 3.0, rot: DANCE.rot },
      ...CLAWS.map((spec) => ({ x: spec.x, z: spec.z, sx: 1.6, sz: 1.6, rot: spec.rot })),
      { x: JUKEBOX.x, z: JUKEBOX.z, sx: 1.8, sz: 1.5, rot: JUKEBOX.rot },
      ...SOFAS.map((spec) => ({ x: spec.x, z: spec.z, sx: spec.width + 0.7, sz: 1.7, rot: spec.rot })),
      { x: TABLE.x, z: TABLE.z, sx: 1.9, sz: 1.3, rot: 0 },
      { x: CHANGER.x, z: CHANGER.z, sx: 1.05, sz: 0.85, rot: CHANGER.rot },
      { x: CASHIER.x, z: CASHIER.z, sx: 2.9, sz: 1.5, rot: CASHIER.rot },
    ];
    const instanced = new THREE.InstancedMesh(geometry, material, shadows.length);
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    shadows.forEach((shadow, index) => {
      position.set(shadow.x, ROOM.floorY + 0.009, shadow.z);
      quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), shadow.rot ?? 0);
      scale.set(shadow.sx, 1, shadow.sz);
      matrix.compose(position, quat, scale);
      instanced.setMatrixAt(index, matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    instanced.name = 'arcade-contact-shadows';
    instanced.renderOrder = 2;
    instanced.frustumCulled = false;
    instanced.castShadow = false;
    instanced.receiveShadow = false;
    this.root.add(instanced);
    this.contactShadows = instanced;
  }

  _setupDust() {
    const count = 360;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * ROOM.width * 0.94;
      positions[i * 3 + 1] = 0.3 + Math.random() * 3.25;
      positions[i * 3 + 2] = (Math.random() - 0.5) * ROOM.depth * 0.9;
      seeds[i] = Math.random() * Math.PI * 2;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xa5dce5,
      size: 0.012,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      sizeAttenuation: true,
    });
    this.dust = new THREE.Points(geometry, material);
    this.dust.name = 'arcade-dust';
    this.dust.frustumCulled = false;
    this.dustBase = positions.slice();
    this.dustSeeds = seeds;
    this.root.add(this.dust);
  }

  getInteractableMeshes() {
    return this.interactiveMeshes;
  }

  getInteractiveState() {
    return [];
  }

  setInteractive() {
    return null;
  }

  toggleInteractive() {
    return null;
  }

  update(dt, elapsed = 0) {
    this.elapsed = elapsed;
    const t = elapsed;

    // 街机屏幕图集：10 fps 左右重绘，足以让画面动起来而不给 CPU 压力。
    this.textures.animateScreens(t);

    // CRT 雪花与信号相位。
    if (this.materials.crtScreen?.uniforms?.uTime) {
      this.materials.crtScreen.uniforms.uTime.value = t;
    }

    // 监控红灯呼吸；共享同一颗材质，因此所有摄像头处同步闪烁。
    const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 3.3), 4);
    if (this.materials.ledRed) {
      this.materials.ledRed.color.setRGB(0.55 + blink * 0.85, 0.045 + blink * 0.13, 0.06 + blink * 0.14);
    }

    // 一颗暖色功放灯随点唱机低频呼吸。
    if (this.lights.points.pointWarm) {
      this.lights.points.pointWarm.intensity = 21.5 + Math.sin(t * 1.8) * 2.6 + Math.sin(t * 5.7) * 0.7;
    }
    if (this.lights.points.pointEntrance) {
      this.lights.points.pointEntrance.intensity = 17 + Math.sin(t * 7.1 + 0.4) * 1.5;
    }

    // 矩阵灯牌的亮度轻微呼吸，但绝不闪烁到黑屏。
    if (this.materials.ledMatrix) {
      const pulse = 0.88 + 0.12 * (0.5 + 0.5 * Math.sin(t * 0.9));
      this.materials.ledMatrix.color.setScalar(pulse);
    }

    this._updateDust(t);

    if (this.shadowDirty && this.renderer) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowDirty = false;
    }
  }

  _updateDust(t) {
    if (!this.dust) return;
    const position = this.dust.geometry.attributes.position;
    const array = position.array;
    for (let i = 0; i < this.dustSeeds.length; i += 1) {
      const seed = this.dustSeeds[i];
      const baseX = this.dustBase[i * 3];
      const baseY = this.dustBase[i * 3 + 1];
      const baseZ = this.dustBase[i * 3 + 2];
      array[i * 3] = baseX + Math.sin(t * 0.13 + seed) * 0.16;
      array[i * 3 + 1] = baseY + Math.sin(t * 0.2 + seed * 1.7) * 0.13;
      array[i * 3 + 2] = baseZ + Math.cos(t * 0.11 + seed * 0.8) * 0.14;
    }
    position.needsUpdate = true;
  }

  setClock() {
    return null;
  }

  getStats() {
    return {
      ...this.stats,
      lights: this.lights.all.length,
      screenAtlas: true,
      mirrorMeshes: this.reflectionRoot.children.length,
    };
  }

  dispose() {
    disposeObject(this.root);
    if (this.dust) this.dust.geometry.dispose();
    this.textures.dispose();
    this.environmentTarget?.dispose();
    this.scene.clear();
    this.interactiveMeshes.length = 0;
    this.interactables.length = 0;
  }
}

export { ROOM, START };
