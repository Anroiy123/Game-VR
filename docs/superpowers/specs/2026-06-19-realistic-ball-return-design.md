# Máng trả bóng cong lõm thực tế (Realistic Ball Return Rack)

Ngày: 2026-06-19
Phạm vi: làm lại hình dáng kệ trả bóng nguồn cho giống máng bowling thật và thêm hành vi "lăn dồn" khi nhấc bóng. Gameplay chọn màu tự do giữ nguyên.

## Mục tiêu

1. Kệ trả bóng nguồn (source ball return) trông giống máng bowling thật: lòng máng cong lõm chạy ngang, có gờ giữ bóng hai bên, đế hộp bên dưới.
2. Bỏ dải glow cyan đang cắt ngang qua thân bóng; chuyển glow xuống mặt trước đế (dưới tầm bóng).
3. Tách kệ ra khỏi vạch foul hồng để vạch không còn chồng lên bóng.
4. Khi nhấc một bóng `ready` khỏi máng, các bóng `ready` còn lại lăn dồn (trượt + xoay nhẹ) về phía chỗ trống / điểm thấp của máng. Màu không gắn cứng với khe — chấp nhận màu đổi chỗ.

## Không nằm trong phạm vi

- Không đổi cơ chế nhấc/đặt/ném bóng, mix slot, tính điểm.
- Không đụng tới shelf kết quả (result balls) hay hộp mix bên trái.
- Không làm hàng queue single-file (đã chốt hướng A).

## Hiện trạng

- `addBallReturn()` (src/VRColorBowling.js:113): hộp `BoxGeometry(0.92,0.18,1.45)` màu tối + 2 groove đen + 1 dải `sign` cyan ở `y=0.42` (chính là thanh cyan thấy trong ảnh, cắt ngang thân bóng vì đỉnh bóng ~`y=0.49`).
- Bóng nguồn spawn theo hàng ngang qua `getBallSpawnPosition(index, true, sourceCount)` (src/BallManager.js:57), gốc tại `LAYOUT.returnOrigin = (2.38, 0.33, 0.78)`.
- Vạch foul hồng ở `startLineZ = 0.68` (src/VRColorBowling.js:105) — rất gần `returnOrigin.z = 0.78` nên chồng lên bóng.
- Vòng đời state bóng: `ready → held/placed → rolling → returning → ready` (hoặc `spent`). Bóng quay lại `ready` qua `resetBall()` (src/BallManager.js:222), đặt về `ball.userData.spawn`.

## Thiết kế

### 1. Layout (src/constants.js)

- `returnOrigin.z`: `0.78 → 1.12` (đẩy máng ra phía người chơi, tách khỏi vạch foul `0.68`).
- `returnOrigin.y`: giữ `0.33` (tâm bóng ngồi trong lòng máng; đáy máng tính theo giá trị này).
- Thêm hằng số cho khoảng cách khe và trục máng:
  - `returnSlotSpacingX = 0.44` (khoảng cách tâm giữa hai khe liền kề — bằng spacing hàng ngang hiện tại để giữ test layout).
  - `returnSettleSpeed = 6.0` (tốc độ lerp khi lăn dồn, đơn vị 1/giây).

### 2. Hình dáng máng (src/VRColorBowling.js – `addBallReturn`)

Xây từ các mesh tĩnh, thêm vào scene như cũ (không cần group riêng trừ khi tiện):

- **Đế hộp**: `BoxGeometry(rackWidth, 0.18, 0.62)` màu `0x20242d`, tâm tại `(returnOrigin.x, 0.12, returnOrigin.z)`. `rackWidth` đủ rộng phủ hết các khe (tính từ số bóng tối đa = 4 và `returnSlotSpacingX`, cộng biên ~0.5).
- **Lòng máng cong lõm**: một máng cong chạy ngang theo trục X. Dùng `CylinderGeometry` (bán kính ~`ballRadius*1.6`, chiều cao = `rackWidth`, mở theta để chỉ lấy nửa dưới làm lòng máng) xoay sao cho trục cylinder nằm ngang theo X và phần lõm hướng lên; hoặc `TubeGeometry`/`LatheGeometry`. Vật liệu `MeshStandardMaterial` màu tối hơn đế một chút, roughness cao. Đặt sao cho đáy lòng máng đỡ tâm bóng ở đúng `returnOrigin.y`.
- **Gờ trước + gờ sau**: hai thành thấp (`BoxGeometry`) chạy ngang hai mép máng theo Z, giữ bóng. Gờ trước (phía người chơi) thấp hơn gờ sau để nhìn rõ bóng.
- **Dải glow cyan**: chuyển xuống **mặt trước đế** (thấp, dưới tầm bóng, ví dụ `y≈0.06`, sát mặt trước theo `z = returnOrigin.z + 0.31`), giữ màu `0x39e4ff`, opacity ~0.45. Không còn dải ở `y=0.42`.

