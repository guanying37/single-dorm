import * as THREE from 'three';
import { START, MOVE, ROOM } from './config.js';
import { clamp, damp } from '../../shared/utils.js';

/* ------------------------------------------------------------------ *
 * 地下游戏厅第一人称控制器。
 *
 * 基准眼高固定 1.80 m；WASD 平面移动，Shift 加速；鼠标只改变 yaw /
 * pitch，pitch 有硬限制，roll 恒为 0，不会倒置或侧翻。走路时仅保留
 * 毫米级步伐起伏与横向摆动，镜头不会整体上下漂移。
 * ------------------------------------------------------------------ */

export class ArcadeControls {
  constructor(camera, collision) {
    this.camera = camera;
    this.collision = collision;

    this.position = new THREE.Vector3(START.x, 0, START.z);
    this.velocity = new THREE.Vector3();
    this.yaw = START.yaw;
    this.pitch = START.pitch;
    this.homeYaw = START.yaw;
    this.homePitch = START.pitch;

    this.eyeHeight = ROOM.eyeHeight;
    this.radius = ROOM.playerRadius;
    this.frozen = false;
    this.enabled = true;
    this.keys = new Set();
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.bobOffset = 0;
    this.bobSway = 0;

    this.camera.rotation.order = 'YXZ';
    this.applyCamera();
  }

  attach(target = window) {
    this.onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const code = event.code;
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.keys.add('Shift');
        return;
      }
      if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') {
        this.keys.add(code);
      }
    };
    this.onKeyUp = (event) => {
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
        this.keys.delete('Shift');
        return;
      }
      this.keys.delete(event.code);
    };
    this.onBlur = () => this.keys.clear();
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  detach(target = window) {
    target.removeEventListener('keydown', this.onKeyDown);
    target.removeEventListener('keyup', this.onKeyUp);
    target.removeEventListener('blur', this.onBlur);
  }

  setFrozen(value) {
    this.frozen = Boolean(value);
  }

  look(deltaX, deltaY, sensitivity = MOVE.lookSensitivity) {
    if (this.frozen || !this.enabled) return;
    if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) return;
    this.yaw -= deltaX * sensitivity;
    this.pitch = clamp(this.pitch - deltaY * sensitivity, -MOVE.pitchLimit, MOVE.pitchLimit);
    this.applyCamera();
  }

  recenter() {
    const twoPi = Math.PI * 2;
    let deltaYaw = this.homeYaw - this.yaw;
    deltaYaw = ((deltaYaw + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    const deltaPitch = this.homePitch - this.pitch;
    if (Math.abs(deltaYaw) < 0.001 && Math.abs(deltaPitch) < 0.001) {
      this.yaw = this.homeYaw;
      this.pitch = this.homePitch;
      this.applyCamera();
      return false;
    }
    this.recenterState = {
      elapsed: 0,
      duration: 0.5,
      startYaw: this.yaw,
      startPitch: this.pitch,
      deltaYaw,
      deltaPitch,
    };
    return true;
  }

  setView({ x, z, yaw, pitch }) {
    if (typeof x === 'number') this.position.x = x;
    if (typeof z === 'number') this.position.z = z;
    if (typeof yaw === 'number') this.yaw = yaw;
    if (typeof pitch === 'number') this.pitch = clamp(pitch, -MOVE.pitchLimit, MOVE.pitchLimit);
    if (this.collision) this.collision.resolve(this.position, this.radius);
    this.velocity.set(0, 0, 0);
    this.recenterState = null;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.bobOffset = 0;
    this.bobSway = 0;
    this.applyCamera();
  }

  getView() {
    return {
      x: this.position.x,
      z: this.position.z,
      y: this.eyeHeight + this.bobOffset,
      yaw: this.yaw,
      pitch: this.pitch,
      frozen: this.frozen,
    };
  }

  getSpeed() {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  update(dt) {
    if (dt <= 0) return;
    this.updateRecenter(dt);

    const forwardInput = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const rightInput = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const running = this.keys.has('Shift');
    const maxSpeed = running ? MOVE.runSpeed : MOVE.walkSpeed;

    let desiredX = 0;
    let desiredZ = 0;
    if (this.enabled && (forwardInput !== 0 || rightInput !== 0)) {
      const length = Math.hypot(forwardInput, rightInput);
      const f = forwardInput / length;
      const r = rightInput / length;
      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      desiredX = (forwardX * f + rightX * r) * maxSpeed;
      desiredZ = (forwardZ * f + rightZ * r) * maxSpeed;
    }

    const factor = 1 - Math.exp(-MOVE.acceleration * dt);
    this.velocity.x += (desiredX - this.velocity.x) * factor;
    this.velocity.z += (desiredZ - this.velocity.z) * factor;
    if (Math.abs(this.velocity.x) < 0.001) this.velocity.x = 0;
    if (Math.abs(this.velocity.z) < 0.001) this.velocity.z = 0;

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (speed > 0.0005) {
      const deltaX = this.velocity.x * dt;
      const deltaZ = this.velocity.z * dt;
      const distance = Math.hypot(deltaX, deltaZ);
      const steps = Math.max(1, Math.ceil(distance / 0.06));
      const stepX = deltaX / steps;
      const stepZ = deltaZ / steps;
      for (let i = 0; i < steps; i += 1) {
        this.position.x += stepX;
        this.position.z += stepZ;
        this.collision?.resolve(this.position, this.radius);
      }
    }

    const moving = speed > 0.12;
    const normalized = Math.min(1.6, speed / MOVE.walkSpeed);
    const targetAmount = moving ? MOVE.bobHeight * normalized : 0;
    this.bobAmount = damp(this.bobAmount, targetAmount, 9, dt);
    if (moving) this.bobPhase += dt * (MOVE.bobFrequency + speed * 0.9);
    this.bobOffset = Math.sin(this.bobPhase * 2) * this.bobAmount;
    const swayTarget = moving ? Math.cos(this.bobPhase) * MOVE.bobSway * normalized : 0;
    this.bobSway = damp(this.bobSway, swayTarget, 12, dt);

    this.applyCamera();
  }

  updateRecenter(dt) {
    const state = this.recenterState;
    if (!state) return;
    state.elapsed = Math.min(state.duration, state.elapsed + dt);
    const t = state.elapsed / state.duration;
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    this.yaw = state.startYaw + state.deltaYaw * eased;
    this.pitch = state.startPitch + state.deltaPitch * eased;
    if (t >= 1) {
      this.yaw = this.homeYaw;
      this.pitch = this.homePitch;
      this.recenterState = null;
    }
  }

  applyCamera() {
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    this.camera.position.set(
      this.position.x + rightX * this.bobSway,
      this.eyeHeight + this.bobOffset,
      this.position.z + rightZ * this.bobSway,
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}

export { ArcadeControls as FirstPersonControls };
