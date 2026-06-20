# Thiết kế điều khiển toàn bộ game bằng Meta Quest 3

Ngày: 2026-06-20

## Mục tiêu

Sau khi người chơi dùng tay cầm bấm `Enter VR` trong Meta Quest Browser, toàn
bộ phần còn lại của game phải thao tác được bằng hai tay cầm Meta Quest 3.
Người chơi không cần thoát phiên immersive VR hoặc bấm vào HUD HTML.

Phạm vi gồm:

- Chọn `Easy` hoặc `Hard`.
- Xem level, chế độ, điểm, số bia đã trúng, thời gian và thông báo trạng thái.
- Chuyển level, reset tiến trình và chơi lại sau khi thắng.
- Nhặt, đặt, phối màu và ném bóng.
- Nhận phản hồi khi trỏ, bấm, thao tác hợp lệ hoặc thao tác lỗi.

Nút `Enter VR` là thao tác web duy nhất được phép yêu cầu trước phiên chơi.
Giao diện desktop hiện tại vẫn được giữ để phát triển và kiểm thử, nhưng không
phải là một phần bắt buộc của luồng chơi Quest 3.

## Phương án được chọn

Game dùng bảng điều khiển 3D đặt trong scene thay vì phụ thuộc vào DOM Overlay.
Hai controller đều phát ray, cùng có thể hover và kích hoạt nút bằng trigger.

Lý do:

- Hoạt động trực tiếp trong immersive WebXR.
- Không phụ thuộc mức hỗ trợ DOM Overlay của trình duyệt.
- Dùng chung hệ raycast hiện có của controller.
- Giao diện luôn nằm trong không gian VR và có thể kiểm soát kích thước chữ,
  khoảng cách nút và hiệu năng.

## Kiến trúc

Thêm một module `VRPanel` chịu trách nhiệm riêng cho giao diện 3D:

- Tạo panel, nền, nhãn và các nút.
- Cập nhật nội dung từ trạng thái game.
- Quản lý màn hình menu, HUD, kết quả và trạng thái hết giờ.
- Cung cấp danh sách object có thể raycast.
- Phát ra action cấp cao thay vì tự thay đổi luật game.

`InputManager` tiếp tục là nơi ánh xạ input vật lý:

- Ray của controller ưu tiên kiểm tra nút trên `VRPanel`.
- `selectstart` kích hoạt nút đang trỏ.
- Nếu không trỏ vào UI, trigger tiếp tục nhặt bóng như hiện tại.
- Cả controller trái và phải dùng cùng một luồng xử lý.
- Nút A/X mở hoặc thu gọn panel.
- Nút B/Y đóng màn hình phụ hoặc hủy thao tác hiện tại khi phù hợp.

`VRColorBowling` vẫn sở hữu trạng thái và hành động game:

- `startMode(mode)`
- `startLevel(levelId)`
- `goToNextLevel()`
- `resetProgress()`
- `playAgain()`

HUD HTML và `VRPanel` chỉ gọi các hành động này. Không sao chép luật chuyển
level vào hai lớp giao diện.

## Các trạng thái giao diện VR

### Menu bắt đầu

Tự hiện khi bắt đầu phiên XR, đặt trước mặt người chơi ở khoảng cách dễ đọc.

Nút:

- `Chơi Easy`
- `Chơi Hard`

Game không tự bắt đầu level trước khi người chơi chọn chế độ trong VR.

### HUD đang chơi

Hiển thị gọn:

- Tên level.
- Chế độ.
- Điểm và tiến độ bia.
- Thời gian còn lại hoặc `Không giới hạn`.
- Một dòng hướng dẫn/trạng thái gần nhất.

Các nút quản lý được đặt trong panel có thể mở/thu gọn:

- `Level tiếp`
- `Reset`
- `Đổi chế độ`

`Level tiếp` chỉ khả dụng khi level tiếp theo đã được mở khóa. Trạng thái bị
khóa phải được thể hiện bằng màu và không kích hoạt action.

### Qua màn

Hiện thông báo hoàn thành và thời gian chuyển level. Người chơi vẫn có thể dùng
`Level tiếp` nếu muốn chuyển ngay; timer tự động không được kích hoạt action hai
lần.

### Hết giờ

Panel tự mở và hiển thị:

- Kết quả hiện tại.
- `Chơi lại level`.
- `Đổi chế độ`.
- `Reset`.

### Chiến thắng

Panel kết quả tự mở và hiển thị:

- Điểm kết thúc.
- `Chơi lại từ đầu`.
- `Đổi chế độ`.

Không phụ thuộc vào victory overlay HTML.

## Tương tác hai tay cầm

Mỗi controller có:

- Ray nhìn thấy được.
- Trạng thái hover riêng.
- Haptic nhẹ khi bắt đầu hover nút mới.
- Haptic rõ hơn khi kích hoạt nút.

Quy tắc ưu tiên trigger:

1. Nếu ray trúng nút VR đang bật, kích hoạt nút.
2. Nếu không trúng UI, tìm bóng có trạng thái `ready`.
3. Nếu đang giữ bóng, `selectend` đặt vào mix slot gần nhất hoặc ném.

Khi một controller đang giữ bóng, controller còn lại vẫn được phép thao tác
panel. Một action reset/chuyển level phải giải phóng an toàn mọi bóng đang giữ
trước khi xóa object của level.

Gamepad button được đọc theo `XRInputSource.gamepad` và phát hiện cạnh nhấn,
không gọi action liên tục mỗi frame:

- A hoặc X: mở/thu gọn panel.
- B hoặc Y: đóng màn hình phụ hoặc hủy chọn/giữ bóng an toàn.

