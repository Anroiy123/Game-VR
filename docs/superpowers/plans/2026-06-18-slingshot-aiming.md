# Slingshot Aiming Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay cơ chế ngắm bằng slider bằng thao tác kéo-thả kiểu ná thun (Angry Birds) trên desktop.

**Architecture:** Tách phần tính toán thuần (hướng/lực/quỹ đạo parabol) ra module `src/aimMath.js` để unit-test bằng vitest. `InputManager` dùng module này, quản lý drag-state qua pointerdown/move/up, vẽ quỹ đạo dự đoán lên `aimLine` có sẵn. Gỡ bỏ slider, nút Ném bóng, và click-auto-aim.

**Tech Stack:** JavaScript ES modules, Three.js 0.176, Vite, Vitest.

---

## File Structure

- Create: `src/aimMath.js` — hàm thuần: map kéo → góc hướng + lực, sinh điểm parabol, màu theo lực. Không phụ thuộc DOM/Three scene.
- Create: `tests/aimMath.test.js` — unit test cho `src/aimMath.js`.
- Modify: `src/constants.js` — thêm khối `AIM` chứa hằng số tinh chỉnh.
- Modify: `src/InputManager.js` — drag-state ná thun, gỡ slider + click-auto-aim.
- Modify: `src/HUD.js` — gỡ DOM slider + các hàm liên quan.
- Modify: `src/VRColorBowling.js` — gỡ gọi `resetAimSliders`/`disableThrowBtn`.
- Modify: `index.html` — gỡ markup slider + nút Ném bóng, sửa text hướng dẫn.
- Modify: `src/styles.css` — gỡ CSS `.aim-panel`, `.aim-row`, `#throwBtn`.

---

## Task 1: Thêm hằng số AIM vào constants.js

**Files:**
- Modify: `src/constants.js` (thêm export `AIM` sau khối `LAYOUT`)
- Test: `tests/constants.test.js`

- [ ] **Step 1: Viết test thất bại**

Thêm vào cuối `tests/constants.test.js`. Đồng thời sửa dòng import sẵn có (constants.test.js:2) để thêm `AIM`:

```javascript
// Dòng import đầu file đổi thành:
import { COLORS, MIX_RECIPES, LEVELS, TIERS, MODE, LAYOUT, AIM } from '../src/constants.js';
```

Sau đó thêm khối describe mới ở cuối file:

```javascript
describe('AIM constants', () => {
  it('exposes drag-to-shoot tuning values', () => {
    expect(AIM.minDragPx).toBeGreaterThan(0);
    expect(AIM.pixelsForMaxPower).toBeGreaterThan(AIM.minDragPx);
    expect(AIM.minPower).toBeLessThan(AIM.maxPower);
    expect(AIM.maxDirDeg).toBeGreaterThan(0);
    expect(AIM.launchAngleDeg).toBeGreaterThan(0);
    expect(AIM.trajectoryPoints).toBeGreaterThanOrEqual(2);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npm run test -- tests/constants.test.js`
Expected: FAIL — `AIM` is undefined.

- [ ] **Step 3: Thêm khối AIM**

Thêm vào cuối `src/constants.js` (sau khối `LAYOUT`):

```javascript
export const AIM = {
  minDragPx: 25,
  pixelsForMaxPower: 240,
  minPower: 7.2,
  maxPower: 13.2,
  maxDirDeg: 35,
  launchAngleDeg: 7,
  trajectoryPoints: 18,
  trajectoryStep: 0.05
};
```

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npm run test -- tests/constants.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/constants.js tests/constants.test.js
git commit -m "feat: add AIM tuning constants for slingshot aiming"
```

---

## Task 2: Module tính toán thuần aimMath.js

**Files:**
- Create: `src/aimMath.js`
- Test: `tests/aimMath.test.js`

`computeAim` nhận vector kéo màn hình (`dx`, `dy`) và trả về `{ directionRad, power, dragLen, valid }`.
Quy ước ná thun: caller truyền `dx = startX - curX`, `dy = curY - startY` (kéo xuống → dy dương).
`dragLen` = độ dài kéo. Nếu `dragLen < minDragPx` → `valid = false`.
Hướng lệch tỉ lệ `dx` so với `pixelsForMaxPower`, kẹp trong `±maxDirDeg`.
Lực nội suy tuyến tính theo `dragLen` từ `minPower` đến `maxPower`, kẹp tại `maxPower`.

- [ ] **Step 1: Viết test thất bại**

Tạo `tests/aimMath.test.js`:

```javascript
import { describe, it, expect } from 'vitest';
import { computeAim, predictParabola, powerColor } from '../src/aimMath.js';
import { AIM } from '../src/constants.js';

