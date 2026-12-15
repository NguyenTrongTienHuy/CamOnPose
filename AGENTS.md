# AGENTS.md

## Dự án
CamOnPose là app chụp ảnh: chọn ảnh mẫu, chỉ người chụp đặt máy từng bước, rồi gợi ý chỉnh dáng.
Một người làm. Người dùng ghép và chạy code do agent viết.

## Đọc trước khi làm
1. `.specify/memory/constitution.md`
2. `specs/001-camera-placement-guide/spec.md`
3. `specs/001-camera-placement-guide/plan.md`
4. `specs/001-camera-placement-guide/tasks.md`

## Môi trường
- Máy phát triển: Windows, không có Mac.
- Thiết bị thử: iPhone (Safari).
- Giai đoạn hiện tại: bản web trong `prototype/` (HTML và JavaScript thuần, MediaPipe Pose).
- `app/` (Flutter) chỉ bắt đầu sau khi qua mốc M2.

## Cấu trúc
- `prototype/index.html`: màn hình camera
- `prototype/camera.js`: camera và nhận diện
- `prototype/sensors.js`: góc ngửa, nghiêng
- `prototype/rules.js`: luật chỉ dẫn, hàm thuần, không đụng DOM hay camera
- `prototype/authoring.html`: công cụ tạo pose
- `prototype/poses/`: JSON và ảnh mẫu

## Lệnh
- Chạy thử trên máy tính: `python -m http.server 8000`, mở `http://localhost:8000/prototype/`
- Test: `node --test prototype/tests/rules.test.js`
- Thử trên iPhone: đẩy lên GitHub, mở link GitHub Pages (camera cần HTTPS)

## Cách làm việc
- Làm theo thứ tự task trong `tasks.md`, xong task nào đánh dấu `[x]`.
- Luật trong `rules.js`: viết test trước, rồi viết code.
- Không thêm tính năng ngoài spec. Cần đổi thì hỏi người dùng và cập nhật spec trước.
- Không nói đã chạy được trên iPhone nếu chưa có người dùng xác nhận.

## Không được
- Tải ảnh của người dùng lên máy chủ.
- Yêu cầu nhập chiều cao.
- Chặn nút chụp.
- Commit ảnh người mẫu khi họ chưa đồng ý.
