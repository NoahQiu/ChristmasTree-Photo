import { PHOTO_LIST as DEFAULT_PHOTO_LIST, SCENE_CONFIG } from './config.js?v=5';

const THREE = window.THREE;

/**
 * 构建 3D 黄金圣诞树场景控制器
 */
export function createTreeScene(container, photoList = DEFAULT_PHOTO_LIST) {
  const PHOTO_LIST = photoList.map(photo => ({ ...photo }));
  const realPhotoSources = PHOTO_LIST.map(photo => photo.src || '');
  let realPhotoCount = realPhotoSources.filter(Boolean).length;
  const getW = () => window.innerWidth;
  const getH = () => window.innerHeight;
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  let scatterTarget = 0;
  let scatterProgress = 0;
  let rotSpeed = SCENE_CONFIG.defaultRotSpeed;
  let rotDir = 1;
  let dragVelocity = 0;
  let activePhotoIdx = -1;
  let isPhotoOpen = false;
  let activeCardAnim = null;

  // =========================================================================
  // 1. 场景、相机、渲染器与半分辨率 Bloom
  // =========================================================================
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x03040a, 0.012);

  const camera = new THREE.PerspectiveCamera(48, getW() / getH(), 0.1, 200);
  const updateCameraPos = () => {
    const aspect = getW() / getH();
    camera.position.set(0, 1.5, aspect < 0.8 ? 34 : 25);
    camera.lookAt(0, 0.8, 0);
  };
  updateCameraPos();

  const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.setSize(getW(), getH());
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? 1.25 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  container.appendChild(renderer.domElement);

  // 程序化“黄金摄影棚”环境贴图 (PMREM)，赋予 24K 黄金反射质感
  (function buildGoldenEnvironment() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x140a02);

    const panelGeo = new THREE.PlaneGeometry(16, 16);
    const panels = [
      { pos: [0, 14, 0], rot: [Math.PI / 2, 0, 0], color: 0xffd266, intensity: 3.2 },
      { pos: [14, 6, 10], rot: [0, -Math.PI / 3, 0], color: 0xffb833, intensity: 2.8 },
      { pos: [-14, 4, 8], rot: [0, Math.PI / 3, 0], color: 0xff941a, intensity: 2.2 },
      { pos: [0, 5, -15], rot: [0, 0, 0], color: 0xe67e00, intensity: 2.0 },
      { pos: [0, -14, 0], rot: [-Math.PI / 2, 0, 0], color: 0x4d2200, intensity: 1.0 }
    ];
    for (const p of panels) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.color).multiplyScalar(p.intensity),
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(...p.pos);
      mesh.rotation.set(...p.rot);
      envScene.add(mesh);
    }
    scene.environment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  })();

  const composer = new THREE.EffectComposer(renderer);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloomPass = new THREE.UnrealBloomPass(
    new THREE.Vector2(Math.floor(getW() * 0.5), Math.floor(getH() * 0.5)),
    SCENE_CONFIG.bloom.strength,
    SCENE_CONFIG.bloom.radius,
    SCENE_CONFIG.bloom.threshold
  );
  composer.addPass(bloomPass);

  // =========================================================================
  // 2. 布光
  // =========================================================================
  scene.add(new THREE.AmbientLight(0xffcf70, 0.22));
  const coreLight = new THREE.PointLight(0xff9d1a, 1.4, 26, 1.8);
  coreLight.position.set(0, 1.5, 0);
  scene.add(coreLight);

  const keyLight = new THREE.DirectionalLight(0xffe099, 1.1);
  keyLight.position.set(12, 18, 16);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffaa33, 0.55);
  rimLight.position.set(-14, 8, -12);
  scene.add(rimLight);

  const bottomLight = new THREE.PointLight(0xc95b0c, 0.75, 22);
  bottomLight.position.set(0, -8, 6);
  scene.add(bottomLight);

  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // =========================================================================
  // 3. 几何采样与纹理生成辅助函数
  // =========================================================================
  const { treeHeight, treeBaseRadius, treeBottomY, counts } = SCENE_CONFIG;

  function sampleTreeAndScatter(radiusBias = 1.0) {
    // 随圆锥表面积加权采样高度，避免底部因半径大而显得稀疏
    const hNorm = 1 - Math.pow(Math.random(), 0.48);
    const y = treeBottomY + hNorm * treeHeight;
    const layerWave = 1 + 0.08 * Math.sin(hNorm * Math.PI * 7);
    const skirtBoost = 1 + 0.1 * Math.pow(1 - hNorm, 2);
    const maxR = treeBaseRadius * (1 - hNorm * 0.94) * layerWave * skirtBoost * radiusBias;
    const r = maxR * (0.22 + 0.78 * Math.sqrt(Math.random()));
    const theta = Math.random() * Math.PI * 2;

    const treePos = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);

    const sTheta = theta + (Math.random() - 0.5) * 0.8;
    const sPhi = Math.acos(2 * Math.random() - 1);
    const sDist = 8.5 + Math.random() * 19;
    const scatterPos = new THREE.Vector3(
      Math.sin(sPhi) * Math.cos(sTheta) * sDist * 1.45,
      Math.cos(sPhi) * sDist * 0.85 + 1.0,
      Math.sin(sPhi) * Math.sin(sTheta) * sDist * 0.85
    );
    return { treePos, scatterPos };
  }

  function createPlaceholderTexture(idx) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const palettes = [
      ['#ff9a5a', '#b33939'], ['#487eb0', '#192a56'], ['#e1b12c', '#8c4b14'],
      ['#78e08f', '#079992'], ['#f8a5c2', '#574b90'], ['#f5cd79', '#c44569'],
      ['#63cdda', '#303952'], ['#ea8685', '#596275']
    ];
    const pal = palettes[idx % palettes.length];
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(1, pal[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let k = 0; k < 7; k++) {
      const bx = (Math.sin(idx * 3.1 + k * 1.7) * 0.4 + 0.5) * 256;
      const by = (Math.cos(idx * 2.3 + k * 2.1) * 0.4 + 0.5) * 256;
      const br = 22 + (k % 3) * 18;
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, 'rgba(255, 250, 220, 0.35)');
      bg.addColorStop(1, 'rgba(255, 250, 220, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = 'bold 26px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('2026 MOMENT', 128, 126);
    ctx.fillStyle = 'rgba(255, 245, 210, 0.72)';
    ctx.font = '14px sans-serif';
    ctx.fillText('Merry Christmas 2026', 128, 156);

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    return { tex, dataUrl: cv.toDataURL('image/png') };
  }

  function createSparkleTexture() {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,220,0.95)');
    g.addColorStop(0.14, 'rgba(255,215,100,0.55)');
    g.addColorStop(0.4, 'rgba(255,175,35,0.14)');
    g.addColorStop(1, 'rgba(255,160,20,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);

    c.save();
    c.translate(64, 64);
    for (let r = 0; r < 2; r++) {
      c.rotate(Math.PI / 2);
      const sg = c.createLinearGradient(-56, 0, 56, 0);
      sg.addColorStop(0, 'rgba(255,220,120,0)');
      sg.addColorStop(0.42, 'rgba(255,235,170,0.55)');
      sg.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      sg.addColorStop(0.58, 'rgba(255,235,170,0.55)');
      sg.addColorStop(1, 'rgba(255,220,120,0)');
      c.fillStyle = sg;
      c.beginPath();
      c.ellipse(0, 0, 56, 2.6, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    return new THREE.CanvasTexture(cv);
  }

  function createSnowTexture() {
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 32;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.45, 'rgba(225,238,255,0.45)');
    g.addColorStop(1, 'rgba(200,220,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(cv);
  }

  // =========================================================================
  // 4. 统一球体层构建器（消除重复代码）
  // =========================================================================
  function createSphereLayer({ count, radius, material, radiusBias, minScale, scaleRange, pulseAmp, speedMin, speedRange }) {
    const geo = new THREE.SphereGeometry(radius, 12, 10);
    const mesh = new THREE.InstancedMesh(geo, material, count);
    const data = new Array(count);
    for (let i = 0; i < count; i++) {
      const { treePos, scatterPos } = sampleTreeAndScatter(radiusBias);
      data[i] = {
        treePos,
        scatterPos,
        baseScale: minScale + Math.random() * scaleRange,
        phase: Math.random() * Math.PI * 2,
        speed: speedMin + Math.random() * speedRange
      };
    }
    treeGroup.add(mesh);
    return { mesh, data, count, pulseAmp };
  }

  const sphereLayers = [
    createSphereLayer({
      count: counts.goldBalls,
      radius: 0.26,
      radiusBias: 1.0,
      minScale: 0.55,
      scaleRange: 1.1,
      pulseAmp: 0.14,
      speedMin: 1.5,
      speedRange: 3.0,
      material: new THREE.MeshStandardMaterial({
        color: 0xffb72b, emissive: 0x3b1f00, emissiveIntensity: 0.12,
        metalness: 0.94, roughness: 0.16, envMapIntensity: 1.35
      })
    }),
    createSphereLayer({
      count: counts.redBalls,
      radius: 0.29,
      radiusBias: 1.02,
      minScale: 0.7,
      scaleRange: 0.9,
      pulseAmp: 0.1,
      speedMin: 1.2,
      speedRange: 2.0,
      material: new THREE.MeshStandardMaterial({
        color: 0xd41414, emissive: 0x260000, emissiveIntensity: 0.1,
        metalness: 0.7, roughness: 0.18, envMapIntensity: 1.1
      })
    }),
    createSphereLayer({
      count: counts.greenBalls,
      radius: 0.26,
      radiusBias: 1.0,
      minScale: 0.65,
      scaleRange: 0.85,
      pulseAmp: 0.1,
      speedMin: 1.2,
      speedRange: 2.0,
      material: new THREE.MeshStandardMaterial({
        color: 0x16803c, emissive: 0x021f0c, emissiveIntensity: 0.1,
        metalness: 0.75, roughness: 0.18, envMapIntensity: 1.1
      })
    })
  ];

  // 装饰方块层
  const cubeMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.75, roughness: 0.25 }),
    counts.cubes
  );
  const cubeData = new Array(counts.cubes);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < counts.cubes; i++) {
    const { treePos, scatterPos } = sampleTreeAndScatter(0.96);
    if (Math.random() < 0.75) {
      tmpColor.setHSL(0.11 + Math.random() * 0.03, 0.85, 0.52 + Math.random() * 0.15);
    } else {
      tmpColor.setHSL(0.34 + Math.random() * 0.05, 0.45, 0.24 + Math.random() * 0.1);
    }
    cubeMesh.setColorAt(i, tmpColor);
    cubeData[i] = {
      treePos,
      scatterPos,
      baseScale: 0.6 + Math.random() * 0.9,
      rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3),
      rotSpd: new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8)
    };
  }
  cubeMesh.instanceColor.needsUpdate = true;
  treeGroup.add(cubeMesh);

  // Golden Bling LED 闪烁粒子层
  const ledGeo = new THREE.BufferGeometry();
  const ledPositions = new Float32Array(counts.ledSparkles * 3);
  const ledColors = new Float32Array(counts.ledSparkles * 3);
  const ledData = new Array(counts.ledSparkles);
  for (let i = 0; i < counts.ledSparkles; i++) {
    const { treePos, scatterPos } = sampleTreeAndScatter(1.05);
    ledPositions[i * 3] = treePos.x;
    ledPositions[i * 3 + 1] = treePos.y;
    ledPositions[i * 3 + 2] = treePos.z;
    ledData[i] = {
      treePos,
      scatterPos,
      phase: Math.random() * Math.PI * 2,
      speed: 2.5 + Math.random() * 5.5,
      isWarmGold: Math.random() < 0.35
    };
  }
  ledGeo.setAttribute('position', new THREE.BufferAttribute(ledPositions, 3));
  ledGeo.setAttribute('color', new THREE.BufferAttribute(ledColors, 3));
  treeGroup.add(new THREE.Points(ledGeo, new THREE.PointsMaterial({
    size: 1.05,
    map: createSparkleTexture(),
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })));

  // 树顶立体金星
  const starGroup = new THREE.Group();
  const starBasePos = new THREE.Vector3(0, treeBottomY + treeHeight + 0.9, 0);
  const starScatterPos = new THREE.Vector3(0, 9.5, -2);
  starGroup.position.copy(starBasePos);
  const starGeo = new THREE.OctahedronGeometry(0.95, 0);
  starGeo.scale(0.85, 1.15, 0.55);
  starGroup.add(new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({
    color: 0xffd24d, emissive: 0xd98a00, emissiveIntensity: 0.95, metalness: 0.65, roughness: 0.18
  })));
  starGroup.add(new THREE.PointLight(0xffbe33, 1.6, 12));
  treeGroup.add(starGroup);

  // =========================================================================
  // 5. 20 张 3D 拍立得照片卡
  // =========================================================================
  const textureLoader = new THREE.TextureLoader();
  function loadCardTexture(source) {
    const texture = textureLoader.load(source, loaded => {
      const image = loaded.image;
      const longestSide = Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height);
      if (longestSide <= 768) return;
      const scale = 768 / longestSide;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
      canvas.height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      loaded.image = canvas;
      loaded.needsUpdate = true;
    });
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }
  const photoTextures = PHOTO_LIST.map((item, i) => {
    if (item.src) {
      return loadCardTexture(item.src);
    }
    const generated = createPlaceholderTexture(i);
    item.src = generated.dataUrl;
    return generated.tex;
  });
  const photoMaterials = [];

  const polaroidGroups = [];
  const cardFrameGeo = new THREE.BoxGeometry(1.18, 1.42, 0.04);
  const cardFrameMat = new THREE.MeshStandardMaterial({ color: 0xe6c88a, roughness: 0.42, metalness: 0.35 });
  const goldRimGeo = new THREE.BoxGeometry(1.22, 1.46, 0.025);
  const goldRimMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26, emissive: 0x3a2000, emissiveIntensity: 0.1, metalness: 0.9, roughness: 0.2
  });
  const photoPlaneGeo = new THREE.PlaneGeometry(1.0, 0.96);
  const dummyAlign = new THREE.Object3D();

  for (let i = 0; i < PHOTO_LIST.length; i++) {
    const pGroup = new THREE.Group();
    const frame = new THREE.Mesh(cardFrameGeo, cardFrameMat);
    const rim = new THREE.Mesh(goldRimGeo, goldRimMat);
    rim.position.z = -0.005;
    pGroup.add(rim, frame);

    const photoMat = new THREE.MeshBasicMaterial({ map: photoTextures[i] });
    photoMaterials.push(photoMat);
    const frontPhoto = new THREE.Mesh(photoPlaneGeo, photoMat);
    frontPhoto.position.set(0, 0.12, 0.024);
    const backPhoto = new THREE.Mesh(photoPlaneGeo, photoMat);
    backPhoto.rotation.y = Math.PI;
    backPhoto.position.set(0, 0.12, -0.024);
    pGroup.add(frontPhoto, backPhoto);

    const frac = 0.08 + (i / PHOTO_LIST.length) * 0.82;
    const y = treeBottomY + frac * treeHeight;
    const coneR = treeBaseRadius * (1 - frac * 0.9) * 1.06;
    const theta = i * 2.39996;
    const treePos = new THREE.Vector3(Math.cos(theta) * coneR, y, Math.sin(theta) * coneR);

    dummyAlign.position.copy(treePos);
    dummyAlign.lookAt(treePos.x * 2, treePos.y + 0.4, treePos.z * 2);
    dummyAlign.rotateZ((Math.random() - 0.5) * 0.28);
    dummyAlign.rotateX(-0.08);
    const treeQuat = dummyAlign.quaternion.clone();

    const sTheta = theta + (Math.random() - 0.5) * 0.5;
    const sRad = 6.5 + (i % 4) * 3.2;
    const scatterPos = new THREE.Vector3(
      Math.cos(sTheta) * sRad * 1.35,
      ((i % 5) - 2) * 2.8 + (Math.random() - 0.5) * 1.5,
      Math.sin(sTheta) * sRad * 0.75
    );
    const scatterQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.55, (Math.random() - 0.5) * 0.35)
    );

    pGroup.position.copy(treePos);
    pGroup.quaternion.copy(treeQuat);
    pGroup.userData = { index: i, treePos, treeQuat, scatterPos, scatterQuat, floatPhase: Math.random() * Math.PI * 2 };
    frontPhoto.userData.photoIndex = i;
    backPhoto.userData.photoIndex = i;
    frame.userData.photoIndex = i;

    treeGroup.add(pGroup);
    polaroidGroups.push(pGroup);
  }

  // =========================================================================
  // 6. 3D 透视飘雪与远景星辰
  // =========================================================================
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(counts.snow * 3);
  const snowVel = new Array(counts.snow);
  for (let i = 0; i < counts.snow; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 55;
    snowPos[i * 3 + 1] = Math.random() * 34 - 12;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 45 + 2;
    snowVel[i] = { y: 0.8 + Math.random() * 1.6, xDrift: (Math.random() - 0.5) * 0.35, phase: Math.random() * Math.PI * 2 };
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({
    size: 0.36, map: createSnowTexture(), color: 0xeaf2ff,
    transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false
  })));

  const bgStarGeo = new THREE.BufferGeometry();
  const bgStarPos = new Float32Array(counts.bgStars * 3);
  for (let i = 0; i < counts.bgStars; i++) {
    bgStarPos[i * 3] = (Math.random() - 0.5) * 110;
    bgStarPos[i * 3 + 1] = (Math.random() - 0.5) * 70;
    bgStarPos[i * 3 + 2] = -25 - Math.random() * 40;
  }
  bgStarGeo.setAttribute('position', new THREE.BufferAttribute(bgStarPos, 3));
  scene.add(new THREE.Points(bgStarGeo, new THREE.PointsMaterial({
    size: 0.22, color: 0xbcd4ff, transparent: true, opacity: 0.45
  })));

  // =========================================================================
  // 7. 状态控制与拍立得丝滑飞出
  // =========================================================================
  const tmpWorldVec = new THREE.Vector3();

  function getCardScreenOrigin(idx) {
    const pg = polaroidGroups[idx];
    if (!pg) return { x: 0, y: 80 };
    pg.getWorldPosition(tmpWorldVec);
    tmpWorldVec.project(camera);
    return { x: tmpWorldVec.x * (getW() * 0.5), y: -tmpWorldVec.y * (getH() * 0.5) };
  }

  function updatePhotos(nextPhotos) {
    let count = 0;
    for (let i = 0; i < PHOTO_LIST.length; i++) {
      const incoming = nextPhotos[i] || DEFAULT_PHOTO_LIST[i];
      const source = incoming.src || '';
      if (source) count++;
      if (realPhotoSources[i] !== source) {
        const generated = source ? null : createPlaceholderTexture(i);
        const texture = source ? loadCardTexture(source) : generated.tex;
        const previous = photoTextures[i];
        photoTextures[i] = texture;
        photoMaterials[i].map = texture;
        photoMaterials[i].needsUpdate = true;
        previous.dispose();
        PHOTO_LIST[i].src = source || generated.dataUrl;
        realPhotoSources[i] = source;
      }
      PHOTO_LIST[i].caption = incoming.caption;
    }
    realPhotoCount = count;
    if (isPhotoOpen) {
      if (activePhotoIdx >= realPhotoCount) closePhotoCard();
      else {
        document.getElementById('modal-img').src = PHOTO_LIST[activePhotoIdx].src;
        document.getElementById('modal-caption').textContent = PHOTO_LIST[activePhotoIdx].caption;
      }
    }
  }

  function openPhotoCard(idx) {
    activePhotoIdx = typeof idx === 'number' ? idx : (activePhotoIdx + 1) % (realPhotoCount || PHOTO_LIST.length);
    polaroidGroups.forEach((pg, i) => { pg.visible = (i !== activePhotoIdx); });

    const photo = PHOTO_LIST[activePhotoIdx];
    document.getElementById('modal-img').src = photo.src;
    document.getElementById('modal-caption').textContent = photo.caption;

    const modal = document.getElementById('photo-modal');
    const card = modal.querySelector('.polaroid-card');
    card.classList.remove('floating');
    if (activeCardAnim) activeCardAnim.cancel();

    const origin = getCardScreenOrigin(activePhotoIdx);
    modal.classList.add('show');
    isPhotoOpen = true;

    activeCardAnim = card.animate([
      { transform: `translate3d(${origin.x}px, ${origin.y}px, 0) scale(0.08) rotateZ(-4deg)`, opacity: 0.2 },
      { transform: 'translate3d(0px, 0px, 0px) scale(1) rotateZ(-1.5deg)', opacity: 1 }
    ], { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

    activeCardAnim.onfinish = () => {
      if (isPhotoOpen) {
        activeCardAnim.cancel();
        card.classList.add('floating');
      }
    };
  }

  function closePhotoCard() {
    if (!isPhotoOpen) return;
    isPhotoOpen = false;
    const modal = document.getElementById('photo-modal');
    const card = modal.querySelector('.polaroid-card');
    card.classList.remove('floating');
    if (activeCardAnim) activeCardAnim.cancel();

    const origin = getCardScreenOrigin(activePhotoIdx);
    activeCardAnim = card.animate([
      { transform: 'translate3d(0px, 0px, 0px) scale(1) rotateZ(-1.5deg)', opacity: 1 },
      { transform: `translate3d(${origin.x}px, ${origin.y}px, 0) scale(0.08) rotateZ(-4deg)`, opacity: 0 }
    ], { duration: 360, easing: 'cubic-bezier(0.4, 0, 0.8, 0.6)', fill: 'forwards' });

    modal.classList.remove('show');
    activeCardAnim.onfinish = () => {
      polaroidGroups.forEach(pg => { pg.visible = true; });
    };
  }

  // =========================================================================
  // 8. 动画主循环（零每帧对象分配）
  // =========================================================================
  const clock = new THREE.Clock();
  const dummyObj = new THREE.Object3D();
  const tmpPos = new THREE.Vector3();
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function updateSphereLayer(layer, e, elapsed) {
    const { mesh, data, count, pulseAmp } = layer;
    dummyObj.rotation.set(0, 0, 0);
    for (let i = 0; i < count; i++) {
      const d = data[i];
      tmpPos.lerpVectors(d.treePos, d.scatterPos, e);
      dummyObj.position.copy(tmpPos);
      dummyObj.scale.setScalar(d.baseScale * (1 + pulseAmp * Math.sin(elapsed * d.speed + d.phase)));
      dummyObj.updateMatrix();
      mesh.setMatrixAt(i, dummyObj.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    scatterProgress += (scatterTarget - scatterProgress) * Math.min(1, dt * 2.6);
    const e = easeInOutCubic(scatterProgress);

    dragVelocity *= Math.pow(0.92, dt * 60);
    treeGroup.rotation.y += (rotSpeed * rotDir * dt) + dragVelocity;
    coreLight.intensity = 1.7 + Math.sin(elapsed * 2.0) * 0.35;

    for (const layer of sphereLayers) updateSphereLayer(layer, e, elapsed);

    // 装饰方块
    const rotBlend = 0.2 + e * 0.8;
    for (let i = 0; i < counts.cubes; i++) {
      const d = cubeData[i];
      tmpPos.lerpVectors(d.treePos, d.scatterPos, e);
      dummyObj.position.copy(tmpPos);
      dummyObj.rotation.set(
        d.rot.x + elapsed * d.rotSpd.x * rotBlend,
        d.rot.y + elapsed * d.rotSpd.y * rotBlend,
        d.rot.z + elapsed * d.rotSpd.z * rotBlend
      );
      dummyObj.scale.setScalar(d.baseScale);
      dummyObj.updateMatrix();
      cubeMesh.setMatrixAt(i, dummyObj.matrix);
    }
    cubeMesh.instanceMatrix.needsUpdate = true;

    // Golden Bling 闪烁点
    const ledPosAttr = ledGeo.attributes.position;
    const ledColAttr = ledGeo.attributes.color;
    for (let i = 0; i < counts.ledSparkles; i++) {
      const d = ledData[i];
      tmpPos.lerpVectors(d.treePos, d.scatterPos, e);
      ledPosAttr.setXYZ(i, tmpPos.x, tmpPos.y, tmpPos.z);

      const wave = Math.sin(elapsed * d.speed + d.phase);
      const intensity = 0.14 + 0.12 * Math.sin(elapsed * 1.3 + d.phase) + Math.pow(Math.max(0, wave), 10) * 2.3;
      ledColAttr.setXYZ(i, intensity, (d.isWarmGold ? 0.82 : 0.62) * intensity, (d.isWarmGold ? 0.35 : 0.08) * intensity);
    }
    ledPosAttr.needsUpdate = true;
    ledColAttr.needsUpdate = true;

    // 树顶星
    starGroup.position.lerpVectors(starBasePos, starScatterPos, e);
    starGroup.rotation.y = elapsed * 0.8;
    starGroup.scale.setScalar((1 + 0.14 * Math.sin(elapsed * 3.0)) * (1 - e * 0.25));

    // 拍立得卡片
    for (let i = 0; i < polaroidGroups.length; i++) {
      const pg = polaroidGroups[i];
      const ud = pg.userData;
      pg.position.lerpVectors(ud.treePos, ud.scatterPos, e);
      pg.position.y += Math.sin(elapsed * 1.4 + ud.floatPhase) * 0.08;
      pg.quaternion.slerpQuaternions(ud.treeQuat, ud.scatterQuat, e);
      pg.scale.setScalar(1.0 + e * 0.45);
    }

    // 3D 飘雪
    const sAttr = snowGeo.attributes.position;
    for (let i = 0; i < counts.snow; i++) {
      const v = snowVel[i];
      let x = sAttr.getX(i) + Math.sin(elapsed * 0.7 + v.phase) * v.xDrift * dt;
      let y = sAttr.getY(i) - v.y * dt;
      if (y < -12) {
        y = 22;
        x = (Math.random() - 0.5) * 55;
      }
      sAttr.setX(i, x);
      sAttr.setY(i, y);
    }
    sAttr.needsUpdate = true;

    composer.render();
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = getW() / getH();
    camera.updateProjectionMatrix();
    updateCameraPos();
    renderer.setSize(getW(), getH());
    composer.setSize(getW(), getH());
    bloomPass.resolution.set(Math.floor(getW() * 0.5), Math.floor(getH() * 0.5));
  });

  return {
    domElement: renderer.domElement,
    camera,
    polaroidGroups,
    setMode: (mode) => {
      scatterTarget = mode === 2 ? 1 : 0;
      container.dispatchEvent(new CustomEvent('tree-mode-change', { detail: mode === 2 ? 2 : 1 }));
    },
    adjustSpeed: (delta) => { rotSpeed = THREE.MathUtils.clamp(rotSpeed + delta * 0.15, 0.05, 1.8); },
    toggleDirection: () => { rotDir *= -1; },
    steerRotation: (vel, dir) => { dragVelocity = vel; rotDir = dir; },
    openPhotoCard,
    nextPhotoCard: () => openPhotoCard((activePhotoIdx + 1) % (realPhotoCount || PHOTO_LIST.length)),
    closePhotoCard,
    isPhotoOpen: () => isPhotoOpen,
    getPhotoCount: () => realPhotoCount,
    updatePhotos
  };
}
