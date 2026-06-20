# Thiết kế boomerang tam giác cân bo tròn

Ngày: 2026-06-20

## Hình học

- Tam giác cân có góc đỉnh hướng vào giữa lane bằng `120°`.
- Hai góc đáy bằng `30°`.
- Đường bao dùng ba cung quadratic bo góc, không dùng tam giác cạnh thẳng nhọn.
- Bán kính bo mặc định `0.035`.
- Đế và mặt inset dùng cùng tâm, góc và tỷ lệ.

## Collider

- Collider giữ ba đỉnh lý tưởng của tam giác cân.
- Circle-vs-triangle hiện tại đã tạo biên va chạm bo theo bán kính bóng.
- Metadata bổ sung `cornerRadius` để visual và cấu hình hình học minh bạch.

## Kiểm thử

- Góc tại đỉnh nằm trong `119°-121°`.
- Hai cạnh từ đỉnh đến đáy có độ dài bằng nhau.
- Geometry visual có nhiều hơn sáu vertex, chứng minh đường bo đã được chia đoạn.
- Toàn bộ test và build thành công.
