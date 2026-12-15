# Implementation Plan: CamOnPose - Chỉ cách đặt máy theo ảnh mẫu

**Branch**: `001-camera-placement-guide` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md)

## Summary
Làm bản web để kiểm chứng việc chỉ đặt máy, đạt thì chuyển sang app Flutter cho iOS.

## Technical Context
| Mục | Bản web | App |
|---|---|---|
| Language/Version | HTML, JavaScript | Dart, Flutter |
| Primary Dependencies | MediaPipe Pose | google_mlkit_pose_detection |
| Góc máy | Cảm biến qua Safari | Cảm biến qua plugin |
| Storage | File JSON | JSON đóng gói trong app |
| Testing | `node --test` | `flutter test` |
| Target Platform | Safari trên iPhone | iOS |
| Chạy, build | GitHub Pages | Build đám mây, TestFlight |

**Performance Goals**: nhận diện ít nhất 15 khung/giây.
**Constraints**: máy Windows, không có Mac, một người làm.

## Constitution Check
Đạt 5/5 nguyên tắc. Bản web cần mạng để tải mô hình, nên FR-009 chỉ áp dụng cho app.

## Project Structure
```text
prototype/
├── index.html
├── camera.js
├── sensors.js
├── rules.js
├── poseimage.js   # phân tích ảnh mẫu: khối, keypoints, góc ước lượng (spec v1.1)
├── poses/
└── tests/rules.test.js
app/   # M3
```

## Mốc
| Mốc | Làm gì | Qua mốc khi |
|---|---|---|
| M1 | Camera, khung xương, góc máy | Chạy mượt trên iPhone |
| M2 | Tạo pose và luật đặt máy, 3 pose | 5 người thử, ít nhất 4 người chụp giống mẫu trong 60 giây |
| M3 | App Flutter đủ màn hình, 30 pose | Đạt FR-001 đến FR-010 |
| M4 | TestFlight, App Store | 20 người thử, hết lỗi nặng |

## Research (trả lời ở M1)
- Góc đọc từ cảm biến có đủ ổn định cho ngưỡng 2–3° không?: **Đủ** — iPhone đọc đúng chiều ngửa/chúc và nghiêng ngang (thử 15/12/2026). Độ nhiễu từng mức chưa đo, sẽ chốt khi T010 đặt ngưỡng.
- Mô hình chạy trên Safari được bao nhiêu khung/giây?: **60 khung/giây** trên iPhone (pose_landmarker_lite, GPU, 15/12/2026) — vượt mục tiêu 15.
- Ảnh chụp từ web có độ phân giải tới đâu?: **chưa đo** (T011+ sẽ ghi).
- Ghi chú vận hành: chạy vài phút thì máy **nóng** — cần theo dõi ở M2, có thể hạ độ phân giải camera hoặc giảm tần suất nhận diện nếu nóng.

## Research (trả lời ở M2, spec v1.1)
- Ước lượng pitch/roll từ một ảnh tĩnh làm được tới đâu?: **chưa thử** — hướng đi: roll từ phương hướng đường thẳng đứng/horizon trong ảnh, pitch từ vị trí đường chân trời so với tâm ảnh. Ảnh thiếu đường tham chiếu vẫn phải đưa ra giá trị (quyết định người dùng 15/12/2026), nên cần ghi thêm số liệu sai số thực tế khi T008 chạy thử.
- Nhận diện người trong ảnh mẫu chạy một lần mất bao lâu trên iPhone?: **chưa thử** (T008).

## Data Model
```json
{ "id": "stand-01", "name": "Đứng dồn một chân", "group": "stand",
  "image": "stand-01.jpg",
  "bbox": { "x": 0.38, "y": 0.12, "w": 0.24, "h": 0.78 },
  "pitch": -4.0, "roll": 0.0,
  "keypoints": [{ "i": 0, "x": 0.51, "y": 0.18 }],
  "tip": "Dồn trọng tâm vào một chân" }
```
`bbox` là khối đặt người (FR-004), tính từ keypoints. `pitch`/`roll` ước lượng từ ảnh mẫu
(spec v1.1), không phải đọc cảm biến khi tạo pose. Cỡ và vị trí người trong khung tính từ `keypoints`.

## Complexity Tracking
| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Viết hai lần (web rồi Flutter) | Không có Mac để thử nhanh app iOS | Làm Flutter ngay thì mỗi lần thử phải chờ build đám mây |
