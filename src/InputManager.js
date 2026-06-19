import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LEVELS, LAYOUT, AIM } from './constants.js';
import { computeAim, aimVelocity, predictParabola, powerColor } from './aimMath.js';

export class InputManager {
  constructor(renderer, camera, game) {
    this.renderer = renderer;
    this.camera = camera;
    this.game = game;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.controllers = [];
    this.drag = null;
    this.placing = null;

    this.orbit = new OrbitControls(camera, renderer.domElement);
    this.orbit.target.set(0, 0.45, -3.35);
    this.orbit.enableDamping = true;
    this.orbit.minDistance = 3;
    this.orbit.maxDistance = 9;
    this.orbit.maxPolarAngle = Math.PI * 0.48;
    this.orbit.update();

    this.setupDesktopControls();
    this.setupControllers();
  }

  setupDesktopControls() {
    this.renderer.domElement.addEventListener('pointerdown', (event) => this.onDesktopPointerDown(event));
    this.renderer.domElement.addEventListener('pointermove', (event) => this.onDesktopPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onDesktopPointerUp(event));
    window.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() === 'f') this.focusDesktopView();
      if (event.key === 'Escape') this.cancelDrag();
    });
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

  setRaycasterFromEvent(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  onDesktopPointerDown(event) {
    if (event.button !== 0 || this.renderer.xr.isPresenting || !this.game.levelRunning) return;

    this.setRaycasterFromEvent(event);

    // Phase B start: a ball is already placed on the lane. This pointerdown
    // anchors the aim drag at the current pointer position (no re-picking).
    if (this.drag && this.drag.ball.userData.state === 'placed') {
      this.drag.startX = event.clientX;
      this.drag.startY = event.clientY;
      this.drag.aiming = true;
      this._lastAim = null;
      this.orbit.enabled = false;
      this.game.aimLine.visible = true;
      return;
    }

    // Phase A start: pick up a ready ball from the shelf to place it.
    const readyBalls = this.game.balls.balls.filter((ball) => ball.userData.state === 'ready');
    const ballHits = this.raycaster.intersectObjects(readyBalls, false);
    if (ballHits.length > 0) {
      const hitBall = ballHits[0].object;
      this.game.balls.setSelectedBall(hitBall);
      this.game.audio.pick();
      this.placing = { ball: hitBall, startX: event.clientX, startY: event.clientY };
      this.orbit.enabled = false;
      this.game.hud.updateHud('Kéo bóng ra đường băng rồi thả để đặt.',
        this.game.currentLevelIndex, this.game.mode, this.game.score.score,
        this.game.score.correctHits, this.game.remainingTime);
    }
  }

  onDesktopPointerMove(event) {
    if (this.placing) {
      this.setRaycasterFromEvent(event);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAYOUT.ballRadius);
      const point = new THREE.Vector3();
      if (!this.raycaster.ray.intersectPlane(plane, point)) return;

      // Keep placement near the launch end of the lane so the throw still has
      // the full lane to travel: clamp X inside the rails and Z to a small zone.
      const xLimit = LAYOUT.laneWidth * 0.5 - LAYOUT.ballRadius;
      point.x = THREE.MathUtils.clamp(point.x, -xLimit, xLimit);
      point.z = THREE.MathUtils.clamp(point.z, LAYOUT.laneStartZ - 1.5, LAYOUT.laneStartZ);
      point.y = LAYOUT.ballRadius;
      this.placing.ball.position.copy(point);
      return;
    }

    if (this.drag && this.drag.aiming) {
      const dx = this.drag.startX - event.clientX;
      const dy = event.clientY - this.drag.startY;
      const aim = computeAim(dx, dy);
      this._lastAim = aim;
      this.renderAimTrajectory(aim);
    }
  }

  renderAimTrajectory(aim) {
    const line = this.game.aimLine;
    const pts = predictParabola(aim.directionRad, aim.power, this.drag.placedPos);
    const arr = line.geometry.attributes.position.array;
    for (let i = 0; i < pts.length; i += 1) {
      arr[i * 3] = pts[i].x;
      arr[i * 3 + 1] = pts[i].y;
      arr[i * 3 + 2] = pts[i].z;
    }
    line.geometry.attributes.position.needsUpdate = true;
    const ratio = (aim.power - AIM.minPower) / (AIM.maxPower - AIM.minPower);
    line.material.color.setHex(powerColor(ratio));
    line.material.opacity = aim.valid ? 0.9 : 0.35;
  }

  onDesktopPointerUp(event) {
    if (this.placing) {
      this.finishPlacing(event);
      return;
    }

    if (this.drag && this.drag.aiming) {
      this.finishAim();
    }
  }

  finishPlacing(event) {
    const placing = this.placing;
    const ball = placing.ball;
    const cfg = LEVELS[this.game.currentLevelIndex];

    // Mix levels: dropping the ball over a mix slot keeps the existing behavior.
    if (cfg.mixing && event) {
      this.setRaycasterFromEvent(event);
      const slotHits = this.raycaster.intersectObjects(this.game.mix.mixSlotObjects, false);
      if (slotHits.length > 0) {
        const slot = this.game.mix.mixSlots[slotHits[0].object.userData.mixSlotIndex];
        if (slot?.ball) {
          // Slot already taken: return the dragged ball to its shelf home so it
          // isn't left stranded near the mix box.
          ball.userData.state = 'ready';
          ball.position.copy(ball.userData.spawn);
          ball.rotation.set(0, 0, 0);
          this.game.hud.updateHud('Slot mix này đã có bóng. Chọn slot còn trống.',
            this.game.currentLevelIndex, this.game.mode, this.game.score.score,
            this.game.score.correctHits, this.game.remainingTime);
        } else {
          this.game.mix.placeBallInMixSlot(ball, slot);
        }
        this.placing = null;
        this.orbit.enabled = true;
        this.game.balls.setSelectedBall(null);
        return;
      }
    }

    // Quick click (little or no drag): place at the default lane release point.
    const dragLen = event ? Math.hypot(event.clientX - placing.startX, event.clientY - placing.startY) : 0;
    if (dragLen < AIM.minDragPx) {
      ball.position.set(LAYOUT.releasePoint.x, LAYOUT.ballRadius, LAYOUT.releasePoint.z);
    }

    // Transition to Phase B (aim) on the same gesture release.
    ball.userData.state = 'placed';
    this.drag = {
      ball,
      placedPos: ball.position.clone(),
      startX: event ? event.clientX : placing.startX,
      startY: event ? event.clientY : placing.startY,
      aiming: false
    };
    this._lastAim = null;
    this.placing = null;
    this.orbit.enabled = false;
    this.game.aimLine.visible = true;
    this.game.hud.updateHud('Kéo ngược lại rồi thả để bắn — đường ngắm hiển thị hướng bóng nảy tường.',
      this.game.currentLevelIndex, this.game.mode, this.game.score.score,
      this.game.score.correctHits, this.game.remainingTime);
  }

  finishAim() {
    const drag = this.drag;
    const aim = this._lastAim;

    if (!aim || !aim.valid) {
      // Keep the ball placed so the user can retry the aim drag.
      this.drag.aiming = false;
      this._lastAim = null;
      this.game.hud.updateHud('Kéo xa hơn để bắn bóng.',
        this.game.currentLevelIndex, this.game.mode, this.game.score.score,
        this.game.score.correctHits, this.game.remainingTime);
      return;
    }

    const velocity = aimVelocity(aim.directionRad, aim.power);
    this.game.balls.launchBall(drag.ball, drag.placedPos.clone(), velocity);
    this.game.balls.setSelectedBall(null);
    this.drag = null;
    this._lastAim = null;
    this.orbit.enabled = true;
    if (this.game.aimLine) this.game.aimLine.visible = false;
  }

  cancelDrag() {
    // Return any held (placing) or placed (aiming) ball back to the shelf.
    const ball = this.placing?.ball || this.drag?.ball;
    if (ball) {
      ball.userData.state = 'ready';
      ball.position.copy(ball.userData.spawn);
      ball.rotation.set(0, 0, 0);
      this.game.balls.setSelectedBall(null);
    }
    this.drag = null;
    this.placing = null;
    this._lastAim = null;
    this.orbit.enabled = true;
    if (this.game.aimLine) this.game.aimLine.visible = false;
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
