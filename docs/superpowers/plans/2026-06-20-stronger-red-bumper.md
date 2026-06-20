# Stronger Red Bumper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tăng rõ lực phản xạ và lực nâng của bumper đỏ nhưng vẫn giới hạn tốc độ.

**Architecture:** Cấu hình level cung cấp bounce mới; `BallManager` áp lift và speed cap riêng khi `obstacleType === 'bumper'`.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: Khóa hành vi mới bằng test

**Files:**
- Modify: `tests/constants.test.js`
- Modify: `tests/ballManager.test.js`

- [ ] Đổi kỳ vọng bounce bumper sang `1.38-1.48`.
- [ ] Đổi test physics sang bounce `1.45`, velocity `14.5`, lift `1.15`.
- [ ] Thêm test speed cap bumper ở `18`.
- [ ] Chạy hai test file và xác nhận RED.

### Task 2: Implement và xác minh

**Files:**
- Modify: `src/constants.js`
- Modify: `src/BallManager.js`

- [ ] Cập nhật bounce của mọi bumper đỏ.
- [ ] Áp lift `1.15` và cap ngang `18` cho bumper.
- [ ] Chạy test mục tiêu, toàn bộ test, build và `git diff --check`.
