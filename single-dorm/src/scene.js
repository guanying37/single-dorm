import * as THREE from 'three';
import { createTextureSet } from './textures.js';
import { createMaterials } from './materials.js';
import { buildArchitecture, ROOM } from './room.js';
import { buildFurniture } from './furniture.js';
import { damp } from './utils.js';
import { batchStaticMeshes } from './optimize.js';

/* ------------------------------------------------------------------ *
 * SingleDormScene
 *
 * A self-contained scene factory. It makes no network requests at
 * runtime and deliberately exposes a small integration surface so this
 * room can later be dropped into an ADV engine:
 *
 *   const dorm = new SingleDormScene({ renderer });
 *   scene.add(dorm.scene);                 // or use dorm.scene directly
 *   dorm.toggleInteractive('shoe-cabinet-door-left');
 *   dorm.update(dt, elapsed);
 *   dorm.dispose();
 * ------------------------------------------------------------------ */

export class SingleDormScene {
  constructor({ renderer = null, maxAnisotropy = 8, referenceArt = null } = {}) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x17120f);
    this.root = new THREE.Group();
    this.root.name = 'single-dorm-room';
    this.scene.add(this.root);

    this.textures = createTextureSet(maxAnisotropy, referenceArt);
    this.materials = createMaterials(this.textures);

    this.architecture = buildArchitecture(this.materials, this.textures);
    this.root.add(this.architecture.group);

    const furniture = buildFurniture(this.materials, this.textures);
    this.root.add(furniture.group);

    this.interactives = furniture.interactives;
    this.interactiveById = new Map();
    this.interactiveMeshes = [];

    for (const entry of this.interactives) {
      this.interactiveById.set(entry.id, entry);
      entry.hitRoots.forEach((root) => {
        root.traverse((child) => {
          if (!child.isMesh) return;
          child.userData.interactiveId = entry.id;
          this.interactiveMeshes.push(child);
        });
      });
      entry.apply(entry.value);
    }

    // The brown door is also the return hook to Residence 2F (B10).
    const doorProxy = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.1, 0.16),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    doorProxy.position.set(-1.35, 1.05, ROOM.halfDepth - 0.02);
    doorProxy.name = 'hit:door.main';
    doorProxy.userData.interactiveId = 'door.main';
    this.root.add(doorProxy);
    const doorItem = {
      id: 'door.main',
      label: '宿舍门',
      locked: false,
      portal: true,
      sceneId: 'residence',
      open: false,
      target: 0,
      value: 0,
      hitRoots: [doorProxy],
      apply() {},
    };
    this.interactives.push(doorItem);
    this.interactiveById.set(doorItem.id, doorItem);
    this.interactiveMeshes.push(doorProxy);

    this.environmentTarget = null;
    this._setupEnvironment();
    this._setupLights();
    this._addContactShadows();
    this._addAtmosphere();

    // Bake every opaque, static piece of joinery into material batches.
    // Doors and drawers are excluded and remain individually animated.
    this.staticBatch = batchStaticMeshes(this.root);

    // A human eye-level spot in the middle of the clear floor, far from
    // every piece of furniture and every opening door.
    this.cameraHome = Object.freeze({
      position: new THREE.Vector3(0.02, 1.855, 0.92),
      yaw: -0.19,
      pitch: -0.055,
      fov: 70,
    });

    this._shadowDirty = true;
    this._ledTime = 0;
    this.scene.updateMatrixWorld(true);

    if (this.renderer) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  _setupEnvironment() {
    if (!this.renderer || !this.textures.environment) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const target = pmrem.fromEquirectangular(this.textures.environment);
    this.environmentTarget = target;
    this.scene.environment = target.texture;
    this.scene.environmentIntensity = 0.38;
    pmrem.dispose();
  }

  _setupLights() {
    const lights = new THREE.Group();
    lights.name = 'room-lighting';

    const hemisphere = new THREE.HemisphereLight(0xfff2d8, 0x594535, 0.45);
    hemisphere.name = 'warm-sky-fill';
    lights.add(hemisphere);

    // The pendant is the room's only visible lamp. Its shadow is carried
    // by one directional light aimed exactly down, so every shadow falls
    // under the object instead of leaking sideways. No windowSpill and no
    // side fill: the pendant owns the room's light and its shadows.
    const key = new THREE.DirectionalLight(0xffd2a0, 0.66);
    key.name = 'pendant-shadow-light';
    key.position.set(0, 2.6, 0);
    key.target.position.set(0, 0, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3.8;
    key.shadow.camera.right = 3.8;
    key.shadow.camera.top = 3.8;
    key.shadow.camera.bottom = -3.8;
    key.shadow.camera.near = 0.05;
    key.shadow.camera.far = 5.2;
    key.shadow.camera.up.set(0, 0, 1);
    key.shadow.bias = -0.00022;
    key.shadow.normalBias = 0.018;
    key.shadow.radius = 3.0;
    lights.add(key);
    lights.add(key.target);

    // The point fill is non-shadowing: it carries the warm glow onto the
    // ceiling and into the corners while the downward key owns the shadow.
    const pendant = new THREE.PointLight(0xffca84, 8.5, 8.5, 2);
    pendant.name = 'pendant-warm-fill';
    pendant.position.set(0, 2.35, 0);
    pendant.castShadow = false;
    lights.add(pendant);

    this.lights = {
      hemisphere,
      key,
      pendant,
    };
    this.scene.add(lights);
  }

  _addContactShadows() {
    const data = [
      { x: -1.76, z: -1.72, sx: 1.62, sz: 2.22, opacity: 0.34 },
      { x: DESK_X, z: -1.625, sx: 1.02, sz: 1.62, opacity: 0.3 },
      { x: 1.46, z: -1.56, sx: 0.82, sz: 0.86, opacity: 0.28 },
      { x: -2.07, z: 1.14, sx: 0.98, sz: 1.53, opacity: 0.3 },
      { x: 0.38, z: 2.58, sx: 1.18, sz: 0.62, opacity: 0.27 },
      { x: -2.1, z: 2.43, sx: 0.5, sz: 0.5, opacity: 0.22 },
    ];
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      opacity: 0.62,
      color: 0x1a100b,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
    });
    const instanced = new THREE.InstancedMesh(geometry, material, data.length);
    const matrix = new THREE.Matrix4();
    data.forEach((entry, index) => {
      matrix.compose(
        new THREE.Vector3(entry.x, 0.003, entry.z),
        new THREE.Quaternion(),
        new THREE.Vector3(entry.sx, 1, entry.sz),
      );
      instanced.setMatrixAt(index, matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    instanced.renderOrder = 1;
    instanced.name = 'baked-contact-shadows';
    this.scene.add(instanced);
    this.contactShadows = instanced;
  }

  _addAtmosphere() {
    // A very sparse dust field in the pendant's warm volume. One draw
    // call, no textures, and no shadow contribution.
    const count = 110;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    let seed = 0x1a2b3c;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i += 1) {
      const radius = 0.25 + Math.sqrt(random()) * 1.6;
      const angle = random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.55 + random() * 1.65;
      positions[i * 3 + 2] = Math.sin(angle) * radius - 0.2;
      seeds[i] = random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const material = new THREE.PointsMaterial({
      color: 0xffe5b7,
      map: this.textures.dust,
      alphaTest: 0.01,
      size: 0.011,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      toneMapped: false,
    });
    const dust = new THREE.Points(geometry, material);
    dust.name = 'dust-motes';
    dust.frustumCulled = false;
    this.scene.add(dust);
    this.dust = dust;
  }

  toggleInteractive(id) {
    const item = this.interactiveById.get(id);
    if (!item) return null;
    if (id === 'door.main') {
      return { sceneId: 'residence', label: item.label, portal: true };
    }
    item.open = !item.open;
    item.target = item.open ? 1 : 0;
    this._shadowDirty = true;
    return item;
  }

  setInteractive(id, open) {
    const item = this.interactiveById.get(id);
    if (!item) return null;
    item.open = Boolean(open);
    item.target = item.open ? 1 : 0;
    this._shadowDirty = true;
    return item;
  }

  setAllInteractives(open) {
    for (const item of this.interactives) {
      item.open = Boolean(open);
      item.target = item.open ? 1 : 0;
    }
    this._shadowDirty = true;
  }

  getInteractiveState() {
    return this.interactives.map((item) => ({
      id: item.id,
      label: item.label,
      open: item.open,
      value: item.value,
    }));
  }

  update(dt, elapsed = 0) {
    let animateShadows = false;

    for (const item of this.interactives) {
      if (Math.abs(item.target - item.value) > 0.0005) {
        item.value = damp(item.value, item.target, 7.2, dt);
        if (Math.abs(item.target - item.value) < 0.002) item.value = item.target;
        item.apply(item.value);
        animateShadows = true;
      }
    }

    if (animateShadows) {
      this._shadowDirty = true;
    }
    if (this._shadowDirty && this.renderer) {
      this.renderer.shadowMap.needsUpdate = true;
      this._shadowDirty = false;
    }

    // A restrained CRT presence: a slow screen shimmer and a recording
    // LED that blinks without re-rendering any shadow maps.
    if (this.materials.screen) {
      this.materials.screen.emissiveIntensity = 0.35 + Math.sin(elapsed * 1.7) * 0.018;
    }
    if (this.materials.ledRed) {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 3.7), 9);
      this.materials.ledRed.emissiveIntensity = 0.65 + pulse * 2.7;
    }

    if (this.dust) {
      const time = elapsed * 0.035;
      this.dust.rotation.y = time * 0.1;
      this.dust.position.y = Math.sin(time * 0.8) * 0.025;
    }
  }

  dispose() {
    const textures = new Set();
    const materials = new Set();
    const geometries = new Set();
    this.scene.traverse((object) => {
      if (!object.isMesh && !object.isPoints && !object.isSprite) return;
      if (object.geometry) geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => {
        if (!material) return;
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value && value.isTexture) textures.add(value);
        });
      });
    });
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
    geometries.forEach((geometry) => geometry.dispose());
    if (this.environmentTarget) this.environmentTarget.dispose();
    this.scene.clear();
  }
}

const DESK_X = 2.085;
