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

export function predictParabola(directionRad, power, startPos) {
  const v = aimVelocity(directionRad, power);
  const pos = (startPos ? startPos.clone() : LAYOUT.releasePoint.clone());
  // Side wall limit mirrors BallManager.updateBallPhysics so the preview bounce
  // matches the real physics the ball will experience.
  const sideLimit = LAYOUT.laneWidth * 0.5 - LAYOUT.ballRadius * 0.52;

  // Flight time stays comparable to the old preview (~0.9s) but we integrate at
  // a finer dt for an accurate bounce, then sample 18 evenly-spaced points.
  const subSteps = 8;
  const dt = AIM.trajectoryStep / subSteps;
  const sampleEvery = subSteps;

  const pts = [];
  pts.push({ x: pos.x, y: Math.max(pos.y, LAYOUT.ballRadius), z: pos.z });

  const totalSteps = AIM.trajectoryPoints * subSteps;
  for (let step = 1; step <= totalSteps && pts.length < AIM.trajectoryPoints; step += 1) {
    v.y -= GRAVITY * dt;
    pos.x += v.x * dt;
    pos.y += v.y * dt;
    pos.z += v.z * dt;

    if (pos.y < LAYOUT.ballRadius) {
      pos.y = LAYOUT.ballRadius;
    }
    if (Math.abs(pos.x) > sideLimit) {
      pos.x = Math.sign(pos.x) * sideLimit;
      v.x *= -0.72;
      v.z *= 0.992;
    }

    if (step % sampleEvery === 0) {
      pts.push({ x: pos.x, y: Math.max(pos.y, LAYOUT.ballRadius), z: pos.z });
    }
  }

  // Guarantee exactly AIM.trajectoryPoints samples for the BufferAttribute fill.
  while (pts.length < AIM.trajectoryPoints) {
    pts.push({ x: pos.x, y: Math.max(pos.y, LAYOUT.ballRadius), z: pos.z });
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
