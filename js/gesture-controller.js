import { GESTURE_CONFIG } from './config.js?v=4';

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
const dist2D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function isOpenPalm(lm) {
  const wrist = lm[0];
  const fingerPairs = [[8, 6], [12, 10], [16, 14], [20, 18]];
  const fingersOpen = fingerPairs.filter(([tip, middle]) =>
    dist2D(lm[tip], wrist) > dist2D(lm[middle], wrist) * 1.08
  ).length;
  const thumbOpen = dist2D(lm[4], lm[17]) > dist2D(lm[3], lm[17]) * 1.12;
  // 两手同时检测时，允许每只手有一根手指短暂被遮挡或识别错误。
  return fingersOpen + Number(thumbOpen) >= 4;
}

export function createDoubleOpenGate() {
  const holdMs = 3000;
  const dropoutGraceMs = 1400;
  const releaseMs = 800;
  let progressMs = 0;
  let lastSampleAt = null;
  let lastSeen = -Infinity;
  let wasOpen = false;
  let armed = true;
  return {
    update(bothOpen, now) {
      const stepMs = lastSampleAt === null ? 0 : Math.max(0, Math.min(500, now - lastSampleAt));
      lastSampleAt = now;
      if (bothOpen) {
        if (now - lastSeen > dropoutGraceMs) {
          progressMs = 0;
          wasOpen = false;
        }
        lastSeen = now;
        if (!armed) return { triggered: false, tracking: false, progressMs: 0 };
        if (wasOpen) progressMs += stepMs;
        wasOpen = true;
        if (progressMs >= holdMs) {
          armed = false;
          progressMs = 0;
          return { triggered: true, tracking: false, progressMs: holdMs };
        }
        return { triggered: false, tracking: true, progressMs };
      }
      wasOpen = false;
      if (!armed) {
        if (now - lastSeen >= releaseMs) armed = true;
        return { triggered: false, tracking: false, progressMs: 0 };
      }
      if (now - lastSeen <= dropoutGraceMs) {
        return { triggered: false, tracking: true, progressMs };
      }
      progressMs = 0;
      return { triggered: false, tracking: false, progressMs: 0 };
    }
  };
}

/**
 * 初始化摄像头手势识别（支持 macOS iPhone 连续互通相机与移动设备前置相机）
 */
