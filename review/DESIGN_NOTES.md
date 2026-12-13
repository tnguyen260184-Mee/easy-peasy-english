# UI/UX ôn tập cho học sinh tiểu học — bản cập nhật 16/11/2026

## Hướng thiết kế đã triển khai

- Một khu ôn tập chung, giữ 16 bài gốc và thêm 2 bài nhìn hình, kéo chữ (quốc gia và I can…). Tổng: 18 bài, 9 dạng, 36 ý.
- Thẻ đáp án A/B/C/D có bốn màu xanh dương, vàng đào, tím và xanh bạc hà. Viền đậm, bóng chân và chuyển động nhấn tạo cảm giác hộp nổi; đáp án đã chọn có thêm dấu kiểm, không chỉ đổi màu.
- Bản đồ tiến độ dùng nền xanh cho bài đã đúng, vàng cam cho bài đã trả lời nhưng cần luyện, tím cho bài làm dở, trắng cho bài chưa làm. Có cả biểu tượng và nhãn đọc; bài hiện tại có vòng vàng riêng. Thanh tiến độ tính số bài đã kiểm tra, không tính vị trí đang xem.
- Luôn hiện số bài chưa bắt đầu và số bài làm dở. Cột Kho báu kiến thức bên phải có điểm bài đang làm, tổng điểm và 18 ô điểm tương ứng từng bài.
- Mỗi ý đúng lần đầu được 10 điểm, tổng tối đa 360. Khi sửa đúng, số sao kiến thức tăng (tối đa 36); điểm lần đầu không bị ghi đè. Cách tách hai tín hiệu này giữ kết quả ban đầu rõ ràng và ghi nhận việc học sinh tiến bộ sau khi luyện.
- Huy hiệu chăm chỉ tại 6, 12, 18 bài đã kiểm tra. Huy hiệu ghi nhận nỗ lực hoàn thành; sao ghi nhận phần kiến thức đã trả lời đúng.
- Buddy đung đưa nhẹ, đổi tư thế và lời động viên theo hoạt động/kết quả. Hiệu ứng sao ngắn khi chấm đúng thêm kiến thức; tuân theo thiết lập giảm chuyển động của thiết bị.
- Không thêm đếm ngược, trừ mạng hoặc bảng xếp hạng. Nhịp làm bài do học sinh điều khiển; nút tiếp không tự chạy khi vừa chấm xong.

## Bài hình và điều khiển

Hai bài tự biên soạn chỉ dùng các từ/cụm từ và ảnh đã có:

| Mã | Nội dung | Tệp ảnh tái sử dụng |
| --- | --- | --- |
| 9.1 | Japan, Viet Nam, Australia → hình quốc gia tương ứng | `u1-w4.webp`, `u1-w8.webp`, `u1-w2.webp` |
| 9.2 | cook, ride a bike, play the piano → hoàn thành I can… | `u5-w2.webp`, `u5-w6.webp`, `u5-w5.webp` |

Hỗ trợ kéo bằng chuột/bút/cảm ứng qua Pointer Events; đồng thời có cách chọn thẻ rồi chạm hình và điều khiển bằng bàn phím. Mỗi thẻ chỉ đặt tại một hình, di chuyển thẻ sẽ bỏ nó khỏi hình cũ; phần đã chấm đúng được giữ lại khi thử lại. Có mô tả ảnh cho trình đọc màn hình. Việc cung cấp cách làm tương đương không cần kéo phù hợp hướng dẫn [W3C về thao tác kéo](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

## Âm thanh và dữ liệu

- Dùng lại `board-game/Game Time Fun.mp3`, phát nhỏ sau thao tác chơi. Nhạc và âm báo có nút bật/tắt riêng, âm lượng nhạc từ 0–30%; tạm hạ nhạc khi phát âm báo, dừng khi rời trang/ẩn tab.
- Có thể chơi yên lặng. Tách điều khiển nhạc, cho người học chủ động bật/tắt theo [hướng dẫn kiểm soát âm thanh của W3C](https://www.w3.org/WAI/WCAG22/Understanding/audio-control.html).
- Không xóa lượt học cũ khi thêm bài: tự nối 2 bài mới vào danh sách 16 bài trước đó, giữ đáp án, điểm lần đầu, vị trí và các bài cần luyện.
- Lưu vẫn trên trình duyệt, không thêm tài khoản, máy chủ chấm bài hoặc dịch vụ trả phí.

## Kiểm tra

`node tools/test-review.cjs` kiểm tra đáp án của 36 ý; 18 ID/9 dạng; điểm và thử lại; chuyển tiếp lượt học cũ; di chuyển/khóa thẻ hình; tiến độ; tài nguyên và liên kết học lại. Đã thử giao diện kéo thật bằng chuột, ghép bằng click/bàn phím, bài hình ở viewport 390 px, phát nhạc và chỉnh âm lượng. Viewport chỉ là mô phỏng bố cục; chưa thay thế thử cảm ứng trên điện thoại thật.


## Bố cục laptop và làm lại

Desktop dùng gần hết chiều ngang, ba cột đồng thời: bản đồ bên trái, câu hỏi ở giữa, điểm ở ngoài cùng bên phải. Ở viewport 1366 × 650 px, cả bốn câu ghép và ô trả lời đều vừa trong khung khi làm bài. Kiểm tra và chuyển bài luôn nhìn thấy. Bài đọc được chia đoạn văn bên trái, câu hỏi/đáp án bên phải để cùng quan sát; giải thích sau chấm cuộn trong khung giữa, không đẩy nút xuống cuối trang. Hai cột phụ cuộn riêng nếu chiều cao thấp. Các cỡ chữ phụ được thu gọn để dành diện tích cho học liệu, trong khi câu hỏi và đáp án giữ chữ lớn.

Mỗi câu ghép có ô trống ngay bên dưới. Ngân hàng đáp án ở phía trên, bốn màu 3D; đáp án đã đặt được thu gọn thành chữ cái và số câu để tránh lặp nội dung. Cách chọn thẻ rồi chạm ô cũng dùng được với bàn phím.

Tải lại trang mở màn hình chọn lượt, có nút bắt đầu mới và tiếp tục rõ ràng. Nút Làm lại câu này và Làm lượt mới không bị chặn bởi hộp thoại trình duyệt. Trước khi làm lại, lưu bản sao gần nhất để có thể Khôi phục lượt trước từ màn hình đầu. Thử lại phần sai vẫn giữ điểm lần đầu; chủ động làm lại câu hoặc cả lượt bắt đầu chấm mới tương ứng.
