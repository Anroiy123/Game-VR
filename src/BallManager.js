import * as THREE from 'three';
import { COLORS, LEVELS, LAYOUT } from './constants.js';

export class BallManager {
  constructor(scene, game) {
    this.scene = scene;
    this.game = game;
    this.balls = [];
    this.ballTimers = [];

    // Shared geometry for all balls (performance)
    this.sharedBallGeo = new THREE.SphereGeometry(LAYOUT.ballRadius, 32, 32);
  }

  getLevelSourceColors(cfg) {
    if (cfg.sourceColorIds) {
      return cfg.sourceColorIds.map((id) => COLORS.find((color) => color.id === id)).filter(Boolean);
    }
    const sourceTier = cfg.sourceTier || cfg.tier;
    return COLORS.filter((color) => color.tier === sourceTier);
  }

  getBallSpawnPosition(index, source = false, sourceCount = 3) {
    if (source) {
      const columns = sourceCount <= 3 ? sourceCount : 2;
      const row = Math.floor(index / columns);
      const col = index % columns;
      const x = (col - (columns - 1) * 0.5) * 0.44;
      const z = -row * 0.38;
      return LAYOUT.returnOrigin.clone().add(new THREE.Vector3(x, row * 0.03, z));
    }

    const row = Math.floor(index / 3);
    const col = index % 3;
    return LAYOUT.resultOrigin.clone().add(
      new THREE.Vector3(col * 0.34, row * LAYOUT.mixSpawnLift, -col * 0.28 - row * 0.12)
    );
  }

  createReturnBall(color, index, extraData = {}) {
    const material = new THREE.MeshStandardMaterial({
      color: color.hex,
      roughness: 0.21,
      metalness: 0.18,
      emissive: new THREE.Color(color.hex).multiplyScalar(0.08)
    });

    const ball = new THREE.Mesh(this.sharedBallGeo, material);

    const spawn = this.getBallSpawnPosition(index, extraData.source, extraData.sourceCount);
    ball.position.copy(spawn);
    ball.userData = {
      colorId: color.id,
      colorHex: color.hex,
      tier: color.tier,
      label: color.label,
      spawn,
      velocity: new THREE.Vector3(),
      state: 'ready',
      rollAngle: 0,
      cooldown: 0,
      spent: false,
      ...extraData
    };

    this.scene.add(ball);
    this.balls.push(ball);
    return ball;
  }

  spawnReturnBalls(cfg) {
    const colors = this.getLevelSourceColors(cfg);
    colors.forEach((color, index) =>
      this.createReturnBall(color, index, { source: true, sourceCount: colors.length })
    );
  }

  launchBall(ball, position, velocity) {
    ball.userData.state = 'rolling';
    ball.userData.velocity.copy(velocity);
    ball.userData.previousPosition = position.clone();
    ball.userData.cooldown = 0;
    ball.position.copy(position);
    ball.position.y = Math.max(ball.position.y, LAYOUT.ballRadius);
    this.game.audio.launch();
    this.game.audio.startRolling();
    this.game.hud.updateHud(`Bóng ${ball.userData.label} đang lăn...`,
      this.game.currentLevelIndex, this.game.mode, this.game.score.score,
      this.game.score.correctHits, this.game.remainingTime);
  }

  updateBallPhysics(ball, dt) {
    const data = ball.userData;
    if (data.state !== 'rolling') return;

    data.previousPosition = ball.position.clone();
    data.cooldown = Math.max(0, data.cooldown - dt);
    data.velocity.y -= 5.8 * dt;
    ball.position.addScaledVector(data.velocity, dt);

    if (ball.position.y < LAYOUT.ballRadius) {
      ball.position.y = LAYOUT.ballRadius;
      if (Math.abs(data.velocity.y) > 0.65) {
        data.velocity.y *= -0.42;
        this.game.audio.bumper();
      } else {
        data.velocity.y = 0;
      }
    }

    const rollingOnLane = ball.position.y <= LAYOUT.ballRadius + 0.025;
    const friction = rollingOnLane ? 0.996 : 0.999;
    data.velocity.x *= friction;
    data.velocity.z *= friction;

    const sideLimit = LAYOUT.laneWidth * 0.5 - LAYOUT.ballRadius * 0.52;
    if (Math.abs(ball.position.x) > sideLimit) {
      ball.position.x = Math.sign(ball.position.x) * sideLimit;
      data.velocity.x *= -0.72;
      data.velocity.z *= 0.992;
      this.game.audio.bumper();
      this.game.particles.spawnSpark(ball.position, 0x39e4ff, 12, 0.26);
    }

    this.handleObstacleCollisions(ball);
    this.game.targets.handleTargetCollisions(ball);
    if (data.state !== 'rolling') return;

    const rollSpeed = Math.hypot(data.velocity.x, data.velocity.z);
    data.rollAngle += (rollSpeed * dt) / LAYOUT.ballRadius;
    ball.rotation.x += (data.velocity.z * dt) / LAYOUT.ballRadius;
    ball.rotation.z -= (data.velocity.x * dt) / LAYOUT.ballRadius;

    if (
      ball.position.z < LAYOUT.laneEndZ - 0.75 ||
      rollSpeed < 0.35 ||
      ball.position.z > LAYOUT.laneStartZ + 0.8
    ) {
      this.onBallMissed(ball);
    }
  }

