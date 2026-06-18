import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LEVELS, LAYOUT } from './constants.js';

export class InputManager {
  constructor(renderer, camera, game) {
    this.renderer = renderer;
    this.camera = camera;
    this.game = game;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAYOUT.floorY);
    this.controllers = [];

    this.orbit = new OrbitControls(camera, renderer.domElement);
    this.orbit.target.set(0, 0.45, -3.35);
    this.orbit.enableDamping = true;
    this.orbit.minDistance = 3;
    this.orbit.maxDistance = 9;
    this.orbit.maxPolarAngle = Math.PI * 0.48;
    this.orbit.update();

    this.setupDesktopControls();
    this.setupControllers();
    this.setupSliders();
  }

  setupDesktopControls() {
    this.renderer.domElement.addEventListener('pointerdown', (event) => this.onDesktopPointerDown(event));
    window.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() === 'f') this.focusDesktopView();
      if (event.key === 'Escape') this.game.balls.setSelectedBall(null);
    });
  }

  setupSliders() {
    const hud = this.game.hud;
    const update = () => {
      hud.ui.directionValue.textContent = `${hud.ui.directionInput.value}°`;
      hud.ui.angleValue.textContent = `${hud.ui.angleInput.value}°`;
      hud.ui.powerValue.textContent = parseFloat(hud.ui.powerInput.value).toFixed(1);
    };

    hud.ui.directionInput.addEventListener('input', update);
    hud.ui.angleInput.addEventListener('input', update);
    hud.ui.powerInput.addEventListener('input', update);

    hud.ui.throwBtn.addEventListener('click', () => this.throwWithSliders());
  }

  throwWithSliders() {
    const ball = this.game.balls.selectedBall;
    if (!ball || !this.game.levelRunning) return;

    const aim = this.game.hud.getAimValues();
    const directionRad = (aim.directionDeg * Math.PI) / 180;
    const angleRad = (aim.angleDeg * Math.PI) / 180;
    const speed = aim.power;

    const velocity = new THREE.Vector3(
      Math.sin(directionRad) * speed,
      Math.sin(angleRad) * speed * 0.3,
      -Math.cos(directionRad) * speed
    );

    this.game.balls.launchBall(ball, LAYOUT.releasePoint.clone(), velocity);
    this.game.balls.setSelectedBall(null);
    this.game.hud.disableThrowBtn();
  }

  focusDesktopView() {
    if (this.renderer.xr.isPresenting) return;
    this.camera.position.set(0, 1.65, 4.2);
    this.camera.lookAt(0, 0.45, -3.35);
    if (this.orbit) {
      this.orbit.target.set(0, 0.45, -3.35);
      this.orbit.update();
    }
  }

  setupControllers() {
    for (let i = 0; i < 2; i += 1) {
      const controller = this.renderer.xr.getController(i);
      controller.userData.grabbed = null;
      controller.userData.history = [];

      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0, -1)
        ]),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.68 })
      );
      line.name = 'ray';
      line.scale.z = 4.5;
      controller.add(line);

      controller.addEventListener('selectstart', (event) => this.onSelectStart(controller, event));
      controller.addEventListener('selectend', (event) => this.onSelectEnd(controller, event));

      this.game.scene.add(controller);
      this.controllers.push(controller);
    }
  }

  onSelectStart(controller, event) {
    if (!this.game.levelRunning) return;

    const hit = this.findControllerBall(controller);
    if (!hit) return;

    const ball = hit.object;
    if (ball.userData.state !== 'ready') return;

    controller.userData.grabbed = ball;
    ball.userData.state = 'held';
    controller.attach(ball);
    ball.position.set(0, 0, -0.18);
    this.game.audio.pick();
    this.pulseController(event, 0.35, 65);
    this.game.hud.updateHud(`Đang cầm bóng ${ball.userData.label}.`,
      this.game.currentLevelIndex, this.game.mode, this.game.score.score,
      this.game.score.correctHits, this.game.remainingTime);
  }

  onSelectEnd(controller, event) {
    const ball = controller.userData.grabbed;
    if (!ball) return;

    this.game.scene.attach(ball);
    controller.userData.grabbed = null;

    if (this.game.mix.tryPlaceBallInNearestMixSlot(ball)) {
      this.pulseController(event, 0.25, 60);
      return;
    }

    const velocity = this.getControllerThrowVelocity(controller);
    if (velocity.length() < 1.1) {
      this.game.balls.resetBall(ball);
      this.game.hud.updateHud('Ném mạnh hơn để bóng lăn xuống lane.',
        this.game.currentLevelIndex, this.game.mode, this.game.score.score,
        this.game.score.correctHits, this.game.remainingTime);
      return;
    }

    velocity.x = THREE.MathUtils.clamp(velocity.x, -4.8, 4.8);
    velocity.y = THREE.MathUtils.clamp(velocity.y + 0.25, -0.2, 3.2);
    velocity.z = Math.min(velocity.z - 3.6, -4.2);
    this.game.balls.launchBall(ball, ball.position.clone(), velocity);
    this.pulseController(event, 0.18, 45);
  }

  findControllerBall(controller) {
    const tempMatrix = new THREE.Matrix4();
    tempMatrix.identity().extractRotation(controller.matrixWorld);

    this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    const candidates = this.game.balls.balls.filter((ball) => ball.userData.state === 'ready');
    const hits = this.raycaster.intersectObjects(candidates, false);
    return hits[0] || null;
  }

  getControllerThrowVelocity(controller) {
    const history = controller.userData.history;
    if (history.length < 2) return new THREE.Vector3(0, 0, -4);

    const newest = history[history.length - 1];
    let oldest = history[0];
    for (let i = history.length - 2; i >= 0; i -= 1) {
      if (newest.time - history[i].time > 0.07) {
        oldest = history[i];
        break;
      }
    }

    const dt = Math.max(newest.time - oldest.time, 0.016);
    return newest.pos.clone().sub(oldest.pos).divideScalar(dt);
  }

  onDesktopPointerDown(event) {
    if (event.button !== 0 || this.renderer.xr.isPresenting || !this.game.levelRunning) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const readyBalls = this.game.balls.balls.filter((ball) => ball.userData.state === 'ready');
    const ballHits = this.raycaster.intersectObjects(readyBalls, false);
    if (ballHits.length > 0) {
      const hitBall = ballHits[0].object;
      this.game.balls.setSelectedBall(hitBall);
      this.game.hud.enableThrowBtn();
      this.game.audio.pick();
      this.game.hud.updateHud(`Đã chọn bóng ${hitBall.userData.label}. Chỉnh hướng/góc/lực rồi bấm Ném bóng.`,
        this.game.currentLevelIndex, this.game.mode, this.game.score.score,
        this.game.score.correctHits, this.game.remainingTime);
      return;
    }

    if (!this.game.balls.selectedBall) return;

    const cfg = LEVELS[this.game.currentLevelIndex];
    const slotHits = cfg.mixing ? this.raycaster.intersectObjects(this.game.mix.mixSlotObjects, false) : [];
    if (slotHits.length > 0) {
      const slot = this.game.mix.mixSlots[slotHits[0].object.userData.mixSlotIndex];
      if (slot?.ball) {
        this.game.hud.updateHud('Slot mix này đã có bóng. Chọn slot còn trống.',
          this.game.currentLevelIndex, this.game.mode, this.game.score.score,
          this.game.score.correctHits, this.game.remainingTime);
        return;
      }
      this.game.mix.placeBallInMixSlot(this.game.balls.selectedBall, slot);
      return;
    }

    const targetHits = this.raycaster.intersectObjects(
      this.game.targets.targets.filter((target) => target.visible), true
    );
    let aimPoint = null;
    if (targetHits.length > 0) {
      const target = this.game.targets.findTargetRoot(targetHits[0].object);
      if (!target) return;
      aimPoint = new THREE.Vector3();
      target.getWorldPosition(aimPoint);
    } else {
      aimPoint = new THREE.Vector3();
      if (!this.raycaster.ray.intersectPlane(this.aimPlane, aimPoint)) return;
      aimPoint.x = THREE.MathUtils.clamp(aimPoint.x, -LAYOUT.laneWidth * 0.48, LAYOUT.laneWidth * 0.48);
      aimPoint.z = THREE.MathUtils.clamp(aimPoint.z, LAYOUT.laneEndZ, LAYOUT.laneStartZ);
      aimPoint.y = LAYOUT.ballRadius;
    }

    const start = LAYOUT.releasePoint.clone();
    const toAim = aimPoint.clone().sub(start);
    const flatDistance = Math.max(Math.hypot(toAim.x, toAim.z), 0.1);
    const speed = THREE.MathUtils.clamp(flatDistance * 1.58, 7.2, 13.2);
    const velocity = new THREE.Vector3(
      (toAim.x / flatDistance) * speed,
      THREE.MathUtils.clamp((aimPoint.y - start.y) * 1.2 + 0.06, 0.02, 1.7),
      (toAim.z / flatDistance) * speed
    );

    this.game.balls.launchBall(this.game.balls.selectedBall, start, velocity);
    this.game.balls.setSelectedBall(null);
    this.game.hud.disableThrowBtn();
  }

  pulseController(event, intensity, duration) {
    const actuator = event?.data?.gamepad?.hapticActuators?.[0] || event?.inputSource?.gamepad?.hapticActuators?.[0];
    if (actuator?.pulse) {
      actuator.pulse(intensity, duration);
    }
  }

  pulseAll(intensity, duration) {
    const session = this.renderer.xr.getSession();
    if (!session) return;
    session.inputSources.forEach((source) => {
      const actuator = source.gamepad?.hapticActuators?.[0];
      if (actuator?.pulse) {
        actuator.pulse(intensity, duration);
      }
    });
  }

  updateControllers() {
    const now = performance.now() / 1000;
    this.controllers.forEach((controller) => {
      const pos = new THREE.Vector3();
      pos.setFromMatrixPosition(controller.matrixWorld);
      controller.userData.history.push({ time: now, pos });
      while (controller.userData.history.length > 8) {
        controller.userData.history.shift();
      }
    });
  }

  update() {
    if (this.orbit && !this.renderer.xr.isPresenting) {
      this.orbit.update();
    }
    this.updateControllers();
  }
}
