# Máng Trả Bóng Cong Lõm Thực Tế — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Làm lại kệ trả bóng nguồn thành máng cong lõm giống bowling thật và thêm hành vi lăn dồn canh giữa khi nhấc bóng, giữ nguyên gameplay chọn màu tự do.

**Architecture:** Đẩy `returnOrigin.z` ra xa vạch foul và thêm hằng số khe/tốc độ trong `constants.js`. Viết lại `addBallReturn()` trong `VRColorBowling.js` thành đế + lòng máng cong + gờ + glow thấp. Thêm hàm thuần `computeRackRestX` và vòng lặp `updateReturnSettle(dt)` trong `BallManager.js`, gọi từ animate loop.

**Tech Stack:** Three.js, Vite, Vitest.

---

### Task 1: Thêm hằng số layout cho máng

**Files:**
- Modify: `src/constants.js:101-124` (object `LAYOUT`)
- Test: `tests/constants.test.js`

- [ ] **Step 1: Viết test thất bại**

Thêm vào cuối `tests/constants.test.js` (trước dấu đóng cuối nếu có; nếu file dùng nhiều `describe`, thêm block mới):

```js
import { describe, it, expect } from 'vitest';
import { LAYOUT } from '../src/constants.js';

describe('LAYOUT ball return rack', () => {
  it('moves the rack clear of the pink foul line', () => {
    expect(LAYOUT.returnOrigin.z).toBeGreaterThan(LAYOUT.startLineZ + 0.3);
  });

  it('exposes rack slot spacing and settle speed', () => {
    expect(LAYOUT.returnSlotSpacingX).toBeCloseTo(0.44, 5);
    expect(LAYOUT.returnSettleSpeed).toBeGreaterThan(0);
  });
});
```

(Nếu `tests/constants.test.js` đã có dòng import `describe/it/expect` và `LAYOUT` ở đầu file thì KHÔNG lặp lại import — chỉ thêm block `describe('LAYOUT ball return rack', ...)`.)

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run tests/constants.test.js -t "ball return rack"`
Expected: FAIL — `returnSlotSpacingX` undefined và `returnOrigin.z` (0.78) không > 0.98.

- [ ] **Step 3: Sửa LAYOUT**

Trong `src/constants.js`, đổi dòng `returnOrigin` và thêm 2 hằng số. Thay:

```js
  returnOrigin: new THREE.Vector3(2.38, 0.33, 0.78),
```

thành:

```js
  returnOrigin: new THREE.Vector3(2.38, 0.33, 1.12),
  returnSlotSpacingX: 0.44,
  returnSettleSpeed: 6.0,
```

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run tests/constants.test.js -t "ball return rack"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/constants.js tests/constants.test.js
git commit -m "feat: add ball return rack layout constants"
```

---

### Task 2: Hàm thuần computeRackRestX

**Files:**
- Modify: `src/BallManager.js` (thêm method tĩnh/instance `computeRackRestX`)
- Test: `tests/ballManager.test.js`

- [ ] **Step 1: Viết test thất bại**

Thêm block mới vào cuối `tests/ballManager.test.js`:

```js
import { LAYOUT } from '../src/constants.js';
import { BallManager } from '../src/BallManager.js';

describe('computeRackRestX', () => {
  const spacing = LAYOUT.returnSlotSpacingX;

  it('centers a single ball at offset 0', () => {
    expect(BallManager.computeRackRestX(0, 1)).toBeCloseTo(0, 5);
  });

  it('lays three balls symmetric around center', () => {
    expect(BallManager.computeRackRestX(0, 3)).toBeCloseTo(-spacing, 5);
    expect(BallManager.computeRackRestX(1, 3)).toBeCloseTo(0, 5);
    expect(BallManager.computeRackRestX(2, 3)).toBeCloseTo(spacing, 5);
  });

  it('lays two balls half a spacing apart from center', () => {
    expect(BallManager.computeRackRestX(0, 2)).toBeCloseTo(-spacing / 2, 5);
    expect(BallManager.computeRackRestX(1, 2)).toBeCloseTo(spacing / 2, 5);
  });

  it('keeps adjacent slots exactly one spacing apart', () => {
    const a = BallManager.computeRackRestX(1, 4);
    const b = BallManager.computeRackRestX(2, 4);
    expect(b - a).toBeCloseTo(spacing, 5);
  });
});
```