describe('computeAim', () => {
  it('marks drags shorter than minDragPx as invalid', () => {
    const r = computeAim(0, AIM.minDragPx - 5);
    expect(r.valid).toBe(false);
  });

  it('produces straight shot (direction 0) when dx is 0', () => {
    const r = computeAim(0, 120);
    expect(r.valid).toBe(true);
    expect(r.directionRad).toBeCloseTo(0, 5);
  });

  it('positive dx aims to one side, negative dx to the other', () => {
    const right = computeAim(100, 120);
    const left = computeAim(-100, 120);
    expect(Math.sign(right.directionRad)).toBe(-Math.sign(left.directionRad));
    expect(right.directionRad).not.toBeCloseTo(0, 5);
  });

  it('clamps direction to +/- maxDirDeg', () => {
    const r = computeAim(100000, 120);
    const maxRad = (AIM.maxDirDeg * Math.PI) / 180;
    expect(Math.abs(r.directionRad)).toBeLessThanOrEqual(maxRad + 1e-6);
  });

  it('clamps power to maxPower for very long drags', () => {
    const r = computeAim(0, 100000);
    expect(r.power).toBeCloseTo(AIM.maxPower, 5);
  });

  it('uses minPower near the minimum drag threshold', () => {
    const r = computeAim(0, AIM.minDragPx);
    expect(r.power).toBeGreaterThanOrEqual(AIM.minPower);
    expect(r.power).toBeLessThan(AIM.maxPower);
  });
});

describe('predictParabola', () => {
  it('returns the configured number of 3D points', () => {
    const pts = predictParabola(0, 10);
    expect(pts.length).toBe(AIM.trajectoryPoints);
    expect(pts[0]).toHaveProperty('x');
    expect(pts[0]).toHaveProperty('y');
    expect(pts[0]).toHaveProperty('z');
  });

  it('moves the ball forward (decreasing z) over time', () => {
    const pts = predictParabola(0, 10);
    expect(pts[pts.length - 1].z).toBeLessThan(pts[0].z);
  });
});

describe('powerColor', () => {
  it('returns a numeric hex color that changes with power ratio', () => {
    const low = powerColor(0);
    const high = powerColor(1);
    expect(typeof low).toBe('number');
    expect(typeof high).toBe('number');
    expect(low).not.toBe(high);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận thất bại**

Run: `npm run test -- tests/aimMath.test.js`
Expected: FAIL — cannot find module `../src/aimMath.js`.

- [ ] **Step 3: Viết module aimMath.js**

Tạo `src/aimMath.js`. Quỹ đạo parabol dùng cùng trọng lực `5.8` như `BallManager.updateBallPhysics` (BallManager.js:98), xuất phát từ `LAYOUT.releasePoint`. Vận tốc dọc lane (vz) âm để bóng đi ra xa camera, khớp công thức `throwWithSliders` cũ.

```javascript
import * as THREE from 'three';
import { AIM, LAYOUT } from './constants.js';

const GRAVITY = 5.8;

export function computeAim(dx, dy) {
  const dragLen = Math.hypot(dx, dy);
  const valid = dragLen >= AIM.minDragPx;

  const maxRad = (AIM.maxDirDeg * Math.PI) / 180;
  const dirRatio = THREE.MathUtils.clamp(dx / AIM.pixelsForMaxPower, -1, 1);
  // Kéo sang phải (dx > 0) -> bóng đi sang trái: đảo dấu cho cảm giác ná thun.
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
  // xanh (yếu) -> vàng -> đỏ (mạnh)
  const color = new THREE.Color();
  color.setHSL((1 - r) * 0.55, 1, 0.5);
  return color.getHex();
}
```

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npm run test -- tests/aimMath.test.js`
Expected: PASS (tất cả test).

- [ ] **Step 5: Commit**

```bash
git add src/aimMath.js tests/aimMath.test.js
git commit -m "feat: add pure aim math module for slingshot aiming"
```

---

## Task 3: Gắn drag-state ná thun vào InputManager

**Files:**
- Modify: `src/InputManager.js`

Thay thế cơ chế slider + click-auto-aim bằng drag-state. Vẫn giữ: chọn bóng bằng raycast, nhánh đặt bóng vào slot mix (Level 2/3), VR controllers.

- [ ] **Step 1: Cập nhật import**

Đầu file `src/InputManager.js`, đổi dòng import constants để thêm `AIM`, và import module aim math:

```javascript
import { LEVELS, LAYOUT, AIM } from './constants.js';
import { computeAim, aimVelocity, predictParabola, powerColor } from './aimMath.js';
```

(Lưu ý: dòng `import { LEVELS, LAYOUT } from './constants.js';` ở InputManager.js:3 trở thành dòng có thêm `AIM`.)

- [ ] **Step 2: Khởi tạo drag-state trong constructor**

Trong `constructor`, sau dòng `this.controllers = [];` (InputManager.js:13), thêm:

```javascript
    this.drag = null;
```

- [ ] **Step 3: Gỡ setupSliders và đăng ký pointermove/up**

Trong `constructor`, xoá dòng gọi `this.setupSliders();` (InputManager.js:25).

Trong `setupDesktopControls` (InputManager.js:28-34), thêm hai listener mới cạnh listener `pointerdown` sẵn có:

```javascript
  setupDesktopControls() {
    this.renderer.domElement.addEventListener('pointerdown', (event) => this.onDesktopPointerDown(event));
    this.renderer.domElement.addEventListener('pointermove', (event) => this.onDesktopPointerMove(event));
    window.addEventListener('pointerup', () => this.onDesktopPointerUp());
    window.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() === 'f') this.focusDesktopView();
      if (event.key === 'Escape') this.cancelDrag();
    });
  }
```

- [ ] **Step 4: Xoá setupSliders và throwWithSliders**

Xoá toàn bộ hai phương thức `setupSliders` (InputManager.js:36-49) và `throwWithSliders` (InputManager.js:51-69).

- [ ] **Step 5: Viết lại onDesktopPointerDown (bắt đầu kéo, gỡ click-auto-aim)**

Thay toàn bộ `onDesktopPointerDown` (InputManager.js:183-250) bằng phiên bản dưới. Giữ nhánh chọn bóng và nhánh slot mix; **gỡ bỏ** hoàn toàn nhánh click lane/bia auto-aim.

```javascript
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
      this.game.audio.pick();
      this.drag = { ball: hitBall, startX: event.clientX, startY: event.clientY };
      this.orbit.enabled = false;
      this.game.aimLine.visible = true;
      this.game.hud.updateHud(`Đã chọn bóng ${hitBall.userData.label}. Kéo ngược lại rồi thả để bắn.`,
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
    }
  }
