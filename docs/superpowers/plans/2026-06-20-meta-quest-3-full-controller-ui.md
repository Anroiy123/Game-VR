# Meta Quest 3 Full Controller UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cho phép người chơi điều khiển toàn bộ game sau khi vào WebXR bằng một trong hai tay cầm Meta Quest 3 mà không cần bấm HUD HTML.

**Architecture:** Tạo `VRPanel` là giao diện 3D độc lập, nhận snapshot trạng thái và phát action cấp cao. `VRColorBowling` sở hữu action game dùng chung cho DOM/VR; `InputManager` ưu tiên raycast UI, quản lý hover riêng từng controller và edge detection cho A/B/X/Y.

**Tech Stack:** Three.js 0.176, WebXR Device API, Vite, Vitest.

---

## File map

- Create `src/VRPanel.js`: panel 3D, canvas texture, button hit targets, state machine và action dispatch.
- Create `tests/vrPanel.test.js`: kiểm tra state/action/dirty rendering của panel.
- Modify `src/VRColorBowling.js`: action dùng chung, lifecycle XR, đồng bộ panel, trạng thái menu/playing/timeout/victory.
- Create `tests/vrGameActions.test.js`: kiểm tra action quản lý game không phụ thuộc DOM.
- Modify `src/InputManager.js`: ưu tiên UI raycast, hai controller, haptic, A/B/X/Y edge detection, release bóng an toàn.
- Extend `tests/inputManager.test.js`: kiểm tra ưu tiên UI, hover độc lập và edge detection.
- Modify `README.md` và `docs/04_Testing_Checklist.md`: hướng dẫn Quest 3 và checklist headset thật.

### Task 1: VR panel state and action surface

**Files:**
- Create: `src/VRPanel.js`
- Create: `tests/vrPanel.test.js`

- [ ] **Step 1: Write failing tests**

Tạo test cho:

```js
it('shows Easy and Hard actions in menu mode')
it('disables next level when no unlocked next level exists')
it('dispatches the selected enabled action once')
it('keeps independent hover state for controller 0 and 1')
it('does not mark the texture dirty for an unchanged snapshot')
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- tests/vrPanel.test.js`

Expected: FAIL vì `src/VRPanel.js` chưa tồn tại.

- [ ] **Step 3: Implement minimal panel**

`VRPanel` phải cung cấp:

```js
new VRPanel(scene, camera, onAction)
panel.showMenu()
panel.showPlaying()
panel.showTimeout()
panel.showVictory()
panel.update(snapshot)
panel.getInteractiveObjects()
panel.setControllerHover(controllerIndex, button)
panel.activate(button)
panel.toggle()
panel.closeSecondary()
panel.placeInFrontOfCamera()
panel.dispose()
```

Button IDs bắt buộc:

```js
easy, hard, next, reset, changeMode, retry, playAgain
```

Canvas chỉ vẽ lại khi mode, text, button visibility hoặc enabled state thay đổi.

- [ ] **Step 4: Verify GREEN**

Run: `npm test -- tests/vrPanel.test.js`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/VRPanel.js tests/vrPanel.test.js
git commit -m "feat: add in-world VR control panel"
```

### Task 2: Shared game actions and WebXR lifecycle

**Files:**
- Modify: `src/VRColorBowling.js`
- Create: `tests/vrGameActions.test.js`

- [ ] **Step 1: Write failing tests**

Tạo test cho prototype methods bằng game fixture tối giản:

```js
it('startMode starts level 1 and enters playing panel mode')
it('goToNextLevel refuses locked or missing levels')
it('resetProgress releases held balls and restarts level 1')
it('playAgain restarts from level 1')
it('XR session start opens the VR mode menu')
it('timeout and victory open the matching VR result panel')
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- tests/vrGameActions.test.js`

Expected: FAIL vì action/lifecycle methods chưa tồn tại.

- [ ] **Step 3: Implement shared actions**

Thêm:

```js
startMode(mode)
goToNextLevel()
resetProgress()
retryCurrentLevel()
playAgain()
changeMode()
handleVRAction(action)
releaseHeldControllerBalls()
syncVRPanel()
onXRSessionStart()
onXRSessionEnd()
```

DOM handlers phải gọi các method này. `sessionstart/sessionend` được đăng ký trên
`renderer.xr`. `animate()` gọi `syncVRPanel()` nhưng panel tự bỏ qua snapshot
không đổi.

- [ ] **Step 4: Verify GREEN and regression**

Run: `npm test -- tests/vrGameActions.test.js`

Expected: PASS.

Run: `npm test`

Expected: toàn bộ test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/VRColorBowling.js tests/vrGameActions.test.js
git commit -m "feat: share game actions with WebXR UI"
```

