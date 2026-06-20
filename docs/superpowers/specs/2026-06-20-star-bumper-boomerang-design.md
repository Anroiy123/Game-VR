# Thiết kế bumper sao và boomerang

Ngày: 2026-06-20

## Mục tiêu

Đổi nhóm obstacle trong Hard mode để từng loại có chức năng và silhouette rõ:

- Bumper giữa đổi sang màu đỏ, có ngôi sao trắng nổi trên mặt.
- Hai peg đen phía trên giữ dạng tròn nhưng nhỏ hơn cả visual lẫn collider.
- Hai peg đen phía dưới đổi thành boomerang đen đối xứng, collider bám theo hai
  nhánh thay vì dùng hình tròn bao ngoài.

## Phân loại obstacle

- `peg`: trụ tròn đen nhỏ, collider tròn theo `radius`.
- `bumper`: trụ tròn đỏ, nảy mạnh, có star badge ở mặt trên.
- `boomerang`: cụm hai nhánh đen nối tại bản lề ngoài, mở vào giữa lane.
- `kicker`: giữ nguyên nêm cyan dẹt đã có.

## Visual

### Bumper đỏ

- Material đỏ `0xe62936`, emissive đỏ đậm.
- Ngôi sao năm cánh màu trắng/kem đặt trên mặt trên, dày khoảng `0.018`.
- Star là child mesh tên `bumper-star`, không tham gia collider.

### Peg nhỏ phía trên

- Giảm `radius` xuống khoảng `0.075`.
- Mesh và collider cùng đọc đúng giá trị này.

### Boomerang phía dưới

- Mỗi boomerang là `THREE.Group` gồm hai capsule/nhánh hộp bo tròn.
- Mỗi nhánh dài khoảng `0.30`, dày `0.065`, tạo góc mở khoảng `55°`.
- Boomerang trái và phải mirror nhau; phần mở hướng vào tâm lane.
- Metadata lưu hai segment collider trong local space.

## Collider boomerang

Mỗi nhánh được mô hình hóa thành capsule 2D trên mặt phẳng XZ:

```js
{
  start: { x, z },
  end: { x, z },
  radius: branchRadius
}
```

Collision:

1. Chuyển hai đầu segment sang world space theo position và rotation.
2. Tìm điểm gần nhất từ tâm bóng tới từng segment.
3. Chọn nhánh có khoảng cách nhỏ nhất.
4. Va chạm khi khoảng cách không vượt `ballRadius + branchRadius`.
5. Đẩy bóng ra theo normal từ điểm gần nhất tới tâm bóng.
6. Phản xạ bằng `bounce` riêng và áp cooldown/audio/particle như peg.
7. Có swept sampling từ previousPosition để bóng nhanh không xuyên nhánh.

## Bố trí

Áp dụng cho các Hard level có nhóm obstacle kiểu ảnh:

- Hai peg đen gần phía trên dùng radius nhỏ.
- Hai vị trí peg đen thấp hơn được đổi thành `boomerang`, trái/phải đối xứng.
- Bumper trung tâm dùng visual đỏ có sao.
- Không thay đổi kicker, target, scoring hay timer.

## Kiểm thử

- Factory tạo bumper đỏ và child `bumper-star` năm cánh.
- Peg nhỏ có visual radius bằng collider radius.
- Factory tạo boomerang gồm đúng hai nhánh và metadata hai segment.
- Collision boomerang phản xạ bóng khi chạm từng nhánh, không va chạm ngoài
  silhouette và bắt được chuyển động nhanh.
- Config có đúng hai peg nhỏ, hai boomerang đối xứng và bumper đỏ trung tâm ở
  level áp dụng.
- Toàn bộ test và production build thành công.
