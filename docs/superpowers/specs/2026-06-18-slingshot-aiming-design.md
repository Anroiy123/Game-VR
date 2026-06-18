# Thiết kế: Ngắm bắn kiểu ná thun (Slingshot Aiming)

Ngày: 2026-06-18

## Mục tiêu

Thay cơ chế ngắm bằng 3 thanh slider (Hướng/Góc/Lực) + nút "Ném bóng" bằng
thao tác **kéo-thả kiểu ná thun (Angry Birds)** trên desktop. Người chơi bấm
giữ chuột lên bóng, kéo ngược về phía mình, rồi thả ra để bắn bóng đi tới.

VR (vung controller) giữ nguyên, không thay đổi.

## Phạm vi

Trong phạm vi:
- Thao tác kéo-thả ná thun trên desktop (chuột).
- Hiển thị quỹ đạo dự đoán (xấp xỉ parabol) + chỉ báo lực realtime khi kéo.
- Gỡ bỏ hoàn toàn: 3 slider, nút "Ném bóng", và thao tác click-auto-aim
  (click thẳng vào lane/bia để bóng tự bay tới).
- Cập nhật text hướng dẫn trong panel.

Ngoài phạm vi:
- Cơ chế VR controller (giữ nguyên).
- Cơ chế đặt bóng vào hộp mix ở Level 2/3 (giữ nguyên — vẫn click vào slot mix).

## Quyết định thiết kế

- **Kiểu ngắm:** ná thun (slingshot). Kéo ngược về sau → thả ra bóng phóng tới trước.
- **Map thao tác:** kéo ngang = hướng trái/phải; độ dài kéo = lực; góc nâng cố định ~7°.
- **Hiển thị:** đường quỹ đạo dự đoán dạng **xấp xỉ parabol** (không cần khớp
  physics thật) + đổi màu/độ dài theo lực. Tái dùng `aimLine` có sẵn.
- **Slider + nút Ném bóng:** bỏ hẳn.
- **Click-auto-aim:** bỏ hẳn. Chỉ còn kéo-ná là cách bắn duy nhất trên desktop.
- **Kiến trúc:** giữ logic trong `InputManager` (không tách class mới).

## Luồng tương tác (state machine)

Thêm biến trạng thái `this.drag = null` trong `InputManager`.

1. **`pointerdown`** (chuột trái, không phải VR, level đang chạy):
   - Raycast tìm bóng trạng thái `ready`. Nếu trúng bóng:
     - Chọn bóng (`setSelectedBall`), lưu `this.drag = { ball, startX, startY }`.
     - Hiện `aimLine`, tạm khoá xoay camera: `orbit.enabled = false`.
   - Nếu không trúng bóng nhưng đang có bóng được chọn và level có mixing:
     giữ nhánh click vào slot mix như cũ.

2. **`pointermove`** (chỉ khi `this.drag` tồn tại):
   - Tính vector kéo màn hình: `dx = startX - curX`, `dy = curY - startY`
     (đảo dấu để "kéo ngược": kéo xuống → dy dương → lực).
   - Map sang hướng + lực (xem mục Tính toán).
   - Cập nhật `aimLine` vẽ quỹ đạo parabol dự đoán + màu theo lực.

3. **`pointerup`** (kết thúc kéo):
   - Nếu độ dài kéo vượt ngưỡng tối thiểu → tính velocity, `launchBall`.
   - Nếu kéo quá ngắn (dưới ngưỡng) → huỷ, không bắn (coi như click nhầm).
   - Trong mọi trường hợp: ẩn `aimLine`, `setSelectedBall(null)`,
     bật lại `orbit.enabled = true`, đặt `this.drag = null`.

## Tính toán velocity

Quy ước (kéo ngược kiểu ná thun):
- `dx = startX - curX`, `dy = curY - startY`.
- **Hướng trái/phải:** từ `dx`, map sang góc lệch, kẹp trong ±maxDirDeg
  (mặc định ±35°) để bóng không bay ra ngoài lane.
- **Lực:** từ độ dài kéo, map tuyến tính pixel → dải lực [minPower, maxPower]
  (giữ dải hiện có ~7.2–13.2). Ngưỡng kéo tối thiểu (mặc định 25px) mới bắn.
- **Góc nâng:** cố định (mặc định 7°).

Velocity (giống công thức `throwWithSliders` cũ tại InputManager.js:60-64):
```
vx = sin(directionRad) * speed
vy = sin(angleRad) * speed * 0.3
vz = -cos(directionRad) * speed
```
Điểm xuất phát: `LAYOUT.releasePoint`.

## Quỹ đạo dự đoán (aimLine)

- `aimLine` có sẵn (18 điểm, VRColorBowling.js:134-148), hiện chưa dùng.
- Khi kéo: sinh mảng điểm theo **parabol xấp xỉ** từ `releasePoint` và velocity
  ước lượng (không cần chạy physics thật của BallManager).
- Nạp điểm vào `aimLine.geometry`, set `aimLine.visible = true`.
- **Chỉ báo lực:** đổi màu `aimLine` theo lực (xanh → vàng → đỏ khi mạnh dần);
  độ dài đường ngắm tỉ lệ với lực. Không thêm DOM mới.

## Các thay đổi theo file

- **`index.html`**: xoá khối 3 slider + nút "Ném bóng". Cập nhật text hướng dẫn
  mục 1 thành: "Desktop: giữ chuột trên bóng, kéo ngược lại rồi thả để bắn
  (kéo càng xa, bóng đi càng mạnh)."
- **`HUD.js`**: bỏ tham chiếu DOM `directionInput/angleInput/powerInput/throwBtn`
  và các hàm `getAimValues`, `resetAimSliders`, `enableThrowBtn`, `disableThrowBtn`.
- **`InputManager.js`**: xoá `setupSliders`, `throwWithSliders`, và nhánh
  click-auto-aim trong `onDesktopPointerDown` (lane/bia). Thêm logic drag-state
  (pointerdown/move/up), hàm tính velocity và hàm sinh quỹ đạo parabol.
- **`VRColorBowling.js`**: bỏ gọi `resetAimSliders()` và `disableThrowBtn()`
  trong `startLevel`.
- **`styles.css`**: xoá CSS slider/nút Ném bóng không còn dùng.
- **`constants.js`**: thêm khối `AIM` chứa hằng số tinh chỉnh
  (minDragPx, pixelToPower, minPower, maxPower, maxDirDeg, launchAngleDeg).

## Kiểm thử

- Build chạy được, không lỗi console.
- Kéo bóng → thấy quỹ đạo + đổi màu theo lực; thả → bóng bắn đúng hướng/lực.
- Kéo quá ngắn → không bắn.
- Đang kéo bóng → camera không xoay; thả xong xoay lại bình thường.
- Level 2/3: vẫn đặt được bóng vào slot mix (click slot khi đã chọn bóng).
- VR: vung controller ném vẫn hoạt động như cũ.
