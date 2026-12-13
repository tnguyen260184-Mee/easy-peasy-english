# Âm báo đáp án

Tác giả: Kenney (https://kenney.nl). Bộ: [Interface Sounds](https://kenney.nl/assets/interface-sounds).

Bản tải: https://opengameart.org/sites/default/files/kenney_interfaceSounds.zip

Giấy phép: Creative Commons CC0, kèm `Kenney-License.txt`.

- `correct.wav`: chuyển từ `Audio/confirmation_002.ogg`, khoảng 0,54 giây.
- `wrong.wav`: chuyển từ `Audio/error_003.ogg`, khoảng 0,53 giây.

Đã chuyển sang WAV mono 44,1 kHz, cân gain và giữ peak dưới 0,94 để tránh clipping ở các tệp xuất. Các mức RMS/peak được lưu trong `levels.json`.

Hai tệp được cân để RMS đầu ra gần nhau: correct volume 0,42; wrong volume 0,80. RMS đầu ra khoảng 0,079, so với RMS trung bình toàn bài nhạc × volume 0,12 là 0,0224: hơn 3,5 lần biên độ (~11 dB), gần mức tăng gấp đôi cảm nhận độ lớn trong điều kiện thông thường. Trong lúc phát âm báo, nhạc giảm thêm từ 0,12 xuống 0,04; sau đó phục hồi. Cảm nhận thực tế còn tùy loa và đoạn nhạc, không bảo đảm chính xác gấp đôi trên mọi thiết bị.

Nếu trình duyệt không phát được tệp, game dùng âm báo tổng hợp dự phòng. Nút tắt âm chặn cả hai.