  handleObstacleCollisions(ball) {
    this.game.obstacleObjects.forEach((obstacle) => {
      const dx = ball.position.x - obstacle.position.x;
      const dz = ball.position.z - obstacle.position.z;
      const minDist = obstacle.userData.radius + LAYOUT.ballRadius;
      const distSq = dx * dx + dz * dz;

      if (distSq > minDist * minDist || ball.userData.cooldown > 0) return;

      const dist = Math.max(Math.sqrt(distSq), 0.001);
      const normal = new THREE.Vector3(dx / dist, 0, dz / dist);
      const velocity = ball.userData.velocity;
      const reflected = velocity.clone().reflect(normal).multiplyScalar(0.78);
      velocity.x = reflected.x;
      velocity.z = reflected.z;
      velocity.y = Math.max(velocity.y, 0.55);
      ball.position.x = obstacle.position.x + normal.x * minDist;
      ball.position.z = obstacle.position.z + normal.z * minDist;
      ball.userData.cooldown = 0.08;
      this.game.audio.bumper();
      this.game.particles.spawnSpark(ball.position, 0xfff0b8, 14, 0.28);
    });
  }

  distancePointToBallPath(point, start, end) {
    const segment = end.clone().sub(start);
    const lengthSq = segment.lengthSq();
    if (lengthSq <= 0.0001) {
      return point.distanceTo(end);
    }
    const t = THREE.MathUtils.clamp(point.clone().sub(start).dot(segment) / lengthSq, 0, 1);
    const closest = start.clone().addScaledVector(segment, t);
    return point.distanceTo(closest);
  }

  onBallMissed(ball) {
    if (ball.userData.state !== 'rolling') return;
    this.game.particles.spawnSmoke(ball.position);
    this.game.audio.wrong();
    this.resetBall(ball, 0.75);
    this.game.hud.updateHud('Bóng trượt mục tiêu. Nhặt bóng khác và căn lại.',
      this.game.currentLevelIndex, this.game.mode, this.game.score.score,
      this.game.score.correctHits, this.game.remainingTime);
  }

  resetBall(ball, delay = 0) {
    this.game.mix.clearMixSlotForBall(ball);
    ball.userData.state = 'returning';
    ball.userData.velocity.set(0, 0, 0);

    const timer = window.setTimeout(() => {
      const idx = this.ballTimers.indexOf(timer);
      if (idx !== -1) this.ballTimers.splice(idx, 1);
      if (!this.balls.includes(ball)) return;
      ball.position.copy(ball.userData.spawn);
      ball.rotation.set(0, 0, 0);
      ball.visible = true;
      ball.userData.state = 'ready';
      this.stopRollingIfIdle();
    }, delay * 1000);

    this.ballTimers.push(timer);
  }

  retireMixedBall(ball) {
    ball.userData.state = 'spent';
    ball.userData.spent = true;
    ball.userData.velocity.set(0, 0, 0);
    ball.visible = false;
    ball.position.copy(ball.userData.spawn);
    ball.rotation.set(0, 0, 0);
    this.stopRollingIfIdle();
  }

  stopRollingIfIdle() {
    const anyRolling = this.balls.some((ball) => ball.userData.state === 'rolling');
    if (!anyRolling) this.game.audio.stopRolling();
  }

  setSelectedBall(ball) {
    if (this.selectedBall?.material?.emissive) {
      this.selectedBall.material.emissive.setHex(this.selectedBall.userData.colorHex);
      this.selectedBall.material.emissive.multiplyScalar(0.08);
    }
    this.selectedBall = ball;
    if (this.selectedBall?.material?.emissive) {
      this.selectedBall.material.emissive.setHex(0xffffff);
    }
  }

  clear() {
    this.cancelTimers();
    this.balls.forEach((ball) => {
      this.scene.remove(ball);
      ball.material.dispose();
    });
    this.balls = [];
    this.selectedBall = null;
  }

  cancelTimers() {
    this.ballTimers.forEach((t) => window.clearTimeout(t));
    this.ballTimers = [];
  }

  dispose() {
    this.clear();
    this.sharedBallGeo.dispose();
  }
}