```

- [ ] **Step 6: Thêm onDesktopPointerMove (cập nhật quỹ đạo)**

Thêm phương thức mới ngay sau `onDesktopPointerDown`:

```javascript
  onDesktopPointerMove(event) {
    if (!this.drag) return;
    const dx = this.drag.startX - event.clientX;
    const dy = event.clientY - this.drag.startY;
    const aim = computeAim(dx, dy);
    this._lastAim = aim;
    this.renderAimTrajectory(aim);
  }

  renderAimTrajectory(aim) {
    const line = this.game.aimLine;
    const pts = predictParabola(aim.directionRad, aim.power);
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
```

(`this._lastAim` lưu kết quả ngắm gần nhất để `onDesktopPointerUp` dùng khi bắn.)

- [ ] **Step 7: Thêm onDesktopPointerUp và cancelDrag (bắn hoặc huỷ)**

Thêm ngay sau `renderAimTrajectory`:

```javascript
  onDesktopPointerUp() {
    if (!this.drag) return;
    const drag = this.drag;
    const aim = this._lastAim;
    this.cancelDrag();

    if (!aim || !aim.valid) {
      this.game.hud.updateHud('Kéo xa hơn để bắn bóng.',
        this.game.currentLevelIndex, this.game.mode, this.game.score.score,
        this.game.score.correctHits, this.game.remainingTime);
      return;
    }

    const velocity = aimVelocity(aim.directionRad, aim.power);
    this.game.balls.launchBall(drag.ball, LAYOUT.releasePoint.clone(), velocity);
    this.game.balls.setSelectedBall(null);
  }

  cancelDrag() {
    this.drag = null;
    this._lastAim = null;
    this.orbit.enabled = true;
    if (this.game.aimLine) this.game.aimLine.visible = false;
  }
```

- [ ] **Step 8: Khởi tạo `_lastAim` khi bắt đầu kéo**

Trong `onDesktopPointerDown` (Step 5), tại nhánh trúng bóng, thêm `this._lastAim = null;` ngay sau dòng `this.drag = { ball: hitBall, startX: event.clientX, startY: event.clientY };`:

```javascript
      this.drag = { ball: hitBall, startX: event.clientX, startY: event.clientY };
      this._lastAim = null;
      this.orbit.enabled = false;
```

- [ ] **Step 9: Chạy build để xác nhận InputManager không lỗi cú pháp**

Run: `npm run build`
Expected: build thành công (không lỗi). Nếu báo `setupSliders is not defined` hoặc tham chiếu hàm đã xoá → kiểm tra lại đã gỡ hết lời gọi.

- [ ] **Step 10: Commit**

```bash
git add src/InputManager.js
git commit -m "feat: replace slider aiming with slingshot drag-to-shoot"
```

---

## Task 4: Gỡ slider khỏi HUD.js

**Files:**
- Modify: `src/HUD.js`

- [ ] **Step 1: Gỡ tham chiếu DOM slider trong constructor**

Trong `this.ui = { ... }` (HUD.js:5-23), xoá các dòng:
`directionInput`, `directionValue`, `angleInput`, `angleValue`, `powerInput`, `powerValue`, `throwBtn`.
Giữ lại: `level`, `mode`, `timer`, `status`, `easyBtn`, `hardBtn`, `nextBtn`, `resetBtn`, `victoryOverlay`, `playAgainBtn`.

Kết quả `this.ui`:

```javascript
    this.ui = {
      level: document.getElementById('levelLabel'),
      mode: document.getElementById('modeLabel'),
      timer: document.getElementById('timerLabel'),
      status: document.getElementById('statusLabel'),
      easyBtn: document.getElementById('easyBtn'),
      hardBtn: document.getElementById('hardBtn'),
      nextBtn: document.getElementById('nextBtn'),
      resetBtn: document.getElementById('resetBtn'),
      victoryOverlay: document.getElementById('victoryOverlay'),
      playAgainBtn: document.getElementById('playAgainBtn')
    };
```

- [ ] **Step 2: Xoá các hàm slider không còn dùng**

Xoá hẳn 4 phương thức: `enableThrowBtn`, `disableThrowBtn`, `getAimValues`, `resetAimSliders` (HUD.js:63-86).

- [ ] **Step 3: Commit**

```bash
git add src/HUD.js
git commit -m "refactor: drop slider DOM refs and helpers from HUD"
```

---

## Task 5: Gỡ lời gọi slider trong VRColorBowling.js

**Files:**
- Modify: `src/VRColorBowling.js`

- [ ] **Step 1: Xoá lời gọi trong startLevel**

Trong `startLevel` (VRColorBowling.js:272-274), xoá hai dòng:

```javascript
    this.hud.disableThrowBtn();
    this.hud.resetAimSliders();
```

Giữ lại `this.input.focusDesktopView();` ngay trên đó.

- [ ] **Step 2: Build kiểm tra**

Run: `npm run build`
Expected: build thành công, không còn tham chiếu `disableThrowBtn`/`resetAimSliders`.

- [ ] **Step 3: Commit**

```bash
git add src/VRColorBowling.js
git commit -m "refactor: remove slider reset calls from level start"
```

---

## Task 6: Gỡ markup slider + sửa hướng dẫn trong index.html

**Files:**
- Modify: `index.html`

- [ ] **Step 1: Xoá khối aimPanel**

Xoá toàn bộ khối `<div id="aimPanel" ...> ... </div>` (index.html:24-41).

- [ ] **Step 2: Sửa text hướng dẫn mục 1**

Đổi `<li>` đầu tiên (index.html:43) thành:

```html
          <li>Desktop: Click giữ vào bóng, kéo ngược lại rồi thả để bắn (kéo càng xa bóng đi càng mạnh).</li>
```

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "refactor: replace slider markup with slingshot instructions"
```

---

## Task 7: Gỡ CSS slider trong styles.css

**Files:**
- Modify: `src/styles.css`

- [ ] **Step 1: Xoá các khối CSS không dùng**

Xoá hẳn các khối: `.aim-panel`, `.aim-row`, `.aim-row label`, `.aim-row span`, `.aim-row input[type="range"]`, `#throwBtn`, `#throwBtn:disabled` (styles.css:99-141).

- [ ] **Step 2: Commit**

```bash
git add src/styles.css
git commit -m "style: remove unused slider styles"
```

---

## Task 8: Kiểm thử tổng thể

**Files:** không sửa code.

- [ ] **Step 1: Chạy toàn bộ test**

Run: `npm run test`
Expected: tất cả test PASS.

- [ ] **Step 2: Build production**

Run: `npm run build`
Expected: build thành công, không lỗi/cảnh báo nghiêm trọng.

- [ ] **Step 3: Kiểm thử thủ công (npm run dev)**

Run: `npm run dev`, mở trình duyệt, kiểm tra:
- Click giữ vào bóng → đường ngắm hiện ra, đổi màu theo lực khi kéo xa dần.
- Kéo ngang → quỹ đạo lệch trái/phải; thả → bóng bắn đúng hướng/lực.
- Kéo quá ngắn (< 25px) → không bắn, hiện "Kéo xa hơn để bắn bóng."
- Đang kéo bóng → camera không xoay; thả xong xoay lại bình thường.
- Level 2/3: chọn bóng rồi click slot mix → vẫn đặt được bóng vào hộp mix.
- Không còn slider/nút Ném bóng trong panel.

- [ ] **Step 4: Commit (nếu có chỉnh sửa nhỏ phát sinh)**

```bash
git add -A
git commit -m "test: verify slingshot aiming end-to-end"
```

