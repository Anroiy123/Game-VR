# Thiết kế tăng lực nảy bumper đỏ

Ngày: 2026-06-20

## Mục tiêu

Làm bumper đỏ có phản hồi mạnh và dễ nhận thấy hơn mà không thay đổi peg,
boomerang hoặc kicker.

## Thay đổi

- Nâng `bounce` bumper đỏ từ dải `1.12-1.22` lên `1.38-1.48`.
- Nâng lực tối thiểu theo trục Y từ `0.85` lên `1.15`.
- Giới hạn tốc độ ngang sau va chạm bumper ở `18` để tránh bóng tăng tốc vô hạn.
- Peg vẫn dùng lift `0.55` và hệ số nảy cũ.

## Kiểm thử

- Bumper có hệ số nảy trong dải mới ở mọi Hard level.
- Va chạm tốc độ `10` với bumper `1.45` tạo tốc độ phản xạ `14.5` và lift `1.15`.
- Va chạm tốc độ lớn không vượt tốc độ ngang `18`.
- Toàn bộ test và production build thành công.
