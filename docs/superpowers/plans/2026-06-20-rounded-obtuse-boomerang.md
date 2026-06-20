# Rounded Obtuse Boomerang Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đổi boomerang thành tam giác cân góc đỉnh 120° với đường bao bo tròn.

**Architecture:** Factory tạo ba đỉnh lý tưởng theo lượng giác, sau đó dựng `THREE.Shape` với quadratic curves và extrude thành khối. Collider tiếp tục dùng ba đỉnh lý tưởng, phù hợp circle-vs-polygon.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: TDD hình học

- [ ] Thêm test góc đỉnh 120°, hai cạnh cân và geometry nhiều vertex.
- [ ] Chạy test factory và xác nhận RED.
- [ ] Implement rounded shape/extrusion và metadata `cornerRadius`.
- [ ] Chạy test mục tiêu đến GREEN.

### Task 2: Verification

- [ ] Chạy `npm test`.
- [ ] Chạy `npm run build`.
- [ ] Chạy `git diff --check`.
