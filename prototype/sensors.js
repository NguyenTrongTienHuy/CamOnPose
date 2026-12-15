// T004: góc ngửa, nghiêng từ cảm biến thiết bị
// Không đụng DOM, không đụng camera (Constitution IV).
window.CamOnPose = window.CamOnPose || {};

(function (NS) {
  'use strict';

  var S = NS.sensors = {
    pitch: null, // ngửa (+) / chúc (-), độ so với phương ngang. 0 = máy ngang.
    roll: null,  // nghiêng ngang, độ. 0 = máy dọc thẳng.
    ready: false,
    // iOS 13+ bắt buộc xin quyền trong lúc người dùng bấm nút.
    needsPermission: typeof window.DeviceOrientationEvent !== 'undefined' &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
  };

  function onOrientation(e) {
    // beta: nghiêng trước/sau (0 = mặt phẳng nằm ngang, 90 = dọc thẳng)
    // gamma: nghiêng trái/phải
    if (e.beta === null && e.gamma === null) return;
    S.pitch = e.beta === null ? null : e.beta - 90;
    S.roll = e.gamma;
    S.ready = true;
  }

  S.start = function () {
    window.addEventListener('deviceorientation', onOrientation, false);
  };

  // Trả về true nếu được phép đọc cảm biến. Bị từ chối vẫn chụp bình thường
  // (edge case spec: bỏ phần góc máy).
  S.requestPermission = function () {
    if (!S.needsPermission) return Promise.resolve(true);
    try {
      return Promise.resolve(window.DeviceOrientationEvent.requestPermission()).then(
        function (state) { return state === 'granted'; },
        function () { return false; }
      );
    } catch (e) {
      return Promise.resolve(false);
    }
  };
})(window.CamOnPose);
