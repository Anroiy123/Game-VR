# Hard Mode Pachinko + Roulette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến Hard mode thành ba level pachinko tăng dần độ khó, với vật cản có độ nảy riêng và bia quay liên tục ở Level 2-3, trong khi Easy giữ nguyên hành vi hiện tại.

**Architecture:** `LEVELS` giữ dữ liệu chung và thêm overlay `hard`; helper thuần `getLevelRuntimeConfig()` tạo bản config runtime không mutate dữ liệu gốc. Obstacle visual được tách sang factory nhỏ để kiểm thử độc lập, còn `TargetManager` giữ config runtime đang chạy để dựng và animate roulette đúng mode. Physics tiếp tục dùng collider tròn hiện tại nhưng đọc hệ số `bounce` từ từng obstacle.

**Tech Stack:** JavaScript ES modules, Three.js 0.176, Vite 5, Vitest 4, WebXR.

---

## File Map

- Modify: `src/constants.js` - khai báo overlay Hard cho từng level và tạo config runtime bất biến.
- Create: `src/ObstacleFactory.js` - dựng mesh/collider và visual riêng cho `peg`, `bumper`, `gate`.
- Modify: `src/VRColorBowling.js` - dùng config runtime khi bắt đầu level và gọi obstacle factory.
- Modify: `src/BallManager.js` - dùng hệ số nảy của obstacle khi phản xạ vận tốc.
- Modify: `src/TargetManager.js` - giữ config runtime, dựng ellipse roulette theo config, animate theo tốc độ runtime.
- Modify: `tests/constants.test.js` - bảo vệ merge Easy/Hard, progression, geometry bounds và dữ liệu obstacle.
- Create: `tests/obstacleFactory.test.js` - kiểm tra collider metadata và visual phân biệt từng loại.
- Modify: `tests/ballManager.test.js` - kiểm tra bounce riêng và fallback hiện tại.
- Modify: `tests/targetManager.test.js` - kiểm tra roulette Level 2-3 không chồng bia và quay theo runtime config.
- Modify: `README.md` - mô tả gameplay Hard mới và bỏ roadmap đã hoàn thành.
- Modify: `docs/04_Testing_Checklist.md` - thêm checklist regression cho pachinko và target xoay.

### Task 1: Hard Runtime Configuration

**Files:**
- Modify: `src/constants.js:51-99`
- Modify: `tests/constants.test.js:1-143`

- [ ] **Step 1: Import helper và viết các test thất bại cho Easy/Hard overlay**

Đổi import đầu `tests/constants.test.js` thành:

```js
import { describe, it, expect } from 'vitest';
import {
  COLORS,
  MIX_RECIPES,
  LEVELS,
  TIERS,
  MODE,
  LAYOUT,
  AIM,
  getLevelRuntimeConfig
} from '../src/constants.js';
```

Thêm sau block `describe('LEVELS', ...)` hiện tại:

