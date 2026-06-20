# Triangle Kicker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay gate hình trụ bằng kicker tam giác có collider đúng silhouette và phản xạ bóng rất mạnh, lệch hướng theo điểm va chạm nhưng không dùng random.

**Architecture:** Tách hình học va chạm tam giác thành helper thuần `triangleCollision.js`; `ObstacleFactory` chỉ dựng mesh và metadata, còn `BallManager` dispatch giữa collider tròn hiện tại và collider kicker. Config Hard Level 2/3 thay hoàn toàn `gate` bằng `kicker` với angle, bounce và kick riêng.

**Tech Stack:** JavaScript ES modules, Three.js 0.176, Vitest 4, Vite 5.

---

## File Map

- Create: `src/triangleCollision.js` - tính đỉnh, cạnh gần nhất và resolve circle-vs-triangle.
- Create: `tests/triangleCollision.test.js` - test collider tam giác độc lập.
- Modify: `src/constants.js` - đổi gate config thành kicker.
- Modify: `src/ObstacleFactory.js` - render lăng trụ tam giác và metadata.
- Modify: `src/BallManager.js` - phản xạ kicker mạnh, lệch và có speed cap.
- Modify: `tests/constants.test.js` - test số lượng/tuning kicker.
- Modify: `tests/obstacleFactory.test.js` - test geometry ba cạnh.
- Modify: `tests/ballManager.test.js` - test bounce, kick và speed cap.
- Modify: `README.md` - thay mô tả gate bằng kicker.

### Task 1: Triangle Collision Helper

**Files:**
- Create: `src/triangleCollision.js`
- Create: `tests/triangleCollision.test.js`

- [ ] **Step 1: Viết test thất bại cho đỉnh và collision tam giác**

Tạo `tests/triangleCollision.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { getTriangleVertices, resolveTriangleCollision } from '../src/triangleCollision.js';

function makeKicker(angle = 0) {
  const obstacle = new THREE.Object3D();
  obstacle.position.set(0, 0.16, 0);
  obstacle.userData = { radius: 1, angle, obstacleType: 'kicker' };
  return obstacle;
}

describe('triangle collision', () => {
  it('creates three vertices at the configured radius', () => {
    const vertices = getTriangleVertices(makeKicker(Math.PI / 6));
    expect(vertices).toHaveLength(3);
    vertices.forEach((vertex) => {
      expect(Math.hypot(vertex.x, vertex.z)).toBeCloseTo(1, 5);
    });
  });

  it('returns no collision outside the triangle and ball radius', () => {
    const hit = resolveTriangleCollision(new THREE.Vector3(3, 0.16, 0), 0.16, makeKicker());
    expect(hit).toBeNull();
  });

  it('resolves an outside edge overlap away from the triangle', () => {
    const obstacle = makeKicker();
    const ball = new THREE.Vector3(0, 0.16, 1.08);
    const hit = resolveTriangleCollision(ball, 0.16, obstacle);

    expect(hit).not.toBeNull();
    expect(hit.normal.z).toBeGreaterThan(0);
    expect(hit.resolvedPosition.z).toBeGreaterThan(ball.z);
    expect(hit.hitOffset).toBeGreaterThanOrEqual(-1);
    expect(hit.hitOffset).toBeLessThanOrEqual(1);
  });

  it('pushes a ball inside the triangle beyond the nearest edge', () => {
    const obstacle = makeKicker();
    const hit = resolveTriangleCollision(new THREE.Vector3(0, 0.16, 0), 0.16, obstacle);

    expect(hit).not.toBeNull();
    expect(Math.hypot(hit.resolvedPosition.x, hit.resolvedPosition.z)).toBeGreaterThan(0.5);
  });

  it('produces different normals on different triangle edges', () => {
    const obstacle = makeKicker();
    const top = resolveTriangleCollision(new THREE.Vector3(0, 0.16, 1.08), 0.16, obstacle);
    const left = resolveTriangleCollision(new THREE.Vector3(-0.95, 0.16, -0.55), 0.16, obstacle);

    expect(top).not.toBeNull();
    expect(left).not.toBeNull();
    expect(top.normal.distanceTo(left.normal)).toBeGreaterThan(0.5);
  });
});
```

- [ ] **Step 2: Chạy test RED**

```powershell
npx vitest run tests/triangleCollision.test.js
```

Expected: FAIL vì `src/triangleCollision.js` chưa tồn tại.

- [ ] **Step 3: Implement helper tam giác**

Tạo `src/triangleCollision.js`:

```js
import * as THREE from 'three';

function closestPointOnSegment(point, start, end) {
  const edgeX = end.x - start.x;
  const edgeZ = end.z - start.z;
  const lengthSq = edgeX * edgeX + edgeZ * edgeZ;
  const t = THREE.MathUtils.clamp(
    ((point.x - start.x) * edgeX + (point.z - start.z) * edgeZ) / lengthSq,
    0,
    1
  );
  return {
    point: new THREE.Vector3(start.x + edgeX * t, point.y, start.z + edgeZ * t),
    t,
    tangent: new THREE.Vector3(edgeX, 0, edgeZ).normalize()
  };
}

function signedArea(point, a, b) {
  return (point.x - b.x) * (a.z - b.z) - (a.x - b.x) * (point.z - b.z);
}

function isInsideTriangle(point, vertices) {
  const d1 = signedArea(point, vertices[0], vertices[1]);
  const d2 = signedArea(point, vertices[1], vertices[2]);
  const d3 = signedArea(point, vertices[2], vertices[0]);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
}

export function getTriangleVertices(obstacle) {
  const radius = obstacle.userData.radius;
  const angle = obstacle.userData.angle ?? obstacle.rotation.y ?? 0;
  return Array.from({ length: 3 }, (_, index) => {
    const vertexAngle = angle + index * (Math.PI * 2 / 3);
    return new THREE.Vector3(
      obstacle.position.x + Math.sin(vertexAngle) * radius,
      obstacle.position.y,
      obstacle.position.z + Math.cos(vertexAngle) * radius
    );
  });
}

export function resolveTriangleCollision(ballPosition, ballRadius, obstacle) {
  const vertices = getTriangleVertices(obstacle);
  const inside = isInsideTriangle(ballPosition, vertices);
  let nearest = null;

  for (let index = 0; index < vertices.length; index += 1) {
    const candidate = closestPointOnSegment(
      ballPosition,
      vertices[index],
      vertices[(index + 1) % vertices.length]
    );
    const distanceSq = candidate.point.distanceToSquared(ballPosition);
    if (!nearest || distanceSq < nearest.distanceSq) nearest = { ...candidate, distanceSq };
  }

  const distance = Math.sqrt(nearest.distanceSq);
  if (!inside && distance > ballRadius) return null;

  const normal = inside
    ? nearest.point.clone().sub(ballPosition)
    : ballPosition.clone().sub(nearest.point);
  normal.y = 0;
  if (normal.lengthSq() < 0.000001) {
    normal.set(-nearest.tangent.z, 0, nearest.tangent.x);
  } else {
    normal.normalize();
  }

  return {
    normal,
    tangent: nearest.tangent,
    hitOffset: (nearest.t - 0.5) * 2,
    resolvedPosition: nearest.point.clone().addScaledVector(normal, ballRadius)
  };
}
```

- [ ] **Step 4: Chạy GREEN và commit**

```powershell
npx vitest run tests/triangleCollision.test.js
git add src/triangleCollision.js tests/triangleCollision.test.js
git commit -m "feat: add triangle kicker collision math"
```

Expected: 5 test PASS.

### Task 2: Kicker Config and Geometry

**Files:**
- Modify: `src/constants.js`
- Modify: `src/ObstacleFactory.js`
- Modify: `tests/constants.test.js`
- Modify: `tests/obstacleFactory.test.js`

- [ ] **Step 1: Viết test RED cho config và mesh kicker**

Trong `tests/constants.test.js`, đổi valid type thành:

```js
expect(['peg', 'bumper', 'kicker']).toContain(obstacle.type);
```

Thay kiểm tra bounce chung bằng:

```js
if (obstacle.type === 'kicker') {
  expect(obstacle.bounce).toBeGreaterThan(1);
  expect(obstacle.bounce).toBeLessThanOrEqual(1.35);
  expect(obstacle.kick).toBeGreaterThan(0);
  expect(typeof obstacle.angle).toBe('number');
} else {
  expect(obstacle.bounce).toBeGreaterThanOrEqual(0.72);
  expect(obstacle.bounce).toBeLessThanOrEqual(0.95);
}
```

Thay test type progression bằng assertion:

```js
expect(level2Types).toEqual(new Set(['peg', 'bumper', 'kicker']));
expect(level3Types).toEqual(new Set(['peg', 'bumper', 'kicker']));
expect(getLevelRuntimeConfig(LEVELS[1], MODE.HARD).obstacles.filter((item) => item.type === 'kicker')).toHaveLength(2);
expect(getLevelRuntimeConfig(LEVELS[2], MODE.HARD).obstacles.filter((item) => item.type === 'kicker')).toHaveLength(4);
```

Trong `tests/obstacleFactory.test.js`, thay test gate bằng:

```js
it('creates a rotated triangular kicker with physics metadata', () => {
  const kicker = createObstacleMesh({
    type: 'kicker', x: 0, z: -3, radius: 0.18,
    angle: Math.PI / 6, bounce: 1.22, kick: 1.8
  });

  expect(kicker.geometry.parameters.radialSegments).toBe(3);
  expect(kicker.rotation.y).toBeCloseTo(Math.PI / 6, 5);
  expect(kicker.userData).toMatchObject({
    obstacleType: 'kicker', radius: 0.18,
    angle: Math.PI / 6, bounce: 1.22, kick: 1.8
  });
});
```

- [ ] **Step 2: Chạy RED**

```powershell
npx vitest run tests/constants.test.js tests/obstacleFactory.test.js
```

Expected: FAIL vì config và factory vẫn dùng `gate`.

- [ ] **Step 3: Đổi config gate thành kicker**

Hard Level 2 thay hai gate bằng:

```js
{ type: 'kicker', x: -0.38, z: -4.05, radius: 0.18, angle: Math.PI / 6, bounce: 1.22, kick: 1.8 },
{ type: 'kicker', x: 0.38, z: -4.05, radius: 0.18, angle: -Math.PI / 6, bounce: 1.22, kick: 1.8 },
```

Hard Level 3 thay bốn gate bằng:

```js
{ type: 'kicker', x: -0.4, z: -3.85, radius: 0.18, angle: Math.PI / 6, bounce: 1.28, kick: 2.2 },
{ type: 'kicker', x: 0.4, z: -3.85, radius: 0.18, angle: -Math.PI / 6, bounce: 1.28, kick: 2.2 },
{ type: 'kicker', x: -0.42, z: -6.05, radius: 0.18, angle: 0, bounce: 1.3, kick: 2.4 },
{ type: 'kicker', x: 0.42, z: -6.05, radius: 0.18, angle: Math.PI, bounce: 1.3, kick: 2.4 },
```

Cập nhật exact obstacle arrays trong `tests/constants.test.js` bằng đúng các object trên.

- [ ] **Step 4: Render kicker tam giác**

Trong `src/ObstacleFactory.js`, đổi style `gate` thành:

```js
kicker: {
  color: 0x31d8ff,
  emissive: 0x0b5680,
  emissiveIntensity: 1.1,
  height: 0.32,
  radialSegments: 3
}
```

Thêm `radialSegments: 28` vào style peg/bumper. Dùng:

```js
const geometry = new THREE.CylinderGeometry(
  item.radius, item.radius, style.height, style.radialSegments
);
```

Sau khi tạo mesh:

```js
mesh.rotation.y = item.angle ?? 0;
mesh.userData = {
  obstacleType: item.type,
  radius: item.radius,
  bounce: item.bounce,
  kick: item.kick,
  angle: item.angle ?? 0
};
```

- [ ] **Step 5: Chạy GREEN và commit**

```powershell
npx vitest run tests/constants.test.js tests/obstacleFactory.test.js
git add src/constants.js src/ObstacleFactory.js tests/constants.test.js tests/obstacleFactory.test.js
git commit -m "feat: replace gates with triangle kickers"
```

### Task 3: Kicker Reflection in BallManager

**Files:**
- Modify: `src/BallManager.js`
- Modify: `tests/ballManager.test.js`

- [ ] **Step 1: Viết test RED cho phản xạ kicker**

Thêm import:

```js
import { createObstacleMesh } from '../src/ObstacleFactory.js';
```

Thêm block test:

```js
describe('triangle kicker collisions', () => {
  function makeHarness(kick = 2.4, bounce = 1.3) {
    const obstacle = createObstacleMesh({
      type: 'kicker', x: 0, z: 0, radius: 0.5,
      angle: 0, bounce, kick
    });
    const game = {
      obstacleObjects: [obstacle],
      audio: { bumper: vi.fn() },
      particles: { spawnSpark: vi.fn() }
    };
    return { manager: new BallManager(new THREE.Scene(), game), game, obstacle };
  }

  it('applies a stronger reflected velocity and kicker lift', () => {
    const { manager, game } = makeHarness();
    const ball = new THREE.Object3D();
    ball.position.set(0.08, LAYOUT.ballRadius, 0.52);
    ball.userData = { cooldown: 0, velocity: new THREE.Vector3(0, 0, -10) };

    manager.handleObstacleCollisions(ball);

    expect(Math.hypot(ball.userData.velocity.x, ball.userData.velocity.z)).toBeGreaterThan(10);
    expect(ball.userData.velocity.y).toBeCloseTo(0.75, 5);
    expect(ball.userData.cooldown).toBeCloseTo(0.1, 5);
    expect(game.audio.bumper).toHaveBeenCalledOnce();
    manager.dispose();
  });

  it('changes lateral direction from the impact offset', () => {
    const left = makeHarness();
    const right = makeHarness();
    const makeBall = (x) => {
      const ball = new THREE.Object3D();
      ball.position.set(x, LAYOUT.ballRadius, 0.52);
      ball.userData = { cooldown: 0, velocity: new THREE.Vector3(0, 0, -10) };
      return ball;
    };
    const leftBall = makeBall(-0.12);
    const rightBall = makeBall(0.12);

    left.manager.handleObstacleCollisions(leftBall);
    right.manager.handleObstacleCollisions(rightBall);

    expect(Math.sign(leftBall.userData.velocity.x)).toBe(-Math.sign(rightBall.userData.velocity.x));
    left.manager.dispose();
    right.manager.dispose();
  });

  it('caps horizontal speed at 18', () => {
    const { manager } = makeHarness(8, 2);
    const ball = new THREE.Object3D();
    ball.position.set(0.1, LAYOUT.ballRadius, 0.52);
    ball.userData = { cooldown: 0, velocity: new THREE.Vector3(0, 0, -20) };

    manager.handleObstacleCollisions(ball);

    expect(Math.hypot(ball.userData.velocity.x, ball.userData.velocity.z)).toBeLessThanOrEqual(18.00001);
    manager.dispose();
  });
});
```

