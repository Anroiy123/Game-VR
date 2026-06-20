# Flat Horizontal Kickers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến kicker thành nêm dài, dẹt và bố trí thành đúng hai chiếc trên–dưới gần nằm ngang.

**Architecture:** `ObstacleFactory` dựng visual từ `length/width/height`; `triangleCollision` tạo cùng ba đỉnh từ metadata đó. `constants` cung cấp một kicker hàng trên và một kicker hàng dưới hướng ngược nhau, còn physics bounce/animation hiện tại không đổi.

**Tech Stack:** JavaScript ES modules, Three.js, Vitest, Vite.

---

### Task 1: Hình học nêm dẹt dùng chung

**Files:**
- Modify: `tests/triangleCollision.test.js`
- Modify: `tests/obstacleFactory.test.js`
- Modify: `src/triangleCollision.js`
- Modify: `src/ObstacleFactory.js`

- [ ] **Step 1: Viết test thất bại**

Thêm test xác nhận kicker `length: 0.52`, `width: 0.16`, `height <= 0.06`,
ba đỉnh local là mũi `(0, length/2)` và hai đáy `(±width/2, -length/2)`.

- [ ] **Step 2: Chạy test RED**

Run: `npm test -- --run tests/triangleCollision.test.js tests/obstacleFactory.test.js`

Expected: FAIL vì factory/collider hiện dùng tam giác đều theo `radius`.

- [ ] **Step 3: Implement hình học**

Tạo helper trong `triangleCollision.js` dùng:

```js
const localVertices = [
  { x: 0, z: length * 0.5 },
  { x: width * 0.5, z: -length * 0.5 },
  { x: -width * 0.5, z: -length * 0.5 }
];
```

Xoay từng điểm bằng `angle`, rồi dịch theo `obstacle.position`. Factory dùng
chính kích thước này để dựng thân và hai rail, với `height = 0.055`.

- [ ] **Step 4: Chạy test GREEN**

Run: `npm test -- --run tests/triangleCollision.test.js tests/obstacleFactory.test.js`

Expected: PASS.

### Task 2: Bố trí hai hàng ngang

**Files:**
- Modify: `tests/constants.test.js`
- Modify: `src/constants.js`

- [ ] **Step 1: Viết test thất bại**

Với mỗi hard level có kicker, xác nhận có đúng hai kicker ở hai hàng `z` khác
nhau. Kicker trên có `x < 0`, góc `Math.PI / 2`; kicker dưới có `x > 0`, góc
`-Math.PI / 2`.

- [ ] **Step 2: Chạy test RED**

Run: `npm test -- --run tests/constants.test.js`

Expected: FAIL vì góc hiện tại vẫn chéo và Level 5 có bốn kicker.

- [ ] **Step 3: Cập nhật config**

Mỗi kicker thêm:

```js
length: 0.52,
width: 0.16
```

Đặt kicker trên tại khoảng `x = -0.22, z = -3.85, angle = Math.PI / 2`;
kicker dưới tại `x = 0.22, z = -5.65, angle = -Math.PI / 2`.

- [ ] **Step 4: Chạy test GREEN**

Run: `npm test -- --run tests/constants.test.js`

Expected: PASS.

### Task 3: Regression verification

**Files:**
- Verify all modified source and test files.

- [ ] **Step 1: Chạy toàn bộ test**

Run: `npm test`

Expected: tất cả test PASS.

- [ ] **Step 2: Build production**

Run: `npm run build`

Expected: exit code `0`.

- [ ] **Step 3: Kiểm tra diff**

Run: `git diff --check`

Expected: không có whitespace error.
