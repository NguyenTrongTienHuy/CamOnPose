// T010: luật chỉ dẫn (hàm thuần) — không đụng DOM, không đụng camera (Constitution IV).
// FR-001: mỗi lúc một lệnh, theo thứ tự thấy người → nghiêng ngang → ngửa/chúc →
//         khoảng cách → độ cao → trái/phải → dáng.
// FR-002: ngưỡng đạt. FR-003: lệnh chỉ đổi khi giữ 0,5 giây.
(function (root) {
  'use strict';

  var MSG = {
    person: 'Không thấy người — hãy đứng vào khung.',
    backOff: 'Lùi ra cho đủ người.',
    roll: 'Nghiêng máy cho thẳng.',
    pitchDown: 'Chúc máy xuống.',
    pitchUp: 'Ngửa máy lên.',
    closer: 'Tiến lại gần hơn.',
    farther: 'Lùi ra xa hơn.',
    lower: 'Hạ máy xuống.',
    raise: 'Nâng máy lên.',
    panRight: 'Dịch máy sang phải.',
    panLeft: 'Dịch máy sang trái.',
    pose: 'Giữ dáng như mẫu.',
    ready: 'Sẵn sàng chụp.'
  };

  var T = {
    roll: 2,      // độ
    pitch: 3,     // độ
    size: 10,     // % cỡ người
    position: 5,  // % khung
    joint: 20,    // độ lệch khớp
    hold: 500     // mili giây
  };

  // Chừa sai số nhỏ để giá trị đúng ngưỡng không bị lỗi số thực (5.000000000000004 > 5).
  var EPS = 1e-9;

  // Góc tại đỉnh giữa ba điểm (a - đỉnh - b), tính bằng độ.
  function angleAt(a, v, b) {
    var v1x = a.x - v.x, v1y = a.y - v.y;
    var v2x = b.x - v.x, v2y = b.y - v.y;
    var dot = v1x * v2x + v1y * v2y;
    var m = Math.sqrt((v1x * v1x + v1y * v1y) * (v2x * v2x + v2y * v2y));
    if (!m) return null;
    var c = Math.max(-1, Math.min(1, dot / m));
    return Math.acos(c) * 180 / Math.PI;
  }

  // Các khớp so dáng: khuỷu tay, gối, góc thân.
  var ANGLES = [
    [11, 13, 15], [12, 14, 16],
    [23, 25, 27], [24, 26, 28],
    [11, 23, 24], [12, 24, 23]
  ];

  // Các bộ phận cần có để so dáng (đỉnh + hai đầu của các góc ở trên).
  var REQUIRED = (function () {
    var set = {};
    ANGLES.forEach(function (t) { t.forEach(function (i) { set[i] = true; }); });
    return Object.keys(set).map(Number);
  })();

  function toMap(list) {
    var m = {};
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var idx = p && typeof p.i === 'number' ? p.i : i;
      if (p && typeof p.x === 'number') m[idx] = p;
    }
    return m;
  }

  function bbox(map) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    var n = 0;
    for (var k in map) {
      var p = map[k];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      n++;
    }
    return n ? { minX: minX, maxX: maxX, minY: minY, maxY: maxY } : null;
  }

  function center(b) {
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  }

  // Trả về { ready, instruction, steps }. steps luôn theo đúng thứ tự FR-001.
  function evaluate(pose, frame) {
    var steps = [];
    var list = frame && frame.keypoints;
    var hasPerson = !!(frame && frame.hasPerson && list && list.length);

    steps.push({ key: 'person', ok: hasPerson, msg: hasPerson ? '' : MSG.person });
    if (!hasPerson) {
      return { ready: false, instruction: MSG.person, steps: steps };
    }

    var cur = toMap(list);
    var ref = toMap(pose.keypoints || []);
    var cb = bbox(cur);
    var pb = bbox(ref);

    // T013: thiếu bộ phận so với mẫu thì nhắc lùi ra, không đoán các bước sau.
    var missing = false;
    for (var q = 0; q < REQUIRED.length; q++) {
      var idx = REQUIRED[q];
      if (ref[idx] && !cur[idx]) { missing = true; break; }
    }
    if (missing) {
      return { ready: false, instruction: MSG.backOff, steps: [{ key: 'person', ok: false, msg: MSG.backOff }] };
    }

    // 2. nghiêng ngang (bỏ qua nếu chưa đọc được cảm biến)
    var rollOk = frame.roll == null ||
      Math.abs(frame.roll - (pose.roll || 0)) <= T.roll + EPS;
    steps.push({ key: 'roll', ok: rollOk, msg: rollOk ? '' : MSG.roll });

    // 3. ngửa/chúc
    var pitchOk = true;
    var pitchMsg = '';
    if (frame.pitch != null) {
      var d = frame.pitch - (pose.pitch || 0);
      if (d > T.pitch + EPS) { pitchOk = false; pitchMsg = MSG.pitchDown; }
      else if (d < -T.pitch - EPS) { pitchOk = false; pitchMsg = MSG.pitchUp; }
    }
    steps.push({ key: 'pitch', ok: pitchOk, msg: pitchMsg });

    // 4. khoảng cách = cỡ người so với mẫu
    var sizeOk = true;
    var sizeMsg = '';
    if (cb && pb) {
      var hRef = pb.maxY - pb.minY;
      var hCur = cb.maxY - cb.minY;
      if (hRef > 0 && hCur > 0) {
        var diff = Math.abs(hCur / hRef - 1) * 100;
        if (diff > T.size + EPS) {
          sizeOk = false;
          sizeMsg = hCur < hRef ? MSG.closer : MSG.farther;
        }
      }
    }
    steps.push({ key: 'distance', ok: sizeOk, msg: sizeMsg });

    // 5. độ cao và 6. trái/phải = tâm người so với tâm trong mẫu (% khung)
    var heightOk = true;
    var heightMsg = '';
    var lrOk = true;
    var lrMsg = '';
    if (cb && pb) {
      var cc = center(cb);
      var pc = center(pb);
      var dy = (cc.y - pc.y) * 100;
      var dx = (cc.x - pc.x) * 100;
      if (Math.abs(dy) > T.position + EPS) {
        heightOk = false;
        heightMsg = dy > 0 ? MSG.lower : MSG.raise;
      }
      if (Math.abs(dx) > T.position + EPS) {
        lrOk = false;
        lrMsg = dx > 0 ? MSG.panRight : MSG.panLeft;
      }
    }
    steps.push({ key: 'height', ok: heightOk, msg: heightMsg });
    steps.push({ key: 'leftRight', ok: lrOk, msg: lrMsg });

    // 7. dáng = lệch góc khớp lớn nhất
    var poseOk = true;
    var maxDev = 0;
    for (var i = 0; i < ANGLES.length; i++) {
      var t = ANGLES[i];
      var ar = angleAt(ref[t[0]], ref[t[1]], ref[t[2]]);
      var ac = angleAt(cur[t[0]], cur[t[1]], cur[t[2]]);
      if (ar == null || ac == null) continue; // thiếu bộ phận: không đoán
      var dev = Math.abs(ar - ac);
      if (dev > maxDev) maxDev = dev;
    }
    if (maxDev > T.joint + EPS) poseOk = false;
    steps.push({ key: 'pose', ok: poseOk, msg: poseOk ? '' : MSG.pose });

    var instruction = MSG.ready;
    var ready = true;
    for (var s = 0; s < steps.length; s++) {
      if (!steps[s].ok) {
        instruction = steps[s].msg;
        ready = false;
        break;
      }
    }
    return { ready: ready, instruction: instruction, steps: steps };
  }

  // FR-003: giữ trạng thái mới đủ holdMs thì lệnh mới được hiện.
  function createGate(holdMs) {
    var hold = holdMs == null ? T.hold : holdMs;
    var candidate = null;
    var since = 0;
    var shown = null;
    var started = false;
    return {
      feed: function (instruction, now) {
        if (!started) {
          started = true;
          candidate = instruction;
          since = now;
          shown = instruction;
          return shown;
        }
        if (instruction !== candidate) {
          candidate = instruction;
          since = now;
        }
        if (now - since >= hold) shown = candidate;
        return shown;
      }
    };
  }

  var rules = { MSG: MSG, THRESHOLDS: T, evaluate: evaluate, createGate: createGate };

  root.CamOnPose = root.CamOnPose || {};
  root.CamOnPose.rules = rules;
  if (typeof module !== 'undefined' && module.exports) module.exports = rules;
})(typeof window !== 'undefined' ? window : globalThis);
