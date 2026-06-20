# Thiết kế góc kicker hướng lên

Ngày: 2026-06-20

## Mục tiêu

Xoay hai kicker dẹt để đầu nhọn cùng hướng lên phía bia nhưng vẫn lệch đối
xứng sang hai bên.

## Thay đổi

- Kicker trên: góc từ `Math.PI / 2` thành `Math.PI * 2 / 3` (`120°`).
- Kicker dưới: góc từ `-Math.PI / 2` thành `-Math.PI * 2 / 3` (`-120°`).
- Giữ nguyên position, length, width, bounce, kick và animation.
- Visual và collider cùng đọc `angle`, nên không cần thay đổi hình học collision.

## Kiểm thử

- Mọi Hard level có kicker dùng đúng cặp góc `±120°`.
- Đỉnh local của cả hai kicker sau xoay đều có world-Z nhỏ hơn tâm, chứng minh
  đầu nhọn hướng lên phía bia.
- Toàn bộ test và production build thành công.
