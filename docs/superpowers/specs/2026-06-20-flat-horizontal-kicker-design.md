# Thiết kế kicker dẹt theo chiều ngang

Ngày: 2026-06-20

## Mục tiêu

Đổi kicker tam giác đều hiện tại thành nêm dài và dẹt giống ảnh tham chiếu.
Kicker được đặt thành hai hàng trên–dưới; mỗi hàng gồm cặp trái/phải gần nằm
ngang, đầu nhọn quay vào giữa lane.

## Hình học

- Dùng tam giác cân với `length` theo trục tiến của kicker và `width` ở đáy.
- Kích thước mặc định: `length = 0.52`, `width = 0.16`, `height = 0.055`.
- Thân, hai viền cao su, bản lề và đầu lẫy dùng chung ba đỉnh nêm.
- Metadata collider lưu `length`, `width`, `angle`; `radius` chỉ còn dùng cho
  cấu hình tương thích.
- Collider tính từ đúng ba đỉnh của nêm thay vì tam giác đều.

## Bố trí

- Các cặp kicker được đặt ở hai giá trị `z` khác nhau để tạo hàng trên và hàng
  dưới.
- Kicker trái quay gần `+90°`, kicker phải gần `-90°`; hai đầu nhọn hướng vào
  tâm lane.
- Level có một cặp kicker sẽ được bổ sung thành hai cặp để thống nhất bố cục.
- Bounce, kick và animation lò xo hiện tại được giữ nguyên.

## Kiểm thử

- Factory tạo nêm có chiều dài lớn hơn ít nhất ba lần chiều rộng và chiều cao
  không quá `0.06`.
- Collider trả về đúng ba đỉnh theo `length/width` và vẫn phát hiện swept
  collision.
- Mỗi level có kicker phải có đúng hai hàng, mỗi hàng một cặp trái/phải.
- Toàn bộ unit test và production build phải thành công.
