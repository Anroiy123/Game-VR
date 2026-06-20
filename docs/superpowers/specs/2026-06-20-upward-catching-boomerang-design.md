# Thiết kế boomerang đón bóng phía trên

Ngày: 2026-06-20

## Mục tiêu

Lật hai tam giác boomerang để đầu góc tù quay xuống dưới, mặt xiên hướng lên
phía bia và một cạnh bên ngắn song song với vạch dọc của lane.

## Góc xoay

- Boomerang trái (`mirror: 1`): `angle = -Math.PI / 6`.
- Boomerang phải (`mirror: -1`): `angle = Math.PI / 6`.
- Hai góc mirror nhau; collider dùng cùng rotation của group.

## Kiểm thử

- Đầu tù có world-Z lớn hơn trung điểm cạnh đáy, tức quay xuống dưới.
- Một trong hai cạnh ngắn có delta-X gần bằng 0, tức song song vạch lane.
- Test toàn bộ và production build thành công.