(File đã import `LAYOUT` và `BallManager` ở đầu — KHÔNG lặp import, chỉ thêm `describe('computeRackRestX', ...)`.)

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run tests/ballManager.test.js -t "computeRackRestX"`
Expected: FAIL — `BallManager.computeRackRestX is not a function`.

- [ ] **Step 3: Thêm method tĩnh**

Trong `src/BallManager.js`, thêm ngay sau dòng mở `export class BallManager {` (trên `constructor`):

```js
  static computeRackRestX(slotIndex, readyCount) {
    return (slotIndex - (readyCount - 1) * 0.5) * LAYOUT.returnSlotSpacingX;
  }
```

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run tests/ballManager.test.js -t "computeRackRestX"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/BallManager.js tests/ballManager.test.js
git commit -m "feat: add pure computeRackRestX rack slot math"
```

---

### Task 3: Cập nhật test layout cũ theo returnOrigin.z mới

**Files:**
- Modify: `tests/ballManager.test.js:7-22` (helper `getBallSpawnPosition` cục bộ)

Helper cục bộ trong test mirror logic spawn; nó dùng `LAYOUT.returnOrigin` trực tiếp nên các assertion `toBeCloseTo(LAYOUT.returnOrigin.z, 2)` vẫn đúng tự động. Task này chỉ chạy lại toàn bộ để chắc chắn không vỡ.

- [ ] **Step 1: Chạy toàn bộ test ballManager**

Run: `npx vitest run tests/ballManager.test.js`
Expected: PASS toàn bộ. (assertion `keeps source balls clear of the lane boundary` dùng `returnOrigin.x` nên không bị ảnh hưởng bởi đổi z.)

- [ ] **Step 2: Nếu có test fail vì z**

Nếu (và chỉ nếu) một assertion nào hard-code `0.78` cho z, đổi sang dùng `LAYOUT.returnOrigin.z`. Tìm bằng:

Run: `npx vitest run tests/ballManager.test.js`
Nếu PASS, bỏ qua bước sửa.

- [ ] **Step 3: Commit (nếu có thay đổi)**

```bash
git add tests/ballManager.test.js
git commit -m "test: keep ball spawn tests in sync with rack z offset"
```

(Nếu không có thay đổi, bỏ qua commit này.)

---

### Task 4: Vòng lặp lăn dồn updateReturnSettle

**Files:**
- Modify: `src/BallManager.js` (thêm method `updateReturnSettle`)
- Modify: `src/VRColorBowling.js:358` (gọi trong animate loop)
- Test: `tests/ballManager.test.js`

- [ ] **Step 1: Viết test thất bại**

Thêm block mới vào cuối `tests/ballManager.test.js`:

```js
import * as THREE from 'three';

describe('updateReturnSettle', () => {
  function makeManager() {
    const scene = new THREE.Scene();
    const manager = new BallManager(scene, {});
    const reds = [
      { id: 'red', label: 'Red', hex: 0xff2b2b, tier: 'Primary' },
      { id: 'yellow', label: 'Yellow', hex: 0xffef00, tier: 'Primary' },
      { id: 'blue', label: 'Blue', hex: 0x1548ff, tier: 'Primary' }
    ];
    reds.forEach((c, i) => manager.createReturnBall(c, i, { source: true, sourceCount: 3 }));
    return manager;
  }

  it('pulls remaining ready balls toward centered rest positions', () => {
    const manager = makeManager();
    // Remove the middle ball from the ready set.
    manager.balls[1].userData.state = 'held';

    // Run many settle steps to converge.
    for (let i = 0; i < 200; i++) manager.updateReturnSettle(0.033);

    const ready = manager.balls.filter((b) => b.userData.state === 'ready');
    const xs = ready.map((b) => b.position.x).sort((a, b) => a - b);
    // Two balls => half-spacing each side of returnOrigin.x.
    expect(xs[0]).toBeCloseTo(LAYOUT.returnOrigin.x - LAYOUT.returnSlotSpacingX / 2, 2);
    expect(xs[1]).toBeCloseTo(LAYOUT.returnOrigin.x + LAYOUT.returnSlotSpacingX / 2, 2);
    manager.dispose();
  });

  it('does not move balls that are not ready', () => {
    const manager = makeManager();
    manager.balls[0].userData.state = 'rolling';
    const before = manager.balls[0].position.clone();
    for (let i = 0; i < 50; i++) manager.updateReturnSettle(0.033);
    expect(manager.balls[0].position.equals(before)).toBe(true);
    manager.dispose();
  });
});
```

(KHÔNG lặp lại import `LAYOUT`/`BallManager`; chỉ `import * as THREE` đã có ở đầu file — nếu đã có thì bỏ dòng import THREE.)

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run tests/ballManager.test.js -t "updateReturnSettle"`
Expected: FAIL — `manager.updateReturnSettle is not a function`.

- [ ] **Step 3: Thêm method updateReturnSettle**

Trong `src/BallManager.js`, thêm sau method `updateHoverRing()` (khoảng dòng 286):

```js
  updateReturnSettle(dt) {
    const ready = this.balls
      .filter((ball) => ball.userData.state === 'ready' && ball.visible !== false)
      .sort((a, b) => a.userData.slotIndex - b.userData.slotIndex);

    const n = ready.length;
    const alpha = 1 - Math.exp(-LAYOUT.returnSettleSpeed * dt);

    ready.forEach((ball, i) => {
      const targetX = LAYOUT.returnOrigin.x + BallManager.computeRackRestX(i, n);
      const prevX = ball.position.x;
      ball.position.x += (targetX - prevX) * alpha;
      ball.position.y += (LAYOUT.returnOrigin.y - ball.position.y) * alpha;
      ball.position.z += (LAYOUT.returnOrigin.z - ball.position.z) * alpha;
      const deltaX = ball.position.x - prevX;
      ball.rotation.z -= deltaX / LAYOUT.ballRadius;
    });
  }
```

- [ ] **Step 4: Gán slotIndex khi tạo bóng nguồn**

Trong `src/BallManager.js`, method `createReturnBall`, trong khối `ball.userData = { ... }` thêm trường `slotIndex`. Tìm dòng `spent: false,` và thêm ngay sau:

```js
      slotIndex: index,
```

- [ ] **Step 5: Gọi từ animate loop**

Trong `src/VRColorBowling.js`, method `animate()`, sau dòng:

```js
    this.balls.balls.forEach((ball) => this.balls.updateBallPhysics(ball, dt));
```

thêm:

```js
    this.balls.updateReturnSettle(dt);
```

- [ ] **Step 6: Chạy test để xác nhận pass**

Run: `npx vitest run tests/ballManager.test.js -t "updateReturnSettle"`
Expected: PASS cả 2 test.

- [ ] **Step 7: Commit**

```bash
git add src/BallManager.js src/VRColorBowling.js tests/ballManager.test.js
git commit -m "feat: settle ready balls toward centered rack slots"
```

---

### Task 5: Viết lại hình dáng máng addBallReturn

**Files:**
- Modify: `src/VRColorBowling.js:113-134` (toàn bộ method `addBallReturn`)

Không có unit test cho mesh (cần WebGL); verify qua build + browser ở Task 6.

- [ ] **Step 1: Thay thế method addBallReturn**

Trong `src/VRColorBowling.js`, thay toàn bộ method `addBallReturn()` (dòng 113-134) bằng:

```js
  addBallReturn() {
    const ox = LAYOUT.returnOrigin.x;
    const oy = LAYOUT.returnOrigin.y;
    const oz = LAYOUT.returnOrigin.z;
    const r = LAYOUT.ballRadius;
    const rackWidth = LAYOUT.returnSlotSpacingX * 3 + r * 2 + 0.4;

    const baseMat = new THREE.MeshStandardMaterial({ color: 0x20242d, roughness: 0.55, metalness: 0.38 });
    const troughMat = new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.7, metalness: 0.25 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.5, metalness: 0.4 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x39e4ff, transparent: true, opacity: 0.45 });

    // Đế hộp
    const base = new THREE.Mesh(new THREE.BoxGeometry(rackWidth, 0.18, 0.62), baseMat);
    base.position.set(ox, oy - r - 0.05, oz);
    this.scene.add(base);

    // Lòng máng cong lõm (nửa dưới cylinder nằm ngang theo X)
    const troughRadius = r * 1.55;
    const trough = new THREE.Mesh(
      new THREE.CylinderGeometry(troughRadius, troughRadius, rackWidth, 28, 1, true, 0, Math.PI),
      troughMat
    );
    trough.material.side = THREE.DoubleSide;
    trough.rotation.z = Math.PI * 0.5; // trục cylinder dọc theo X
    trough.rotation.y = Math.PI;       // mở phần lõm hướng lên
    trough.position.set(ox, oy - r + troughRadius * 0.5, oz);
    this.scene.add(trough);

    // Gờ sau (cao) + gờ trước (thấp)
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(rackWidth, r * 1.1, 0.05), railMat);
    railBack.position.set(ox, oy, oz - troughRadius);
    this.scene.add(railBack);

    const railFront = new THREE.Mesh(new THREE.BoxGeometry(rackWidth, r * 0.55, 0.05), railMat);
    railFront.position.set(ox, oy - r * 0.3, oz + troughRadius);
    this.scene.add(railFront);

    // Dải glow cyan ở mặt trước đế (dưới tầm bóng)
    const glow = new THREE.Mesh(new THREE.BoxGeometry(rackWidth * 0.85, 0.03, 0.04), glowMat);
    glow.position.set(ox, oy - r - 0.02, oz + 0.31);
    this.scene.add(glow);
  }
