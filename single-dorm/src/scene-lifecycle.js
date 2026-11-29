import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 * Scene lifecycle helpers for the multi-room preview hub.
 *
 * The hub keeps a *pool* of rooms instead of every room at once. Two
 * kinds of resources have to be released explicitly for that pool to
 * actually give memory back:
 *
 *   1. Everything a scene's own dispose() already handles (materials,
 *      geometries, procedural textures, the PMREM environment target).
 *   2. Resources it does not touch: per-light shadow maps, mirror/decal
 *      render targets and textures that only live in ShaderMaterial
 *      uniforms. Three.js never frees those on garbage collection, so
 *      they are collected here before the scene reference is dropped.
 *
 * `ScenePrewarmer` compiles the destination room's shaders and rasterises
 * one 160x90 offscreen frame. That uploads every geometry and texture the
 * camera can see, so the first real frame after a black transition is
 * already warm, while the preview target itself costs well under a
 * megabyte and is thrown away immediately.
 * ------------------------------------------------------------------ */

const PREWARM_WIDTH = 160;
const PREWARM_HEIGHT = 90;

function addMaterialTextures(material, textures) {
  if (!material) return;
  // Standard material slots: map, normalMap, roughnessMap, emissiveMap…
  for (const value of Object.values(material)) {
    if (value && value.isTexture) textures.add(value);
  }
  // ShaderMaterial stores its textures inside uniforms instead.
  if (material.uniforms) {
    for (const uniform of Object.values(material.uniforms)) {
      const value = uniform?.value;
      if (value && value.isTexture) textures.add(value);
      if (Array.isArray(value)) {
        for (const entry of value) if (entry && entry.isTexture) textures.add(entry);
      }
    }
  }
}

/**
 * Releases every GPU resource a scene instance owns and detaches it from
 * the renderer's caches. Safe to call twice; safe to call for a partially
 * built instance.
 */
export function disposeSceneInstance(instance, { renderer = null } = {}) {
  if (!instance) return;

  const scene = instance.scene ?? null;
  const shadowTargets = new Set();
  const extraTargets = new Set();
  const looseTextures = new Set();

  if (scene) {
    scene.traverse((object) => {
      if (object.isLight && object.shadow) {
        if (object.shadow.map) shadowTargets.add(object.shadow.map);
        if (object.shadow.mapPass) shadowTargets.add(object.shadow.mapPass);
        object.shadow.map = null;
        object.shadow.mapPass = null;
      }
      if (!object.isMesh && !object.isPoints && !object.isSprite && !object.isLine) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) addMaterialTextures(material, looseTextures);
    });
  }

  // Instance-level targets: environment PMREM output, mirror targets,
  // surgical halo targets and anything else kept on the instance itself.
  for (const key of Object.keys(instance)) {
    const value = instance[key];
    if (!value) continue;
    if (value.isWebGLRenderTarget) extraTargets.add(value);
    else if (value.isTexture) looseTextures.add(value);
    else if (key === 'textures' && typeof value === 'object') {
      for (const texture of Object.values(value)) {
        if (texture && texture.isTexture) looseTextures.add(texture);
      }
    }
  }

  // Let the scene release its own materials, geometries and textures.
  try {
    instance.dispose?.();
  } catch (error) {
    console.warn('Scene dispose failed; releasing the remainder manually.', error);
  }

  shadowTargets.forEach((target) => target.dispose?.());
  extraTargets.forEach((target) => target.dispose?.());
  looseTextures.forEach((texture) => texture.dispose?.());

  if (scene) {
    scene.environment = null;
    scene.background = null;
    scene.clear();
  }

  if (renderer) {
    // Object lists are cached per scene; dropping them here keeps the
    // renderer from holding on to meshes of a released room.
    try {
      renderer.renderLists.dispose();
    } catch {
      // Older builds without renderLists.dispose() can be ignored.
    }
  }
}

/**
 * A compact, serialisable snapshot of the open/closed state of a room.
 * Used so a lamp that was switched off stays off when the room is
 * re-entered after having been evicted from the pool.
 */
