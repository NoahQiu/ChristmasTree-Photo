import { PHOTO_LIST } from './config.js?v=5';
import { createTreeScene } from './tree-scene.js?v=6';
import { createGestureController } from './gesture-controller.js?v=6';
import { createBgmPlayer } from './bgm-player.js?v=3';

async function fetchBgmManifest() {
  try {
    const response = await fetch('./bgm-manifest.json', { cache: 'no-store' });
    if (!response.ok) return [];
    const found = await response.json();
    if (!Array.isArray(found)) return [];
    return found.filter(src => typeof src === 'string' && src.startsWith('./music/'));
  } catch (_) {
    return [];
  }
}

async function fetchPhotoManifest() {
  try {
    const response = await fetch('./photo-manifest.json', { cache: 'no-store' });
    if (!response.ok) return null;
    const found = await response.json();
    if (!Array.isArray(found)) return null;
    return found.slice(0, PHOTO_LIST.length).filter(photo =>
      photo && typeof photo.src === 'string' &&
      photo.src.startsWith('./photos/') && typeof photo.caption === 'string'
    );
  } catch (_) {
    return null;
  }
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function fillPhotoSlots(found) {
  if (!found.length) return PHOTO_LIST;
  // 先确保每张真实照片都至少出现一次，再用随机打乱的现成照片填满全部 20 个相框
  const slots = [];
  while (slots.length < PHOTO_LIST.length) {
    const batch = shuffleArray(found);
    for (const photo of batch) {
      if (slots.length >= PHOTO_LIST.length) break;
      slots.push(photo);
    }
  }
  return shuffleArray(slots);
}

function startApp(initialPhotos, customBgmTracks = []) {
  const THREE = window.THREE;
  const container = document.getElementById('webgl-container');
  const treeApp = createTreeScene(container, fillPhotoSlots(initialPhotos));
  let currentManifest = JSON.stringify(initialPhotos);
  let pollRunning = false;
  setInterval(async () => {
    if (pollRunning || document.hidden) return;
    pollRunning = true;
    try {
      const nextPhotos = await fetchPhotoManifest();
      if (nextPhotos && JSON.stringify(nextPhotos) !== currentManifest) {
        currentManifest = JSON.stringify(nextPhotos);
        treeApp.updatePhotos(fillPhotoSlots(nextPhotos));
        if (!treeApp.getPhotoCount()) stopAutoShow();
        autoButton.disabled = !treeApp.getPhotoCount();
      }
    } finally {
      pollRunning = false;
    }
  }, 4000);

  const sceneControls = document.querySelector('.scene-controls');
  const autoButton = sceneControls.querySelector('[data-scene-action="auto"]');
  const bgmButton = sceneControls.querySelector('[data-scene-action="bgm"]');
  autoButton.disabled = !treeApp.getPhotoCount();
  let autoActive = false;
  let autoTimer = null;
  let nextAutoIndex = 0;

  const bgmPlayer = createBgmPlayer({
    customTracks: customBgmTracks,
    onStateChange: ({ enabled }) => {
      if (!bgmButton) return;
      bgmButton.setAttribute('aria-pressed', String(enabled));
      bgmButton.textContent = enabled ? '🎵 音乐' : '🔇 静音';
    },
  });

  // 默认开启 BGM；若被浏览器自动播放策略挂起，则在首次交互时自动恢复
  bgmPlayer.start({ fromUserToggle: false });

  function unlockBgm(event) {
    if (event.target && event.target.closest && event.target.closest('[data-scene-action="bgm"]')) {
      return;
    }
    bgmPlayer.unlockFromGesture();
  }
  window.addEventListener('pointerdown', unlockBgm, { passive: true });
  window.addEventListener('keydown', unlockBgm, { passive: true });

  function syncControls(mode) {
    sceneControls.querySelectorAll('[aria-pressed]').forEach(control => {
      if (control === bgmButton) return;
      control.setAttribute('aria-pressed', String(
        autoActive ? control === autoButton :
          control.dataset.sceneAction === (mode === 2 ? 'stars' : 'tree')
      ));
    });
    autoButton.textContent = autoActive ? '⏸ 停止展示' : '▶ 自动展示';
  }

  function showNextPhoto() {
    if (!autoActive) return;
    const count = treeApp.getPhotoCount();
    if (!count) { stopAutoShow(); return; }
    treeApp.openPhotoCard(nextAutoIndex % count);
    nextAutoIndex++;
    autoTimer = setTimeout(() => {
      if (!autoActive) return;
      treeApp.closePhotoCard();
      autoTimer = setTimeout(showNextPhoto, 2360);
    }, 3480);
  }

  function stopAutoShow() {
    if (!autoActive) return;
    autoActive = false;
    clearTimeout(autoTimer);
    if (treeApp.isPhotoOpen()) treeApp.closePhotoCard();
    syncControls(2);
  }

  function toggleAutoShow() {
    if (autoActive) { stopAutoShow(); return false; }
    if (!treeApp.getPhotoCount()) return false;
    autoActive = true;
    nextAutoIndex = 0;
    if (treeApp.isPhotoOpen()) treeApp.closePhotoCard();
    treeApp.setMode(2);
    syncControls(2);
    autoTimer = setTimeout(showNextPhoto, 2000);
    return true;
  }

  container.addEventListener('tree-mode-change', (event) => {
    syncControls(event.detail);
  });
  sceneControls.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-scene-action]');
    if (!button) return;
    const action = button.dataset.sceneAction;
    if (action === 'bgm') {
      bgmPlayer.toggle();
    } else if (action === 'auto') {
      toggleAutoShow();
    } else if (action === 'photo') {
      stopAutoShow();
      if (treeApp.isPhotoOpen()) treeApp.nextPhotoCard();
      else treeApp.openPhotoCard();
    } else {
      stopAutoShow();
      if (treeApp.isPhotoOpen()) treeApp.closePhotoCard();
      treeApp.setMode(action === 'stars' ? 2 : 1);
    }
  });

  createGestureController(treeApp, {
    toggleAutoShow,
    isAutoActive: () => autoActive
  });

  // 拍立得弹窗交互
  const photoModal = document.getElementById('photo-modal');
  const polaroidCard = photoModal.querySelector('.polaroid-card');
  photoModal.addEventListener('click', () => {
    stopAutoShow();
    treeApp.closePhotoCard();
  });
  polaroidCard.addEventListener('click', (e) => {
    e.stopPropagation();
    stopAutoShow();
    treeApp.nextPhotoCard();
  });

  // 鼠标/触控拖拽旋转 + 点击树上拍立得放大
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isDragging = false;
  let prevPointerX = 0;
  let dragDistance = 0;

  treeApp.domElement.addEventListener('pointerdown', (e) => {
    isDragging = true;
    prevPointerX = e.clientX;
    dragDistance = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevPointerX;
    prevPointerX = e.clientX;
    dragDistance += Math.abs(dx);
    if (Math.abs(dx) > 0.5) {
      treeApp.steerRotation(dx * 0.008, dx > 0 ? 1 : -1);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (dragDistance < 8 && !treeApp.isPhotoOpen()) {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, treeApp.camera);
      const hits = raycaster.intersectObjects(treeApp.polaroidGroups, true);
      if (hits.length > 0 && typeof hits[0].object.userData.photoIndex === 'number') {
        treeApp.openPhotoCard(hits[0].object.userData.photoIndex);
      }
    }
  });

  window.addEventListener('pointercancel', () => { isDragging = false; });

  // 键盘快捷键兜底支持
  document.addEventListener('keydown', (e) => {
    if (e.key === '1') { stopAutoShow(); treeApp.setMode(1); }
    else if (e.key === '2') { stopAutoShow(); treeApp.setMode(2); }
    else if (e.key === '3' || e.key === ' ') {
      e.preventDefault();
      stopAutoShow();
      if (treeApp.isPhotoOpen()) treeApp.nextPhotoCard();
      else treeApp.openPhotoCard();
    }
    else if (e.key === '4') toggleAutoShow();
    else if (e.key === 'Escape') { stopAutoShow(); treeApp.closePhotoCard(); }
    else if (e.key === 'ArrowLeft') { treeApp.steerRotation(-0.04, -1); }
    else if (e.key === 'ArrowRight') { treeApp.steerRotation(0.04, 1); }
    else if (e.key === 'ArrowUp') treeApp.adjustSpeed(1);
    else if (e.key === 'ArrowDown') treeApp.adjustSpeed(-1);
    else if (e.key === 'r' || e.key === 'R') treeApp.toggleDirection();
    else if (e.key === 'm' || e.key === 'M') bgmPlayer.toggle();
  });
}

Promise.all([fetchPhotoManifest(), fetchBgmManifest()]).then(([foundPhotos, foundTracks]) => {
  startApp(foundPhotos || [], foundTracks || []);
});
