# Bàn giao: CamOnPose — Dừng ngày 2026-12-15

**Lý do**: thiếu nguồn lực. Repo giữ nguyên, **GitHub Pages đã tắt** (trang demo không còn chạy).
**Tài liệu gốc**: `specs/001-camera-placement-guide/` (spec v1.2, plan.md, tasks.md).

## 1. Tình trạng

| Mốc | Trạng thái |
|---|---|
| M1 — camera + nhận diện + cảm biến | **Đạt** (15/12/2026): fps 60, cảm biến đúng chiều, không giật. Ghi nhận: máy nóng khi chạy lâu. |
| M2 — 5 người chụp giống mẫu trong 60 giây | **Chưa đạt** — T014 chưa làm, chưa có ai thử. |
| M3/M4 — Flutter, TestFlight | Chưa bắt đầu (`app/` còn trống). |

Code và test còn xanh: `node --test prototype/tests/rules.test.js` → **13/13 pass**.

## 2. Đã làm được (chạy được trên trang prototype)

- Mở camera sau, xử lý từ chối quyền; nhận diện người bằng MediaPipe Pose (chạy offline).
- Chọn ảnh mẫu: 3 pose tích hợp (`prototype/poses/`) + tự chọn file ảnh từ máy (lưu localStorage).
- Màn hình chụp: khối đặt người viền sáng bo góc, lưới 3×3, hàng nút zoom 1x/2x/3x,
  gợi ý nút zoom khi khoảng cách chưa đạt, một lệnh mỗi bước (gate 0,5s), nút chụp luôn bấm được.
- Edge cases: thiếu bộ phận → nhắc lùi ra; nhiều người → theo người lớn nhất; quá tối → báo không nhận diện được.

## 3. CHƯA kiểm chứng (đọc kỹ trước khi làm tiếp)

- **Chưa thử trên iPhone** kể từ khi có T013 và T022–T025 (lưới, khối bo góc, zoom, thumbnail).
  Cần xác nhận: khối có khớp người không, zoom gợi ý có đúng không, một lệnh có đổi đúng từng bước không.
- T014 (5 người thử) chưa làm → **không coi M2 đã đạt**.
- Số góc máy ước lượng từ ảnh: ở M1 chỉ mới thấy là **tương đối**; app tham chiếu cũng không hiện số.

## 4. Thứ tự làm lại

1. Bật lại Pages (xem mục 6) → thử trên iPhone → sửa lỗi thấy được.
2. **T014**: 5 người thử, ghi kết quả vào `tasks.md` → **Checkpoint M2** (4/5 người chụp giống mẫu trong 60s).
3. Mới làm Phase 5 theo `tasks.md`: T015 (Flutter) → T016–T021.

## 5. Kỹ thuật đáng nhớ

- **MediaPipe `@mediapipe/tasks-vision@0.10.14` không có UMD** → nạp bằng ESM module.
  Toàn bộ thư viện + model đã nằm trong `prototype/vendor/` và đã commit — chạy không cần mạng.
  Đổi version thì phải kiểm lại đường dẫn wasm + `pose_landmarker_lite.task`.
- **`camera.js buildMap().toPhoto()`**: trả keypoints theo **tọa độ ảnh chụp** (đã trừ vùng cắt do cover + zoom),
  để `rules.js` so trực tiếp với ảnh mẫu. **Đổi cách ghép ảnh thì phải giữ hàm này, không thì luật so sai khi zoom.**
- `rules.js` là **hàm thuần**, không đụng DOM/camera — mọi thay đổi ở đây phải viết test trước.
- Pose tích hợp: `poses/index.json` liệt kê id, mỗi id một file `poses/<id>.json`; pose user: localStorage `camonpose.poses`.
- Ảnh mẫu có bản quyền: ghi ở `prototype/poses/CREDITS.md` (2 ảnh CC BY, 1 ảnh Public Domain).
  **Lấy ảnh mới thì phải ghi nguồn vào file đó.**
- Spec đổi theo từng mốc: xem **Change Log** cuối `spec.md` (v1.1 đổi hướng ảnh mẫu, v1.2 mượn giao diện app tham chiếu).

## 6. Mở lại từ đầu

```bash
git clone https://github.com/NguyenTrongTienHuy/CamOnPose.git
cd CamOnPose
python -m http.server 8000        # mở http://localhost:8000/prototype/
node --test prototype/tests/rules.test.js   # phải 13/13
```

Bật lại trang demo: repo **Settings → Pages → Source: Deploy from a branch** → branch `main`, folder `/ (root)`.
Trang chạy ở `https://nguyentrongtienhuy.github.io/CamOnPose/prototype/`.

**Camera chỉ test được trên iPhone** (trình duyệt trên máy tính không có camera sau;
Pages phải HTTPS nên dùng localhost cho việc thử giao diện và `poseimage.analyze`).

## 7. Ràng buộc vẫn còn hiệu lực (`AGENTS.md` + spec)

- Không tải ảnh của người dùng lên máy chủ.
- Không yêu cầu nhập chiều cao.
- Không chặn nút chụp.
- Không commit ảnh người mẫu khi họ chưa đồng ý.
- Không nói "đã chạy được trên iPhone" khi chưa có người dùng xác nhận.
