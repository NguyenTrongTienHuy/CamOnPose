// T009: test cho rules.js — ngưỡng, thứ tự lệnh, giữ 0,5 giây (FR-001, FR-002, FR-003)
const test = require('node:test');
const assert = require('node:assert');
const rules = require('../rules.js');

// Khung 33 điểm của người đứng ở giữa, cao 0.12–0.90.
function baseKeypoints() {
  const k = [];
  for (let i = 0; i < 33; i++) k.push({ x: 0.5, y: 0.5 });
  const set = (i, x, y) => { k[i] = { x, y }; };
  set(0, 0.5, 0.12);                                   // mũi
  set(11, 0.44, 0.25); set(12, 0.56, 0.25);            // vai
  set(13, 0.40, 0.40); set(14, 0.60, 0.40);            // khuỷu
  set(15, 0.38, 0.55); set(16, 0.62, 0.55);            // cổ tay
  set(23, 0.46, 0.55); set(24, 0.54, 0.55);            // hông
  set(25, 0.45, 0.72); set(26, 0.55, 0.72);            // gối
  set(27, 0.44, 0.90); set(28, 0.56, 0.90);            // mắt cá
  return k;
}

function move(k, dx, dy) { return k.map(p => ({ x: p.x + dx, y: p.y + dy })); }
function scale(k, s) {
  return k.map(p => ({ x: 0.5 + (p.x - 0.5) * s, y: 0.5 + (p.y - 0.5) * s }));
}

const pose = {
  id: 'stand-01', name: 'Đứng', group: 'stand', image: 'stand-01.jpg',
  pitch: -4, roll: 0, keypoints: baseKeypoints(), tip: ''
};

function frame(over) {
  return Object.assign({
    hasPerson: true,
    pitch: -4,      // khớp pose
    roll: 0,
    keypoints: baseKeypoints()
  }, over || {});
}

function instructionOf(f) { return rules.evaluate(pose, f).instruction; }

// --- Ngưỡng (FR-002) ----------------------------------------------
test('đạt hết thì báo sẵn sàng chụp', () => {
  const r = rules.evaluate(pose, frame());
  assert.strictEqual(r.ready, true);
  assert.strictEqual(r.instruction, 'Sẵn sàng chụp.');
});

test('nghiêng 2° thì đạt, 2,1° thì hỏng', () => {
  assert.strictEqual(rules.evaluate(pose, frame({ roll: 2 })).ready, true);
  assert.strictEqual(instructionOf(frame({ roll: 2.1 })), 'Nghiêng máy cho thẳng.');
  assert.strictEqual(instructionOf(frame({ roll: -2.1 })), 'Nghiêng máy cho thẳng.');
});

test('ngửa/chúc 3° thì đạt, 3,1° thì hỏng và chỉ đúng chiều', () => {
  assert.strictEqual(rules.evaluate(pose, frame({ pitch: -1 })).ready, true);
  assert.strictEqual(instructionOf(frame({ pitch: -0.9 })), 'Chúc máy xuống.');
  assert.strictEqual(instructionOf(frame({ pitch: -7.1 })), 'Ngửa máy lên.');
});

test('cỡ người 10% thì đạt, hơn thì chỉ tiến/lùi đúng chiều', () => {
  assert.strictEqual(rules.evaluate(pose, frame({ keypoints: scale(baseKeypoints(), 0.95) })).ready, true);
  assert.strictEqual(instructionOf(frame({ keypoints: scale(baseKeypoints(), 0.85) })), 'Tiến lại gần hơn.');
  assert.strictEqual(instructionOf(frame({ keypoints: scale(baseKeypoints(), 1.15) })), 'Lùi ra xa hơn.');
});

