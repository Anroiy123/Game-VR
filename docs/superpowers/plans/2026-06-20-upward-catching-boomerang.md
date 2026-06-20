# Upward Catching Boomerang Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xoay cặp boomerang để cạnh ngắn song song lane và mặt xiên đón bóng từ phía trên.

**Architecture:** Chỉ thay `angle` trong config; visual group và collider world transform tự đồng bộ.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: TDD góc boomerang

- [ ] Viết test world geometry cho đầu quay xuống và cạnh ngắn song song lane.
- [ ] Chạy RED với góc `0` hiện tại.
- [ ] Cập nhật config trái `-30°`, phải `+30°`.
- [ ] Chạy test mục tiêu, toàn bộ test, build và `git diff --check`.
