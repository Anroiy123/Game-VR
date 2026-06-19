# Thiết kế: Hard Mode Pachinko + Target Xoay

Ngày: 2026-06-19

## Mục tiêu

Làm lại Hard mode để khác Easy rõ ràng hơn. Hard vẫn dùng cùng 3 level, cùng hệ
màu, cùng luật mix màu và cùng điều kiện qua màn như hiện tại, nhưng thêm độ khó
về đường bóng và timing:

- Vật cản kiểu pachinko trên lane.
- Vật cản tĩnh nhưng đa dạng: peg nhỏ/lớn, bumper nảy mạnh, khe hẹp.
- Level 2 và Level 3 Hard có target nằm trên vòng xoay liên tục.
- Càng về sau càng nhiều vật cản và target xoay khó hơn.

Easy mode giữ nguyên cảm giác hiện tại: bia cố định, lane dễ đọc, không thêm
obstacle Hard.

## Phạm vi

Trong phạm vi:

- Thêm runtime config riêng cho Hard mode theo từng level.
- Dựng obstacle Hard từ config.
- Dùng target roulette cho Hard Level 2 và Hard Level 3.
- Mở rộng va chạm obstacle để dùng hệ số nảy theo từng loại obstacle.
- Thêm test cho config Easy/Hard và tuning obstacle.
- Cập nhật README/checklist nếu text gameplay bị lệch sau thay đổi.

Ngoài phạm vi:

- Không đổi luật thắng, scoring chính, hệ màu hoặc recipe mix.
- Không thêm obstacle tự di chuyển ở phiên bản này.
- Không thêm penalty khi bóng chạm obstacle.
- Không đổi cơ chế kéo-thả bắn bóng hoặc VR controller.

## Quyết định thiết kế

Chọn hướng "Hard Mode Layered, kiểm soát được":

- **Easy:** dùng level config gốc.
- **Hard Level 1:** vài peg pachinko tĩnh, target vẫn fixed.
- **Hard Level 2:** nhiều peg hơn, thêm bumper/khe hẹp nhẹ, target xoay chậm.
- **Hard Level 3:** mật độ obstacle cao hơn, peg lớn/nhỏ xen kẽ, bumper rõ hơn,
  khe hẹp khó hơn, target xoay nhanh hơn.

Va chạm obstacle theo kiểu arcade dễ kiểm soát. Bóng bật nảy rõ nhưng vẫn cho
người chơi học được đường đi; không biến Hard thành may rủi nặng.

## Runtime Config

Không hard-code Hard mode trực tiếp vào physics. Thêm helper tạo config chạy thật
từ level + mode, ví dụ:

```js
getLevelRuntimeConfig(level, mode)
```

Luồng dùng:

1. `startLevel(levelId)` lấy `baseCfg = LEVELS[levelId - 1]`.
2. Tạo `cfg = getLevelRuntimeConfig(baseCfg, this.mode)`.
3. Truyền `cfg` cho `buildBumpers`, `buildObstacles`, `targets.buildTargets`,
   `balls.spawnReturnBalls`.

`LEVELS` giữ dữ liệu chung của level. Mỗi level có thể thêm nhánh `hard`:

```js
{
  id: 2,
  label: 'Level 2 - Mix Secondary',
  targetLayout: 'fixed',
  obstacles: [],
  hard: {
    targetLayout: 'roulette',
    rouletteSpeed: 0.45,
    obstacles: [
      { type: 'peg', x: -0.45, z: -2.4, radius: 0.12, bounce: 0.76 },
      { type: 'bumper', x: 0.35, z: -3.4, radius: 0.16, bounce: 0.9 }
    ]
  }
}
```

Quy tắc merge:

- Easy trả về bản sao base config, không lấy `hard`.
- Hard trả về base config đã overlay các field trong `hard`.
- Không mutate `LEVELS` gốc.
- `hard.obstacles` thay thế obstacle gốc để Easy không bị ảnh hưởng.

## Obstacle Design

Obstacle dùng dữ liệu tối thiểu:

```js
{
  type: 'peg' | 'bumper' | 'gate',
  x: 0,
  z: -3.2,
  radius: 0.16,
  bounce: 0.78
}
```

Các loại:

- `peg`: chốt pachinko tiêu chuẩn, màu tối, bounce khoảng `0.72-0.78`.
- `bumper`: đệm nảy mạnh hơn, có emissive/glow để báo hiệu, bounce khoảng
  `0.88-0.95`.
- `gate`: khe hẹp tạo bằng cặp collider đơn giản. Ưu tiên dựng bằng các peg nhỏ
  để tái dùng collision tròn hiện có.

Layout obstacle phải giữ đường chơi công bằng:

- Không đặt sát `LAYOUT.releasePoint`.
- Không vượt ra ngoài lane.
- Không che kín toàn bộ đường tới target.
- Level sau tăng số lượng/mật độ nhưng vẫn để ít nhất một vài line bắn học được.

## Target Xoay

Tái dùng nhánh `targetLayout === 'roulette'` trong `TargetManager`, nhưng bật qua
runtime Hard config:

