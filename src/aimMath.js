import * as THREE from 'three';
import { AIM, LAYOUT } from './constants.js';

const GRAVITY = 5.8;

export function computeAim(dx, dy) {
  const dragLen = Math.hypot(dx, dy);
  const valid = dragLen >= AIM.minDragPx;

  const maxRad = (AIM.maxDirDeg * Math.PI) / 180;
  const dirRatio = THREE.MathUtils.clamp(dx / AIM.pixelsForMaxPower, -1, 1);
  // Pulling right (dx > 0) -> ball goes left: invert sign for slingshot feel.
  const directionRad = -dirRatio * maxRad;

  const powerRatio = THREE.MathUtils.clamp(dragLen / AIM.pixelsForMaxPower, 0, 1);
  const power = AIM.minPower + (AIM.maxPower - AIM.minPower) * powerRatio;

  return { directionRad, power, dragLen, valid };
}

export function aimVelocity(directionRad, power) {
  const angleRad = (AIM.launchAngleDeg * Math.PI) / 180;
  return new THREE.Vector3(
    Math.sin(directionRad) * power,
    Math.sin(angleRad) * power * 0.3,
    -Math.cos(directionRad) * power
  );
}

export function predictParabola(directionRad, power) {
  const v = aimVelocity(directionRad, power);
  const pos = LAYOUT.releasePoint.clone();
  const pts = [];
  for (let i = 0; i < AIM.trajectoryPoints; i += 1) {
    const t = i * AIM.trajectoryStep;
    pts.push({
      x: pos.x + v.x * t,
      y: Math.max(pos.y + v.y * t - 0.5 * GRAVITY * t * t, LAYOUT.ballRadius),
      z: pos.z + v.z * t
    });
  }
  return pts;
}

export function powerColor(powerRatio) {
  const r = THREE.MathUtils.clamp(powerRatio, 0, 1);
  // green (weak) -> yellow -> red (strong)
  const color = new THREE.Color();
  color.setHSL((1 - r) * 0.55, 1, 0.5);
  return color.getHex();
}
