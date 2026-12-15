// T002: mở camera sau, xử lý từ chối quyền
// T003: nhận diện người và vẽ khung xương
// Không chứa luật chỉ dẫn (thuộc rules.js, Constitution IV).
window.CamOnPose = window.CamOnPose || {};

(function (NS) {
  'use strict';

  // Mô hình và thư viện nằm trong repo, không cần mạng (FR-009).
  var WASM = 'vendor/wasm';
  var MODEL = 'vendor/pose_landmarker_lite.task';

  var MSG = NS.MSG = {
    noSupport: 'Trình duyệt này không hỗ trợ camera.',
    denied: 'Không có quyền dùng camera. Vào Cài đặt Safari > Camera > Cho phép rồi tải lại trang.',
    noCamera: 'Không tìm thấy camera sau.',
    busy: 'Camera đang bị app khác dùng.',
    modelFail: 'Không tải được mô hình nhận diện (cần mạng lần đầu).',
    model: 'Đang tải mô hình nhận diện…',
    noPerson: 'Chưa thấy người trong khung.',
    person: 'Đã thấy người.',
    lowLight: 'Quá tối — không nhận diện được.'
  };

  // Các cặp điểm nối vẽ khung xương (index theo MediaPipe Pose, 33 điểm).
  var CONNECTIONS = NS.CONNECTIONS = [
    [11, 12], // hai vai
    [11, 13], [13, 15], // tay trái
    [12, 14], [14, 16], // tay phải
    [11, 23], [12, 24], [23, 24], // thân
    [23, 25], [25, 27], // chân trái
    [24, 26], [26, 28]  // chân phải
  ];

  function fail(code) {
    var e = new Error(MSG[code]);
    e.code = code;
    return e;
  }

  // Mở camera sau. Ném lỗi có .code để giao diện hiện đúng lời giải thích.
  NS.openCamera = async function (video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw fail('noSupport');
    var stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) throw fail('denied');
      if (err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError')) throw fail('noCamera');
      if (err && (err.name === 'NotReadableError' || err.name === 'AbortError')) throw fail('busy');
      throw fail('noSupport');
    }
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* muted + playsinline nên autoplay hợp lệ */ }
    return stream;
  };

  NS.openPose = async function () {
    if (!window.vision) throw fail('modelFail');
    var fileset = await window.vision.FilesetResolver.forVisionTasks(WASM);
    var make = function (delegate) {
      return window.vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL, delegate: delegate },
        runningMode: 'VIDEO',
        numPoses: 3 // T013: nhiều người — chọn người lớn nhất ở vòng lặp
      });
    };
    try { return await make('GPU'); } catch (e) { return await make('CPU'); }
  };

  // Bản đồ tọa độ: ghép ảnh nhận diện vào màn hình (kiểu cover) và áp zoom
  // kỹ số. Trả về cả vùng ảnh thật đang hiện (src) để chụp đúng khung nhìn.
  // view = { zoom: 1 | 2 | 3 } (FR-012).
  function buildMap(video, canvas, view) {
    var w = video.clientWidth;
    var h = video.clientHeight;
    if (!w || !h) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.round(w * dpr);
    var ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    var vw = video.videoWidth || cw;
    var vh = video.videoHeight || ch;
    var s = Math.max(cw / vw, ch / vh);      // cover
    var z = (view && view.zoom) || 1;
    // Vùng ảnh thật (tọa độ tự nhiên) đang thấy = cắt giữa, tỉ lệ 1/z.
    var sw = cw / (s * z);
    var sh = ch / (s * z);
    var sx = vw / 2 - sw / 2;
    var sy = vh / 2 - sh / 2;
    return {
      ctx: canvas.getContext('2d'),
      cw: cw, ch: ch, dpr: dpr, scale: s, zoom: z,
      vw: vw, vh: vh,
      src: { sx: sx, sy: sy, sw: sw, sh: sh },
      // điểm trên ảnh tự nhiên -> tọa độ ảnh chụp (0..1) — dùng cho luật so mẫu
      toPhoto: function (p) {
        return {
          x: (p.x * this.vw - this.src.sx) / this.src.sw,
          y: (p.y * this.vh - this.src.sy) / this.src.sh
        };
      },
      // điểm trên ảnh tự nhiên -> pixel màn hình
      pt: function (p) {
        var f = this.toPhoto(p);
        return { x: f.x * this.cw, y: f.y * this.ch };
      },
      // khối mẫu (0..1 theo ảnh mẫu) -> pixel màn hình
      box: function (b) {
        return { x: b.x * this.cw, y: b.y * this.ch, w: b.w * this.cw, h: b.h * this.ch };
      }
    };
  }
  NS.buildMap = buildMap;

  // Vẽ khung xương (dùng cho công cụ phân tích, KHÔNG dùng ở màn hình chụp).
  function drawSkeleton(map, lms) {
    if (!map || !lms) return;
    var ctx = map.ctx;
    ctx.clearRect(0, 0, map.cw, map.ch);
    ctx.lineWidth = 3 * map.dpr;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0, 230, 118, 0.9)';
    ctx.beginPath();
    for (var c = 0; c < CONNECTIONS.length; c++) {
      var a = map.pt(lms[CONNECTIONS[c][0]]);
      var b = map.pt(lms[CONNECTIONS[c][1]]);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < lms.length; i++) {
      var p = map.pt(lms[i]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 * map.dpr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Diện tích khung xương — dùng để chọn người lớn nhất khi có nhiều người.
  function personArea(lms) {
    var minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (var i = 0; i < lms.length; i++) {
      var p = lms[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return (maxX - minX) * (maxY - minY);
  }

  // T013: đo độ sáng khung hình (mỗi giây một lần) để báo thiếu sáng.
  var lightCanvas = null;
  function isTooDark(video) {
    try {
      if (!lightCanvas) {
        lightCanvas = document.createElement('canvas');
        lightCanvas.width = 32;
        lightCanvas.height = 18;
      }
      var lc = lightCanvas.getContext('2d', { willReadFrequently: true });
      lc.drawImage(video, 0, 0, 32, 18);
      var d = lc.getImageData(0, 0, 32, 18).data;
      var sum = 0;
      for (var i = 0; i < d.length; i += 4) {
        sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      }
      return sum / (d.length / 4) < 40;   // dưới 40/255 là quá tối
    } catch (e) {
      return false;
    }
  }

  // Mở camera, tải mô hình, chạy vòng nhận diện.
  // onStatus nhận: {error: code} | {loading:true} | {hasPerson, fps, lms}
  // options.draw(map, lms): cách vẽ riêng (màn hình chụp vẽ khối, FR-004).
  // Trả về {stream, stop} hoặc null nếu lỗi camera.
  NS.start = async function (video, canvas, onStatus, options) {
    var draw = (options && options.draw) || drawSkeleton;
    var status = onStatus || function () {};
    var stream;
    try {
      stream = await NS.openCamera(video);
    } catch (err) {
      status({ error: err.code || 'noSupport' });
      return null;
    }

    status({ loading: true, msg: MSG.model });
    var pose;
    try {
      pose = await NS.openPose();
    } catch (err) {
      console.error('Không tải được mô hình:', err);
      status({ error: err.code || 'modelFail' });
      return { stream: stream, stop: function () {} };
    }

    var lastTime = -1;
    var frames = 0;
    var fpsAt = performance.now();
    var fps = 0;
    var tooDark = false;
    var raf = 0;
    var stopped = false;

    function tick() {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (video.readyState < 2 || !video.videoWidth) return;
      if (video.currentTime === lastTime) return; // chờ khung mới
      lastTime = video.currentTime;

      var result;
      try {
        result = pose.detectForVideo(video, performance.now());
      } catch (e) {
        return; // timestamp chưa tới lượt, thử khung sau
      }
      var all = (result && result.landmarks) || [];
      var lms = null;
      var bestArea = -1;
      for (var i = 0; i < all.length; i++) {
        if (!all[i] || !all[i].length) continue;
        var a = personArea(all[i]);
        if (a > bestArea) { bestArea = a; lms = all[i]; }   // T013: theo người lớn nhất
      }
      var map = buildMap(video, canvas, options && options.view);
      draw(map, lms);
      // keypoints theo tọa độ ảnh chụp để luật so trực tiếp với ảnh mẫu
      var lmsPhoto = lms && map ? lms.map(function (p) { return map.toPhoto(p); }) : lms;

      frames++;
      var now = performance.now();
      var tickSecond = now - fpsAt >= 1000;
      if (tickSecond) {
        fps = Math.round(frames * 1000 / (now - fpsAt));
        frames = 0;
        fpsAt = now;
        tooDark = isTooDark(video);   // T013: đo mỗi giây một lần
      }
      status({ hasPerson: !!lms, fps: fps, lms: lmsPhoto || null, lowLight: tooDark });
    }
    tick();

    return {
      stream: stream,
      stop: function () {
        stopped = true;
        cancelAnimationFrame(raf);
        if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      }
    };
  };
})(window.CamOnPose);