```

- [ ] **Step 2: Build để xác nhận không lỗi**

Run: `npm run build`
Expected: build pass (chỉ còn warning chunk-size cũ >500 kB).

- [ ] **Step 3: Chạy toàn bộ unit test**

Run: `npm test`
Expected: PASS toàn bộ (>= 78 test).

- [ ] **Step 4: Commit**

```bash
git add src/VRColorBowling.js
git commit -m "feat: rebuild ball return as curved trough rack"
```

---

### Task 6: Verify thủ công + chốt

**Files:** không sửa code; chỉ verify.

- [ ] **Step 1: Chạy dev server**

Run: `npm run dev`
Mở URL hiện ra. Bắt đầu Level 1.

- [ ] **Step 2: Kiểm tra thị giác**

Xác nhận:
- Máng cong hiển thị, 3 bóng nằm trong lòng máng.
- KHÔNG còn thanh cyan cắt ngang thân bóng (glow nằm thấp ở mặt trước đế).
- Vạch foul hồng không chạm bóng (máng đã đẩy ra phía người chơi).

- [ ] **Step 3: Kiểm tra lăn dồn**

Nhấc một bóng giữa ra → hai bóng còn lại trượt dồn canh giữa kèm xoay nhẹ. Thả/ném trượt để bóng reset về `ready` → nó trượt mượt vào khe trống.

- [ ] **Step 4: Dừng dev server**

Ctrl+C.

- [ ] **Step 5: Commit cuối (nếu cần điều chỉnh số)**

Nếu phải tinh chỉnh `troughRadius`/vị trí gờ cho đẹp, sửa rồi:

```bash
git add src/VRColorBowling.js
git commit -m "polish: tune ball return rack geometry"
```

---

## Self-Review

**Spec coverage:**
- Hình dáng máng cong + gờ + đế → Task 5. ✔
- Bỏ dải cyan cắt thân bóng, chuyển glow xuống thấp → Task 5. ✔
- Tách khỏi vạch foul (`returnOrigin.z`) → Task 1. ✔
- Lăn dồn canh giữa + xoay → Task 4. ✔
- Hàm thuần `computeRackRestX` test được → Task 2. ✔
- Cập nhật test layout cũ → Task 3. ✔

**Placeholder scan:** Không có TBD/TODO; mọi step code đều có code thật. ✔

**Type consistency:** `computeRackRestX(slotIndex, readyCount)` dùng nhất quán ở Task 2/4. `updateReturnSettle(dt)` định nghĩa Task 4, gọi Task 4 step 5. `returnSlotSpacingX`/`returnSettleSpeed`/`returnOrigin` nhất quán giữa Task 1/2/4/5. `slotIndex` gán Task 4 step 4, đọc Task 4 step 3. ✔