```js
describe('getLevelRuntimeConfig', () => {
  it('keeps Easy fixed and free of Hard obstacles', () => {
    LEVELS.forEach((level) => {
      const runtime = getLevelRuntimeConfig(level, MODE.EASY);

      expect(runtime).not.toBe(level);
      expect(runtime).not.toHaveProperty('hard');
      expect(runtime.targetLayout).toBe('fixed');
      expect(runtime.obstacles).toEqual([]);
    });
  });

  it('layers progressively harder layouts without mutating LEVELS', () => {
    const hard1 = getLevelRuntimeConfig(LEVELS[0], MODE.HARD);
    const hard2 = getLevelRuntimeConfig(LEVELS[1], MODE.HARD);
    const hard3 = getLevelRuntimeConfig(LEVELS[2], MODE.HARD);

    expect(hard1.targetLayout).toBe('fixed');
    expect(hard1.obstacles.length).toBeGreaterThan(0);
    expect(hard2.targetLayout).toBe('roulette');
    expect(hard3.targetLayout).toBe('roulette');
    expect(hard2.rouletteSpeed).toBeGreaterThan(0);
    expect(hard3.rouletteSpeed).toBeGreaterThan(hard2.rouletteSpeed);
    expect(hard2.obstacles.length).toBeGreaterThan(hard1.obstacles.length);
    expect(hard3.obstacles.length).toBeGreaterThan(hard2.obstacles.length);
    expect(LEVELS.every((level) => level.obstacles.length === 0)).toBe(true);
  });

  it('returns cloned obstacle and color arrays', () => {
    const runtime = getLevelRuntimeConfig(LEVELS[1], MODE.HARD);
    runtime.obstacles[0].x = 99;
    runtime.targetColorIds.push('white');

    expect(LEVELS[1].hard.obstacles[0].x).not.toBe(99);
    expect(LEVELS[1].targetColorIds).not.toContain('white');
  });

  it('keeps every Hard obstacle inside the playable lane', () => {
    LEVELS.forEach((level) => {
      const runtime = getLevelRuntimeConfig(level, MODE.HARD);

      runtime.obstacles.forEach((obstacle) => {
        const occupiedHalfWidth = Math.abs(obstacle.x) + obstacle.radius + LAYOUT.ballRadius;
        expect(occupiedHalfWidth).toBeLessThanOrEqual(LAYOUT.laneWidth * 0.5);
        expect(obstacle.z).toBeLessThan(LAYOUT.releasePoint.z - 0.75);
        expect(obstacle.z).toBeGreaterThan(LAYOUT.targetZ + 0.6);
        expect(obstacle.radius).toBeGreaterThan(0);
        expect(obstacle.bounce).toBeGreaterThanOrEqual(0.72);
        expect(obstacle.bounce).toBeLessThanOrEqual(0.95);
        expect(['peg', 'bumper', 'gate']).toContain(obstacle.type);
      });
    });
  });

  it('introduces bumpers and gate posts after Level 1', () => {
    const level1Types = new Set(getLevelRuntimeConfig(LEVELS[0], MODE.HARD).obstacles.map((item) => item.type));
    const level2Types = new Set(getLevelRuntimeConfig(LEVELS[1], MODE.HARD).obstacles.map((item) => item.type));
    const level3Types = new Set(getLevelRuntimeConfig(LEVELS[2], MODE.HARD).obstacles.map((item) => item.type));

    expect([...level1Types]).toEqual(['peg']);
    expect(level2Types).toEqual(new Set(['peg', 'bumper', 'gate']));
    expect(level3Types).toEqual(new Set(['peg', 'bumper', 'gate']));
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận helper chưa tồn tại**

Run:

```powershell
npx vitest run tests/constants.test.js
```

Expected: FAIL khi import vì `../src/constants.js` chưa export `getLevelRuntimeConfig`.

- [ ] **Step 3: Thêm overlay Hard chính xác vào ba level**

Trong từng object của `LEVELS`, giữ nguyên `obstacles: []` và thêm nhánh `hard` ngay sau nó. Level 1:

```js
    obstacles: [],
    hard: {
      targetLayout: 'fixed',
      obstacles: [
        { type: 'peg', x: -0.55, z: -1.2, radius: 0.11, bounce: 0.74 },
        { type: 'peg', x: 0.55, z: -1.2, radius: 0.11, bounce: 0.74 },
        { type: 'peg', x: 0, z: -2.2, radius: 0.13, bounce: 0.76 },
        { type: 'peg', x: -0.72, z: -3.15, radius: 0.11, bounce: 0.74 },
        { type: 'peg', x: 0.72, z: -3.15, radius: 0.11, bounce: 0.74 }
      ]
    }
```

Level 2:

```js
    obstacles: [],
    hard: {
      targetLayout: 'roulette',
      rouletteSpeed: 0.38,
      rouletteCenterY: 0.74,
      rouletteRadiusX: 0.82,
      rouletteRadiusY: 0.5,
      obstacles: [
        { type: 'peg', x: -0.62, z: -1.1, radius: 0.11, bounce: 0.74 },
        { type: 'peg', x: 0.62, z: -1.1, radius: 0.11, bounce: 0.74 },
        { type: 'bumper', x: 0, z: -2.0, radius: 0.16, bounce: 0.9 },
        { type: 'peg', x: -0.75, z: -3.0, radius: 0.12, bounce: 0.76 },
        { type: 'peg', x: 0.75, z: -3.0, radius: 0.12, bounce: 0.76 },
        { type: 'gate', x: -0.32, z: -4.05, radius: 0.12, bounce: 0.78 },
        { type: 'gate', x: 0.32, z: -4.05, radius: 0.12, bounce: 0.78 },
        { type: 'peg', x: 0, z: -5.1, radius: 0.13, bounce: 0.76 },
        { type: 'bumper', x: 0.58, z: -5.8, radius: 0.16, bounce: 0.9 }
      ]
    }
