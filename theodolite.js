/**
 * theodolite.js
 * Ancient brass parchment-seal theodolite mechanism with transit scope aiming,
 * angle clamping, subtle vernier snap assist, and activation animation state.
 */

export function normalizeAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export class Theodolite {
  constructor(def) {
    this.id = def.id;
    this.label = def.label || 'Brass Theodolite';
    this.x = def.x;
    this.y = def.y;
    this.pivotY = def.pivotY !== undefined ? def.pivotY : def.y - 28;
    this.angle = def.initialAngleDeg !== undefined ? degToRad(def.initialAngleDeg) : 0;
    this.minAngle = def.minAngleDeg !== undefined ? degToRad(def.minAngleDeg) : -Math.PI;
    this.maxAngle = def.maxAngleDeg !== undefined ? degToRad(def.maxAngleDeg) : Math.PI;
    this.linkedConveyorIds = Array.isArray(def.linkedConveyorIds) ? [...def.linkedConveyorIds] : [];
    this.selected = Boolean(def.selected);
    this.localActivations = 0;
    this.recoilTimer = 0;
    this.gearAngle = 0;
    this.lastAccuracyDeg = 0;
  }

  getPivot() {
    return { x: this.x, y: this.pivotY };
  }

  getAngleDegrees() {
    return radToDeg(this.angle);
  }

  setAngle(rad) {
    let clamped = normalizeAngle(rad);
    if (this.minAngle > -Math.PI + 0.001 || this.maxAngle < Math.PI - 0.001) {
      if (clamped < this.minAngle) clamped = this.minAngle;
      if (clamped > this.maxAngle) clamped = this.maxAngle;
    }
    const diff = normalizeAngle(clamped - this.angle);
    this.gearAngle += diff * 3.5;
    this.angle = clamped;
    return Math.abs(diff) > 0.0005;
  }

  setAngleDegrees(deg) {
    return this.setAngle(degToRad(deg));
  }

  nudgeDegrees(deltaDeg) {
    return this.setAngle(this.angle + degToRad(deltaDeg));
  }

  /**
   * Aim toward a world coordinate, with optional gentle vernier assist toward
   * valid active endpoints within 2.5 degrees.
   */
  aimToward(wx, wy, endpoints = [], aimAssist = true) {
    const dx = wx - this.x;
    const dy = wy - this.pivotY;
    if (Math.hypot(dx, dy) < 8) return false;

    let rawAngle = Math.atan2(dy, dx);
    if (aimAssist && endpoints.length > 0) {
      let bestSnap = null;
      let bestDiff = degToRad(2.4);
      for (const ep of endpoints) {
        if (ep.disabled) continue;
        const edx = ep.x - this.x;
        const edy = ep.y - this.pivotY;
        const dist = Math.hypot(edx, edy);
        if (dist < 24) continue;
        const targetAngle = Math.atan2(edy, edx);
        const diff = Math.abs(normalizeAngle(targetAngle - rawAngle));
        if (diff < bestDiff) {
          bestDiff = diff;
          bestSnap = targetAngle;
        }
      }
      if (bestSnap !== null) {
        this.lastAccuracyDeg = radToDeg(bestDiff);
        rawAngle = bestSnap;
      } else {
        this.lastAccuracyDeg = 0;
      }
    }

    return this.setAngle(rawAngle);
  }

  triggerRecoil() {
    this.recoilTimer = 0.45;
    this.localActivations += 1;
  }

  update(dt) {
    if (this.recoilTimer > 0) {
      this.recoilTimer = Math.max(0, this.recoilTimer - dt);
    }
  }
}
