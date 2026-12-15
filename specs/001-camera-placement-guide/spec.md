# Feature Specification: CamOnPose - Chỉ cách đặt máy theo ảnh mẫu

**Feature Branch**: `001-camera-placement-guide`
**Created**: 2026-12-15
**Updated**: 2026-12-15 (v1.1 — ảnh mẫu lấy từ mạng, khối đặt người thay khung dáng, góc máy ước lượng từ ảnh) / (v1.2 — mượn giao diện từ app tham chiếu Hàn Quốc: lưới 3×3, khối viền trắng bo góc, nút zoom gợi ý, dải thumbnail chọn pose; ẩn số góc khi chụp)
**Status**: Approved
**Input**: User description: "App chụp ảnh cho chọn pose mẫu và hướng dẫn người chụp đặt máy"

## User Scenarios & Testing

### User Story 1 - Đặt máy theo mẫu (Priority: P1)
Người chụp được chỉ từng bước để đặt máy giống ảnh mẫu.

**Why this priority**: Giá trị cốt lõi.

**Independent Test**: Với 1 ảnh mẫu, so ảnh chụp được với mẫu.

**Acceptance Scenarios**:
1. **Given** máy chúc quá mức, **When** đang ở màn hình camera, **Then** hiện lệnh ngửa lên.
2. **Given** góc máy đúng nhưng người quá nhỏ trong khung, **When** app kiểm tra, **Then** hiện lệnh tiến lại.
3. **Given** mọi thông số đã đạt, **When** giữ yên, **Then** báo sẵn sàng chụp.

### User Story 2 - Chọn pose (Priority: P2)
Xem và lọc ảnh mẫu theo Đứng, Ngồi, Đang đi, và tự thêm ảnh mẫu từ máy.

**Why this priority**: Cho người dùng lựa chọn.

**Independent Test**: Lọc, mở và chọn được một pose; thêm được ảnh từ máy.

**Acceptance Scenarios**:
1. **Given** đang ở thư viện, **When** chọn "Ngồi", **Then** chỉ hiện pose ngồi.
2. **Given** user có ảnh tải từ mạng, **When** chọn file ảnh, **Then** pose mới có ảnh, khối và góc máy ước lượng.

### User Story 3 - Chỉnh dáng (Priority: P3)
Người được chụp nhận gợi ý sau khi máy đã đúng vị trí.

**Why this priority**: Tăng độ giống mẫu.

**Independent Test**: Giữ máy cố định, chỉ đổi dáng.

**Acceptance Scenarios**:
1. **Given** máy đã đúng, **When** tay lệch so với mẫu, **Then** gợi ý chỉnh tay.

### User Story 4 - Xem lại (Priority: P4)
So ảnh vừa chụp với mẫu, rồi lưu hoặc chụp lại.

**Why this priority**: Khép kín lượt chụp.

**Independent Test**: Chụp một tấm và lưu.

**Acceptance Scenarios**:
1. **Given** vừa chụp, **When** bấm Lưu, **Then** ảnh có trong thư viện máy.

### User Story 5 - Tạo pose mẫu (Priority: P5)
Ảnh mẫu (tải từ mạng, chọn từ máy) được phân tích tự động: khối đặt người, dáng và góc máy ước lượng.

**Why this priority**: Cần để mở rộng bộ pose.

**Independent Test**: Thêm một ảnh rồi chụp lại theo nó.

**Acceptance Scenarios**:
1. **Given** chọn một ảnh có người, **When** app phân tích, **Then** pose mới có ảnh, khối, keypoints và góc máy ước lượng.
2. **Given** ảnh không thấy người, **When** phân tích, **Then** báo không nhận diện được, không tạo pose.

### Edge Cases
- Không thấy người, hoặc thiếu bộ phận mà ảnh mẫu có: nhắc lùi ra, không đoán.
- Nhiều người trong khung: chỉ theo người lớn nhất.
- Thiếu sáng: báo không nhận diện được.
- Từ chối quyền cảm biến: vẫn chụp được, bỏ phần góc máy.
- Từ chối quyền camera: giải thích cách cấp lại.
- Ảnh mẫu không thấy người: báo không nhận diện được, không tạo pose.
- Ảnh không có đường tham chiếu để ước lượng góc máy: vẫn hiển thị giá trị ước lượng (quyết định 15/12/2026).

## Requirements