export function snapshotInteractionState(instance) {
  if (!instance || typeof instance.getInteractiveState !== 'function') return null;
  try {
    const state = instance.getInteractiveState();
    if (!Array.isArray(state)) return null;
    return state
      .filter((item) => item && typeof item.id === 'string')
      .filter((item) => item.open === true)
      .filter((item) => !item.locked && !item.sceneId)
      .map((item) => item.id);
  } catch (error) {
    console.warn('Interactive snapshot failed.', error);
    return null;
  }
}

export function restoreInteractionState(instance, ids) {
  if (!instance || !Array.isArray(ids) || ids.length === 0) return;
  const setter = instance.setInteractive;
  const toggler = instance.toggleInteractive;
  // `coldstore` and `dorm` only expose a one-argument lookup, so fall back
  // to toggling anything that is still closed.
  const canSet = typeof setter === 'function' && setter.length >= 2;
  if (!canSet && typeof toggler !== 'function') return;
  for (const id of ids) {
    try {
      if (canSet) {
        setter.call(instance, id, true);
        continue;
      }
      const item = instance.interactiveById?.get(id);
      if (item && item.open !== true) toggler.call(instance, id);
    } catch {
      // A removed interaction id is not a reason to fail the build.
    }
  }
}

/**
 * Builds shaders and uploads GPU resources for a room without showing it.
 */
export class ScenePrewarmer {
  constructor(renderer) {
    this.renderer = renderer;
    this.camera = new THREE.PerspectiveCamera(70, PREWARM_WIDTH / PREWARM_HEIGHT, 0.03, 200);
    this.camera.rotation.order = 'YXZ';
    this.target = new THREE.WebGLRenderTarget(PREWARM_WIDTH, PREWARM_HEIGHT, {
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.target.texture.generateMipmaps = false;
    this.frames = 0;
  }

  /**
   * @param {object} instance scene instance (must expose .scene)
   * @param {object} options  { view, cameraHome, fov, near, far, exposure, aspect }
   * @returns {boolean} true when the offscreen frame was rendered
   */
  render(instance, {
    view = null,
    cameraHome = null,
    fov = 70,
    near = 0.03,
    far = 60,
    exposure = 1,
    aspect = 16 / 9,
  } = {}) {
    const renderer = this.renderer;
    const scene = instance?.scene;
    if (!renderer || !scene) return false;

    const camera = this.camera;
    camera.aspect = Math.max(0.25, aspect);
    camera.fov = fov;
    camera.near = near;
    camera.far = far;
    camera.updateProjectionMatrix();

    if (cameraHome?.position) {
      camera.position.copy(cameraHome.position);
      camera.rotation.set(cameraHome.pitch ?? 0, cameraHome.yaw ?? 0, 0, 'YXZ');
    } else if (view) {
      camera.position.set(view.x ?? 0, view.eyeHeight ?? 1.8, view.z ?? 0);
      camera.rotation.set(view.pitch ?? 0, view.yaw ?? 0, 0, 'YXZ');
    } else {
      camera.position.set(0, 1.7, 0);
      camera.rotation.set(0, 0, 0, 'YXZ');
    }
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    const previousExposure = renderer.toneMappingExposure;
    const previousTarget = renderer.getRenderTarget();
    const previousShadowNeedsUpdate = renderer.shadowMap.needsUpdate;

    let rendered = false;
    try {
      // Compiles every shader permutation in the room, independently of
      // what the camera can see.
      renderer.compile(scene, camera);
      renderer.toneMappingExposure = exposure;
      renderer.setRenderTarget(this.target);
      renderer.render(scene, camera);
      rendered = true;
      this.frames += 1;
    } catch (error) {
      console.warn('Background pre-render failed; the room will still load on demand.', error);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.toneMappingExposure = previousExposure;
      renderer.shadowMap.needsUpdate = previousShadowNeedsUpdate;
      renderer.info.reset();
    }
    return rendered;
  }

  dispose() {
    this.target.dispose();
  }
}
