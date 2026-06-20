# Testing Checklist - VR Color Circle

## A. Functional Tests
- [ ] Start game in Easy mode.
- [ ] Start game in Hard mode.
- [ ] Place correct color into correct slot -> accepted.
- [ ] Place wrong color -> rejected and play wrong SFX.
- [ ] Complete all colors in Level 1 -> unlock Level 2.
- [ ] Complete all colors in Level 2 -> unlock Level 3.
- [ ] Complete all colors in Level 3 -> victory state.
- [ ] Hard mode timer reaches 0 -> fail state.
- [ ] Easy Level 1-3 keeps a clear lane and fixed targets.
- [ ] Hard Level 1 shows sparse pegs and fixed targets.
- [ ] Hard Level 2 shows peg, bumper, triangle kickers, and a slow target roulette.
- [ ] Hard Level 3 has more obstacles than Level 2 and a faster target roulette.
- [ ] Peg collisions deflect the ball without trapping it.
- [ ] Bumper collisions produce a visibly stronger bounce without a score/time penalty.
- [ ] Triangle kicker collisions produce a stronger, offset-dependent bounce without randomness or penalty.
- [ ] Correct-color hits use the moving target's world position and still score once.
- [ ] Completed roulette targets disappear and the level completes after all required colors.

## B. Audio Tests
- [ ] Background music loops.
- [ ] Pick SFX plays on grab.
- [ ] Correct/Wrong SFX plays correctly.
- [ ] Win/Lose SFX plays at end state.

## C. VR Interaction Tests
- [ ] Mở bản HTTPS bằng Meta Quest Browser và chỉ bấm `Enter VR` trên trang web.
- [ ] Menu 3D tự xuất hiện và chọn được Easy bằng trigger tay trái.
- [ ] Quay lại menu và chọn được Hard bằng trigger tay phải.
- [ ] Cả hai controller đều hover và bấm được mọi nút đang khả dụng.
- [ ] A và X đều mở/thu gọn panel đúng một lần cho mỗi lần nhấn.
- [ ] B và Y đóng panel hoặc hủy bóng đang cầm mà không ném ngoài ý muốn.
- [ ] HUD VR hiển thị đúng level, mode, score, hit count, timer và status.
- [ ] Next Level bị vô hiệu hóa khi level tiếp chưa mở khóa và hoạt động sau khi mở khóa.
- [ ] Reset trả mọi bóng đang cầm, xóa tiến trình và bắt đầu lại Level 1.
- [ ] Change Mode mở lại menu Easy/Hard mà không cần thoát VR.
- [ ] Timeout tự mở panel có Retry, Change Mode và Reset.
- [ ] Victory tự mở panel có Play Again và Change Mode.
- [ ] Grab object is stable and smooth.
- [ ] Snap position is accurate on slot.
- [ ] No accidental trigger spam when object enters collider.
- [ ] Nhặt, mix và ném bóng hoàn chỉnh bằng tay trái.
- [ ] Nhặt, mix và ném bóng hoàn chỉnh bằng tay phải.
- [ ] Một tay giữ bóng trong khi tay còn lại vẫn bấm được panel.
- [ ] Mở Meta system menu rồi quay lại không dùng history cũ để tạo vận tốc ném.
- [ ] Tháo và đeo lại headset không gây ném bóng hoặc lặp action.

## D. Performance Tests
- [ ] Stable frame time in headset.
- [ ] No major stutter during grab/drop.
- [ ] Scene stays within performance budget.
- [ ] Mở panel ở Hard Level 5 không gây giật rõ rệt.
- [ ] Canvas panel không được vẽ lại liên tục khi nội dung không thay đổi.

## E. Regression
- [ ] Re-test all levels after script changes.
- [ ] Re-test all audio events after scene changes.
- [ ] Switching Hard -> Easy rebuilds the level with no leftover obstacle or roulette group.
- [ ] Re-entering a Hard level does not duplicate obstacles or target groups.
