# Thiết Kế Lẫy Tam Giác Kicker

Ngày: 2026-06-20

## Mục tiêu

Thay obstacle `gate` màu xanh hiện tại bằng lẫy tam giác `kicker` có chức năng
khác rõ ràng với peg đen và bumper hồng. Kicker phải bật bóng rất mạnh và làm
đường bóng lệch khó đoán hơn dựa trên cạnh và điểm va chạm.

## Phạm vi

Trong phạm vi:

- Thay mọi config `gate` bằng `kicker` ở Hard Level 2 và Level 3.
- Render kicker thành lăng trụ tam giác màu cyan.
- Dùng collider tam giác thật trên mặt phẳng XZ.
- Phản xạ bóng theo pháp tuyến cạnh bị chạm.
- Thêm lực lệch ngang xác định từ điểm va chạm.
- Giới hạn tốc độ sau cú bật để bóng vẫn nằm trong gameplay kiểm soát được.
- Thêm unit test và browser playtest.

Ngoài phạm vi:

- Không làm kicker tự xoay hoặc di chuyển.
- Không dùng số ngẫu nhiên trong physics.
- Không đổi peg, bumper, scoring, timer hoặc luật mix màu.
- Không thêm penalty khi bóng chạm kicker.

## Ba Loại Obstacle

- `peg`: trụ đen, collider tròn, bounce `0.73-0.77`.
- `bumper`: trụ hồng, collider tròn, bounce `0.90-0.94`.
- `kicker`: lăng trụ tam giác cyan, collider tam giác, bounce trên `1.0` và có
  lateral kick.

## Config Kicker

```js
{
  type: 'kicker',
  x: -0.32,
  z: -4.05,
  radius: 0.18,
  angle: Math.PI / 6,
  bounce: 1.22,
  kick: 1.8
}
```

- `radius`: khoảng cách từ tâm tới đỉnh tam giác.
- `angle`: góc quay quanh trục Y.
- `bounce`: hệ số phản xạ, cho phép lớn hơn `1.0`.
- `kick`: lực tiếp tuyến bổ sung theo vị trí va chạm.

Hard Level 2 dùng 2 kicker với hướng đối nhau. Hard Level 3 dùng 4 kicker ở hai
hàng, xen kẽ hướng trái/phải; bounce và kick mạnh hơn Level 2.

## Geometry Và Visual

`ObstacleFactory` tạo kicker bằng `THREE.CylinderGeometry(radius, radius,
height, 3)`. Mesh quay quanh Y theo `angle`. Material cyan emissive giữ tín hiệu
màu của gate cũ nhưng silhouette tam giác giúp người chơi nhận biết chức năng
mới ngay lập tức.

Metadata trên mesh:

```js
mesh.userData = {
  obstacleType: 'kicker',
  radius,
  bounce,
  kick,
  angle
};
```

## Collider Tam Giác

Tạo helper thuần để collision có thể kiểm thử độc lập:

```js
getTriangleVertices(obstacle)
resolveTriangleCollision(ballPosition, ballRadius, obstacle)
```

Thuật toán:

1. Tính ba đỉnh tam giác trong world XZ từ tâm, `radius` và `angle`.
2. Với mỗi cạnh, tìm điểm gần nhất từ tâm bóng tới đoạn thẳng.
3. Chọn cạnh có khoảng cách nhỏ nhất.
4. Có va chạm khi khoảng cách nhỏ hơn hoặc bằng `ballRadius` và tâm bóng nằm
   trong tam giác hoặc sát cạnh ngoài.
5. Normal hướng từ điểm gần nhất tới tâm bóng; nếu bóng ở trong tam giác, đảo
   normal ra ngoài.
6. Đẩy bóng ra khỏi cạnh đúng bằng độ xuyên collider.

## Phản Xạ Kicker

Kicker dùng normal cạnh thay vì normal tròn:

```js
const reflected = velocity.clone().reflect(normal).multiplyScalar(bounce);
const tangent = new THREE.Vector3(-normal.z, 0, normal.x);
const hitOffset = clamp(localImpact / radius, -1, 1);
reflected.addScaledVector(tangent, hitOffset * kick);
```

Tính khó đoán đến từ cạnh và điểm va chạm, không phải RNG. Cùng một cú ném vẫn
cho cùng kết quả để người chơi có thể học đường bóng.

Sau phản xạ:

- Giới hạn tốc độ ngang tối đa `18`.
- Lift Y tối thiểu `0.75`.
- Cooldown va chạm `0.1` giây.
- Particle dùng màu cyan và số lượng lớn hơn peg.
- Không thay đổi điểm hoặc thời gian.

## Tương Thích

`BallManager.handleObstacleCollisions()` dispatch theo `obstacleType`:

- `kicker`: collider tam giác và phản xạ mạnh.
- `peg`/`bumper`: giữ collider tròn hiện tại.

Không dùng fallback collider tròn cho kicker vì visual tam giác phải khớp với
physics.

## Kiểm thử

Unit test:

- Factory tạo geometry có `radialSegments === 3` và metadata đầy đủ.
- Config không còn `gate`; L2 có 2 kicker, L3 có 4 kicker.
- Kicker có bounce lớn hơn `1.0`; peg/bumper giữ dải cũ.
- Va chạm vào các cạnh khác nhau tạo normal và hướng bật khác nhau.
- Điểm va chạm lệch tâm tạo lateral kick khác nhau nhưng xác định.
- Tốc độ ngang sau va chạm không vượt `18`.
- Peg và bumper vẫn pass regression test hiện tại.

Browser playtest:

- Kicker hiển thị rõ là tam giác ở Hard Level 2/3.
- Bóng bật mạnh và lệch hướng khi chạm kicker.
- Bóng không kẹt trong collider hoặc xuyên qua lẫy ở tốc độ gameplay.
- Không có obstacle `gate` cũ còn xuất hiện.
- Không có console error; desktop và mobile không bị overlap mới.

## Tiêu chí hoàn thành

- Trụ xanh hình trụ được thay hoàn toàn bằng kicker tam giác.
- Kicker có silhouette và physics khác rõ với peg/bumper.
- Quỹ đạo bật mạnh, khó đoán theo điểm va chạm nhưng không random.
- Test, build và browser playtest pass.
