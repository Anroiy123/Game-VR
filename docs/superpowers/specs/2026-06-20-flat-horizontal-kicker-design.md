# Thiết kế kicker dẹt theo chiều ngang

Ngày: 2026-06-20

## Mục tiêu

Đổi kicker tam giác đều hiện tại thành nêm dài và dẹt giống ảnh tham chiếu.
Mỗi level dùng đúng hai kicker: một cái ở hàng trên và một cái ở hàng dưới,
đều gần nằm ngang và quay đầu nhọn vào vùng giữa lane.

## Hình học

- Dùng tam giác cân với `length` theo trục tiến của kicker và `width` ở đáy.
- Kích thước mặc định: `length = 0.52`, `width = 0.16`, `height = 0.055`.
- Thân, hai viền cao su, bản lề và đầu lẫy dùng chung ba đỉnh nêm.
- Metadata collider lưu `length`, `width`, `angle`; `radius` chỉ còn dùng cho
  cấu hình tương thích.
- Collider tính từ đúng ba đỉnh của nêm thay vì tam giác đều.

## Bố trí

- Hai kicker được đặt ở hai giá trị `z` khác nhau để tạo hàng trên và hàng dưới.
- Kicker trên lệch trái nhẹ và quay `+90°`; kicker dưới lệch phải nhẹ và quay
  `-90°`. Hai đầu nhọn hướng vào vùng giữa lane.
- Các level đang có bốn kicker sẽ giảm còn hai để thống nhất bố cục.
- Bounce, kick và animation lò xo hiện tại được giữ nguyên.

## Kiểm thử

- Factory tạo nêm có chiều dài lớn hơn ít nhất ba lần chiều rộng và chiều cao
  không quá `0.06`.
- Collider trả về đúng ba đỉnh theo `length/width` và vẫn phát hiện swept
  collision.
- Mỗi level có kicker phải có đúng hai hàng, mỗi hàng đúng một kicker.
- Toàn bộ unit test và production build phải thành công.
