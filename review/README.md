# Ôn tập cùng Buddy

## Tải đề mới vào phần ôn tập

Chọn **Tải đề của tôi** trong tab Ôn tập, tải Word `.docx`, PDF có lớp chữ, Markdown `.md` hoặc văn bản `.txt`. Có thể dán nội dung hoặc thử đề mẫu. Xem và chỉnh từng câu, chọn dạng bài, bổ sung đáp án còn thiếu, bỏ chọn câu không dùng; sau đó chọn **Lưu đề và ôn tập**. Câu thiếu đáp án hoặc cấu trúc chưa hợp lệ sẽ chặn nút lưu cho đến khi được sửa hoặc bỏ chọn.

Nhận diện theo cấu trúc: trắc nghiệm, điền từ, sắp xếp từ, nối câu, sửa lỗi, đọc hiểu/đúng sai, từ khác loại, ngữ âm và trả lời ngắn. Không gọi dịch vụ AI, không suy đoán đáp án từ kiến thức ngôn ngữ. Đáp án được lấy từ đề hoặc do người dùng kiểm tra/bổ sung. Bài có hình không tự chuyển sang kéo thả hình; cần bổ sung câu hỏi bằng chữ. Phần gạch chân, câu nhiều cột, công thức và bảng phức tạp cần đối chiếu với bản gốc.

Giới hạn: 20 MB/tệp, 100 trang PDF, 400.000 ký tự, 200 câu/bộ, 20 bộ/trình duyệt. PDF scan/ảnh cần OCR trước; Word `.doc` cần lưu thành `.docx`. Tệp lỗi, có mật khẩu hoặc không có chữ được báo lỗi. PDF có trang không đọc được sẽ cảnh báo thiếu nội dung.

Các bộ đề, bản nháp và tiến độ lưu **trên trình duyệt/thiết bị hiện tại**, không tự đồng bộ cho cả lớp. Dùng **Tải bản đề để chia sẻ** để xuất `.epr.json`; mở web trên thiết bị khác và tải tệp này vào **Tải đề của tôi**. Bản đề có chứa đáp án, dùng cho tự luyện. Đổi bộ có sẵn/đề riêng không trộn điểm. Sửa nội dung tạo bộ mới với tiến độ riêng; các bộ cũ vẫn còn để chọn lại.

`import-parser.js` nhận diện và kiểm tra dữ liệu; `import-reader.js` đọc file; `import.js` quản lý thư viện, bản nháp và màn hình duyệt; `import.css` bổ sung bố cục. Thư viện Word/PDF được đóng gói trong `vendor/` và chỉ tải khi cần đọc định dạng tương ứng. `de-on-tap-mau.md` là đề tự biên soạn để thử chức năng.

Kiểm tra: `node tools/test-review.cjs`, `node tools/test-import.cjs`; kiểm thử tích hợp DOM và đọc tệp thực bằng `node tools/test-import-ui.cjs` sau khi cài phụ thuộc tại `tools/qa-runtime` và tạo fixture bằng `tools/make-import-fixtures.py`. Thư mục kiểm thử không đưa lên website.

## Bộ câu hỏi có sẵn

Một tab ôn tập chung: 16 cụm bài gốc và 2 bài kéo chữ vào hình mới, tổng 18 bài, 9 dạng, 36 ý. Không chọn hoặc lọc theo Unit. Nguồn gốc: `Các dạng câu hỏi khác/bo_cau_hoi_on_tap_tieng_anh_4.md`; hai bài hình tự biên soạn từ kho từ/ảnh sẵn có. Xem `DESIGN_NOTES.md` để biết các quyết định UI/UX.

`questions.js` chứa học liệu và hướng dẫn quay lại bài học cho từng ý; `engine.js` quản lý chấm điểm, khôi phục và thống kê; `review.js` điều khiển giao diện. `lesson-map.js` được trích từ tên từ trong `index.html`, không chứa ảnh hoặc đáp án mới. Bài học dùng tham số `unit`, `word`, `from=review`; nút quay lại khôi phục lượt ôn đã lưu.

Mỗi ý đúng lần đầu được 10 điểm, tổng tối đa 360. Điểm lần đầu được giữ nguyên khi sửa bài; sao kiến thức ghi nhận các ý đã sửa đúng. Lưu trên trình duyệt bằng khóa `easy-peasy-review-v1`, tách biệt với Board game; tự nối 2 bài mới vào lượt học cũ mà không xóa kết quả. Có xử lý khi lưu bị chặn. Bộ ôn tập dùng ảnh Buddy, 6 ảnh từ vựng, nhạc nền và âm báo sẵn có; không có dịch vụ AI hoặc tài khoản mới.

Hiệu chỉnh so với tài liệu nguồn:

- 8.1: gạch chân chữ a thứ hai trong Japan, phù hợp âm /æ/.
- 8.2: giữ read nhưng thêm ngữ cảnh hiện tại “I read books every day.” để xác định /riːd/.
- 7.1: nhãn “Giờ đi học” khớp với goes to school; giữ nguyên thời gian và đáp án.
- Hướng dẫn đi theo từng ý sai, không sử dụng bảng tổng hợp cuối nguồn để suy ra Unit. Chỉ liên kết Unit/thẻ từ thực sự tồn tại; không tạo liên kết Lesson giả định.

Kiểm tra tự động từ thư mục app: `node tools/test-review.cjs`. Đã thử cả 16 mục qua giao diện trình duyệt, bao gồm làm sai, thử lại, quay về Unit, khôi phục khi tải lại, luyện phần sai và giữ điểm lần đầu. Đã kiểm tra bố cục ở chiều rộng 390 và 1280; đây là kiểm tra mô phỏng viewport, chưa thay thế thử trên điện thoại thật. Không thay đổi chức năng thu âm.


Cập nhật bố cục và lượt làm ngày 16/11/2026:

- Desktop từ 1100 px dùng ba cột Hành trình – Nội dung câu hỏi – Kho báu kiến thức. Thanh Kiểm tra/Bài trước/Bài tiếp nằm cố định trong khung bài; bài đọc và giải thích dài cuộn riêng bên trong. Đã kiểm tra mô phỏng 1366 × 650 px để tính cả phần chiều cao bị thanh trình duyệt chiếm.
- Hai bài ghép câu có ô thả ngay dưới từng câu hỏi; hỗ trợ kéo, chọn thẻ rồi chạm ô, và bàn phím. Thẻ đã ghép chỉ hiện ký hiệu và số câu; nội dung đầy đủ nằm ở ô trả lời.
- Refresh đưa về màn hình chọn Bắt đầu lượt mới hoặc Tiếp tục lượt đang lưu. Không tự xóa dữ liệu. Làm lượt mới xóa đáp án/điểm của lượt hiện tại sau khi giữ bản sao; Làm lại câu này chỉ xóa đáp án/điểm của câu đang xem. Khôi phục lượt trước trên màn hình đầu lấy lại bản sao gần nhất (khóa easy-peasy-review-previous-round). Nhạc, âm báo và âm lượng được giữ khi tạo lượt mới. Không dùng hộp thoại confirm của trình duyệt.
