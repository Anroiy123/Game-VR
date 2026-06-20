# Aim Power And Horizontal Flip Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sửa dead zone/power curve và lật ngang cặp tam giác mà không phá collider.

**Architecture:** `computeAim` chịu trách nhiệm dead-zone normalization và curve; `finishAim` giữ state placed khi invalid; config đảo mirror/angle cho boomerang.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: Power curve

- [ ] Viết test RED cho 4.9%, 5%, 11% và max.
- [ ] Implement dead-zone normalized curve `pow(ratio, 1.5)` và dải `2.6..16`.
- [ ] Chạy test aimMath đến GREEN.

### Task 2: Invalid aim giữ bóng

- [ ] Viết test RED trực tiếp cho `InputManager.finishAim()`.
- [ ] Giữ state/drag/position khi invalid.
- [ ] Chạy test đến GREEN.

### Task 3: Lật tam giác và verify

- [ ] Đổi test config mirror/angle rồi chạy RED.
- [ ] Đảo mirror và dấu angle trong config.
- [ ] Chạy toàn bộ test, build và `git diff --check`.