Bỏ hoàn toàn 2 groove đen cũ và `sign` cyan cũ.

### 3. Vị trí nghỉ + lăn dồn (src/BallManager.js)

Tách phần tính vị trí khe thành **hàm thuần** để test được:

- `computeRackRestX(slotIndex, readyCount)` → trả về offset X so với `returnOrigin.x`, canh giữa: `(slotIndex - (readyCount - 1) * 0.5) * returnSlotSpacingX`. (readyCount nhỏ → các bóng dồn về giữa máng.)
- Mỗi bóng `ready` được gán `userData.slotIndex` theo thứ tự ổn định (theo thứ tự tạo ban đầu, giữ nguyên để màu không nhảy lung tung; chỉ co giãn khoảng cách theo `readyCount`).

Hành vi mỗi frame qua `updateReturnSettle(dt)` (gọi từ animate loop, src/VRColorBowling.js:358):

1. Lọc các bóng `ready` đang hiện (`visible !== false`).
2. Sắp xếp theo `slotIndex` ổn định, đánh lại chỉ số liên tục `0..n-1` để tính `computeRackRestX`.
3. Với mỗi bóng: tính `targetX = returnOrigin.x + computeRackRestX(i, n)`, `targetPos = (targetX, returnOrigin.y, returnOrigin.z)`.
4. `lerp` vị trí bóng về `targetPos` với hệ số `1 - exp(-returnSettleSpeed * dt)`; xoay quanh trục Z theo quãng đường X di chuyển (`rotation.z -= deltaX / ballRadius`) cho giống lăn.
5. Bóng đang `held/placed/rolling/returning/spent` bỏ qua (không bị kéo).

Spawn ban đầu (`getBallSpawnPosition`, source) giữ công thức hàng ngang hiện tại để spawn đúng chỗ; `updateReturnSettle` sẽ giữ chúng canh giữa khi đủ số. `userData.spawn` vẫn lưu vị trí spawn gốc; khi `resetBall` đưa bóng về `ready`, `updateReturnSettle` tự kéo nó vào khe trống đúng theo `readyCount` hiện tại — không cần sửa `resetBall`.

`hoverRing` và `positionHoverRing` đã bám theo `ball.position` nên tự đúng khi bóng trượt.

## Kiểm thử

Unit (vitest, không cần WebGL):

- `computeRackRestX`:
  - 1 bóng → offset `0` (canh giữa).
  - 3 bóng → offset đối xứng `-spacing, 0, +spacing`, tăng dần theo index.
  - 2 bóng → `-spacing/2, +spacing/2`.
  - Khoảng cách giữa hai khe liền kề luôn `= returnSlotSpacingX`.
- Layout test cũ (`ballManager.test.js`): cập nhật theo `returnOrigin.z` mới; vẫn đảm bảo bóng nguồn cách biên lane (giữ assertion `keeps source balls clear of the lane boundary`).

Verify thủ công (Chrome/Playwright):

- Máng cong hiển thị, bóng nằm trong lòng máng, không còn thanh cyan cắt ngang thân bóng.
- Vạch foul hồng không chạm bóng.
- Nhấc một bóng → các bóng còn lại trượt dồn canh giữa kèm xoay nhẹ; thả/reset bóng → nó trở lại khe trống mượt.

Build: `npm run build` pass (warning chunk-size cũ chấp nhận).

## Rủi ro

- Hình học máng cong: nếu cylinder/lathe khó canh, fallback sang xấp xỉ bằng vài segment box cong nhẹ — vẫn đạt mục tiêu thị giác.
- Lerp mỗi frame có thể "đè" lên vị trí khi bóng vừa chuyển `ready`; xử lý bằng cách chỉ kéo bóng `ready` và dùng lerp mượt nên không giật.
