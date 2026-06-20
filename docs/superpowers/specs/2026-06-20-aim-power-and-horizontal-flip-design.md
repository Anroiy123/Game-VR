# Thiết kế power curve và lật ngang tam giác

Ngày: 2026-06-20

## Căn lực

- Dead zone là `5%` của `pixelsForMaxPower`.
- Dưới dead zone: không launch, bóng giữ `state: placed`, velocity bằng 0 và
  phiên đặt bóng được giữ để kéo lại.
- Từ dead zone đến max, chuẩn hóa về `0..1` rồi dùng curve `ratio^1.5`.
- Dải lực mới `2.6..16`, tạo chênh lệch rõ giữa 11% và 100%.

## Lật ngang tam giác

- Lật quanh trục dọc tại tâm object bằng cách đảo `mirror` và dấu `angle`.
- Vị trí không đổi; collider đọc cùng transform với visual.
- Hướng đầu tù xuống dưới và cạnh đón bóng phía trên vẫn được giữ.

## Kiểm thử

- `4.9%` invalid, `5%` valid.
- Lực 11% nhỏ hơn một phần tư lực max.
- Cú aim invalid giữ bóng tại placed position và giữ drag session.
- Cấu hình boomerang trái/phải có mirror và angle sau flip đúng.
- Toàn bộ test và build thành công.