- Hard Level 1: `targetLayout: 'fixed'`.
- Hard Level 2: `targetLayout: 'roulette'`, tốc độ xoay chậm.
- Hard Level 3: `targetLayout: 'roulette'`, tốc độ xoay nhanh hơn Level 2.

Collision hiện tại dùng `target.getWorldPosition(center)`, nên target nằm trong
group xoay vẫn được kiểm tra theo vị trí thật. Khi bắn trúng đúng màu:

- Target biến mất và ghi điểm như hiện tại.
- Roulette layout không dùng cơ chế rơi theo cột vì không có stack column.
- Fixed layout vẫn giữ cơ chế rơi theo cột.

Tooltip desktop và label VR vẫn raycast vào target mesh rồi gọi `findTargetRoot`,
không cần thay đổi lớn.

## Physics

`BallManager.handleObstacleCollisions()` hiện phản xạ bóng với hệ số cố định.
Mở rộng để đọc:

```js
const bounce = obstacle.userData.bounce ?? 0.78;
const reflected = velocity.clone().reflect(normal).multiplyScalar(bounce);
```

Các điểm giữ nguyên:

- Cooldown va chạm ngắn để tránh bóng rung/kẹt trong obstacle.
- Bóng có lift nhẹ sau va chạm (`velocity.y`) để cảm giác bật nảy rõ.
- Audio bumper và spark particle vẫn chạy khi va obstacle.

Bumper có thể dùng particle màu sáng hơn hoặc emissive mạnh hơn để người chơi
nhìn ra đây là obstacle nảy mạnh.

## Thay đổi Theo File

- `src/constants.js`
  - Thêm helper runtime config hoặc export dữ liệu đủ để helper dùng.
  - Thêm `hard` config cho 3 level.
  - Bổ sung obstacle layout cho Hard Level 1/2/3.

- `src/VRColorBowling.js`
  - Trong `startLevel`, dùng runtime config thay cho base `LEVELS` trực tiếp.
  - `buildObstacles` dựng vật cản theo `type`, `radius`, `bounce`.
  - Visual phân biệt `peg`, `bumper`, `gate`.

- `src/BallManager.js`
  - `handleObstacleCollisions` dùng `obstacle.userData.bounce`.
  - Giữ phản xạ arcade dễ kiểm soát.

- `src/TargetManager.js`
  - Đảm bảo `rouletteSpeed` lấy từ runtime config.
  - Giữ collision world-position và animation group xoay.

- `tests/constants.test.js`
  - Test runtime config Easy/Hard.
  - Test Level 2/3 Hard bật roulette.
  - Test Level 3 Hard khó hơn Level 2 theo số obstacle và tốc độ xoay.

- `tests/ballManager.test.js` hoặc test riêng cho obstacle
  - Test collision dùng `bounce` từ obstacle.

- `README.md` hoặc `docs/04_Testing_Checklist.md`
  - Cập nhật mô tả Hard mode nếu cần.

## Kiểm thử

Unit:

- `getLevelRuntimeConfig(level, MODE.EASY)` không bật obstacle/roulette Hard.
- `getLevelRuntimeConfig(level, MODE.HARD)`:
  - Level 1 có obstacle và target fixed.
  - Level 2 có obstacle, `targetLayout: 'roulette'`, `rouletteSpeed > 0`.
  - Level 3 có nhiều obstacle hơn Level 2 và `rouletteSpeed` lớn hơn Level 2.
- Obstacle Hard nằm trong lane, không sát release point, không vượt biên.
- Obstacle có `radius > 0` và `bounce` nằm trong dải kiểm soát được.
- Collision obstacle dùng bounce riêng thay vì hệ số cố định.

Build/test:

```powershell
npm test
npm run build
```

Verify thủ công/browser:

- Easy mode vẫn giống hiện tại.
- Hard Level 1 có peg pachinko, target cố định.
- Hard Level 2 có obstacle đa dạng và target xoay chậm.
- Hard Level 3 có nhiều obstacle hơn, target xoay nhanh hơn.
- Bóng bật khỏi peg/bumper rõ nhưng không kẹt, không quá may rủi.
- Bắn đúng màu vào target đang xoay vẫn ghi điểm đúng.

## Rủi ro Và Cách Giảm

- **Obstacle quá dày làm bóng may rủi:** bắt đầu với layout thưa, tăng dần theo
  level, ưu tiên line bắn có thể học được.
- **Target xoay chồng/khó đọc ở Level 3:** giữ bán kính vòng đủ rộng, target
  radius không quá nhỏ, tốc độ xoay tăng vừa phải.
- **Runtime config mutate base level:** dùng clone/merge rõ ràng và test để bắt.
- **Va chạm bumper quá mạnh:** giới hạn bounce tối đa khoảng `0.95`, giữ cooldown
  hiện có để tránh rung.

## Tiêu chí Hoàn Thành

- Easy không đổi hành vi đáng kể.
- Hard Level 1/2/3 có độ khó tăng rõ qua obstacle.
- Hard Level 2/3 buộc người chơi căn timing target xoay.
- Không có penalty mới khi chạm obstacle.
- Unit test và build pass.