### Functional Requirements
- **FR-001**: Hệ thống MUST hiện mỗi lúc một lệnh, theo thứ tự: thấy đủ người, nghiêng ngang, ngửa/chúc, khoảng cách, độ cao, lệch trái phải, dáng.
- **FR-002**: Hệ thống MUST coi là đạt khi lệch không quá 2° (nghiêng), 3° (ngửa/chúc), 10% (cỡ người), 5% khung (vị trí), 20° (khớp).
- **FR-003**: Lệnh MUST chỉ đổi khi trạng thái giữ 0,5 giây.
- **FR-004**: Hệ thống MUST hiện khối hình chữ nhật bo góc theo người trong ảnh mẫu (viền sáng, nền tối để thấy người qua), kèm lưới 3×3 toàn màn hình giúp căn khung.
- **FR-005**: Người dùng MUST chụp được bất cứ lúc nào.
- **FR-006**: Hệ thống MUST NOT yêu cầu nhập chiều cao.
- **FR-007**: Người dùng MUST lọc, chọn pose, xem lại và lưu ảnh được.
- **FR-008**: Hệ thống MUST NOT tải ảnh của người dùng ra khỏi máy.
- **FR-009**: Hệ thống MUST hoạt động khi không có mạng.
- **FR-010**: Hệ thống MUST tạo được pose tự động từ ảnh mẫu trong máy: nhận diện người, lấy khối, keypoints và ước lượng góc máy.
- **FR-011**: Người dùng MUST chọn được ảnh mẫu từ thiết bị (file đã tải về máy).
- **FR-012**: Màn hình chụp MUST có hàng nút zoom (1x, 2x, 3x); chọn nút thì khung hình áp zoom kỹ số.
- **FR-013**: Khi bước khoảng cách chưa đạt, nút zoom gần mức cần nhất MUST được tô sáng để gợi ý (người quá nhỏ → zoom lớn hơn).
- **FR-014**: Màn hình chụp MUST hiển thị fps; MUST NOT hiển thị số góc máy ước lượng trong lúc chụp (số chỉ dùng khi đo kiểm).

### Key Entities
- **Pose**: tên, nhóm, ảnh mẫu, khối đặt người (hình chữ nhật bao người), vị trí các khớp, góc máy ước lượng, mẹo.
- **Lượt chụp**: pose đã chọn, ảnh, mức độ khớp lúc bấm.

## Success Criteria

### Measurable Outcomes
- **SC-001**: 80% người dùng thử chụp được tấm đầu trong 60 giây.
- **SC-002**: 70% thấy giống mẫu hơn so với camera thường.
- **SC-003**: Lệnh phản ứng dưới 0,7 giây, kể cả thời gian giữ.
- **SC-004**: 25% người dùng quay lại trong 7 ngày.

## Assumptions
- Có hai người: một chụp, một được chụp. Chế độ một mình để sau.
- iPhone, cầm dọc, camera sau 1x.
- Bản đầu có 30 pose, miễn phí, không tài khoản.
- Ảnh mẫu lấy từ internet hoặc do user chọn từ máy; người dùng tự chịu trách nhiệm quyền dùng ảnh.
- SC-004 đo bằng số liệu ẩn danh, không kèm ảnh.

## Change Log
- **v1.2** (2026-12-15): Mượn giao diện từ app tham chiếu trong video người dùng gửi (app Hàn Quốc, clip TikTok @tipacongnghe): lưới 3×3 toàn màn hình, khối viền sáng bo góc, hàng nút zoom 1x/2x/3x có gợi ý khi bước khoảng cách chưa đạt, dải thumbnail chọn pose (US2/T017). Ẩn số góc máy ước lượng khỏi màn hình chụp (FR-014). Lý do: app tham chiếu hướng dẫn đặt máy bằng khối + lưới + zoom chứ không bằng số độ ngửa/chúc — trùng với kết quả đo ở M1.
- **v1.1** (2026-12-15): Người dùng đổi hướng sau M1. Ảnh mẫu lấy từ mạng (không còn chụp bằng thiết bị); user tự chọn file ảnh từ máy (FR-011). FR-004 đổi từ "khung dáng mờ" sang "khối hình chữ nhật theo người trong ảnh" (bỏ khung xương trên màn hình chụp). Góc máy ước lượng từ ảnh mẫu thay vì ghi bằng cảm biến khi tạo pose — quyết định luôn hiển thị giá trị ước lượng, kể cả khi ảnh thiếu đường tham chiếu. FR-010 đổi sang phân tích ảnh tự động.