Trigger vẫn dựa trên sự kiện WebXR `selectstart` và `selectend`.

## Trình bày và khả năng đọc

- Panel là một group 3D hướng về người chơi khi được mở.
- Panel không khóa cứng vào camera trong lúc chơi; nó xuất hiện tại vị trí
  tương đối trước đầu người chơi rồi giữ ổn định trong world space để tránh gây
  khó chịu.
- Canvas texture chỉ được vẽ lại khi nội dung thay đổi, không vẽ mỗi frame.
- Chữ và nút có kích thước đủ đọc ở khoảng cách khoảng 1,2-1,8 m.
- Collider nút lớn hơn nhẹ so với phần nhìn thấy để thao tác ray dễ hơn.
- Màu hover, disabled và active phải khác biệt rõ.
- Panel chính không che lane; mặc định đặt lệch trái hoặc cao hơn đường nhìn.

## Vòng đời WebXR

Khi `sessionstart`:

- Mở menu chọn chế độ.
- Đồng bộ toàn bộ nhãn từ trạng thái game.
- Khởi động audio từ thao tác trigger đầu tiên nếu AudioContext đang suspended.

Khi `sessionend`:

- Ẩn panel VR và xóa trạng thái hover.
- Trả quyền điều khiển cho HUD desktop.
- Không làm mất tiến trình hiện tại.

Khi visibility của XR session thay đổi:

- Không tích lũy vận tốc ném từ các frame bị gián đoạn.
- Xóa history controller khi session không còn visible.

## Hiệu năng Quest 3

- Dùng lại geometry và material giữa các nút khi có thể.
- Giới hạn số canvas texture và chỉ cập nhật theo dirty flag.
- Không tạo object hoặc `Vector3` mới hàng loạt trong vòng lặp controller.
- Pixel ratio desktop không quyết định độ phân giải XR; cấu hình framebuffer
  phải giữ ở mức mặc định ổn định trước khi cân nhắc tăng chất lượng.
- Không thêm post-processing.
- Panel và ray không tạo shadow.
- Mục tiêu kiểm thử là duy trì tương tác ổn định, không xuất hiện giật rõ rệt
  khi panel mở hoặc khi level nhiều obstacle đang chạy.

## Xử lý lỗi và fallback

- Nếu WebXR không khả dụng, game vẫn chạy bằng desktop như hiện tại.
- Nếu haptic không tồn tại hoặc `pulse()` thất bại, gameplay tiếp tục bình
  thường.
- Nếu gamepad không cung cấp A/B/X/Y, trigger vẫn đủ để vận hành toàn bộ game
  qua các nút trong panel.
- Nếu canvas texture không tạo được context, panel dùng nhãn tối giản thay vì
  làm game dừng.
- Action không hợp lệ, như `Level tiếp` khi chưa mở khóa, không thay đổi trạng
  thái và hiển thị lý do trên panel.

## Thay đổi hành vi hiện tại

- Constructor không tự coi level đã bắt đầu đối với người chơi VR. Khi vào XR,
  menu chọn mode là điểm bắt đầu chính thức.
- Các handler DOM và VR gọi chung action của game.
- Victory, hết giờ và qua màn đều có trạng thái VR tương ứng.
- HUD HTML không còn là nguồn thông tin duy nhất.
- Ray controller không chỉ nhặt bóng mà còn bấm được toàn bộ nút VR.

## Kiểm thử

### Unit test

- Ánh xạ action của từng nút panel.
- Trạng thái visible/enabled của nút theo menu, đang chơi, hết giờ và chiến
  thắng.
- Ưu tiên ray UI trước ray bóng.
- Hai controller giữ trạng thái hover độc lập.
- Edge detection cho A/B/X/Y không lặp action khi giữ nút.
- Reset/chuyển level giải phóng bóng đang được controller giữ.
- Panel chỉ đánh dấu texture dirty khi dữ liệu hiển thị thay đổi.

### Browser test

- Build production thành công.
- Desktop Easy và Hard vẫn chọn được bằng DOM.
- Mô phỏng `sessionstart` mở menu VR.
- Ray từ cả controller trái và phải đều kích hoạt được mọi nút.
- Luồng menu -> Easy/Hard -> level -> hết giờ/chiến thắng -> chơi lại không cần
  gọi handler DOM.

### Kiểm thử trực tiếp trên Meta Quest 3

- Deploy qua HTTPS và mở bằng Meta Quest Browser.
- Chỉ bấm `Enter VR` trên trang.
- Dùng lần lượt tay trái và tay phải để chọn Easy, Hard, Next, Reset, đổi mode
  và Play Again.
- Hoàn thành thao tác nhặt, mix và ném bằng cả hai tay.
- Kiểm tra HUD, timer và thông báo đọc được trong headset.
- Kiểm tra panel không che lane và không gây giật rõ rệt ở Hard Level 5.
- Tháo/đeo lại headset hoặc mở system menu rồi quay lại; controller không phát
  sinh cú ném sai do history cũ.

## Tiêu chí hoàn thành

- Sau `Enter VR`, không có chức năng game nào bắt buộc bấm trên DOM.
- Mọi action quản lý game kích hoạt được bằng trigger của cả hai controller.
- Gameplay nhặt, mix và ném tiếp tục hoạt động bằng cả hai controller.
- HUD và tất cả trạng thái kết quả tồn tại trong không gian VR.
- Desktop không bị regression.
- Unit test và production build thành công.
- Có checklist kiểm thử thực tế trên Meta Quest 3; chỉ xác nhận tương thích
  thiết bị sau khi pass checklist trên headset thật.