### Task 3: Dual-controller UI interaction

**Files:**
- Modify: `src/InputManager.js`
- Modify: `tests/inputManager.test.js`

- [ ] **Step 1: Write failing tests**

Thêm test:

```js
it('activates a VR button before attempting to grab a ball')
it('allows controller 0 and controller 1 to hover different buttons')
it('fires A/X toggle only on the pressed edge')
it('fires B/Y close only on the pressed edge')
it('releaseHeldBalls safely returns held balls before a level rebuild')
it('clears controller history when XR visibility is hidden')
```

- [ ] **Step 2: Verify RED**

Run: `npm test -- tests/inputManager.test.js`

Expected: FAIL ở các API VR UI mới.

- [ ] **Step 3: Implement input mapping**

Thêm:

```js
findControllerVRButton(controller)
updateControllerVRHover(controller, index)
updateGamepadButtons()
releaseHeldBalls()
clearControllerHistory()
```

`onSelectStart` gọi panel trước bóng. Mỗi controller lưu `hoveredVRButton` và
`buttonPressedState`. A/X toggle panel, B/Y close/cancel, tất cả dùng edge
detection. Haptic được bọc `try/catch`.

- [ ] **Step 4: Verify GREEN and regression**

Run: `npm test -- tests/inputManager.test.js`

Expected: PASS.

Run: `npm test`

Expected: toàn bộ test PASS.

- [ ] **Step 5: Commit**

```bash
git add src/InputManager.js tests/inputManager.test.js
git commit -m "feat: control VR UI with either Quest controller"
```

### Task 4: Documentation and full verification

**Files:**
- Modify: `README.md`
- Modify: `docs/04_Testing_Checklist.md`

- [ ] **Step 1: Update documentation**

Ghi rõ:

- `Enter VR` là thao tác web duy nhất.
- Trigger của cả hai tay bấm được panel.
- A/X mở panel; B/Y đóng/hủy.
- Menu, HUD, timeout và victory đều tồn tại trong VR.
- Checklist test tay trái, tay phải, pause/resume headset và Hard Level 5.

- [ ] **Step 2: Run full automated verification**

Run: `npm test`

Expected: 0 failed tests.

Run: `npm run build`

Expected: exit code 0 và tạo `dist/`.

Run: `git diff --check`

Expected: không có lỗi whitespace.

- [ ] **Step 3: Browser smoke test**

Chạy preview và kiểm tra:

- App boot không có console error.
- Easy/Hard desktop vẫn hoạt động.
- Có nút `Enter VR` trên môi trường hỗ trợ WebXR.
- Không có lỗi khi fallback không có WebXR.

- [ ] **Step 4: Record device boundary**

Không tuyên bố đã pass Quest 3 thật nếu chưa chạy checklist trên headset. Báo
rõ phần nào đã tự động xác minh và phần nào cần người dùng chạy trên thiết bị.

- [ ] **Step 5: Commit**

```bash
git add README.md docs/04_Testing_Checklist.md
git commit -m "docs: add Quest 3 controller verification guide"
```