```

Level 3:

```js
    obstacles: [],
    hard: {
      targetLayout: 'roulette',
      targetRadius: 0.17,
      rouletteSpeed: 0.62,
      rouletteCenterY: 1.15,
      rouletteRadiusX: 1.12,
      rouletteRadiusY: 0.98,
      obstacles: [
        { type: 'peg', x: -0.78, z: -0.95, radius: 0.1, bounce: 0.73 },
        { type: 'peg', x: 0, z: -1.3, radius: 0.14, bounce: 0.77 },
        { type: 'peg', x: 0.78, z: -0.95, radius: 0.1, bounce: 0.73 },
        { type: 'bumper', x: -0.5, z: -2.25, radius: 0.17, bounce: 0.93 },
        { type: 'bumper', x: 0.5, z: -2.25, radius: 0.17, bounce: 0.93 },
        { type: 'peg', x: 0, z: -3.05, radius: 0.12, bounce: 0.76 },
        { type: 'gate', x: -0.34, z: -3.85, radius: 0.13, bounce: 0.8 },
        { type: 'gate', x: 0.34, z: -3.85, radius: 0.13, bounce: 0.8 },
        { type: 'peg', x: -0.82, z: -4.65, radius: 0.1, bounce: 0.73 },
        { type: 'peg', x: 0.82, z: -4.65, radius: 0.1, bounce: 0.73 },
        { type: 'bumper', x: 0, z: -5.3, radius: 0.18, bounce: 0.94 },
        { type: 'gate', x: -0.35, z: -6.05, radius: 0.12, bounce: 0.8 },
        { type: 'gate', x: 0.35, z: -6.05, radius: 0.12, bounce: 0.8 }
      ]
    }
```

Mỗi cặp object `gate` cùng `z` là hai trụ tạo thành một khe hẹp; collision vẫn là collider tròn nên không cần loại physics mới.

- [ ] **Step 4: Export helper tạo runtime config không mutate dữ liệu gốc**

Thêm ngay sau `MODE` trong `src/constants.js`:

```js
export function getLevelRuntimeConfig(level, mode) {
  const { hard, ...base } = level;
  const overlay = mode === MODE.HARD ? hard || {} : {};
  const runtime = { ...base, ...overlay };

  runtime.obstacles = (runtime.obstacles || []).map((obstacle) => ({ ...obstacle }));
  ['targetColorIds', 'sourceColorIds', 'scoringColorIds'].forEach((field) => {
    if (runtime[field]) runtime[field] = [...runtime[field]];
  });

  return runtime;
}
```

- [ ] **Step 5: Chạy test constants và xác nhận progression pass**

Run:

```powershell
npx vitest run tests/constants.test.js
```

Expected: PASS toàn bộ test trong `tests/constants.test.js`, gồm năm test mới cho runtime config.

- [ ] **Step 6: Commit runtime config**

```powershell
git add src/constants.js tests/constants.test.js
git commit -m "feat: add layered hard mode level configs"
```

### Task 2: Typed Obstacle Factory

**Files:**
- Create: `src/ObstacleFactory.js`
- Create: `tests/obstacleFactory.test.js`
- Modify: `src/VRColorBowling.js:1-11,226-242`

- [ ] **Step 1: Viết test thất bại cho collider metadata và visual từng loại**

Tạo `tests/obstacleFactory.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { LAYOUT } from '../src/constants.js';
import { createObstacleMesh } from '../src/ObstacleFactory.js';

