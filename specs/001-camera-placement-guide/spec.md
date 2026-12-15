# Feature Specification: CamOnPose - Chỉ cách đặt máy theo ảnh mẫu

**Feature Branch**: `001-camera-placement-guide`
**Created**: 2026-12-15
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
Xem và lọc ảnh mẫu theo Đứng, Ngồi, Đang đi.

**Why this priority**: Cho người dùng lựa chọn.

**Independent Test**: Lọc, mở và chọn được một pose.

**Acceptance Scenarios**:
1. **Given** đang ở thư viện, **When** chọn "Ngồi", **Then** chỉ hiện pose ngồi.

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
Người làm app chụp ảnh mẫu, góc máy và dáng được ghi tự động.

**Why this priority**: Cần để mở rộng bộ pose.

**Independent Test**: Tạo một pose rồi chụp lại theo nó.

**Acceptance Scenarios**:
1. **Given** đang ở chế độ tạo, **When** chụp, **Then** pose mới có đủ ảnh, góc máy và dáng.

### Edge Cases
- Không thấy người, hoặc thiếu bộ phận mà ảnh mẫu có: nhắc lùi ra, không đoán.
- Nhiều người trong khung: chỉ theo người lớn nhất.
- Thiếu sáng: báo không nhận diện được.
- Từ chối quyền cảm biến: vẫn chụp được, bỏ phần góc máy.
- Từ chối quyền camera: giải thích cách cấp lại.

## Requirements

### Functional Requirements
- **FR-001**: Hệ thống MUST hiện mỗi lúc một lệnh, theo thứ tự: thấy đủ người, nghiêng ngang, ngửa/chúc, khoảng cách, độ cao, lệch trái phải, dáng.
- **FR-002**: Hệ thống MUST coi là đạt khi lệch không quá 2° (nghiêng), 3° (ngửa/chúc), 10% (cỡ người), 5% khung (vị trí), 20° (khớp).
- **FR-003**: Lệnh MUST chỉ đổi khi trạng thái giữ 0,5 giây.
- **FR-004**: Hệ thống MUST hiện khung dáng mờ của mẫu.
- **FR-005**: Người dùng MUST chụp được bất cứ lúc nào.
- **FR-006**: Hệ thống MUST NOT yêu cầu nhập chiều cao.
- **FR-007**: Người dùng MUST lọc, chọn pose, xem lại và lưu ảnh được.
- **FR-008**: Hệ thống MUST NOT tải ảnh của người dùng ra khỏi máy.
- **FR-009**: Hệ thống MUST hoạt động khi không có mạng.
- **FR-010**: Người làm app MUST tạo được pose từ ảnh chụp.

### Key Entities
- **Pose**: tên, nhóm, ảnh mẫu, góc máy, vị trí các khớp, mẹo.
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
- Ảnh mẫu tự chụp và được người mẫu đồng ý.
- SC-004 đo bằng số liệu ẩn danh, không kèm ảnh.
