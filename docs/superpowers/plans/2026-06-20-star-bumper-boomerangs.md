# Star Bumper And Boomerangs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo bumper đỏ có sao, peg trên nhỏ hơn và boomerang dưới có collider đúng theo hai nhánh.

**Architecture:** `ObstacleFactory` dựng ba visual riêng; `boomerangCollision.js` chịu trách nhiệm biến segment local sang world và resolve circle-vs-capsule. `BallManager` dispatch boomerang sang helper mới, còn config quyết định vị trí và subtype.

**Tech Stack:** JavaScript ES modules, Three.js, Vitest, Vite.

---

### Task 1: Visual bumper sao và boomerang

**Files:**
- Modify: `tests/obstacleFactory.test.js`
- Modify: `src/ObstacleFactory.js`

- [ ] Viết test factory cho bumper đỏ có child `bumper-star`, peg nhỏ dùng đúng
  radius và boomerang có hai child branch cùng hai segment metadata.
- [ ] Chạy `npm test -- --run tests/obstacleFactory.test.js` và xác nhận RED.
- [ ] Implement star shape bằng `THREE.ShapeGeometry`, boomerang bằng hai
  capsule mesh và metadata `segments`.
- [ ] Chạy lại test và xác nhận GREEN.

### Task 2: Collider boomerang

**Files:**
- Create: `src/boomerangCollision.js`
- Create: `tests/boomerangCollision.test.js`
- Modify: `src/BallManager.js`
- Modify: `tests/ballManager.test.js`

- [ ] Viết test cho va chạm từng nhánh, khoảng trống ngoài silhouette và swept
  collision tốc độ cao.
- [ ] Chạy test và xác nhận RED vì helper chưa tồn tại.
- [ ] Implement `resolveBoomerangCollision` và
  `resolveSweptBoomerangCollision` dùng closest point trên segment capsule.
- [ ] Dispatch `obstacleType === 'boomerang'` trong `BallManager`, phản xạ theo
  normal helper và giữ cooldown/audio/particle.
- [ ] Chạy test collider + BallManager và xác nhận GREEN.

### Task 3: Config bố trí

**Files:**
- Modify: `tests/constants.test.js`
- Modify: `src/constants.js`

- [ ] Viết test xác nhận level áp dụng có hai peg nhỏ `radius: 0.075`, hai
  boomerang mirror trái/phải và bumper trung tâm.
- [ ] Chạy test và xác nhận RED.
- [ ] Đổi hai peg phía dưới thành `boomerang`, giảm radius hai peg phía trên,
  giữ bumper tại giữa.
- [ ] Chạy test và xác nhận GREEN.

### Task 4: Verification

**Files:**
- Verify all modified files.

- [ ] Chạy `npm test`; tất cả test phải PASS.
- [ ] Chạy `npm run build`; exit code phải là `0`.
- [ ] Chạy `git diff --check`; không có whitespace error.