export function createGestureController(treeApp, { toggleAutoShow, isAutoActive }) {
  const camVideo = document.getElementById('cam-video');
  const camOverlay = document.getElementById('cam-overlay');
  const camCtx = camOverlay.getContext('2d');
  const camDot = document.getElementById('cam-dot');
  const camLabel = document.getElementById('cam-label');
  const camPreviewWrap = document.getElementById('cam-preview-wrap');
  const camModal = document.getElementById('cam-modal');
  const camList = document.getElementById('cam-list');

  // 双手识别需要比单手更宽的输入画面
  const handInputCanvas = document.createElement('canvas');
  handInputCanvas.width = 480;
  handInputCanvas.height = 360;
  const handInputCtx = handInputCanvas.getContext('2d');

  let camStream = null;
  let camActive = false;
  let handsModel = null;
  let isSendingFrame = false;
  let camLoopRunning = false;
  let lastHandInferTime = 0;

  let stableGesture = null;
  let gestureStreak = 0;
  let lastConfirmedGesture = null;
  let lastHandX = null;
  let lastHandY = null;
  let lastHandSeenTime = 0;
  const doubleOpenGate = createDoubleOpenGate();

  function setCamStatus(text, stateClass = '') {
    camLabel.textContent = text;
    camDot.className = stateClass ? `cam-dot ${stateClass}` : 'cam-dot';
  }

  function classifyHandGesture(lm) {
    const wrist = lm[0];
    const handScale = Math.max(0.05, dist2D(wrist, lm[9]));
    const pinchRatio = dist2D(lm[4], lm[8]) / handScale;

    const indexOpen = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.08;
    const middleOpen = dist2D(lm[12], wrist) > dist2D(lm[10], wrist) * 1.08;
    const ringOpen = dist2D(lm[16], wrist) > dist2D(lm[14], wrist) * 1.08;
    const pinkyOpen = dist2D(lm[20], wrist) > dist2D(lm[18], wrist) * 1.08;

    const indexCurled = dist2D(lm[8], wrist) < dist2D(lm[6], wrist) * 1.12;
    const middleCurled = dist2D(lm[12], wrist) < dist2D(lm[10], wrist) * 1.12;
    const ringCurled = dist2D(lm[16], wrist) < dist2D(lm[14], wrist) * 1.12;
    const pinkyCurled = dist2D(lm[20], wrist) < dist2D(lm[18], wrist) * 1.12;

    const openCount = [indexOpen, middleOpen, ringOpen, pinkyOpen].filter(Boolean).length;
    const curledCount = [indexCurled, middleCurled, ringCurled, pinkyCurled].filter(Boolean).length;

    // 1. 优先拦截握拳，防止晃动时拇指食指靠近误判为捏合
    if (curledCount >= 4 || (curledCount >= 3 && !middleOpen && !ringOpen && !pinkyOpen && indexCurled)) {
      return 'fist';
    }

    // 2. 食指与大拇指捏合
    const indexNotTucked = dist2D(lm[8], wrist) > dist2D(lm[6], wrist) * 1.02;
    if (pinchRatio < 0.34 && (middleOpen || ringOpen || pinkyOpen || indexNotTucked)) {
      return 'pinch';
    }

    // 3. 手部张开
    if (openCount >= 3) {
      return 'open';
    }

    return null;
  }

  function handleDoubleOpen(hands, now) {
    const bothOpen = hands.length >= 2 && hands.slice(0, 2).every(isOpenPalm);
    const gate = doubleOpenGate.update(bothOpen, now);
    if (gate.triggered) {
      const wasActive = isAutoActive();
      const active = toggleAutoShow();
      setCamStatus(active ? '🙌 自动展示中 · 再次双手张开可退出' :
        wasActive ? '✋ 已退出自动展示 · 手势交互中' : '⚠️ 请先放入至少 1 张照片',
      active || wasActive ? 'active' : 'error');
      stableGesture = null;
      gestureStreak = 0;
      lastConfirmedGesture = null;
    } else if (gate.tracking) {
      const secondsLeft = Math.max(1, Math.ceil((3000 - gate.progressMs) / 1000));
      setCamStatus(`🙌 双手张开 · 还需 ${secondsLeft} 秒`, 'active');
    }
    return hands.length >= 2 || gate.tracking;
  }

  function applyConfirmedGesture(gesture) {
    if (gesture === 'fist') {
      if (treeApp.isPhotoOpen()) treeApp.closePhotoCard();
      treeApp.setMode(1);
      setCamStatus('✊ 握拳 · 状态1 圣诞树', 'active');
    } else if (gesture === 'open') {
      if (treeApp.isPhotoOpen()) treeApp.closePhotoCard();
      treeApp.setMode(2);
      setCamStatus('🖐 张开 · 状态2 漫天繁星', 'active');
    } else if (gesture === 'pinch') {
      if (!treeApp.isPhotoOpen()) treeApp.openPhotoCard();
      setCamStatus('🤏 捏合 · 状态3 拍立得', 'active');
    }
  }

  function drawHandPreview(hands) {
    camCtx.clearRect(0, 0, camOverlay.width, camOverlay.height);
    if (!hands.length) return;

    const w = camOverlay.width;
    const h = camOverlay.height;
    camCtx.fillStyle = '#ffd24d';
    for (const landmarks of hands) {
      for (let i = 0; i < landmarks.length; i++) {
        const pt = landmarks[i];
        camCtx.beginPath();
        camCtx.arc(pt.x * w, pt.y * h, (i === 4 || i === 8) ? 3.2 : 1.8, 0, Math.PI * 2);
        camCtx.fill();
      }
      camCtx.strokeStyle = 'rgba(255, 215, 100, 0.85)';
      camCtx.lineWidth = 1.5;
      camCtx.beginPath();
      camCtx.moveTo(landmarks[4].x * w, landmarks[4].y * h);
      camCtx.lineTo(landmarks[8].x * w, landmarks[8].y * h);
      camCtx.stroke();
    }
  }

  function onHandResults(results) {
    const hands = results.multiHandLandmarks || [];
    const now = performance.now();
    drawHandPreview(hands);
    if (handleDoubleOpen(hands, now) || isAutoActive()) {
      lastHandX = null;
      lastHandY = null;
      stableGesture = null;
      gestureStreak = 0;
      lastConfirmedGesture = null;
      return;
    }
    if (hands.length === 0) {
      lastHandX = null;
      lastHandY = null;
      gestureStreak = 0;
      if (camActive && now - lastHandSeenTime > GESTURE_CONFIG.noHandGraceMs) {
        setCamStatus('📷 手势监测中（请伸手）', 'active');
      }
      return;
    }

    lastHandSeenTime = now;
    const lm = hands[0];

    const palmX = lm[9].x;
    const palmY = lm[9].y;
    let isFastMoving = false;
    if (lastHandX !== null && lastHandY !== null) {
      const dx = palmX - lastHandX;
      const dy = palmY - lastHandY;
      if (Math.hypot(dx, dy) > GESTURE_CONFIG.fastMoveThreshold) {
        isFastMoving = true;
      }
      if (Math.abs(dx) > 0.008) {
        treeApp.steerRotation(clamp(-dx * 0.45, -0.08, 0.08), dx < 0 ? 1 : -1);
      }
    }
    lastHandX = palmX;
    lastHandY = palmY;

    if (isFastMoving) {
      gestureStreak = 0;
      return;
    }

    const g = classifyHandGesture(lm);
    if (g && g === stableGesture) {
      gestureStreak++;
      const requiredStreak = (lastConfirmedGesture === 'fist' && g === 'pinch') ? 4 : 3;
      if (gestureStreak >= requiredStreak && g !== lastConfirmedGesture) {
        lastConfirmedGesture = g;
        applyConfirmedGesture(g);
      }
    } else {
      stableGesture = g;
      gestureStreak = g ? 1 : 0;
      if (!g && camActive && !lastConfirmedGesture) {
        setCamStatus('✋ 已检测到手部（请握拳/张手/捏合）', 'active');
      }
      if (g !== 'pinch' && lastConfirmedGesture === 'pinch') {
        lastConfirmedGesture = null;
      }
    }
  }

  async function initMediaPipeHands() {
    if (handsModel) return true;
    if (typeof window.Hands === 'undefined') {
      setCamStatus('⚠️ 手势库未加载，请检查本地文件', 'error');
      return false;
    }
    setCamStatus('⏳ 正在加载手势模型...', '');
    try {
      handsModel = new window.Hands({
        locateFile: (file) => new URL(`../vendor/mediapipe/hands/${file}`, import.meta.url).href
      });
      handsModel.setOptions({
        maxNumHands: 2,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.45
      });
      handsModel.onResults(onHandResults);
      if (typeof handsModel.initialize === 'function') {
        await handsModel.initialize();
      }
      return true;
    } catch (err) {
      console.warn('Hand tracking initialization error:', err);
      handsModel = null;
      setCamStatus('⚠️ 手势模型加载失败，请检查本地文件', 'error');
      return false;
    }
  }

  async function processCameraFrame(now) {
    if (!camActive) {
      camLoopRunning = false;
      return;
    }
    if (
      now - lastHandInferTime >= GESTURE_CONFIG.inferIntervalMs &&
      camVideo.readyState >= 2 &&
      camVideo.videoWidth > 0 &&
      camVideo.videoHeight > 0 &&
      handsModel &&
      !isSendingFrame
    ) {
      lastHandInferTime = now;
      isSendingFrame = true;
      try {
        handInputCtx.drawImage(camVideo, 0, 0, handInputCanvas.width, handInputCanvas.height);
        await handsModel.send({ image: handInputCanvas });
      } catch (err) {
        console.warn('Hand tracking frame error:', err);
      } finally {
        isSendingFrame = false;
      }
    }
    requestAnimationFrame(processCameraFrame);
  }

  async function getAvailableCameras() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(d => d.kind === 'videoinput');
  }

  function pickPreferredCamera(cameras) {
    if (!cameras.length) return null;
    const priorityKeywords = ['iphone', 'continuity', '连续互通', 'front', '前置', 'facetime'];
    for (const kw of priorityKeywords) {
      const found = cameras.find(c => (c.label || '').toLowerCase().includes(kw));
      if (found) return found;
    }
    return cameras[0];
  }

  async function startCameraByDeviceId(deviceId, labelName) {
    let nextStream = null;
    try {
      setCamStatus('正在连接相机...', '');
      if (!await initMediaPipeHands()) return false;

      const constraints = deviceId
        ? { video: { deviceId: { exact: deviceId }, width: { ideal: 480 }, height: { ideal: 360 } }, audio: false }
        : { video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } }, audio: false };

      nextStream = await navigator.mediaDevices.getUserMedia(constraints);
      camVideo.srcObject = nextStream;
      await camVideo.play();

      if (camStream) camStream.getTracks().forEach(t => t.stop());
      camStream = nextStream;
      camActive = true;
      camPreviewWrap.classList.remove('minimized');
      const trackLabel = camStream.getVideoTracks()[0]?.label || labelName || '摄像头';
      setCamStatus(`📱 ${trackLabel.slice(0, 14)} · 监测中`, 'active');
      if (!camLoopRunning) {
        camLoopRunning = true;
        requestAnimationFrame(processCameraFrame);
      }
      return true;
    } catch (err) {
      if (nextStream) nextStream.getTracks().forEach(t => t.stop());
      if (camStream) {
        camVideo.srcObject = camStream;
        await camVideo.play().catch(() => {});
        camActive = true;
        setCamStatus('⚠️ 切换失败，仍在使用原相机', 'active');
        return false;
      }
      camActive = false;
      setCamStatus(
        window.location.protocol === 'file:' ? '⚠️ 请用 localhost 打开以调用相机' : '📷 点击选择摄像头',
        'error'
      );
      return false;
    }
  }

  async function autoStartCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamStatus('⚠️ 当前浏览器不支持调用摄像头', 'error');
      return;
    }
    let cameras = await getAvailableCameras();
    const preferred = pickPreferredCamera(cameras);
    if (preferred?.deviceId && await startCameraByDeviceId(preferred.deviceId, preferred.label)) {
      return;
    }
    const okDefault = await startCameraByDeviceId(null, '默认摄像头');
    if (okDefault) {
      cameras = await getAvailableCameras();
      const iphoneCam = pickPreferredCamera(cameras);
      const currentTrackId = camStream?.getVideoTracks()[0]?.getSettings()?.deviceId;
      if (iphoneCam?.deviceId && iphoneCam.deviceId !== currentTrackId) {
        await startCameraByDeviceId(iphoneCam.deviceId, iphoneCam.label);
      }
    }
  }

  async function refreshCameraList() {
    camList.innerHTML = '<div style="opacity:0.6;font-size:12px;">正在搜索摄像头...</div>';
    try {
      if (!camStream && navigator.mediaDevices?.getUserMedia) {
        try {
          const temp = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          temp.getTracks().forEach(t => t.stop());
        } catch (_) {}
      }
      const cameras = await getAvailableCameras();
      if (!cameras.length) {
        camList.innerHTML = '<div style="color:#fca5a5;font-size:12px;">未检测到摄像头。请检查设备连接和浏览器权限。</div>';
        return;
      }
      camList.innerHTML = '';
      cameras.forEach((cam, idx) => {
        const item = document.createElement('div');
        item.className = 'cam-item';
        const name = cam.label || `摄像头 #${idx + 1}`;
        const isIPhone = /iphone|continuity|连续互通/i.test(name);
        const deviceName = document.createElement('span');
        deviceName.textContent = `${isIPhone ? '📱 ' : '📷 '}${name}`;
        const connectLabel = document.createElement('span');
        connectLabel.textContent = '连接';
        connectLabel.style.color = '#ffd24d';
        item.append(deviceName, connectLabel);
        item.onclick = async () => {
          await startCameraByDeviceId(cam.deviceId, name);
          camModal.classList.remove('show');
        };
        camList.appendChild(item);
      });
    } catch (err) {
      camList.innerHTML = '<div style="color:#fca5a5;font-size:12px;">无法枚举摄像头设备，请检查浏览器权限或使用 http://localhost 打开。</div>';
    }
  }

  document.getElementById('cam-status-pill').addEventListener('click', () => {
    camModal.classList.add('show');
    refreshCameraList();
  });
  camModal.addEventListener('click', () => camModal.classList.remove('show'));
  document.getElementById('cam-panel').addEventListener('click', (e) => e.stopPropagation());
  document.getElementById('btn-cam-refresh').addEventListener('click', refreshCameraList);
  document.getElementById('btn-cam-toggle').addEventListener('click', () => camPreviewWrap.classList.toggle('minimized'));

  if (document.readyState === 'complete') autoStartCamera();
  else window.addEventListener('load', autoStartCamera, { once: true });
}
