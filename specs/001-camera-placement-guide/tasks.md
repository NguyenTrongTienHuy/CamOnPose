# Tasks: CamOnPose - Chỉ cách đặt máy theo ảnh mẫu

**Input**: `/specs/001-camera-placement-guide/` (spec.md, plan.md)
**Tests**: có, cho `rules.js` (Constitution IV).

> **Dừng ngày 2026-12-15** — thiếu nguồn lực. Cách mở lại và những gì chưa kiểm chứng: xem `HANDOVER.md`.

## Phase 1: Setup
- [x] T001 Tạo repo, thư mục `prototype/`, bật GitHub Pages

## Phase 2: Foundational (M1)
- [x] T002 Mở camera sau, xử lý từ chối quyền trong `prototype/camera.js`
- [x] T003 Nhận diện và vẽ khung xương trong `prototype/camera.js`
- [x] T004 [P] Đọc góc ngửa, nghiêng trong `prototype/sensors.js`
- [x] T005 Ghép màn hình trong `prototype/index.html`
- [x] T006 Đo khung/giây, độ ổn định góc, độ phân giải ảnh trên iPhone; ghi vào `plan.md`

**Checkpoint M1**: chạy mượt trên iPhone. — Đạt (15/12/2026): fps 60, cảm biến đúng chiều, không giật. Ghi nhận: máy nóng khi chạy lâu.

## Phase 3: Phân tích ảnh mẫu (US5, US2 — spec v1.1)
- [x] T007 [US5] ~~Chụp ảnh mẫu, xuất JSON trong `prototype/authoring.html`~~ — **Bỏ**: spec v1.1 đổi sang ảnh phân tích tự động; tool tạo pose bằng cảm biến không còn dùng (sẽ xóa `authoring.html` ở T008b).
- [x] T008 [US5] Nhận diện người trong ảnh mẫu: keypoints + khối đặt người + ước lượng pitch/roll (luôn hiển thị) trong `prototype/poseimage.js`
- [x] T008b [US2] Chọn file ảnh từ máy làm pose mẫu, phân tích và lưu (pose người dùng vào localStorage, pose tích hợp vẫn ở `prototype/poses/`; xóa `authoring.html`)
- [x] T008c Tạo 3 pose mẫu từ ảnh tải về mạng trong `prototype/poses/` (stand-01, sit-01, walk-01 — nguồn ghi ở `poses/CREDITS.md`)

## Phase 4: US1 - Đặt máy theo mẫu (P1, MVP)
- [x] T009 [US1] Viết test cho ngưỡng, thứ tự lệnh, giữ 0,5 giây trong `prototype/tests/rules.test.js`
- [x] T010 [US1] Viết luật trong `prototype/rules.js` cho tới khi test đạt
- [x] T011 [US1] Hiện một lệnh và trạng thái sẵn sàng trong `prototype/index.html`
- [x] T012 [US1] Hiện khối đặt người mờ, nút chụp luôn bấm được trong `prototype/index.html`
- [x] T013 [US1] Xử lý thiếu người, nhiều người, thiếu sáng trong `prototype/rules.js` (thiếu bộ phận → nhắc lùi ra; nhiều người → theo người lớn nhất; quá tối → báo không nhận diện được — kiểm tra trên iPhone ở T014)
- [ ] T014 [US1] Cho 5 người thử, ghi kết quả

**Checkpoint M2**: ít nhất 4/5 người chụp giống mẫu trong 60 giây.

## Phase 4b: Giao diện theo spec v1.2 (mượn từ app tham chiếu)
- [x] T022 [FR-004] Lưới 3×3 toàn màn hình + khối viền sáng bo góc trong `prototype/index.html`
- [x] T023 [FR-012, FR-013] Hàng nút zoom 1x/2x/3x, áp zoom kỹ số, tô sáng nút gợi ý khi khoảng cách chưa đạt
- [x] T024 [FR-014] Ẩn số góc khi chụp, chỉ giữ fps trong `prototype/index.html` (đo lại ở T014)
- [x] T025 [US2] Dải thumbnail chọn pose thay cho `<select>` trong `prototype/index.html`

## Phase 5: M3, M4 (chia nhỏ sau khi qua M2)
- [ ] T015 Thiết lập Flutter và build đám mây trong `app/`
- [ ] T016 [US1] Chuyển luật và test sang Dart
- [ ] T017 [US2] Thư viện và chi tiết pose
- [ ] T018 [US3] Gợi ý chỉnh dáng
- [ ] T019 [US4] Xem lại và lưu
- [ ] T020 [US5] Hoàn thiện đủ 30 pose
- [ ] T021 Quyền riêng tư, chạy không mạng, TestFlight, App Store
