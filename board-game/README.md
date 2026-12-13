# Board game cùng Buddy

Mở `index.html` trong Chrome để chơi bản thử riêng. Thư mục vẫn dùng hình Buddy ở `../images/buddy/`; khi sao chép cần giữ cấu trúc này. Đã tích hợp vào web chính bằng nút Board game theo Unit; nút quay lại giữ đúng Unit và thẻ từ trước khi chơi.

## Phiên bản giao diện vui nhộn

- Đường zig zag có nét nối, các ô bo tròn lệch nhẹ; Buddy di chuyển từng bước theo kết quả xúc xắc và ô đặc biệt.
- Buddy lắc lư khi chờ, nhún khi bước và ăn mừng ở kết quả. Đây là chuyển động CSS trên ảnh hiện có, chưa có hoạt ảnh chớp mắt riêng. Tôn trọng tùy chọn giảm chuyển động của thiết bị.
- Nhạc nền `Game Time Fun.mp3` do người dùng cung cấp, lặp với âm lượng 12%, giảm còn 2,5% khi đọc từ. Bắt đầu sau thao tác chơi để phù hợp quy định phát âm thanh của trình duyệt.
- Âm báo đúng/sai là chuỗi nốt ngắn bằng Web Audio. Nút Âm thanh ở đầu trang tắt/bật nhạc, âm báo và đọc từ, ghi nhớ trên thiết bị. Cần bật lại âm để làm câu nghe.
- Tạm dừng nhạc khi về màn chọn Unit hoặc rời tab; màn kết quả vẫn có nhạc.
- Thu gọn tiêu đề, bàn chơi, thẻ câu hỏi; kết quả đặt nút chơi lại trước danh sách ôn. Danh sách hai cột trên máy tính, một cột trên điện thoại. Trang vẫn cuộn tự nhiên nếu màn hình nhỏ hoặc nội dung dài.

## Kiểm tra

Chạy từ thư mục app: `node board-game/test-game.cjs`.

Đã vượt qua: 300 ván hoàn chỉnh ở 10 Unit, kiểm tra đủ 88 tệp ảnh, lưu/khôi phục trạng thái, ngăn nhấp đáp án lặp, ánh xạ hint, tạo đường đi, bật/tắt nhạc, tắt âm báo, giảm nhạc khi đọc và tạm dừng khi tab ẩn. Bộ kiểm tra controller dùng DOM/audio giả lập; không thay thế kiểm tra âm thanh trên thiết bị thật.

Đã mở bản mới trên Chrome Windows, quan sát đường đi, Buddy đến ô mới, câu hỏi và nút xúc xắc trong cửa sổ 1536 × 816. Trình duyệt báo đang phát nhạc. Chưa kiểm tra trực tiếp trên điện thoại hoặc xác nhận âm lượng nghe thực tế. Phần giới thiệu chọn Unit được thu gọn thêm sau lượt kiểm tra này.

## Dữ liệu

`data.js` và `images/` được trích từ bộ từ/ảnh hiện có của web, không bổ sung từ mới. Khi học liệu gốc thay đổi, chạy `python tools/build_board_game_data.py` từ thư mục app để cập nhật. `engine.js` quản lý luật; `game.js` quản lý giao diện, chuyển động và âm thanh. `playful.css` bổ sung giao diện đường đi và bố cục gọn trên `game.css`.
