import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { InputManager } from '../src/InputManager.js';

describe('InputManager.finishAim', () => {
  it('keeps an under-threshold ball placed instead of returning it to the shelf', () => {
    const placedPos = new THREE.Vector3(0.2, 0.16, 0.4);
    const ball = new THREE.Object3D();
    ball.position.copy(placedPos);
    ball.userData = {
      state: 'placed',
      velocity: new THREE.Vector3(1, 0, -1)
    };
    const manager = Object.create(InputManager.prototype);
    manager.drag = {
      ball,
      placedPos: placedPos.clone(),
      aimArmed: true,
      aiming: true
    };
    manager._lastAim = { valid: false };
    manager.orbit = { enabled: false };
    manager.resetAimPreview = vi.fn();
    manager.game = {
      balls: {
        setSelectedBall: vi.fn(),
        launchBall: vi.fn()
      },
      hud: { updateHud: vi.fn() },
      currentLevelIndex: 0,
      mode: 'Easy',
      score: { score: 0, correctHits: 0 },
      remainingTime: Infinity
    };

    manager.finishAim();

    expect(ball.userData.state).toBe('placed');
    expect(ball.userData.velocity.length()).toBe(0);
    expect(ball.position.equals(placedPos)).toBe(true);
    expect(manager.drag).not.toBeNull();
    expect(manager.drag.aimArmed).toBe(false);
    expect(manager.drag.aiming).toBe(false);
    expect(manager.game.balls.setSelectedBall).toHaveBeenLastCalledWith(null);
    expect(manager.game.balls.launchBall).not.toHaveBeenCalled();
  });

  it('puts a placed ball back into positioning mode on the first click', () => {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial()
    );
    ball.userData.state = 'placed';
    ball.position.set(0, 0, 0);

    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 20);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    const manager = Object.create(InputManager.prototype);
    manager.camera = camera;
    manager.renderer = {
      xr: { isPresenting: false },
      domElement: {
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 1000 })
      }
    };
    manager.raycaster = { intersectObjects: vi.fn().mockReturnValue([]) };
    manager.setRaycasterFromEvent = vi.fn();
    manager.drag = {
      ball,
      placedPos: ball.position.clone(),
      aimArmed: false,
      aiming: false,
      startX: 0,
      startY: 0
    };
    manager.orbit = { enabled: true };
    manager.resetAimPreview = vi.fn();
    manager.game = {
      levelRunning: true,
      aimLine: { visible: false },
      balls: { setSelectedBall: vi.fn() },
      audio: { pick: vi.fn() },
      hud: { setAimPower: vi.fn(), updateHud: vi.fn() },
      currentLevelIndex: 0,
      mode: 'Easy',
      score: { score: 0, correctHits: 0 },
      remainingTime: Infinity
    };

    manager.onDesktopPointerDown({ button: 0, clientX: 530, clientY: 500 });

    expect(manager.placing).toMatchObject({ ball, repositioning: true });
    expect(manager.drag).toBeNull();
    expect(manager.orbit.enabled).toBe(false);
    expect(manager.game.aimLine.visible).toBe(false);
    expect(manager.game.hud.setAimPower).not.toHaveBeenCalled();
    expect(manager.game.balls.setSelectedBall).toHaveBeenCalledWith(ball);
  });

  it('arms aiming only after a repositioned ball has been released', () => {
    const ball = new THREE.Object3D();
    ball.userData = { state: 'placed' };
    ball.position.set(0, 0.16, 0.4);

    const manager = Object.create(InputManager.prototype);
    manager.placing = { ball, repositioning: true };
    manager.drag = null;
    manager.isBallInsidePlacementZone = vi.fn().mockReturnValue(true);
    manager.orbit = { enabled: false };
    manager.resetAimPreview = vi.fn();
    manager.game = {
      currentLevelIndex: 0,
      mode: 'Easy',
      score: { score: 0, correctHits: 0 },
      remainingTime: Infinity,
      balls: { setSelectedBall: vi.fn() },
      hud: { updateHud: vi.fn() }
    };

    manager.finishPlacing();

    expect(manager.placing).toBeNull();
    expect(manager.drag).toMatchObject({ ball, aimArmed: true, aiming: false });
    expect(manager.game.balls.setSelectedBall).toHaveBeenCalledWith(null);
  });
});