test('vị trí 5% khung thì đạt, hơn thì chỉ nâng/hạ/dịch đúng chiều', () => {
  assert.strictEqual(rules.evaluate(pose, frame({ keypoints: move(baseKeypoints(), 0.05, 0) })).ready, true);
  assert.strictEqual(instructionOf(frame({ keypoints: move(baseKeypoints(), 0, 0.1) })), 'Hạ máy xuống.');
  assert.strictEqual(instructionOf(frame({ keypoints: move(baseKeypoints(), 0, -0.1) })), 'Nâng máy lên.');
  assert.strictEqual(instructionOf(frame({ keypoints: move(baseKeypoints(), 0.1, 0) })), 'Dịch máy sang phải.');
  assert.strictEqual(instructionOf(frame({ keypoints: move(baseKeypoints(), -0.1, 0) })), 'Dịch máy sang trái.');
});

test('khớp lệch 20° thì đạt, hơn thì đòi giữ dáng', () => {
  const bent = baseKeypoints();
  bent[15] = { x: 0.50, y: 0.45 }; // cổ tay trái co lại, lệch khuỷu ~70°
  assert.strictEqual(rules.evaluate(pose, frame({ keypoints: bent })).ready, false);
  assert.strictEqual(instructionOf(frame({ keypoints: bent })), 'Giữ dáng như mẫu.');
});

// --- Thứ tự lệnh (FR-001) -----------------------------------------
test('thứ tự: người → nghiêng → ngửa/chúc → khoảng cách → độ cao → trái/phải → dáng', () => {
  const r = rules.evaluate(pose, frame({
    roll: 10, pitch: 20,
    keypoints: move(scale(baseKeypoints(), 0.8), 0.3, 0.3)
  }));
  assert.deepStrictEqual(
    r.steps.map(s => s.key),
    ['person', 'roll', 'pitch', 'distance', 'height', 'leftRight', 'pose']
  );
});

test('không thấy người thì ra lệnh người, bỏ qua các bước sau', () => {
  const r = rules.evaluate(pose, frame({ hasPerson: false, keypoints: null }));
  assert.strictEqual(r.instruction, 'Không thấy người — hãy đứng vào khung.');
  assert.strictEqual(r.steps.length, 1);
});

test('thiếu bộ phận so với mẫu thì nhắc lùi ra, không đoán', () => {
  const k = baseKeypoints();
  k[15] = undefined; // mất cổ tay trái — che một phần người
  const r = rules.evaluate(pose, frame({ keypoints: k }));
  assert.strictEqual(r.instruction, 'Lùi ra cho đủ người.');
  assert.strictEqual(r.ready, false);
  assert.strictEqual(r.steps.length, 1); // dừng ở bước người, không suy đoán các bước sau
});

test('lỗi gần nhất thắng: roll hỏng trước pitch hỏng', () => {
  assert.strictEqual(instructionOf(frame({ roll: 9, pitch: 20 })), 'Nghiêng máy cho thẳng.');
});

test('chưa đọc được cảm biến thì bỏ phần góc máy, vẫn tới bước sau', () => {
  const r = rules.evaluate(pose, frame({ roll: null, pitch: null }));
  assert.strictEqual(r.ready, true);
});

// --- Giữ 0,5 giây (FR-003) ----------------------------------------
test('lệnh đầu hiện ngay, lệnh mới chỉ hiện sau khi giữ 0,5 giây', () => {
  const gate = rules.createGate(500);
  assert.strictEqual(gate.feed('A', 0), 'A');
  assert.strictEqual(gate.feed('B', 100), 'A');   // chưa đủ 0,5 giây
  assert.strictEqual(gate.feed('B', 599), 'A');
  assert.strictEqual(gate.feed('B', 600), 'B');   // đủ 0,5 giây
  assert.strictEqual(gate.feed('C', 650), 'B');   // C mới bắt đầu
  assert.strictEqual(gate.feed('C', 1149), 'B');
  assert.strictEqual(gate.feed('C', 1150), 'C');
});

test('trạng thái dao động thì lệnh cũ vẫn giữ', () => {
  const gate = rules.createGate(500);
  gate.feed('A', 0);
  gate.feed('B', 100);
  gate.feed('A', 300);  // quay lại A trước khi đủ 0,5 giây
  assert.strictEqual(gate.feed('B', 500), 'A');
  assert.strictEqual(gate.feed('A', 900), 'A');
});
