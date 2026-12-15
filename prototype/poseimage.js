// T008: phân tích ảnh mẫu (spec v1.1) — nhận diện người, lấy khối đặt người,
// keypoints và ước lượng góc máy từ ảnh. Hàm thuần, không đụng màn hình chụp.
window.CamOnPose = window.CamOnPose || {};

(function (NS) {
  'use strict';

  NS.MSG = NS.MSG || {};
  NS.MSG.analyzing = 'Đang phân tích ảnh mẫu…';
  NS.MSG.noPerson = 'Không thấy người trong ảnh — hãy chọn ảnh khác.';
  NS.MSG.noImage = 'Không đọc được ảnh này.';

  var WASM = 'vendor/wasm';
  var MODEL = 'vendor/pose_landmarker_lite.task';
  var FOV_VERT = 40;   // độ, dọc — ước lượng cho camera 1x
  var MIN_MAG = 40;    // ngưỡng biên cho ước lượng góc

  var landmarker = null;

  function fail(code) {
    var e = new Error(NS.MSG[code] || code);
    e.code = code;
    return e;
  }

  // Mô hình chế độ ảnh tĩnh — tách khỏi mô hình chạy video trong camera.js.
  async function getLandmarker() {
    if (landmarker) return landmarker;
    if (!window.vision) throw fail('noImage');
    var fileset = await window.vision.FilesetResolver.forVisionTasks(WASM);
    var make = function (delegate) {
      return window.vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate: delegate },
        runningMode: 'IMAGE',
        numPoses: 1
      });
    };
    try { landmarker = await make('GPU'); } catch (e) { landmarker = await make('CPU'); }
    return landmarker;
  }

  function toGray(img) {
    var nw = img.naturalWidth || img.width;
    var nh = img.naturalHeight || img.height;
    if (!nw || !nh) throw fail('noImage');
    var w = 160;
    var h = Math.max(8, Math.round(w * nh / nw));
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var data = ctx.getImageData(0, 0, w, h).data;
    var gray = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) {
      gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    }
    return { gray: gray, w: w, h: h };
  }

  // Ước lượng góc máy từ ảnh (spec v1.1 — luôn trả giá trị, kể cả khi thiếu
  // đường tham chiếu: roll từ hướng đường gần ngang, pitch từ vị trí đường
  // chân trời so với tâm ảnh).
  function estimateAngle(img) {
    var g;
    try { g = toGray(img); } catch (e) { return { pitch: 0, roll: 0 }; }
    var gray = g.gray, w = g.w, h = g.h;

    var bins = new Float32Array(30);   // 30 bins x 6° = 0..180°
    var rows = new Float32Array(h);    // năng lượng cạnh gần ngang theo hàng
    var total = 0;

    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var i = y * w + x;
        var gx = gray[i + 1] - gray[i - 1];
        var gy = gray[i + w] - gray[i - w];
        var mag = Math.sqrt(gx * gx + gy * gy);
        if (mag < MIN_MAG) continue;
        total += mag;
        // hướng cạnh vuông góc với gradient; 0° = cạnh ngang
        var edge = Math.atan2(gy, gx) + Math.PI / 2;
        edge = edge % Math.PI;
        if (edge < 0) edge += Math.PI;
        var deg = edge * 180 / Math.PI;
        bins[Math.min(29, Math.floor(deg / 6))] += mag;
        if (deg <= 20 || deg >= 160) rows[y] += mag;
      }
    }
    if (total < 500) return { pitch: 0, roll: 0 };

    // --- roll: đỉnh cạnh gần ngang --------------------------------------
    var roll = 0;
    var best = -1, bestBin = -1;
    for (var b = 0; b <= 4; b++) {           // 0..30°
      if (bins[b] > best) { best = bins[b]; bestBin = b; }
    }
    for (var b2 = 25; b2 <= 29; b2++) {      // 150..180°
      if (bins[b2] > best) { best = bins[b2]; bestBin = b2; }
    }
    if (bestBin >= 0 && best > total * 0.12) {
      var center = bestBin * 6 + 3;          // 0..180
      if (center > 90) center -= 180;        // về -90..90
      roll = Math.max(-30, Math.min(30, center));
    }

    // --- pitch: vị trí đường chân trời so với tâm ảnh ---------------------
    var pitch = 0;
    var maxRow = 0;
    for (var r = 0; r < h; r++) if (rows[r] > maxRow) maxRow = rows[r];
    if (maxRow > 0) {
      var sumY = 0, sumW = 0;
      for (var r2 = 0; r2 < h; r2++) {
        if (rows[r2] >= maxRow * 0.5) {
          sumY += (r2 / h) * rows[r2];
          sumW += rows[r2];
        }
      }
      if (sumW > total * 0.12) {
        var yHorizon = sumY / sumW;
        var k = 2 * Math.tan(FOV_VERT / 2 * Math.PI / 180);
        pitch = Math.atan((yHorizon - 0.5) * k) * 180 / Math.PI;
        pitch = Math.max(-45, Math.min(45, pitch));
      }
    }

    return { pitch: Math.round(pitch * 10) / 10, roll: Math.round(roll * 10) / 10 };
  }

  function bboxOf(lms) {
    var minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (var i = 0; i < lms.length; i++) {
      var p = lms[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      x: +minX.toFixed(4), y: +minY.toFixed(4),
      w: +(maxX - minX).toFixed(4), h: +(maxY - minY).toFixed(4)
    };
  }

  // Trả về { bbox, keypoints, pitch, roll }.
  NS.poseimage = {
    analyze: async function (img) {
      var lm = await getLandmarker();
      var res;
      try {
        res = lm.detect(img);
      } catch (e) {
        throw fail('noPerson');
      }
      var lms = res && res.landmarks && res.landmarks[0];
      if (!lms || !lms.length) throw fail('noPerson');
      var ang = estimateAngle(img);
      return {
        bbox: bboxOf(lms),
        keypoints: lms.map(function (p, i) {
          return { i: i, x: +p.x.toFixed(4), y: +p.y.toFixed(4) };
        }),
        pitch: ang.pitch,
        roll: ang.roll
      };
    },
    estimateAngle: estimateAngle
  };
})(window.CamOnPose);