describe('createObstacleMesh', () => {
  it('copies physics tuning into collider metadata', () => {
    const mesh = createObstacleMesh({
      type: 'peg',
      x: -0.4,
      z: -2.2,
      radius: 0.12,
      bounce: 0.75
    });

    expect(mesh.position.x).toBeCloseTo(-0.4, 5);
    expect(mesh.position.z).toBeCloseTo(-2.2, 5);
    expect(mesh.position.y).toBeGreaterThan(LAYOUT.floorY);
    expect(mesh.userData).toMatchObject({
      obstacleType: 'peg',
      radius: 0.12,
      bounce: 0.75
    });
    expect(mesh.geometry.parameters.radiusTop).toBeCloseTo(0.12, 5);
  });

  it('makes bumpers taller and more emissive than pegs', () => {
    const peg = createObstacleMesh({ type: 'peg', x: 0, z: -2, radius: 0.12, bounce: 0.75 });
    const bumper = createObstacleMesh({ type: 'bumper', x: 0, z: -2, radius: 0.16, bounce: 0.92 });

    expect(bumper.geometry.parameters.height).toBeGreaterThan(peg.geometry.parameters.height);
    expect(bumper.material.emissiveIntensity).toBeGreaterThan(peg.material.emissiveIntensity);
    expect(bumper.userData.obstacleType).toBe('bumper');
  });

  it('gives gate posts a distinct cyan material', () => {
    const peg = createObstacleMesh({ type: 'peg', x: 0, z: -2, radius: 0.12, bounce: 0.75 });
    const gate = createObstacleMesh({ type: 'gate', x: 0, z: -2, radius: 0.12, bounce: 0.8 });

    expect(gate.material.color.getHex()).not.toBe(peg.material.color.getHex());
    expect(gate.userData.obstacleType).toBe('gate');
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận module chưa tồn tại**

Run:

```powershell
npx vitest run tests/obstacleFactory.test.js
```

Expected: FAIL với lỗi không resolve được `../src/ObstacleFactory.js`.

- [ ] **Step 3: Tạo factory mesh dùng chung cho peg, bumper và gate**

Tạo `src/ObstacleFactory.js`:

```js
import * as THREE from 'three';
import { LAYOUT } from './constants.js';

const OBSTACLE_STYLES = {
  peg: {
    color: 0x29313b,
    emissive: 0x101626,
    emissiveIntensity: 0.45,
    height: 0.5
  },
  bumper: {
    color: 0xff3bce,
    emissive: 0x9d075f,
    emissiveIntensity: 1.2,
    height: 0.72
  },
  gate: {
    color: 0x31d8ff,
    emissive: 0x0b5680,
    emissiveIntensity: 0.9,
    height: 0.58
  }
};

export function createObstacleMesh(item) {
  const style = OBSTACLE_STYLES[item.type] || OBSTACLE_STYLES.peg;
  const obstacle = new THREE.Mesh(
    new THREE.CylinderGeometry(item.radius, item.radius, style.height, 28),
    new THREE.MeshStandardMaterial({
      color: style.color,
      roughness: 0.4,
      metalness: 0.35,
      emissive: style.emissive,
      emissiveIntensity: style.emissiveIntensity
    })
  );

  obstacle.position.set(item.x, LAYOUT.floorY + style.height * 0.5, item.z);
  obstacle.userData.obstacleType = item.type;
  obstacle.userData.radius = item.radius;
  obstacle.userData.bounce = item.bounce;
  return obstacle;
}
```

- [ ] **Step 4: Thay code dựng cylinder trực tiếp bằng obstacle factory**

Thêm import trong `src/VRColorBowling.js`:

```js
import { createObstacleMesh } from './ObstacleFactory.js';
```

Thay toàn bộ `buildObstacles(cfg)` bằng:

```js
  buildObstacles(cfg) {
    cfg.obstacles.forEach((item) => {
      const obstacle = createObstacleMesh(item);
      this.scene.add(obstacle);
      this.obstacleObjects.push(obstacle);
    });
  }
```

- [ ] **Step 5: Chạy factory test và full test suite**

Run:

```powershell
npx vitest run tests/obstacleFactory.test.js
npm test
```

Expected: factory test PASS; full suite PASS với số test tăng thêm 3.

- [ ] **Step 6: Commit obstacle factory**

```powershell
git add src/ObstacleFactory.js src/VRColorBowling.js tests/obstacleFactory.test.js
git commit -m "feat: render typed pachinko obstacles"
```

### Task 3: Per-Obstacle Arcade Bounce

**Files:**
- Modify: `src/BallManager.js:241-263`
- Modify: `tests/ballManager.test.js:1-5,255`

- [ ] **Step 1: Viết test thất bại cho bounce riêng và fallback**

Đổi import đầu `tests/ballManager.test.js` thành:

```js
import { describe, it, expect, vi } from 'vitest';
```

Thêm cuối file:

```js
describe('handleObstacleCollisions', () => {
  function createCollisionHarness(bounce) {
    const obstacle = new THREE.Object3D();
    obstacle.position.set(0, 0, 0);
    obstacle.userData.radius = 0.1;
    if (bounce !== undefined) obstacle.userData.bounce = bounce;

    const game = {
      obstacleObjects: [obstacle],
      audio: { bumper: vi.fn() },
      particles: { spawnSpark: vi.fn() }
    };
    const manager = new BallManager(new THREE.Scene(), game);
    const ball = new THREE.Object3D();
    ball.position.set(obstacle.userData.radius + LAYOUT.ballRadius, LAYOUT.ballRadius, 0);
    ball.userData.cooldown = 0;
    ball.userData.velocity = new THREE.Vector3(-10, 0, 0);
    return { manager, game, ball };
  }

  it('uses the obstacle bounce coefficient', () => {
    const { manager, game, ball } = createCollisionHarness(0.92);

    manager.handleObstacleCollisions(ball);

    expect(ball.userData.velocity.x).toBeCloseTo(9.2, 5);
    expect(ball.userData.velocity.y).toBeCloseTo(0.55, 5);
    expect(game.audio.bumper).toHaveBeenCalledOnce();
    expect(game.particles.spawnSpark).toHaveBeenCalledOnce();
    manager.dispose();
  });

  it('falls back to the current peg bounce when metadata is absent', () => {
    const { manager, ball } = createCollisionHarness(undefined);

    manager.handleObstacleCollisions(ball);

    expect(ball.userData.velocity.x).toBeCloseTo(7.8, 5);
    manager.dispose();
  });
});
```

- [ ] **Step 2: Chạy test và xác nhận custom bounce đang bị bỏ qua**

Run:

```powershell
npx vitest run tests/ballManager.test.js
```

Expected: test `uses the obstacle bounce coefficient` FAIL vì vận tốc X nhận `7.8` thay vì `9.2`; fallback test PASS.

- [ ] **Step 3: Đọc bounce từ obstacle trong collision hiện tại**

Trong `BallManager.handleObstacleCollisions()`, thay dòng tạo `reflected` bằng:

```js
      const bounce = obstacle.userData.bounce ?? 0.78;
      const reflected = velocity.clone().reflect(normal).multiplyScalar(bounce);
```

Giữ nguyên cooldown `0.08`, lift Y `0.55`, SFX và particle để va chạm vẫn rõ nhưng không thêm penalty.

- [ ] **Step 4: Chạy test collision và full suite**

Run:

```powershell
npx vitest run tests/ballManager.test.js
npm test
```

Expected: cả hai test collision PASS; full suite PASS.

- [ ] **Step 5: Commit physics tuning**

```powershell
git add src/BallManager.js tests/ballManager.test.js
git commit -m "feat: apply per-obstacle bounce tuning"
```

### Task 4: Runtime Roulette Targets and Game Wiring

**Files:**
- Modify: `src/TargetManager.js:1-10,114-144,185-212,267-301`
- Modify: `src/VRColorBowling.js:1-11,290-321`
- Modify: `tests/targetManager.test.js:1-4,144`

- [ ] **Step 1: Viết test thất bại cho ellipse Level 3 và runtime speed**

Đổi các import đầu `tests/targetManager.test.js` thành:

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { LEVELS, MODE, LAYOUT, getLevelRuntimeConfig } from '../src/constants.js';
import { TargetManager } from '../src/TargetManager.js';
```

Các dòng này thay toàn bộ ba import cũ, không giữ import Vitest, Three.js hoặc constants trùng nhau.

Thêm cuối file:

```js
describe('roulette runtime layout', () => {
  function buildHardRoulette(levelIndex) {
    const scene = new THREE.Scene();
    const game = { levelRunning: true };
    const manager = new TargetManager(scene, game);
    const cfg = getLevelRuntimeConfig(LEVELS[levelIndex], MODE.HARD);
    manager.buildTargets(cfg);
    return { scene, game, manager, cfg };
  }

  it('builds Level 2 targets under a roulette group', () => {
    const { manager, cfg } = buildHardRoulette(1);

    expect(manager.rouletteGroup).not.toBeNull();
    expect(manager.targets).toHaveLength(cfg.targetColorIds.length);
    expect(manager.targets.every((target) => target.parent === manager.rouletteGroup)).toBe(true);
    manager.dispose();
  });

  it('keeps all 18 Level 3 targets separated on the configured ellipse', () => {
    const { manager, cfg } = buildHardRoulette(2);
    let minimumDistance = Infinity;

    manager.targets.forEach((target, index) => {
      const next = manager.targets[(index + 1) % manager.targets.length];
      minimumDistance = Math.min(minimumDistance, target.position.distanceTo(next.position));
    });

    expect(manager.targets).toHaveLength(18);
    expect(minimumDistance).toBeGreaterThanOrEqual(cfg.targetRadius * 2 - 0.001);
    expect(cfg.rouletteRadiusX + cfg.targetRadius).toBeLessThan(LAYOUT.laneWidth * 0.5);
    expect(cfg.rouletteCenterY - cfg.rouletteRadiusY - cfg.targetRadius).toBeGreaterThanOrEqual(LAYOUT.floorY - 0.001);
    manager.dispose();
  });

  it('rotates using the active runtime speed', () => {
    const { manager, cfg } = buildHardRoulette(2);

    manager.animateTargets(0.5);

    expect(manager.rouletteGroup.rotation.z).toBeCloseTo(cfg.rouletteSpeed * 0.5, 5);
    manager.dispose();
  });

  it('moves target world positions when the roulette advances', () => {
    const { manager } = buildHardRoulette(1);
    const before = new THREE.Vector3();
    const after = new THREE.Vector3();
    manager.rouletteGroup.updateMatrixWorld(true);
    manager.targets[0].getWorldPosition(before);

    manager.animateTargets(0.5);
    manager.rouletteGroup.updateMatrixWorld(true);
    manager.targets[0].getWorldPosition(after);

    expect(after.distanceTo(before)).toBeGreaterThan(0.01);
    manager.dispose();
  });

  it('detects a correct hit at the target world position after rotation', () => {
    const { manager } = buildHardRoulette(1);
    manager.animateTargets(0.5);
    manager.rouletteGroup.updateMatrixWorld(true);

    const target = manager.targets[0];
    const center = new THREE.Vector3();
    target.getWorldPosition(center);
    manager.game.balls = {
      distancePointToBallPath: (point) => point.distanceTo(center)
    };
    const hitSpy = vi.spyOn(manager, 'onCorrectHit').mockImplementation(() => {});
    const ball = {
      position: center.clone(),
      userData: {
        cooldown: 0,
        previousPosition: center.clone().add(new THREE.Vector3(0, 0, 0.5)),
        colorId: target.userData.colorId
      }
    };

    manager.handleTargetCollisions(ball);

    expect(hitSpy).toHaveBeenCalledOnce();
    expect(hitSpy.mock.calls[0][1]).toBe(target);
    expect(hitSpy.mock.calls[0][2].distanceTo(center)).toBeLessThan(0.001);
    manager.dispose();
  });
});
```

- [ ] **Step 2: Chạy target tests và xác nhận config runtime chưa được dùng**

Run:

```powershell
npx vitest run tests/targetManager.test.js
```

Expected: ít nhất test runtime speed FAIL vì `animateTargets()` đang đọc base `LEVELS`, và test ellipse FAIL vì `buildTargets()` đang hard-code bán kính `0.72 x 0.44`.

- [ ] **Step 3: Cho TargetManager giữ config runtime của level đang chạy**

Đổi import đầu `src/TargetManager.js` thành:

```js
import { COLORS, LAYOUT } from './constants.js';
```

Trong constructor, thêm sau `this.rouletteGroup = null`:

```js
    this.currentConfig = null;
```

Ở đầu `buildTargets(cfg)`, thêm:

```js
    this.currentConfig = cfg;
```

Thay nhánh đặt parent roulette bằng:

```js
    if (cfg.targetLayout === 'roulette') {
      parent.position.set(0, cfg.rouletteCenterY ?? 0.72, LAYOUT.targetZ);
      this.scene.add(parent);
      this.rouletteGroup = parent;
    }
```

Thay nhánh đặt target roulette trong vòng `colors.forEach` bằng:

```js
      if (cfg.targetLayout === 'roulette') {
        const angle = (index / colors.length) * Math.PI * 2;
        const radiusX = cfg.rouletteRadiusX ?? 0.72;
        const radiusY = cfg.rouletteRadiusY ?? 0.44;
        target.position.set(Math.cos(angle) * radiusX, Math.sin(angle) * radiusY, 0);
        target.userData.localOffset = target.position.clone();
        parent.add(target);
      } else {
```

Trong `onCorrectHit()`, thay:

```js
    const cfg = LEVELS[this.game.currentLevelIndex];
```

bằng:

```js
    const cfg = this.currentConfig;
```

Thay đầu `animateTargets(dt)` bằng:

```js
  animateTargets(dt) {
    if (this.rouletteGroup && this.game.levelRunning) {
      const speed = this.currentConfig?.rouletteSpeed ?? 0;
      this.rouletteGroup.rotation.z += speed * dt;
    }
```

Trong `clear()`, thêm sau `this.targets = []`:

```js
    this.currentConfig = null;
```

- [ ] **Step 4: Dùng runtime config trong VRColorBowling.startLevel**

Đổi import constants trong `src/VRColorBowling.js` thành:

```js
import { LEVELS, MODE, LAYOUT, AIM, getLevelRuntimeConfig } from './constants.js';
```

Trong `startLevel()`, thay:

```js
    const cfg = LEVELS[levelId - 1];
```

bằng:

```js
    const baseCfg = LEVELS[levelId - 1];
    const cfg = getLevelRuntimeConfig(baseCfg, this.mode);
```

Sau `this.input.focusDesktopView();`, thêm:

```js
    const targetHint = cfg.targetLayout === 'roulette' ? 'bia đang xoay' : 'bia cố định';
```

Thay hai message HUD cuối `startLevel()` bằng:

```js
    if (cfg.mixing) {
      this.hud.updateHud(`${cfg.label}: đặt 2 bóng vào hộp mix để tạo màu mới, rồi ném bóng đúng màu vào ${targetHint}.`,
        this.currentLevelIndex, this.mode, this.score.score, this.score.correctHits, this.remainingTime);
    } else {
      this.hud.updateHud(`${cfg.label}: ném bóng đúng màu vào ${targetHint}.`,
        this.currentLevelIndex, this.mode, this.score.score, this.score.correctHits, this.remainingTime);
    }
```

- [ ] **Step 5: Chạy target tests, full suite và production build**

Run:

```powershell
npx vitest run tests/targetManager.test.js
npm test
npm run build
```

Expected: target tests PASS; full suite PASS; Vite build PASS. Cảnh báo chunk lớn hơn 500 kB hiện có không phải lỗi của feature này.

- [ ] **Step 6: Commit roulette runtime wiring**

```powershell
git add src/TargetManager.js src/VRColorBowling.js tests/targetManager.test.js
git commit -m "feat: rotate hard mode targets from runtime config"
```

### Task 5: Documentation and End-to-End Verification

**Files:**
- Modify: `README.md:20-28,126-139,268-304`
- Modify: `docs/04_Testing_Checklist.md:3-31`

- [ ] **Step 1: Cập nhật mô tả feature và Hard mode trong README**

Thay hai bullet mode ở phần tính năng bằng:

```md
- 2 chế độ chơi:
  - `Easy`: không giới hạn thời gian, lane trống và bia cố định.
  - `Hard`: giới hạn thời gian, ném sai màu bị trừ 2 giây, có obstacle pachinko và bia xoay ở Level 2-3.
```

Thay bullet target nhiều hàng bằng:

```md
- Easy và Hard Level 1 dùng bia cố định; target nhiều hàng có cơ chế rơi theo cột.
- Hard Level 2-3 đặt bia trên ellipse quay liên tục để người chơi phải căn timing.
- Hard có peg, bumper nảy mạnh và cặp trụ gate; mật độ tăng theo level.
```

Thay nội dung mục `### Hard` bằng:

```md
### Hard

- Mỗi level có thời gian giới hạn; ném trúng sai màu bị trừ 2 giây.
- Level 1 thêm các peg pachinko thưa, bia vẫn cố định.
- Level 2 thêm bumper và gate, bia màu quay chậm trên ellipse.
- Level 3 có layout obstacle dày và đa dạng hơn, bia quay nhanh hơn.
- Chạm obstacle không bị phạt; peg và bumper chỉ đổi hướng, tốc độ bóng theo hệ số nảy riêng.
- Hết giờ sẽ dừng level hiện tại và phát âm thanh thua.
```

Trong checklist nhanh, thêm sau dòng Start Hard:

```md
- Easy cả 3 level không có obstacle Hard và vẫn dùng bia cố định.
- Hard Level 1 có peg nhưng bia không xoay.
- Hard Level 2 có peg, bumper, gate và bia xoay chậm.
- Hard Level 3 có nhiều obstacle hơn Level 2 và bia xoay nhanh hơn.
- Bóng bật mạnh hơn ở bumper nhưng không rung hoặc kẹt trong collider.
```

Thay roadmap đã hoàn thành tại dòng 299 bằng:

```md
- Thêm obstacle chuyển động và các pattern roulette thay đổi theo thời gian cho một mode thử thách riêng.
```

- [ ] **Step 2: Mở rộng checklist kiểm thử chuyên biệt**

Thêm vào cuối mục `A. Functional Tests` của `docs/04_Testing_Checklist.md`:

```md
- [ ] Easy Level 1-3 keeps a clear lane and fixed targets.
- [ ] Hard Level 1 shows sparse pegs and fixed targets.
- [ ] Hard Level 2 shows peg, bumper, gate posts, and a slow target roulette.
- [ ] Hard Level 3 has more obstacles than Level 2 and a faster target roulette.
- [ ] Peg collisions deflect the ball without trapping it.
- [ ] Bumper collisions produce a visibly stronger bounce without a score/time penalty.
- [ ] Correct-color hits use the moving target's world position and still score once.
- [ ] Completed roulette targets disappear and the level completes after all required colors.
```

Thêm vào mục `E. Regression`:

```md
- [ ] Switching Hard -> Easy rebuilds the level with no leftover obstacle or roulette group.
- [ ] Re-entering a Hard level does not duplicate obstacles or target groups.
```

- [ ] **Step 3: Chạy toàn bộ automated verification**

Run:

```powershell
npm test
npm run build
git diff --check
```

Expected:

```text
Test Files  7 passed (7)
Tests       99 passed (99)
```

Số test chính xác có thể cao hơn nếu implementation thêm test độc lập, nhưng không được thấp hơn toàn bộ 84 test baseline cộng 15 test được định nghĩa trong plan. Build phải kết thúc bằng `built in ...`; `git diff --check` không in lỗi whitespace.

- [ ] **Step 4: Chạy dev server để kiểm tra browser thật**

Run:

```powershell
npm run dev -- --host 127.0.0.1
```

Expected: Vite in URL dạng `http://127.0.0.1:5173/`. Nếu cổng 5173 bận, dùng đúng URL Vite in ra.

- [ ] **Step 5: Verify Easy regression ở desktop**

Mở app ở viewport `1440x900`, click `Start Easy`, rồi kiểm tra:

```text
Level 1: obstacleObjects.length === 0, targets.rouletteGroup === null
Level 2: obstacleObjects.length === 0, targets.rouletteGroup === null
Level 3: obstacleObjects.length === 0, targets.rouletteGroup === null
```

Dùng dev console để mở level mà không phải hoàn thành level trước:

```js
const game = window.__vrColorBowling;
game.mode = 'Easy';
game.unlockedLevel = 3;
game.startLevel(1);
game.startLevel(2);
game.startLevel(3);
```

Chụp screenshot Easy Level 3 để xác nhận target fixed không bị thay đổi ngoài ý muốn.

- [ ] **Step 6: Verify ba Hard level và cleanup khi chuyển mode**

Trong dev console:

```js
const game = window.__vrColorBowling;
game.mode = 'Hard';
game.unlockedLevel = 3;
game.startLevel(1);
```

Xác nhận Level 1 có 5 peg, không có roulette. Sau đó chạy lần lượt:

```js
game.startLevel(2);
```

Xác nhận có 9 obstacle đủ ba loại, roulette quay chậm và sáu bia không chồng nhau.

```js
game.startLevel(3);
```

Xác nhận có 13 obstacle, ellipse 18 bia không chồng nhau, không cắt xuống dưới lane và quay nhanh hơn Level 2. Bắn một bóng vào peg và một bumper để kiểm tra bóng không kẹt; bumper phải đổi hướng mạnh hơn mà không trừ điểm/thời gian.

Cuối cùng chạy:

```js
game.mode = 'Easy';
game.startLevel(1);
({ obstacles: game.obstacleObjects.length, roulette: game.targets.rouletteGroup });
```

Expected:

```js
{ obstacles: 0, roulette: null }
```

Chụp screenshot Hard Level 1, Level 2 và Level 3 ở viewport `1440x900`; kiểm tra không có target, obstacle, HUD hoặc lane bị che/chồng bất hợp lý.

- [ ] **Step 7: Verify responsive framing**

Đổi viewport thành `390x844`, mở Hard Level 3 và xác nhận ellipse, timer, mode controls vẫn nằm trong khung nhìn; không có text hoặc target bị cắt do thay đổi layout. Chụp một screenshot mobile làm evidence.

- [ ] **Step 8: Commit docs và checklist**

```powershell
git add README.md docs/04_Testing_Checklist.md
git commit -m "docs: document hard pachinko gameplay"
```

- [ ] **Step 9: Kiểm tra trạng thái cuối**

Run:

```powershell
git status --short
git log --oneline -5
```

Expected: worktree sạch; năm commit gần nhất gồm bốn commit feature và một commit docs của plan này. Không commit `dist/`, screenshot tạm hoặc file log của dev server.
