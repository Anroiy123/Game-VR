# Thiết kế boomerang tam giác đặc

Ngày: 2026-06-20

## Mục tiêu

Thay boomerang hai thanh rời bằng một khối tam giác dày, bo cảm giác thị giác,
có viền sáng và ngôi sao trắng giống ảnh tham chiếu.

## Visual

- Đế tam giác đặc màu xanh đen, dày `0.065`.
- Mặt trên nhỏ hơn đế để tạo cảm giác viền/bo cạnh.
- Viền cyan nhạt chạy quanh ba cạnh trên.
- Ngôi sao trắng năm cánh nằm giữa mặt.
- Boomerang trái/phải mirror bằng `mirror`; đầu nhọn vẫn hướng vào giữa lane.

## Collider

- Metadata lưu ba vertex local của tam giác đặc.
- Collision dùng circle-vs-triangle tương tự kicker nhưng độc lập về metadata.
- Bóng va được cả mặt cạnh và ba góc; khoảng trống bên ngoài tam giác không va.
- Swept collision vẫn được giữ để bóng nhanh không xuyên.

## Kiểm thử

- Factory tạo `boomerang-base`, `boomerang-face`, ba rail viền và
  `boomerang-star`.
- Metadata có đúng ba vertex.
- Collider va ở cạnh/góc, không va ngoài silhouette và hỗ trợ swept collision.
- Test toàn bộ và production build thành công.