- [ ] **Step 2: Chạy RED**

```powershell
npx vitest run tests/ballManager.test.js
```

Expected: FAIL vì kicker vẫn đi qua collider tròn chung và không có lift/cooldown riêng.

- [ ] **Step 3: Dispatch collision theo obstacle type**

Thêm import trong `src/BallManager.js`:

```js
import { resolveTriangleCollision } from './triangleCollision.js';
```

Ở đầu callback obstacle trong `handleObstacleCollisions`:

```js
if (obstacle.userData.obstacleType === 'kicker') {
  this.handleKickerCollision(ball, obstacle);
  return;
}
```

Thêm method:

```js
handleKickerCollision(ball, obstacle) {
  if (ball.userData.cooldown > 0) return;
  const hit = resolveTriangleCollision(ball.position, LAYOUT.ballRadius, obstacle);
  if (!hit) return;

  const velocity = ball.userData.velocity;
  const bounce = obstacle.userData.bounce ?? 1.2;
  const kick = obstacle.userData.kick ?? 1.8;
  const reflected = velocity.clone().reflect(hit.normal).multiplyScalar(bounce);
  reflected.addScaledVector(hit.tangent, hit.hitOffset * kick);

  const horizontalSpeed = Math.hypot(reflected.x, reflected.z);
  if (horizontalSpeed > 18) {
    const scale = 18 / horizontalSpeed;
    reflected.x *= scale;
    reflected.z *= scale;
  }

  velocity.x = reflected.x;
  velocity.z = reflected.z;
  velocity.y = Math.max(velocity.y, 0.75);
  ball.position.x = hit.resolvedPosition.x;
  ball.position.z = hit.resolvedPosition.z;
  ball.userData.cooldown = 0.1;
  this.game.audio.bumper();
  this.game.particles.spawnSpark(ball.position, 0x31d8ff, 22, 0.36);
}
```

- [ ] **Step 4: Chạy GREEN, full suite và commit**

```powershell
npx vitest run tests/ballManager.test.js
npm test
npm run build
git add src/BallManager.js tests/ballManager.test.js
git commit -m "feat: add high-power triangle kicker physics"
```

### Task 4: Documentation and Browser Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Cập nhật README**

Thay mọi mô tả `gate` gameplay bằng `kicker tam giác`. Trong Hard mode ghi rõ:

```md
- Level 2 thêm bumper và kicker tam giác, bia màu quay chậm trên vòng tròn.
- Level 3 có nhiều kicker mạnh hơn, obstacle dày hơn và bia quay nhanh hơn.
- Kicker tam giác bật bóng rất mạnh và làm lệch hướng theo cạnh/điểm va chạm; không dùng random và không trừ điểm hoặc thời gian.
```

- [ ] **Step 2: Automated verification**

```powershell
npm test
npm run build
git diff --check
```

Expected: toàn bộ test PASS, build PASS; chỉ cảnh báo bundle >500 kB hiện có.

- [ ] **Step 3: Browser playtest**

Chạy:

```powershell
npm run dev -- --host 127.0.0.1
```

Verify ở Hard L2/L3:

- Không còn obstacle type `gate`.
- Kicker count lần lượt là 2 và 4.
- Mesh kicker có `geometry.parameters.radialSegments === 3`.
- Bóng chạm kicker có horizontal speed lớn hơn trước va chạm nhưng không quá `18`.
- Hai điểm chạm lệch trái/phải cho hướng X khác nhau.
- Không kẹt hoặc xuyên collider; không console error.
- Screenshot desktop `1440x900` và mobile `390x844` không có overlap mới.

- [ ] **Step 4: Commit docs và kiểm tra status**

```powershell
git add README.md
git commit -m "docs: explain triangle kicker obstacles"
git status --short
```

Expected: worktree sạch.
