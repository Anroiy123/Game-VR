# Upward Kicker Angle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xoay hai kicker đối xứng để đầu nhọn cùng hướng lên phía bia.

**Architecture:** Chỉ thay metadata `angle` trong config; factory và collider hiện tại tự sử dụng cùng góc.

**Tech Stack:** JavaScript, Three.js, Vitest, Vite.

---

### Task 1: TDD cấu hình góc

- [ ] Đổi kỳ vọng test từ `±90°` sang `±120°`.
- [ ] Thêm xác nhận vertex đầu nhọn có Z nhỏ hơn tâm.
- [ ] Chạy test và xác nhận RED.
- [ ] Cập nhật mọi kicker trong `src/constants.js`.
- [ ] Chạy test mục tiêu, toàn bộ test, build và `git diff --check`.
