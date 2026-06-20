# Solid Triangle Boomerang Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay boomerang hai nhánh bằng khối tam giác đặc có viền và ngôi sao, với collider khớp silhouette.

**Architecture:** Factory dựng mọi thành phần từ cùng ba vertex local; `boomerangCollision.js` resolve circle-vs-triangle dựa trên metadata vertices và vẫn cung cấp swept collision.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: Visual và metadata

- [ ] Viết test RED yêu cầu base, face, ba rail, star và ba vertex.
- [ ] Thay factory hai capsule bằng prism tam giác, face inset, rail và star.
- [ ] Chạy test factory đến GREEN.

### Task 2: Collider tam giác

- [ ] Đổi test collider sang va cạnh/góc và khoảng trống ngoài tam giác.
- [ ] Chạy RED với collider segment hiện tại.
- [ ] Implement closest-edge circle-vs-triangle từ metadata vertices.
- [ ] Chạy collider/BallManager test đến GREEN.

### Task 3: Verification

- [ ] Chạy `npm test`.
- [ ] Chạy `npm run build`.
- [ ] Chạy `git diff --check`.
