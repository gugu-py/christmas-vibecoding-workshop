(function () {
  "use strict";

  /* ============================================================
     A quiet 3D winter night
     Three.js r146 · no external assets
     ============================================================ */

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("scene");
  const loader = document.getElementById("loader");
  const fatal = document.getElementById("fatal");
  const soundBtn = document.getElementById("soundBtn");

  const TAU = Math.PI * 2;

  function fail(error) {
    console.error(error);
    document.body.classList.add("failed");
    if (loader) loader.style.display = "none";
    if (fatal) fatal.hidden = false;
  }

  /* ============================================================
     Small helpers
     ============================================================ */

  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rand = mulberry32(20261212);
  const rr = (min, max) => min + (max - min) * rand();

  function makeCanvas(width, height) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return [c, c.getContext("2d")];
  }

  function makeGlowTexture(rgb, size) {
    const s = size || 128;
    const [c, ctx] = makeCanvas(s, s);
    const half = s / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, `rgba(${rgb}, 1)`);
    gradient.addColorStop(0.16, `rgba(${rgb}, 0.78)`);
    gradient.addColorStop(0.42, `rgba(${rgb}, 0.22)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, s, s);
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeSoftDot(rgb) {
    const [c, ctx] = makeCanvas(64, 64);
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, `rgba(${rgb}, 1)`);
    gradient.addColorStop(0.25, `rgba(${rgb}, 0.9)`);
    gradient.addColorStop(0.6, `rgba(${rgb}, 0.18)`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeAuroraTexture() {
    const [c, ctx] = makeCanvas(1024, 512);
    const bands = [
      { x: 120, w: 120, color: "80, 220, 190", phase: 0.4 },
      { x: 360, w: 180, color: "60, 180, 220", phase: 1.8 },
      { x: 640, w: 150, color: "150, 110, 230", phase: 3.1 },
      { x: 880, w: 120, color: "80, 230, 170", phase: 4.4 }
    ];

    ctx.clearRect(0, 0, 1024, 512);
    ctx.filter = "blur(18px)";

    for (const band of bands) {
      const gradient = ctx.createLinearGradient(0, 512, 0, 0);
      gradient.addColorStop(0, `rgba(${band.color}, 0)`);
      gradient.addColorStop(0.18, `rgba(${band.color}, 0.04)`);
      gradient.addColorStop(0.45, `rgba(${band.color}, 0.34)`);
      gradient.addColorStop(0.72, `rgba(${band.color}, 0.1)`);
      gradient.addColorStop(1, `rgba(${band.color}, 0)`);
      ctx.fillStyle = gradient;
      ctx.save();
      ctx.translate(band.x, 0);
      ctx.beginPath();
      for (let y = 512; y >= 0; y -= 12) {
        const dx =
          Math.sin(y * 0.015 + band.phase) * 30 +
          Math.sin(y * 0.04 + band.phase * 2) * 10;
        ctx.lineTo(dx - band.w / 2, y);
      }
      for (let y = 0; y <= 512; y += 12) {
        const dx =
          Math.sin(y * 0.015 + band.phase) * 30 +
          Math.sin(y * 0.04 + band.phase * 2) * 10;
        ctx.lineTo(dx + band.w / 2, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.filter = "none";
    const texture = new THREE.CanvasTexture(c);
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(1.4, 1);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeCandyTexture() {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = "#f8f1e4";
    ctx.fillRect(0, 0, 128, 128);
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(-0.45);
    ctx.fillStyle = "#d21f3c";
    for (let x = -180; x < 180; x += 36) {
      ctx.fillRect(x, -180, 18, 360);
    }
    ctx.restore();
    const texture = new THREE.CanvasTexture(c);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 1);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeHaloTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    const gradient = ctx.createRadialGradient(256, 256, 80, 256, 256, 256);
    gradient.addColorStop(0, "rgba(255,255,255,0)");
    gradient.addColorStop(0.48, "rgba(255,255,255,0)");
    gradient.addColorStop(0.58, "rgba(255,255,255,0.16)");
    gradient.addColorStop(0.66, "rgba(255,255,255,0.65)");
    gradient.addColorStop(0.7, "rgba(255,255,255,0.9)");
    gradient.addColorStop(0.74, "rgba(255,255,255,0.28)");
    gradient.addColorStop(0.84, "rgba(255,255,255,0.05)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 512);
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeSnowflakeTexture() {    const [c, ctx] = makeCanvas(64, 64);
    ctx.translate(32, 32);
    ctx.strokeStyle = "rgba(255,255,255,0.78)";
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(TAU / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(-5, -18);
      ctx.moveTo(0, -13);
      ctx.lineTo(5, -18);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 28);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.4, "rgba(255,255,255,0.25)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, TAU);
    ctx.fill();
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeSnowGroundTexture() {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = "#dfe8f4";
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 170; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const radius = 16 + rand() * 90;
      const cool = rand() < 0.55;
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(
        0,
        cool ? `rgba(160, 186, 222, ${0.05 + rand() * 0.1})` : `rgba(255,255,255,${0.06 + rand() * 0.12})`
      );
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
    }

    for (let i = 0; i < 2200; i++) {
      const s = rand() * 1.7 + 0.3;
      ctx.fillStyle = `rgba(255,255,255,${0.18 + rand() * 0.6})`;
      ctx.fillRect(rand() * 512, rand() * 512, s, s);
    }

    const texture = new THREE.CanvasTexture(c);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(9, 9);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return texture;
  }

  function makeBarkTexture() {
    const [c, ctx] = makeCanvas(256, 512);
    ctx.fillStyle = "#3b2a1d";
    ctx.fillRect(0, 0, 256, 512);

    for (let i = 0; i < 150; i++) {
      const x = rand() * 256;
      const w = 1 + rand() * 5;
      ctx.fillStyle =
        rand() < 0.5
          ? `rgba(18, 10, 6, ${0.12 + rand() * 0.32})`
          : `rgba(116, 82, 52, ${0.06 + rand() * 0.22})`;
      ctx.fillRect(x, 0, w, 512);
    }

    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(12, 7, 4, ${0.15 + rand() * 0.3})`;
      ctx.lineWidth = 0.7 + rand() * 1.6;
      ctx.beginPath();
      const x = rand() * 256;
      const y = rand() * 512;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + rr(-8, 8), y + 18, x + rr(-14, 14), y + 36, x + rr(-10, 10), y + 60);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(c);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeVelvetTextures() {
    const rng = mulberry32(41721);
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = "#8f1129";
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 12000; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const light = rng() < 0.46;
      const a = 0.025 + rng() * 0.075;
      ctx.fillStyle = light
        ? `rgba(255, 168, 180, ${a})`
        : `rgba(28, 0, 6, ${a})`;
      ctx.fillRect(x, y, 0.8 + rng() * 2.1, 0.8 + rng() * 2.1);
    }

    // A few soft vertical folds, like brushed velvet catching the light
    for (let i = 0; i < 9; i++) {
      const x = 20 + rng() * 472;
      const w = 3 + rng() * 12;
      const grad = ctx.createLinearGradient(x - w, 0, x + w, 0);
      grad.addColorStop(0, "rgba(30, 0, 8, 0)");
      grad.addColorStop(0.5, `rgba(255, 160, 170, ${0.016 + rng() * 0.03})`);
      grad.addColorStop(1, "rgba(30, 0, 8, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(x - w, 0, w * 2, 512);
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 3);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;

    const [bumpCanvas, bumpCtx] = makeCanvas(256, 256);
    bumpCtx.fillStyle = "#8c8c8c";
    bumpCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const v = 100 + rng() * 110;
      bumpCtx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.55)`;
      bumpCtx.fillRect(rng() * 256, rng() * 256, 0.8 + rng() * 2, 0.8 + rng() * 2);
    }
    const bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(3, 4);

    return { map, bump };
  }

  function makeFurTextures() {
    const rng = mulberry32(99013);
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = "#fff8ee";
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 8500; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const light = rng() < 0.58;
      const a = 0.055 + rng() * 0.16;
      ctx.strokeStyle = light
        ? `rgba(255, 255, 255, ${a})`
        : `rgba(172, 172, 178, ${a})`;
      ctx.lineWidth = 0.45 + rng() * 1.35;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rng() - 0.5) * 4.5, y + 1.4 + rng() * 5.5);
      ctx.stroke();
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(2, 2);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;

    const [bumpCanvas, bumpCtx] = makeCanvas(256, 256);
    bumpCtx.fillStyle = "#8f8f8f";
    bumpCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6500; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const v = rng() < 0.5 ? 205 : 105;
      bumpCtx.strokeStyle = `rgba(${v}, ${v}, ${v}, 0.8)`;
      bumpCtx.lineWidth = 0.6 + rng() * 1.5;
      bumpCtx.beginPath();
      bumpCtx.moveTo(x, y);
      bumpCtx.lineTo(x + (rng() - 0.5) * 3.5, y + 1.5 + rng() * 4.5);
      bumpCtx.stroke();
    }
    const bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(2, 2);

    return { map, bump };
  }

  function makeEnvironmentTexture() {
    const [c, ctx] = makeCanvas(1024, 512);
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, "#04070f");
    gradient.addColorStop(0.4, "#081226");
    gradient.addColorStop(0.52, "#10233d");
    gradient.addColorStop(0.68, "#1a2434");
    gradient.addColorStop(1, "#120f0b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);

    const moonGlow = ctx.createRadialGradient(760, 120, 0, 760, 120, 170);
    moonGlow.addColorStop(0, "rgba(255, 248, 232, 0.9)");
    moonGlow.addColorStop(0.18, "rgba(255, 232, 194, 0.34)");
    moonGlow.addColorStop(1, "rgba(255, 225, 180, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, 1024, 512);

    const horizonGlow = ctx.createLinearGradient(0, 260, 0, 512);
    horizonGlow.addColorStop(0, "rgba(120, 150, 210, 0)");
    horizonGlow.addColorStop(0.6, "rgba(80, 110, 170, 0.16)");
    horizonGlow.addColorStop(1, "rgba(30, 24, 20, 0)");
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 220, 1024, 292);

    const texture = new THREE.CanvasTexture(c);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  function makeMoonTexture() {
    const [c, ctx] = makeCanvas(256, 256);
    const halo = ctx.createRadialGradient(128, 128, 52, 128, 128, 128);
    halo.addColorStop(0, "rgba(240, 245, 255, 0.5)");
    halo.addColorStop(0.45, "rgba(220, 232, 255, 0.14)");
    halo.addColorStop(1, "rgba(210, 225, 255, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 256, 256);

    const disc = ctx.createRadialGradient(108, 104, 8, 128, 128, 84);
    disc.addColorStop(0, "#fffdf4");
    disc.addColorStop(0.6, "#f1ecdf");
    disc.addColorStop(1, "#c9c3b5");
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(128, 128, 82, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 82, 0, TAU);
    ctx.clip();
    for (let i = 0; i < 16; i++) {
      const x = 70 + rand() * 116;
      const y = 70 + rand() * 116;
      const radius = 4 + rand() * 18;
      const crater = ctx.createRadialGradient(x, y, 0, x, y, radius);
      crater.addColorStop(0, `rgba(150, 148, 140, ${0.12 + rand() * 0.16})`);
      crater.addColorStop(1, "rgba(150, 148, 140, 0)");
      ctx.fillStyle = crater;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  }

  /* ============================================================
     Init
     ============================================================ */

  function init() {
    const UP = new THREE.Vector3(0, 1, 0);
    const isMobile =
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 720;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04070f);
    scene.fog = new THREE.FogExp2(0x08111f, 0.019);

    const aspect = window.innerWidth / window.innerHeight;
    const camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 260);
    if (aspect < 0.7) camera.fov = 50;
    else if (aspect < 0.95) camera.fov = 44;
    camera.updateProjectionMatrix();

    const target = new THREE.Vector3(0, 5.0, 0);
    const distance = aspect < 0.7 ? 20.5 : aspect < 0.95 ? 19.5 : 19.2;
    const direction = new THREE.Vector3(0.5, 0.2, 0.84).normalize();
    camera.position.copy(target).addScaledVector(direction, distance);
    camera.lookAt(target);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.enablePan = false;
    controls.minDistance = isMobile ? 11 : 9;
    controls.maxDistance = isMobile ? 32 : 28;
    controls.minPolarAngle = 0.48;
    controls.maxPolarAngle = 1.5;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.32;
    controls.update();

    const pointer = { x: -9999, y: -9999, active: false };
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let pointerIdleTimer = 0;

    /* ---------- environment ---------- */

    const envTexture = makeEnvironmentTexture();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromEquirectangular(envTexture);
    scene.environment = envTarget.texture;
    envTexture.dispose();
    pmrem.dispose();

    /* ---------- shared textures ---------- */

    const warmGlow = makeGlowTexture("255, 214, 160");
    const coolGlow = makeGlowTexture("180, 210, 255");
    const snowflakeTexture = makeSnowflakeTexture();
    const softDot = makeSoftDot("235, 244, 255");

    /* ---------- sky ---------- */

    const skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x02030a) },
        uHorizon: { value: new THREE.Color(0x12233f) },
        uBottom: { value: new THREE.Color(0x050a14) },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vPosition;
        void main() {
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPosition;
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        uniform float uTime;
        void main() {
          float h = normalize(vPosition).y;
          vec3 color = mix(uHorizon, uTop, smoothstep(0.0, 0.6, h));
          color = mix(uBottom, color, smoothstep(-0.35, 0.0, h));

          float az = atan(vPosition.z, vPosition.x);
          float curtain = sin(az * 3.0 + uTime * 0.12) * 0.5 + 0.5;
          curtain *= sin(az * 7.0 - uTime * 0.08 + 1.7) * 0.5 + 0.5;
          curtain *= 0.6 + 0.4 * (sin(az * 5.0 + uTime * 0.18 + 2.0) * 0.5 + 0.5);
          float band = smoothstep(0.08, 0.3, h) * smoothstep(0.85, 0.5, h);
          vec3 aurora = mix(
            vec3(0.05, 0.55, 0.46),
            vec3(0.38, 0.18, 0.65),
            sin(az * 2.0 + uTime * 0.07) * 0.5 + 0.5
          );
          color += aurora * curtain * band * 0.9;

          gl_FragColor = vec4(color, 1.0);
        }
      `
    });

    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), skyMaterial);
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    scene.add(sky);

    function addStars(count, size, opacity, radiusMin, radiusMax) {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const color = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const phi = Math.acos(rr(-0.12, 1));
        const theta = rand() * TAU;
        const radius = rr(radiusMin, radiusMax);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.cos(phi);
        positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

        const warm = rand() < 0.16;
        color.setHSL(warm ? 0.1 : 0.58 + rand() * 0.06, warm ? 0.5 : 0.25, 0.72 + rand() * 0.28);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

      const material = new THREE.PointsMaterial({
        size,
        map: softDot,
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        fog: false,
        toneMapped: false
      });

      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      scene.add(points);
    }

    addStars(isMobile ? 1100 : 1900, 0.42, 0.9, 56, 76);
    addStars(isMobile ? 140 : 240, 1.1, 0.95, 56, 72);

    /* ---------- moon ---------- */

    const forward = new THREE.Vector3().subVectors(target, camera.position).normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    const moonPosition = camera.position
      .clone()
      .addScaledVector(forward, 58)
      .addScaledVector(right, 14)
      .addScaledVector(up, 9);

    const moon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeMoonTexture(),
        color: 0xdfe8fa,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        fog: false,
        toneMapped: false
      })
    );
    moon.position.copy(moonPosition);
    moon.scale.set(2.9, 2.9, 1);
    scene.add(moon);

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coolGlow,
        color: 0xaecbff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false
      })
    );
    moonHalo.position.copy(moonPosition);
    moonHalo.scale.set(10, 10, 1);
    scene.add(moonHalo);

    const backdropGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coolGlow,
        color: 0x6f9bd6,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        toneMapped: false
      })
    );
    backdropGlow.position.set(0, 7, -27);
    backdropGlow.scale.set(34, 26, 1);
    scene.add(backdropGlow);

    const auroraCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(62, 62, 28, 64, 1, true),
      new THREE.MeshBasicMaterial({
        map: makeAuroraTexture(),
        transparent: true,
        opacity: 0.32,
        side: THREE.BackSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false
      })
    );
    auroraCylinder.position.y = 15;
    scene.add(auroraCylinder);

    /* ---------- lights ---------- */

    const hemisphere = new THREE.HemisphereLight(0x8fb4ff, 0x1c130d, 0.75);
    scene.add(hemisphere);

    const moonLight = new THREE.DirectionalLight(0xc4d8ff, 1.7);
    moonLight.position
      .copy(moonPosition)
      .sub(target)
      .normalize()
      .multiplyScalar(34)
      .add(new THREE.Vector3(0, 6, 0));
    moonLight.target.position.set(0, 4, 0);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(isMobile ? 1024 : 1024, isMobile ? 1024 : 1024);
    moonLight.shadow.camera.left = -9;
    moonLight.shadow.camera.right = 9;
    moonLight.shadow.camera.top = 11;
    moonLight.shadow.camera.bottom = -4;
    moonLight.shadow.camera.near = 1;
    moonLight.shadow.camera.far = 70;
    moonLight.shadow.bias = -0.0006;
    moonLight.shadow.normalBias = 0.025;
    scene.add(moonLight);
    scene.add(moonLight.target);

    const warmLights = [];
    [
      [0.0, 2.4, 0.0, 2.3],
      [0.7, 5.4, 0.4, 2.0]
    ].forEach(([x, y, z, intensity], index) => {
      const light = new THREE.PointLight(0xffad66, intensity, 9, 2);
      light.position.set(x, y, z);
      light.userData.base = intensity;
      light.userData.phase = index * 1.9;
      scene.add(light);
      warmLights.push(light);
    });

    /* ---------- ground ---------- */

    const groundTexture = makeSnowGroundTexture();
    const groundBump = groundTexture.clone();
    groundBump.encoding = THREE.LinearEncoding;
    groundBump.needsUpdate = true;

    const snowMaterial = new THREE.MeshPhongMaterial({
      map: groundTexture,
      bumpMap: groundBump,
      bumpScale: 0.06,
      color: 0xd2ddec,
      shininess: 4,
      specular: 0x0a0f18
    });

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), snowMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    const driftMaterial = snowMaterial.clone();
    driftMaterial.color.setHex(0xdde8f6);
    driftMaterial.bumpScale = 0.12;

    const driftGeometry = new THREE.SphereGeometry(1, 20, 12);
    for (let i = 0; i < (isMobile ? 7 : 12); i++) {
      const drift = new THREE.Mesh(driftGeometry, driftMaterial);
      const angle = rand() * TAU;
      const radius = rr(7, 20);
      const sx = rr(1.5, 3.2);
      const sy = rr(0.08, 0.22);
      const sz = rr(1.2, 2.8);
      drift.scale.set(sx, sy, sz);
      drift.position.set(Math.cos(angle) * radius, -sy * 0.45, Math.sin(angle) * radius);
      drift.rotation.y = rand() * TAU;
      drift.castShadow = true;
      drift.receiveShadow = true;
      scene.add(drift);
    }

    const sparkleGeometry = new THREE.BufferGeometry();
    const sparklePositions = new Float32Array((isMobile ? 250 : 550) * 3);
    for (let i = 0; i < sparklePositions.length / 3; i++) {
      sparklePositions[i * 3] = rr(-20, 20);
      sparklePositions[i * 3 + 1] = rr(0.02, 0.12);
      sparklePositions[i * 3 + 2] = rr(-20, 20);
    }
    sparkleGeometry.setAttribute("position", new THREE.BufferAttribute(sparklePositions, 3));
    const sparkleMaterial = new THREE.PointsMaterial({
      size: 0.055,
      map: softDot,
      color: 0xdbe9ff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: true,
      toneMapped: false
    });
    const sparkles = new THREE.Points(sparkleGeometry, sparkleMaterial);
    sparkles.frustumCulled = false;
    scene.add(sparkles);

    /* ---------- contact shadow ---------- */

    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const shadowContext = shadowCanvas.getContext("2d");
    const shadowGradient = shadowContext.createRadialGradient(128, 128, 10, 128, 128, 128);
    shadowGradient.addColorStop(0, "rgba(0, 0, 0, 0.55)");
    shadowGradient.addColorStop(0.42, "rgba(0, 0, 0, 0.28)");
    shadowGradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    shadowContext.fillStyle = shadowGradient;
    shadowContext.fillRect(0, 0, 256, 256);

    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    shadowTexture.encoding = THREE.sRGBEncoding;
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 64),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.55
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.012;
    contactShadow.renderOrder = 1;
    scene.add(contactShadow);

    /* ---------- santa claus ---------- */

    const santaBaseScale = isMobile ? 1.62 : 1.38;
    const santaHoverScale = santaBaseScale + (isMobile ? 0.58 : 0.66);
    const santaBaseX = 4.18;
    const santaBaseZ = -1.45;
    const santaHoverAdvance = isMobile ? 0.8 : 1.05;
    let santaScale = santaBaseScale;
    let santaLift = 0;

    const santaGroup = new THREE.Group();
    santaGroup.position.set(santaBaseX, 0, santaBaseZ);
    santaGroup.rotation.y = Math.atan2(
      camera.position.x - santaBaseX,
      camera.position.z - santaBaseZ
    );
    santaGroup.scale.setScalar(santaBaseScale);
    scene.add(santaGroup);

    // A warm key light travelling with Santa, so the velvet reads at night.
    const santaKeyLight = new THREE.PointLight(0xffc98f, 1.05, 7.5, 2);
    santaKeyLight.position.set(1.35, 3.25, 2.4);
    santaGroup.add(santaKeyLight);

    const velvet = makeVelvetTextures();
    const fur = makeFurTextures();

    const santaRed = new THREE.MeshPhysicalMaterial({
      color: 0xb21630,
      map: velvet.map,
      bumpMap: velvet.bump,
      bumpScale: 0.013,
      roughness: 0.76,
      metalness: 0.02,
      sheen: 0.75,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(0xff5b72),
      envMapIntensity: 0.62
    });
    const santaRedDark = new THREE.MeshStandardMaterial({
      color: 0x650917,
      roughness: 0.7,
      metalness: 0.03
    });
    const santaWhite = new THREE.MeshStandardMaterial({
      color: 0xfff8ef,
      map: fur.map,
      bumpMap: fur.bump,
      bumpScale: 0.018,
      roughness: 0.94,
      metalness: 0
    });
    const santaSkin = new THREE.MeshStandardMaterial({
      color: 0xeab78f,
      roughness: 0.7,
      metalness: 0
    });
    const santaBlack = new THREE.MeshStandardMaterial({
      color: 0x151418,
      roughness: 0.4,
      metalness: 0.18,
      envMapIntensity: 0.8
    });
    const santaGold = new THREE.MeshStandardMaterial({
      color: 0xe2be76,
      metalness: 0.94,
      roughness: 0.26,
      envMapIntensity: 1.15
    });
    const santaNoseMaterial = new THREE.MeshStandardMaterial({
      color: 0xd97777,
      roughness: 0.6
    });
    const santaEyeMaterial = new THREE.MeshStandardMaterial({
      color: 0x241108,
      roughness: 0.5
    });
    const santaMouthMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a0f16,
      roughness: 0.6
    });

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.115, 0.48, 5, 10),
        santaBlack
      );
      leg.position.set(side * 0.18, 0.4, 0);
      leg.castShadow = true;
      santaGroup.add(leg);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.17, 0.4), santaBlack);
      boot.position.set(side * 0.18, 0.115, 0.08);
      boot.castShadow = true;
      santaGroup.add(boot);

      const bootFur = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.032, 6, 16),
        santaWhite
      );
      bootFur.rotation.x = Math.PI / 2;
      bootFur.position.set(side * 0.18, 0.29, 0.02);
      santaGroup.add(bootFur);
    }

    // A rounded coat with a soft belly, built as a lathe so it reads as fabric
    // wrapped around a real body rather than a capsule.
    const coatProfile = [
      new THREE.Vector2(0.0, 0.18),
      new THREE.Vector2(0.455, 0.18),
      new THREE.Vector2(0.48, 0.32),
      new THREE.Vector2(0.45, 0.5),
      new THREE.Vector2(0.43, 0.68),
      new THREE.Vector2(0.44, 0.86),
      new THREE.Vector2(0.44, 1.02),
      new THREE.Vector2(0.42, 1.16),
      new THREE.Vector2(0.39, 1.28),
      new THREE.Vector2(0.35, 1.38),
      new THREE.Vector2(0.28, 1.46),
      new THREE.Vector2(0.19, 1.51),
      new THREE.Vector2(0.0, 1.52)
    ];
    const santaBody = new THREE.Mesh(
      new THREE.LatheGeometry(coatProfile, 48),
      santaRed
    );
    santaBody.scale.z = 0.94;
    santaBody.castShadow = true;
    santaBody.receiveShadow = true;
    santaGroup.add(santaBody);

    // Shoulder volume, so the coat is not a barrel with arms stuck on.
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 18, 14),
        santaRed
      );
      shoulder.position.set(side * 0.34, 1.37, 0);
      shoulder.scale.set(1.08, 0.86, 0.96);
      shoulder.castShadow = true;
      santaGroup.add(shoulder);
    }

    const santaFurBottom = new THREE.Mesh(
      new THREE.TorusGeometry(0.47, 0.052, 10, 40),
      santaWhite
    );
    santaFurBottom.rotation.x = Math.PI / 2;
    santaFurBottom.position.y = 0.18;
    santaFurBottom.scale.z = 0.94;
    santaGroup.add(santaFurBottom);

    const santaBelt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.455, 0.455, 0.13, 32),
      santaBlack
    );
    santaBelt.position.y = 0.8;
    santaBelt.scale.z = 0.94;
    santaGroup.add(santaBelt);

    const santaBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.04), santaGold);
    santaBuckle.position.set(0, 0.8, 0.44);
    santaGroup.add(santaBuckle);

    const santaBuckleInset = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.07, 0.045),
      santaRedDark
    );
    santaBuckleInset.position.set(0, 0.8, 0.443);
    santaGroup.add(santaBuckleInset);

    // Curved centre seam and real buttons that follow the coat.
    const placketCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.06, 1.49, 0.26),
      new THREE.Vector3(0.07, 1.28, 0.36),
      new THREE.Vector3(0.08, 1.02, 0.42),
      new THREE.Vector3(0.09, 0.72, 0.428),
      new THREE.Vector3(0.1, 0.28, 0.462)
    ]);
    const santaPlacket = new THREE.Mesh(
      new THREE.TubeGeometry(placketCurve, 26, 0.011, 5, false),
      santaRedDark
    );
    santaGroup.add(santaPlacket);

    for (let i = 0; i < 4; i++) {
      const p = placketCurve.getPoint(0.24 + i * 0.155);
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 10), santaGold);
      button.position.copy(p).add(new THREE.Vector3(0.075, 0, 0.012));
      santaGroup.add(button);
    }

    function makeSantaArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.455, 1.42, 0);

      const sleeve = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.105, 0.5, 5, 10),
        santaRed
      );
      sleeve.position.y = -0.29;
      sleeve.castShadow = true;
      pivot.add(sleeve);

      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.117, 0.038, 8, 18),
        santaWhite
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.59;
      pivot.add(cuff);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 12), santaSkin);
      hand.scale.set(0.9, 1.18, 0.82);
      hand.position.y = -0.66;
      hand.castShadow = true;
      pivot.add(hand);

      const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), santaSkin);
      thumb.position.set(side * 0.061, -0.615, 0.052);
      thumb.castShadow = true;
      pivot.add(thumb);

      santaGroup.add(pivot);
      return pivot;
    }

    const santaRightArm = makeSantaArm(-1);
    const santaLeftArm = makeSantaArm(1);
    santaLeftArm.rotation.z = -0.1;

    const santaHead = new THREE.Group();
    santaHead.position.set(0, 1.9, 0);
    santaGroup.add(santaHead);

    // A soft neck gives the portrait a place to sit instead of a floating mask.
    const santaNeck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.17, 0.4, 16),
      santaSkin
    );
    santaNeck.position.set(0, 1.67, 0);
    santaNeck.castShadow = true;
    santaGroup.add(santaNeck);

    // The old sculpted face is only a fallback if the portrait cannot load.
    const santaFaceGroup = new THREE.Group();
    santaFaceGroup.visible = false;
    santaHead.add(santaFaceGroup);

    const santaFace = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), santaSkin);
    santaFace.castShadow = true;
    santaFaceGroup.add(santaFace);

    const santaBeard = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), santaWhite);
    santaBeard.scale.set(1.05, 1.05, 0.7);
    santaBeard.position.set(0, -0.17, 0.16);
    santaBeard.castShadow = true;
    santaFaceGroup.add(santaBeard);

    for (const side of [-1, 1]) {
      const mustache = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), santaWhite);
      mustache.scale.set(0.14, 0.04, 0.075);
      mustache.position.set(side * 0.09, 0.02, 0.36);
      mustache.rotation.z = side * 0.2;
      santaFaceGroup.add(mustache);

      const eyebrow = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), santaWhite);
      eyebrow.scale.set(0.1, 0.025, 0.03);
      eyebrow.position.set(side * 0.09, 0.22, 0.28);
      santaFaceGroup.add(eyebrow);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), santaEyeMaterial);
      eye.position.set(side * 0.09, 0.17, 0.28);
      santaFaceGroup.add(eye);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), santaNoseMaterial);
      cheek.scale.z = 0.4;
      cheek.position.set(side * 0.16, 0.05, 0.33);
      santaFaceGroup.add(cheek);

      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), santaSkin);
      ear.position.set(side * 0.29, 0.05, -0.02);
      santaFaceGroup.add(ear);

      const hair = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), santaWhite);
      hair.scale.set(0.08, 0.1, 0.08);
      hair.position.set(side * 0.27, 0.12, -0.02);
      santaFaceGroup.add(hair);
    }

    const santaNose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), santaNoseMaterial);
    santaNose.position.set(0, 0.055, 0.37);
    santaFaceGroup.add(santaNose);

    const santaMouth = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), santaMouthMaterial);
    santaMouth.scale.set(0.085, 0.026, 0.028);
    santaMouth.position.set(0, -0.055, 0.39);
    santaFaceGroup.add(santaMouth);

    const santaHatBrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.335, 0.065, 10, 36),
      santaWhite
    );
    santaHatBrim.rotation.x = Math.PI / 2;
    santaHatBrim.position.y = 0.18;
    santaHatBrim.castShadow = true;
    santaHead.add(santaHatBrim);

    const santaHatGeometry = new THREE.ConeGeometry(0.345, 0.62, 28, 10, true);
    santaHatGeometry.translate(0, 0.31, 0);
    const santaHatPositions = santaHatGeometry.attributes.position;
    for (let i = 0; i < santaHatPositions.count; i++) {
      const x = santaHatPositions.getX(i);
      const y = santaHatPositions.getY(i);
      const z = santaHatPositions.getZ(i);
      const t = THREE.MathUtils.clamp(y / 0.62, 0, 1);
      const bend = t * t;
      santaHatPositions.setX(i, x + bend * 0.22);
      santaHatPositions.setZ(i, z + bend * 0.07);
    }
    santaHatGeometry.computeVertexNormals();

    const santaHat = new THREE.Mesh(santaHatGeometry, santaRed);
    santaHat.position.y = 0.18;
    santaHat.castShadow = true;
    santaHead.add(santaHat);

    const santaPom = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), santaWhite);
    santaPom.scale.set(1.08, 0.9, 1.08);
    santaPom.position.set(0.23, 0.815, 0.07);
    santaPom.castShadow = true;
    santaHead.add(santaPom);

    // Fluffy fur collar around the neckline; it hides the bottom edge of
    // the portrait without putting a white bar across the chest.
    const santaCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.285, 0.07, 12, 40),
      santaWhite
    );
    santaCollar.rotation.x = Math.PI / 2;
    santaCollar.position.y = 1.49;
    santaCollar.scale.z = 0.95;
    santaCollar.castShadow = true;
    santaGroup.add(santaCollar);

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.055, 0.2, 8, 14),
        santaWhite
      );
      lapel.position.set(side * 0.19, 1.47, 0.28);
      lapel.rotation.z = side * 0.75;
      lapel.rotation.x = -0.25;
      lapel.castShadow = true;
      santaGroup.add(lapel);
    }

    const santaShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 32),
      new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.55
      })
    );
    santaShadow.rotation.x = -Math.PI / 2;
    santaShadow.position.set(santaGroup.position.x, 0.014, santaGroup.position.z);
    santaShadow.renderOrder = 1;
    scene.add(santaShadow);

    // The user's own face, kept as a still photograph (never morphed or
    // cartoonised) and placed on a subtly curved card on the 3D body.
    let santaPortrait = null;
    const portraitLoader = new THREE.TextureLoader();
    portraitLoader.load(
      window.SANTA_FACE_DATA || "santa-face.webp",
      (texture) => {
        texture.encoding = THREE.sRGBEncoding;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;

        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.025,
          depthWrite: true,
          toneMapped: false,
          color: 0xf1e0d1,
          side: THREE.DoubleSide
        });

        const portraitWidth = 0.67;
        const portraitHeight =
          portraitWidth * (texture.image.height / texture.image.width);
        const portraitGeometry = new THREE.PlaneGeometry(
          portraitWidth,
          portraitHeight,
          24,
          2
        );
        const positions = portraitGeometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const nx = positions.getX(i) / (portraitWidth * 0.5);
          positions.setZ(i, -0.055 * nx * nx);
        }
        portraitGeometry.computeVertexNormals();

        santaPortrait = new THREE.Mesh(portraitGeometry, material);
        santaPortrait.position.set(0, 0.3 - portraitHeight * 0.5, 0.285);
        santaPortrait.renderOrder = 3;
        santaHead.add(santaPortrait);
      },
      undefined,
      () => {
        santaFaceGroup.visible = true;
      }
    );

    /* ---------- tree ---------- */

    const treeGroup = new THREE.Group();
    scene.add(treeGroup);

    // A simple shadow caster approximating the tree canopy,
    // so the detailed needles do not have to be rendered into the shadow map.
    const canopyShadow = new THREE.Mesh(
      new THREE.ConeGeometry(2.9, 7.7, 18, 1, true),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    );
    canopyShadow.position.y = 4.85;
    canopyShadow.castShadow = true;
    canopyShadow.receiveShadow = false;
    treeGroup.add(canopyShadow);

    const treeBaseY = 0.98;
    const treeTopY = 9.0;
    const treeHeight = treeTopY - treeBaseY;
    const maxRadius = 3.15;
    const levels = isMobile ? 34 : 44;
    const branchesBottom = isMobile ? 8 : 11;
    const branchesTop = isMobile ? 5 : 6;

    const radiusAt = (y) => {
      const t = THREE.MathUtils.clamp((y - treeBaseY) / treeHeight, 0, 1);
      return maxRadius * Math.pow(1 - t, 0.88);
    };

    const barkTexture = makeBarkTexture();
    const barkMaterial = new THREE.MeshPhongMaterial({
      map: barkTexture,
      color: 0xffffff,
      bumpMap: barkTexture,
      bumpScale: 0.04,
      shininess: 2,
      specular: 0x000000
    });

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.34, 1.75, 12, 4),
      barkMaterial
    );
    trunk.position.y = 0.875;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    for (let i = 0; i < 5; i++) {
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 0.7, 6), barkMaterial);
      root.position.set(0, 0.2, 0);
      root.rotation.y = (i / 5) * TAU;
      root.rotation.z = -0.9;
      root.position.x = Math.cos(root.rotation.y) * 0.2;
      root.position.z = Math.sin(root.rotation.y) * 0.2;
      root.castShadow = true;
      treeGroup.add(root);
    }

    const needleGeometry = new THREE.ConeGeometry(0.052, 1, 4, 1, true);
    needleGeometry.translate(0, 0.5, 0);

    const needleMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      shininess: 5,
      specular: 0x0a140c,
      emissive: 0x030805
    });

    const maxNeedles = isMobile ? 30000 : 90000;
    const needles = new THREE.InstancedMesh(needleGeometry, needleMaterial, maxNeedles);
    needles.castShadow = false;
    needles.receiveShadow = true;
    needles.frustumCulled = false;
    treeGroup.add(needles);

    const coreSegments = [];
    const snowClumpMatrices = [];
    const dummy = new THREE.Object3D();
    const needleColor = new THREE.Color();
    let needleIndex = 0;

    function addNeedle(position, direction, length, thickness, color) {
      if (needleIndex >= maxNeedles) return;
      dummy.position.copy(position);
      dummy.quaternion.setFromUnitVectors(UP, direction);
      dummy.scale.set(thickness, length, thickness);
      dummy.updateMatrix();
      needles.setMatrixAt(needleIndex, dummy.matrix);
      needleColor.copy(color).convertSRGBToLinear();
      needles.setColorAt(needleIndex, needleColor);
      needleIndex++;
    }

    for (let level = 0; level < levels; level++) {
      const t = level / (levels - 1);
      const y = treeBaseY + t * treeHeight;
      const levelRadius = radiusAt(y);
      const count = Math.round(THREE.MathUtils.lerp(branchesBottom, branchesTop, t));
      const angleOffset = level * 2.39996;

      for (let b = 0; b < count; b++) {
        const angle = angleOffset + (b / count) * TAU + rr(-0.2, 0.2);
        const branchLength = levelRadius * rr(0.74, 1.14) + 0.22;
        const droop = rr(0.08, 0.28) * (1 - t * 0.55) * branchLength * 0.5;

        const start = new THREE.Vector3(Math.cos(angle) * 0.12, y, Math.sin(angle) * 0.12);
        const tip = new THREE.Vector3(
          Math.cos(angle) * branchLength,
          y - droop,
          Math.sin(angle) * branchLength
        );
        const control = new THREE.Vector3(
          Math.cos(angle) * branchLength * 0.58,
          y + rr(0.02, 0.13),
          Math.sin(angle) * branchLength * 0.58
        );

        const curve = new THREE.QuadraticBezierCurve3(start, control, tip);
        const outward = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();

        let previous = curve.getPoint(0.45);
        for (let s = 2; s <= 4; s++) {
          const point = curve.getPoint(s / 4);
          coreSegments.push([previous.clone(), point.clone(), 0.021 * (1 - s / 5)]);
          previous = point;
        }

        const samples = Math.round(isMobile ? rr(14, 20) : rr(16, 24));
        for (let s = 0; s <= samples; s++) {
          const u = 0.1 + 0.9 * (s / samples);
          const point = curve.getPoint(u);
          const tangent = curve.getTangent(u).normalize();
          const needlesHere = isMobile
            ? rand() < 0.5 ? 4 : 5
            : rand() < 0.45 ? 5 : 6;

          for (let k = 0; k < needlesHere; k++) {
            const jitter = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
            const direction = new THREE.Vector3()
              .addScaledVector(outward, rr(0.55, 0.95))
              .addScaledVector(tangent, rr(-0.32, 0.32))
              .addScaledVector(UP, rr(-0.24, 0.42) * (1 - t * 0.4))
              .addScaledVector(jitter, 0.34)
              .normalize();

            const length = rr(0.16, 0.32) * (0.85 + levelRadius * 0.06);
            const thickness = rr(0.6, 1.15);
            const isDead = rand() < 0.035;

            if (isDead) needleColor.setHSL(0.08, 0.42, 0.14 + rand() * 0.07);
            else {
              needleColor.setHSL(
                0.305 + rand() * 0.05,
                0.4 + rand() * 0.25,
                0.075 + rand() * 0.115
              );
            }

            addNeedle(point, direction, length, thickness, needleColor);
          }

          if (u > 0.38 && rand() < 0.09 && snowClumpMatrices.length < (isMobile ? 120 : 260)) {
            dummy.position.set(point.x, point.y + 0.045, point.z);
            dummy.quaternion.setFromEuler(
              new THREE.Euler(rr(-0.3, 0.3), rand() * TAU, rr(-0.3, 0.3))
            );
            const sx = rr(0.035, 0.08);
            dummy.scale.set(sx, rr(0.018, 0.04), sx * rr(0.8, 1.3));
            dummy.updateMatrix();
            snowClumpMatrices.push(dummy.matrix.clone());
          }
        }
      }
    }

    // a soft leader at the very top
    for (let i = 0; i < (isMobile ? 40 : 90); i++) {
      const y = rr(8.55, 9.35);
      const angle = rand() * TAU;
      const radius = rr(0.03, 0.16);
      const point = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const direction = new THREE.Vector3(
        Math.cos(angle) * rr(0.4, 0.9),
        rr(0.2, 0.9),
        Math.sin(angle) * rr(0.4, 0.9)
      ).normalize();
      needleColor.setHSL(0.31 + rand() * 0.04, 0.5 + rand() * 0.2, 0.12 + rand() * 0.12);
      addNeedle(point, direction, rr(0.18, 0.34), rr(0.7, 1.1), needleColor);
    }

    // fill the central axis so the tree reads as solid from every angle
    for (let i = 0; i < (isMobile ? 900 : 2200); i++) {
      const y = rr(1.1, 9.0);
      const angle = rand() * TAU;
      const radius = rr(0.01, 0.14);
      const point = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const direction = new THREE.Vector3(
        Math.cos(angle) * rr(0.2, 0.8) + rr(-0.4, 0.4),
        rr(-0.15, 0.9),
        Math.sin(angle) * rr(0.2, 0.8) + rr(-0.4, 0.4)
      ).normalize();
      needleColor.setHSL(0.305 + rand() * 0.05, 0.42 + rand() * 0.22, 0.07 + rand() * 0.1);
      addNeedle(point, direction, rr(0.1, 0.22), rr(0.6, 1.0), needleColor);
    }

    needles.count = needleIndex;
    needles.instanceMatrix.needsUpdate = true;
    if (needles.instanceColor) needles.instanceColor.needsUpdate = true;

    /* ---------- branch cores ---------- */

    const coreGeometry = new THREE.CylinderGeometry(1, 0.72, 1, 5);
    const coreMaterial = new THREE.MeshLambertMaterial({
      color: 0x1b120a
    });
    const cores = new THREE.InstancedMesh(coreGeometry, coreMaterial, coreSegments.length);
    cores.castShadow = false;
    cores.receiveShadow = true;
    cores.frustumCulled = false;
    coreSegments.forEach(([a, b, radius], index) => {
      const direction = new THREE.Vector3().subVectors(b, a);
      const length = direction.length();
      dummy.position.copy(a).add(b).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(UP, direction.normalize());
      dummy.scale.set(radius, length, radius);
      dummy.updateMatrix();
      cores.setMatrixAt(index, dummy.matrix);
    });
    cores.instanceMatrix.needsUpdate = true;
    treeGroup.add(cores);

    /* ---------- snow clumps ---------- */

    const clumpGeometry = new THREE.SphereGeometry(1, 8, 6);
    const clumpMaterial = new THREE.MeshLambertMaterial({
      color: 0xe9f1ff
    });
    const clumps = new THREE.InstancedMesh(clumpGeometry, clumpMaterial, snowClumpMatrices.length);
    clumps.castShadow = false;
    clumps.receiveShadow = true;
    clumps.frustumCulled = false;
    snowClumpMatrices.forEach((matrix, index) => clumps.setMatrixAt(index, matrix));
    clumps.instanceMatrix.needsUpdate = true;
    treeGroup.add(clumps);

    /* ---------- ornaments ---------- */

    const ornamentMaterials = [
      new THREE.MeshPhysicalMaterial({
        color: 0xe5a92c,
        emissive: 0x1a1000,
        roughness: 0.2,
        metalness: 0.95,
        clearcoat: 0.5,
        envMapIntensity: 1.4
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x1f4fbf,
        emissive: 0x000a1a,
        roughness: 0.18,
        metalness: 0.35,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.3
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x128a53,
        emissive: 0x001008,
        roughness: 0.2,
        metalness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.07,
        envMapIntensity: 1.2
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x0e9e98,
        emissive: 0x001818,
        roughness: 0.18,
        metalness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.25
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0xdfe7f0,
        emissive: 0x0a0f14,
        roughness: 0.12,
        metalness: 1,
        envMapIntensity: 1.5
      }),
      new THREE.MeshPhysicalMaterial({
        color: 0x9b0f1f,
        emissive: 0x0e0002,
        roughness: 0.42,
        metalness: 0.05,
        clearcoat: 0.2,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.7
      })
    ];

    const ornamentGeometry = new THREE.SphereGeometry(1, 16, 12);
    const ornamentMatrices = ornamentMaterials.map(() => []);
    const capMatrices = [];
    const threadMatrices = [];
    const ornamentData = [];
    const ornamentCount = isMobile ? 38 : 62;

    for (let i = 0; i < ornamentCount; i++) {
      const t = rr(0.06, 0.92);
      const y = treeBaseY + t * treeHeight;
      const radius = radiusAt(y) * 0.94 + 0.12;
      const angle = rand() * TAU;
      const size = rr(0.11, 0.19);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const materialIndex = (() => {
        const pick = rand();
        if (pick < 0.2) return 0;
        if (pick < 0.38) return 1;
        if (pick < 0.54) return 2;
        if (pick < 0.69) return 3;
        if (pick < 0.83) return 4;
        return 5;
      })();

      dummy.position.set(x, y - 0.02, z);
      dummy.quaternion.identity();
      dummy.scale.set(size, size, size);
      dummy.updateMatrix();
      const sphereBase = dummy.matrix.clone();
      const groupIndex = ornamentMatrices[materialIndex].length;
      ornamentMatrices[materialIndex].push(sphereBase);

      dummy.position.set(x, y - 0.02 + size * 0.94, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      const capBase = dummy.matrix.clone();
      capMatrices.push(capBase);

      dummy.position.set(x, y - 0.02 + size * 0.94 + 0.065, z);
      dummy.updateMatrix();
      const threadBase = dummy.matrix.clone();
      threadMatrices.push(threadBase);

      const center = new THREE.Vector3(x, y - 0.02, z);
      const anchor = new THREE.Vector3(x, y - 0.02 + size * 0.94 + 0.13, z);

      ornamentData.push({
        materialIndex,
        groupIndex,
        capIndex: capMatrices.length - 1,
        threadIndex: threadMatrices.length - 1,
        sphereBase,
        capBase,
        threadBase,
        center,
        anchor,
        phase: rand() * TAU,
        energy: 0,
        wasActive: false,
        sphereMesh: null,
        sphereIndex: groupIndex
      });
    }

    const ornamentMeshes = [];
    ornamentMatrices.forEach((matrices, index) => {
      if (!matrices.length) return;
      const mesh = new THREE.InstancedMesh(ornamentGeometry, ornamentMaterials[index], matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      treeGroup.add(mesh);
      ornamentMeshes[index] = mesh;
    });
    ornamentData.forEach((data) => {
      data.sphereMesh = ornamentMeshes[data.materialIndex];
    });

    const capMaterial = new THREE.MeshStandardMaterial({
      color: 0xb99352,
      metalness: 0.9,
      roughness: 0.3,
      envMapIntensity: 1
    });
    const capGeometry = new THREE.CylinderGeometry(0.032, 0.032, 0.045, 8);
    const caps = new THREE.InstancedMesh(capGeometry, capMaterial, capMatrices.length);
    capMatrices.forEach((matrix, i) => caps.setMatrixAt(i, matrix));
    caps.instanceMatrix.needsUpdate = true;
    caps.castShadow = true;
    caps.frustumCulled = false;
    treeGroup.add(caps);

    const threadMaterial = new THREE.MeshStandardMaterial({
      color: 0x8a6b3d,
      metalness: 0.6,
      roughness: 0.45
    });
    const threadGeometry = new THREE.CylinderGeometry(0.0035, 0.0035, 0.13, 4);
    const threads = new THREE.InstancedMesh(threadGeometry, threadMaterial, threadMatrices.length);
    threadMatrices.forEach((matrix, i) => threads.setMatrixAt(i, matrix));
    threads.instanceMatrix.needsUpdate = true;
    threads.frustumCulled = false;
    treeGroup.add(threads);

    /* ---------- hanging decorations ---------- */

    const hangingData = [];
    const threadMaterialHang = new THREE.MeshStandardMaterial({
      color: 0xd8b878,
      metalness: 0.45,
      roughness: 0.5
    });
    const gingerMaterial = new THREE.MeshStandardMaterial({
      color: 0x9a5a2e,
      roughness: 0.84,
      metalness: 0
    });
    const icingMaterial = new THREE.MeshStandardMaterial({
      color: 0xfff5e4,
      roughness: 0.55,
      metalness: 0
    });
    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0x241108,
      roughness: 0.6
    });
    const candyMaterial = new THREE.MeshStandardMaterial({
      map: makeCandyTexture(),
      roughness: 0.32,
      metalness: 0.05
    });

    function hangingThread(length) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.004, length, 4),
        threadMaterialHang
      );
      mesh.position.y = -length / 2;
      return mesh;
    }

    function buildCandyCane() {
      const root = new THREE.Group();
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.16, 0.02, 0),
        new THREE.Vector3(0.12, 0.1, 0),
        new THREE.Vector3(0.04, 0.12, 0),
        new THREE.Vector3(0, 0.07, 0),
        new THREE.Vector3(0, -0.1, 0),
        new THREE.Vector3(0, -0.55, 0)
      ]);
      const cane = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 48, 0.035, 6, false),
        candyMaterial
      );
      cane.castShadow = true;
      root.add(cane);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.035, 0.008, 5, 14),
        threadMaterialHang
      );
      ring.position.set(0.16, 0.02, 0);
      root.add(ring);
      return { root };
    }

    function buildGingerbread() {
      const root = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.1, 0.14, 4, 10),
        gingerMaterial
      );
      body.scale.z = 0.45;
      body.position.y = -0.32;
      body.castShadow = true;
      root.add(body);

      const headPivot = new THREE.Group();
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 16, 12),
        gingerMaterial
      );
      head.scale.set(1, 1, 0.45);
      head.position.y = -0.095;
      head.castShadow = true;
      headPivot.add(head);

      const eyeGeometry = new THREE.SphereGeometry(0.012, 6, 6);
      const eyeLeft = new THREE.Mesh(eyeGeometry, eyeMaterial);
      eyeLeft.position.set(-0.032, -0.1, 0.045);
      headPivot.add(eyeLeft);
      const eyeRight = new THREE.Mesh(eyeGeometry, eyeMaterial);
      eyeRight.position.set(0.032, -0.1, 0.045);
      headPivot.add(eyeRight);

      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.03, 0.006, 5, 12, Math.PI),
        icingMaterial
      );
      smile.rotation.z = Math.PI;
      smile.position.set(0, -0.15, 0.045);
      headPivot.add(smile);
      root.add(headPivot);

      const armGeometry = new THREE.CapsuleGeometry(0.04, 0.1, 4, 8);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.1, -0.27, 0);
      const rightArmMesh = new THREE.Mesh(armGeometry, gingerMaterial);
      rightArmMesh.position.y = -0.08;
      rightArmMesh.rotation.z = 0.35;
      rightArmMesh.scale.z = 0.45;
      rightArmMesh.castShadow = true;
      rightArm.add(rightArmMesh);
      const rightCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.008, 5, 10),
        icingMaterial
      );
      rightCuff.position.set(0.045, -0.13, 0);
      rightCuff.rotation.x = Math.PI / 2;
      rightArm.add(rightCuff);
      root.add(rightArm);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.1, -0.27, 0);
      const leftArmMesh = new THREE.Mesh(armGeometry, gingerMaterial);
      leftArmMesh.position.y = -0.08;
      leftArmMesh.rotation.z = -0.35;
      leftArmMesh.scale.z = 0.45;
      leftArmMesh.castShadow = true;
      leftArm.add(leftArmMesh);
      const leftCuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.042, 0.008, 5, 10),
        icingMaterial
      );
      leftCuff.position.set(-0.045, -0.13, 0);
      leftCuff.rotation.x = Math.PI / 2;
      leftArm.add(leftCuff);
      root.add(leftArm);

      const legGeometry = new THREE.CapsuleGeometry(0.045, 0.1, 4, 8);

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.055, -0.46, 0);
      const leftLegMesh = new THREE.Mesh(legGeometry, gingerMaterial);
      leftLegMesh.position.y = -0.07;
      leftLegMesh.scale.z = 0.45;
      leftLegMesh.castShadow = true;
      leftLeg.add(leftLegMesh);
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.055, -0.46, 0);
      const rightLegMesh = new THREE.Mesh(legGeometry, gingerMaterial);
      rightLegMesh.position.y = -0.07;
      rightLegMesh.scale.z = 0.45;
      rightLegMesh.castShadow = true;
      rightLeg.add(rightLegMesh);
      root.add(rightLeg);

      for (let i = 0; i < 3; i++) {
        const button = new THREE.Mesh(
          new THREE.SphereGeometry(0.013, 6, 6),
          icingMaterial
        );
        button.position.set(0, -0.24 - i * 0.055, 0.047);
        root.add(button);
      }

      return { root, headPivot, rightArm, leftArm, leftLeg, rightLeg };
    }

    function buildGiftOrnament(baseColor, ribbonColor) {
      const root = new THREE.Group();
      const boxGroup = new THREE.Group();
      boxGroup.position.y = -0.08;
      root.add(boxGroup);

      const boxMaterial = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: 0.48,
        metalness: 0.1
      });
      const ribbonMaterial = new THREE.MeshStandardMaterial({
        color: ribbonColor,
        metalness: 0.45,
        roughness: 0.3
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), boxMaterial);
      box.castShadow = true;
      box.receiveShadow = true;
      boxGroup.add(box);

      const frontStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.16, 0.01),
        ribbonMaterial
      );
      frontStrip.position.set(0, 0, 0.111);
      boxGroup.add(frontStrip);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.08, -0.11);
      boxGroup.add(lidPivot);

      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.23), boxMaterial);
      lid.position.set(0, 0.02, 0.11);
      lid.castShadow = true;
      lidPivot.add(lid);

      const lidStripA = new THREE.Mesh(
        new THREE.BoxGeometry(0.25, 0.012, 0.045),
        ribbonMaterial
      );
      lidStripA.position.set(0, 0.042, 0.11);
      lidPivot.add(lidStripA);

      const lidStripB = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.012, 0.23),
        ribbonMaterial
      );
      lidStripB.position.set(0, 0.042, 0.11);
      lidPivot.add(lidStripB);

      const bowGroup = new THREE.Group();
      const bowGeometry = new THREE.TorusGeometry(0.035, 0.009, 5, 12);
      const bowA = new THREE.Mesh(bowGeometry, ribbonMaterial);
      bowA.rotation.x = Math.PI / 2;
      bowA.rotation.z = -0.5;
      bowA.position.x = -0.025;
      bowGroup.add(bowA);
      const bowB = new THREE.Mesh(bowGeometry, ribbonMaterial);
      bowB.rotation.x = Math.PI / 2;
      bowB.rotation.z = 0.5;
      bowB.position.x = 0.025;
      bowGroup.add(bowB);
      bowGroup.position.set(0, 0.055, 0.11);
      lidPivot.add(bowGroup);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlow,
          color: 0xffd9a0,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false
        })
      );
      glow.scale.set(0.7, 0.7, 1);
      glow.position.set(0, 0.12, 0);
      boxGroup.add(glow);

      return { root, lidPivot, glow };
    }

    function buildBow() {
      const root = new THREE.Group();
      const ribbon = new THREE.MeshStandardMaterial({
        color: 0xa3101f,
        roughness: 0.5,
        metalness: 0.05
      });

      const loopGeometry = new THREE.TorusGeometry(0.085, 0.022, 6, 16);
      const loopLeft = new THREE.Mesh(loopGeometry, ribbon);
      loopLeft.rotation.x = Math.PI / 2;
      loopLeft.rotation.z = -0.5;
      loopLeft.position.set(-0.055, 0, 0);
      root.add(loopLeft);

      const loopRight = new THREE.Mesh(loopGeometry, ribbon);
      loopRight.rotation.x = Math.PI / 2;
      loopRight.rotation.z = 0.5;
      loopRight.position.set(0.055, 0, 0);
      root.add(loopRight);

      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), ribbon);
      knot.position.set(0, 0, 0);
      root.add(knot);

      const tailGeometry = new THREE.BoxGeometry(0.05, 0.17, 0.012);
      const tailLeft = new THREE.Mesh(tailGeometry, ribbon);
      tailLeft.position.set(-0.05, -0.12, 0);
      tailLeft.rotation.z = 0.18;
      root.add(tailLeft);

      const tailRight = new THREE.Mesh(tailGeometry, ribbon);
      tailRight.position.set(0.05, -0.12, 0);
      tailRight.rotation.z = -0.18;
      root.add(tailRight);

      return { root };
    }

    const hangingSpecs = [
      { type: "candy", count: isMobile ? 5 : 9 },
      { type: "ginger", count: isMobile ? 3 : 6 },
      { type: "gift", count: isMobile ? 3 : 6 },
      { type: "bow", count: isMobile ? 2 : 4 }
    ];
    const giftOrnamentColors = [
      [0x9e1626, 0xd8b878],
      [0x1f4f9e, 0xfff1d2],
      [0x1f7a4d, 0xe5c76b],
      [0xb07a24, 0xfff1d2],
      [0xdfe7f0, 0xb3122e]
    ];

    for (const spec of hangingSpecs) {
      for (let i = 0; i < spec.count; i++) {
        const t = rr(0.14, 0.86);
        const y = treeBaseY + t * treeHeight;
        const radius = radiusAt(y) * rr(0.96, 1.03) + 0.17;
        const angle = rand() * TAU;
        const anchor = new THREE.Vector3(
          Math.cos(angle) * radius,
          y + rr(0.02, 0.12),
          Math.sin(angle) * radius
        );

        const hook = new THREE.Group();
        hook.position.copy(anchor);
        const baseRotY = Math.PI / 2 - angle;
        hook.rotation.y = baseRotY;

        const threadLength = spec.type === "ginger" ? 0.14 : 0.16;
        hook.add(hangingThread(threadLength));

        let item;
        let parts = null;

        if (spec.type === "candy") {
          item = buildCandyCane().root;
        } else if (spec.type === "ginger") {
          const built = buildGingerbread();
          item = built.root;
          parts = built;
        } else if (spec.type === "bow") {
          item = buildBow().root;
        } else {
          const colors = giftOrnamentColors[(rand() * giftOrnamentColors.length) | 0];
          const built = buildGiftOrnament(colors[0], colors[1]);
          item = built.root;
          parts = built;
        }

        item.position.y = -threadLength;
        hook.add(item);
        treeGroup.add(hook);

        hangingData.push({
          type: spec.type,
          hook,
          item,
          itemBaseY: -threadLength,
          parts,
          baseRotY,
          phase: rand() * TAU,
          energy: 0,
          center: anchor.clone().add(new THREE.Vector3(0, -0.38, 0))
        });
      }
    }

    /* ---------- holly accents ---------- */

    const hollyBerryMaterial = new THREE.MeshStandardMaterial({
      color: 0xb3122e,
      roughness: 0.4,
      metalness: 0.05
    });
    const hollyLeafMaterial = new THREE.MeshStandardMaterial({
      color: 0x1f6b3a,
      roughness: 0.8,
      metalness: 0
    });
    const hollyCount = isMobile ? 2 : 4;

    for (let i = 0; i < hollyCount; i++) {
      const t = rr(0.22, 0.82);
      const y = treeBaseY + t * treeHeight;
      const radius = radiusAt(y) * rr(0.98, 1.04) + 0.14;
      const angle = rand() * TAU;
      const cluster = new THREE.Group();
      cluster.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      cluster.rotation.y = Math.PI / 2 - angle;

      for (let k = 0; k < 3; k++) {
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(1, 6, 4),
          hollyLeafMaterial
        );
        leaf.scale.set(0.06, 0.012, 0.12);
        leaf.position.set(
          Math.cos(k * 2.1) * 0.035,
          0.005,
          Math.sin(k * 2.1) * 0.035
        );
        leaf.rotation.y = k * 2.1;
        leaf.rotation.z = 0.25;
        cluster.add(leaf);
      }

      for (let k = 0; k < 4; k++) {
        const berry = new THREE.Mesh(
          new THREE.SphereGeometry(0.026, 8, 6),
          hollyBerryMaterial
        );
        berry.position.set(
          Math.cos(k * 1.57 + 0.4) * 0.045,
          0.02,
          Math.sin(k * 1.57 + 0.4) * 0.045
        );
        berry.castShadow = true;
        cluster.add(berry);
      }

      treeGroup.add(cluster);
    }

    /* ---------- fairy lights ---------- */

    const lightCount = isMobile ? 180 : 300;
    const lightPositions = [];
    const lightColors = [];
    const lightPhases = [];
    const lightColor = new THREE.Color();

    const lightPalette = [0xffd9a0, 0xffc47a, 0xfff1d2, 0xffb070, 0xff8a5c, 0x9fd3ff];

    for (let i = 0; i < lightCount; i++) {
      const t = i / (lightCount - 1);
      const y = 1.2 + t * 7.45;
      const angle = t * TAU * 7.2 + rr(-0.08, 0.08);
      const radius = radiusAt(y) * rr(0.86, 1.0) + 0.13;
      const x = Math.cos(angle) * radius + rr(-0.04, 0.04);
      const z = Math.sin(angle) * radius + rr(-0.04, 0.04);
      lightPositions.push(x, y + rr(-0.06, 0.06), z);

      const hex = lightPalette[(rand() * lightPalette.length) | 0];
      lightColor.setHex(hex);
      lightColors.push(lightColor.r, lightColor.g, lightColor.b);
      lightPhases.push(rand() * TAU);
    }

    const bulbGeometry = new THREE.SphereGeometry(1, 8, 6);
    const bulbMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false
    });
    const bulbs = new THREE.InstancedMesh(bulbGeometry, bulbMaterial, lightCount);
    bulbs.frustumCulled = false;
    for (let i = 0; i < lightCount; i++) {
      dummy.position.set(lightPositions[i * 3], lightPositions[i * 3 + 1], lightPositions[i * 3 + 2]);
      dummy.quaternion.identity();
      const s = rr(0.035, 0.055);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
      lightColor.setRGB(lightColors[i * 3], lightColors[i * 3 + 1], lightColors[i * 3 + 2]);
      bulbs.setColorAt(i, lightColor);
    }
    bulbs.instanceMatrix.needsUpdate = true;
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    treeGroup.add(bulbs);

    const glowGeometry = new THREE.BufferGeometry();
    glowGeometry.setAttribute("position", new THREE.Float32BufferAttribute(lightPositions, 3));
    glowGeometry.setAttribute("aColor", new THREE.Float32BufferAttribute(lightColors, 3));
    glowGeometry.setAttribute("aPhase", new THREE.Float32BufferAttribute(lightPhases, 1));

    const glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uTex: { value: warmGlow },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uCursorPx: { value: new THREE.Vector2(-9999, -9999) },
        uCursorRadius: { value: 120 },
        uPointerActive: { value: 0 }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec2 uResolution;
        uniform vec2 uCursorPx;
        uniform float uCursorRadius;
        uniform float uPointerActive;
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vNear;
        void main() {
          vColor = aColor;
          vTwinkle = 0.55 + 0.45 * sin(uTime * 1.7 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          vec2 screenPos = vec2(
            gl_Position.x / gl_Position.w * 0.5 + 0.5,
            0.5 - gl_Position.y / gl_Position.w * 0.5
          ) * uResolution;
          float cursorDist = distance(screenPos, uCursorPx);
          vNear = (1.0 - smoothstep(0.0, uCursorRadius, cursorDist)) * uPointerActive;

          float flicker = 0.85 + 0.15 * sin(uTime * 2.1 + aPhase * 1.7);
          gl_PointSize = (135.0 * uPixelRatio / max(0.5, -mvPosition.z)) * flicker * (1.0 + 2.6 * vNear);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vNear;
        void main() {
          vec4 tex = texture2D(uTex, gl_PointCoord);
          float alpha = tex.a * vTwinkle;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(vColor * (1.5 * vTwinkle + 1.4 * vNear), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });

    const glowPoints = new THREE.Points(glowGeometry, glowMaterial);
    glowPoints.frustumCulled = false;
    treeGroup.add(glowPoints);

    /* ---------- openwork star topper ---------- */

    const topperGroup = new THREE.Group();

    const starShape = new THREE.Shape();
    const starOuter = 0.62;
    const starInner = 0.26;
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? starOuter : starInner;
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    function addStarHole(distance, count, offset, holeRadius) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI / 2 + offset + (i * Math.PI * 2) / count;
        const hole = new THREE.Path();
        hole.absarc(
          Math.cos(angle) * distance,
          Math.sin(angle) * distance,
          holeRadius,
          0,
          Math.PI * 2,
          true
        );
        starShape.holes.push(hole);
      }
    }

    addStarHole(0.48, 5, 0, 0.03);

    const centerHole = new THREE.Path();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 0.36 : 0.14;
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) centerHole.moveTo(x, y);
      else centerHole.lineTo(x, y);
    }
    centerHole.closePath();
    starShape.holes.push(centerHole);

    const starGeometry = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.025,
      bevelThickness: 0.035,
      curveSegments: 18
    });
    starGeometry.translate(0, 0, -0.05);

    const starPositions = starGeometry.attributes.position;
    for (let i = 0; i < starPositions.count; i++) {
      const x = starPositions.getX(i);
      const y = starPositions.getY(i);
      const z = starPositions.getZ(i);
      const distance = Math.sqrt(x * x + y * y) / 0.62;
      const dome = Math.max(0, 1 - distance) * 0.045;
      if (z > 0.001) starPositions.setZ(i, z + dome);
      else if (z < -0.001) starPositions.setZ(i, z - dome);
    }
    starGeometry.computeVertexNormals();

    const starMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffd27a,
      metalness: 0.8,
      roughness: 0.3,
      envMapIntensity: 1.5,
      emissive: 0xff9f3a,
      emissiveIntensity: 0.45,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2
    });

    const starMesh = new THREE.Mesh(starGeometry, starMaterial);
    starMesh.castShadow = true;
    starMesh.receiveShadow = true;
    topperGroup.add(starMesh);

    const starLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.045, 0.012, 6, 16),
      starMaterial
    );
    starLoop.position.set(0, 0.65, 0);
    starLoop.castShadow = true;
    topperGroup.add(starLoop);

    const centerStarShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 0.2 : 0.085;
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) centerStarShape.moveTo(x, y);
      else centerStarShape.lineTo(x, y);
    }
    centerStarShape.closePath();

    const centerStarGeometry = new THREE.ExtrudeGeometry(centerStarShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.015,
      curveSegments: 12
    });
    centerStarGeometry.translate(0, 0, -0.025);

    const centerStar = new THREE.Mesh(centerStarGeometry, starMaterial);
    centerStar.position.z = 0.02;
    centerStar.castShadow = true;
    topperGroup.add(centerStar);

    for (let i = 0; i < 5; i++) {
      const angle = Math.PI / 2 + (i * Math.PI * 2) / 5;
      const start = new THREE.Vector3(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.02);
      const end = new THREE.Vector3(Math.cos(angle) * 0.36, Math.sin(angle) * 0.36, 0.02);
      const length = start.distanceTo(end);
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, length, 5),
        starMaterial
      );
      spoke.position.copy(start).add(end).multiplyScalar(0.5);
      spoke.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        end.clone().sub(start).normalize()
      );
      spoke.castShadow = true;
      topperGroup.add(spoke);
    }

    topperGroup.position.set(0, 9.56, 0);
    topperGroup.rotation.y = 0.35;
    treeGroup.add(topperGroup);

    const topperGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlow,
        color: 0xffd28a,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    topperGlow.position.copy(topperGroup.position);
    topperGlow.scale.set(2.4, 2.4, 1);
    scene.add(topperGlow);

    const topperHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlow,
        color: 0xffb968,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    topperHalo.position.copy(topperGroup.position);
    topperHalo.scale.set(6.5, 6.5, 1);
    scene.add(topperHalo);

    const starLight = new THREE.PointLight(0xffc078, 1.8, 9, 2);
    starLight.position.set(0.0, 9.9, 2.2);
    scene.add(starLight);

    /* ---------- dreamy halos ---------- */

    const haloTexture = makeHaloTexture();
    const haloRings = [];
    const haloSpecs = [
      { y: 2.3, size: 8.8, tilt: 0.2, color: 0x8fd8ff, opacity: 0.11, speed: 0.08 },
      { y: 4.9, size: 6.8, tilt: 0.25, color: 0xffc98a, opacity: 0.09, speed: -0.06 },
      { y: 7.2, size: 5.0, tilt: 0.16, color: 0xb39dff, opacity: 0.08, speed: 0.1 }
    ];

    for (const spec of haloSpecs) {
      const pivot = new THREE.Group();
      pivot.position.y = spec.y;

      const material = new THREE.MeshBasicMaterial({
        map: haloTexture,
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      });

      const plane = new THREE.Mesh(new THREE.PlaneGeometry(spec.size, spec.size), material);
      plane.rotation.x = -Math.PI / 2 + spec.tilt;
      pivot.add(plane);
      scene.add(pivot);

      haloRings.push({
        pivot,
        plane,
        material,
        baseOpacity: spec.opacity,
        speed: spec.speed,
        phase: rand() * TAU
      });
    }

    const moteCount = isMobile ? 90 : 170;
    const moteGeometry = new THREE.BufferGeometry();
    const motePositions = new Float32Array(moteCount * 3);
    const moteColors = new Float32Array(moteCount * 3);
    const moteData = [];
    const moteColor = new THREE.Color();
    const motePalette = [0xffd9a0, 0x9fe8ff, 0xc8b6ff, 0xffc98a];

    for (let i = 0; i < moteCount; i++) {
      const radius = rr(2.2, 4.5);
      const angle = rand() * TAU;
      const y = rr(1.2, 9.4);
      const speed = rr(0.04, 0.14) * (rand() < 0.5 ? -1 : 1);
      moteData.push({
        radius,
        angle,
        y,
        speed,
        phase: rand() * TAU,
        bob: rr(0.08, 0.35)
      });
      motePositions[i * 3] = Math.cos(angle) * radius;
      motePositions[i * 3 + 1] = y;
      motePositions[i * 3 + 2] = Math.sin(angle) * radius;
      moteColor.setHex(motePalette[(rand() * motePalette.length) | 0]);
      moteColors[i * 3] = moteColor.r;
      moteColors[i * 3 + 1] = moteColor.g;
      moteColors[i * 3 + 2] = moteColor.b;
    }

    moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    moteGeometry.setAttribute("color", new THREE.BufferAttribute(moteColors, 3));

    const moteMaterial = new THREE.PointsMaterial({
      size: 0.09,
      map: softDot,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
      fog: true,
      toneMapped: false
    });

    const motes = new THREE.Points(moteGeometry, moteMaterial);
    motes.frustumCulled = false;
    scene.add(motes);

    /* ---------- cursor light + glow ---------- */

    const cursorGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: warmGlow,
        color: 0xffd2a0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    cursorGlow.scale.set(1.9, 1.9, 1);
    scene.add(cursorGlow);

    const cursorLight = new THREE.PointLight(0xffc080, 0, 3.8, 2);
    scene.add(cursorLight);

    const cursorSphere = new THREE.Sphere(new THREE.Vector3(0, 5.0, 0), 4.6);
    const cursorRaycaster = new THREE.Raycaster();
    const cursorNDC = new THREE.Vector2();
    const cursorHit = new THREE.Vector3();
    let cursorEnergy = 0;

    /* ---------- gifts ---------- */

    const giftColors = [0x7c1522, 0x1d4b33, 0xd8ccb6, 0x1a2c4d, 0x5d1b2b, 0x9b783a];
    const ribbonColors = [0xd8b878, 0xefe4cf, 0xb08a44];

    function addGift(x, z, size, rotation, color, ribbon) {
      const group = new THREE.Group();
      const height = size * 0.72;
      const boxMaterial = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.58,
        metalness: 0.03
      });
      const ribbonMaterial = new THREE.MeshStandardMaterial({
        color: ribbon,
        roughness: 0.34,
        metalness: 0.5,
        envMapIntensity: 1
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(size, height, size * 0.86), boxMaterial);
      box.position.y = height / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);

      const band = new THREE.Mesh(
        new THREE.BoxGeometry(size * 1.02, height * 0.14, size * 0.88),
        ribbonMaterial
      );
      band.position.y = height * 0.52;
      band.castShadow = true;
      group.add(band);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, height, -size * 0.43);
      group.add(lidPivot);

      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(size * 1.03, 0.03, size * 0.88),
        boxMaterial
      );
      lid.position.set(0, 0.015, size * 0.43);
      lid.castShadow = true;
      lidPivot.add(lid);

      const topA = new THREE.Mesh(
        new THREE.BoxGeometry(size * 1.01, 0.025, size * 0.12),
        ribbonMaterial
      );
      topA.position.set(0, 0.035, size * 0.43);
      lidPivot.add(topA);

      const topB = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.12, 0.025, size * 0.87),
        ribbonMaterial
      );
      topB.position.set(0, 0.035, size * 0.43);
      lidPivot.add(topB);

      const bow = new THREE.Group();
      const bowGeometry = new THREE.TorusGeometry(size * 0.11, size * 0.026, 8, 18);
      const bowA = new THREE.Mesh(bowGeometry, ribbonMaterial);
      bowA.rotation.x = Math.PI / 2;
      bowA.rotation.z = -0.55;
      bowA.position.x = -size * 0.07;
      bow.add(bowA);
      const bowB = new THREE.Mesh(bowGeometry, ribbonMaterial);
      bowB.rotation.x = Math.PI / 2;
      bowB.rotation.z = 0.55;
      bowB.position.x = size * 0.07;
      bow.add(bowB);
      bow.position.set(0, 0.06, size * 0.43);
      lidPivot.add(bow);

      const surprise = new THREE.Group();
      surprise.position.set(0, height * 0.45, 0);
      surprise.scale.setScalar(0.15);

      const surpriseMaterial = new THREE.MeshStandardMaterial({
        color: 0xe5a92c,
        metalness: 0.55,
        roughness: 0.3,
        envMapIntensity: 1
      });
      const miniBox = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.34, size * 0.25, size * 0.3),
        surpriseMaterial
      );
      miniBox.castShadow = true;
      surprise.add(miniBox);

      const miniRibbonA = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.35, size * 0.26, size * 0.06),
        ribbonMaterial
      );
      surprise.add(miniRibbonA);
      const miniRibbonB = new THREE.Mesh(
        new THREE.BoxGeometry(size * 0.06, size * 0.26, size * 0.31),
        ribbonMaterial
      );
      surprise.add(miniRibbonB);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: warmGlow,
          color: 0xffd9a0,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false
        })
      );
      glow.scale.set(size * 1.2, size * 1.2, 1);
      surprise.add(glow);

      group.add(surprise);

      group.position.set(x, 0.04, z);
      group.rotation.y = rotation;
      scene.add(group);

      return { group, lidPivot, surprise, glow, height };
    }

    const giftData = [];
    const giftLayout = [
      [2.25, 1.75, 0.92, 0.4],
      [-2.05, 1.8, 0.66, 1.2],
      [2.55, -0.45, 0.58, 2.1],
      [-1.55, -2.1, 0.74, 3.0],
      [1.35, -1.5, 0.55, 4.2],
      [-2.6, -0.4, 0.5, 5.1],
      [0.1, 2.55, 0.72, 2.8],
      [-2.8, 0.9, 0.52, 0.7],
      [1.2, -2.2, 0.6, 4.0],
      [-0.9, -2.2, 0.52, 5.4],
      [2.9, 1.15, 0.46, 1.2]
    ];
    giftLayout.forEach(([x, z, size, rotation], index) => {
      const built = addGift(
        x,
        z,
        size,
        rotation,
        giftColors[index % giftColors.length],
        ribbonColors[index % ribbonColors.length]
      );
      built.group.traverse((object) => {
        object.userData.giftIndex = giftData.length;
      });
      giftData.push({
        group: built.group,
        lidPivot: built.lidPivot,
        surprise: built.surprise,
        glow: built.glow,
        height: built.height,
        baseY: built.group.position.y,
        center: new THREE.Vector3(x, 0.04 + size * 0.36, z),
        phase: rand() * TAU,
        energy: 0,
        open: 0,
        openTarget: 0
      });
    });
    const giftGroups = giftData.map((gift) => gift.group);

    const giftRaycaster = new THREE.Raycaster();
    const giftPointer = new THREE.Vector2();
    let giftDownX = 0;
    let giftDownY = 0;

    renderer.domElement.addEventListener("pointerdown", (event) => {
      giftDownX = event.clientX;
      giftDownY = event.clientY;
    });

    renderer.domElement.addEventListener("pointerup", (event) => {
      if (Math.hypot(event.clientX - giftDownX, event.clientY - giftDownY) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      giftPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      giftPointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      giftRaycaster.setFromCamera(giftPointer, camera);

      const hits = giftRaycaster.intersectObjects(giftGroups, true);
      if (!hits.length) return;

      let object = hits[0].object;
      while (object && object.userData.giftIndex === undefined) object = object.parent;
      if (!object) return;

      const gift = giftData[object.userData.giftIndex];
      if (!gift) return;

      gift.openTarget = gift.openTarget > 0.5 ? 0 : 1;
      if (gift.openTarget) burstSnow(16, event.clientX, event.clientY);
    });

    /* ---------- falling snow ---------- */

    const snowLayers = [];

    function createSnowLayer(count, size, opacity) {
      const positions = new Float32Array(count * 3);
      const data = [];

      for (let i = 0; i < count; i++) {
        const x = rr(-18, 18);
        const y = rr(0, 7.5);
        const z = rr(-18, 18);
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
        data.push({
          x,
          y,
          z,
          speed: rr(0.35, 1.15),
          drift: rr(0.2, 1.1),
          phase: rand() * TAU,
          frequency: rr(0.25, 0.8)
        });
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

      const material = new THREE.PointsMaterial({
        size,
        map: snowflakeTexture,
        color: 0xdce9ff,
        transparent: true,
        opacity,
        depthWrite: false,
        sizeAttenuation: true,
        fog: true
      });

      const points = new THREE.Points(geometry, material);
      points.frustumCulled = false;
      scene.add(points);

      snowLayers.push({ points, data, count });
    }

    createSnowLayer(isMobile ? 1000 : 2200, 0.13, 0.9);
    createSnowLayer(isMobile ? 260 : 620, 0.32, 0.8);

    function updateSnow(dt, time) {
      for (const layer of snowLayers) {
        const positions = layer.points.geometry.attributes.position.array;
        for (let i = 0; i < layer.count; i++) {
          const d = layer.data[i];
          d.y -= d.speed * dt;
          if (d.y < 0.05) {
            d.y = rr(6.5, 8);
            d.x = rr(-18, 18);
            d.z = rr(-18, 18);
          }
          positions[i * 3] = d.x + Math.sin(time * d.frequency + d.phase) * d.drift;
          positions[i * 3 + 1] = d.y;
          positions[i * 3 + 2] = d.z;
        }
        layer.points.geometry.attributes.position.needsUpdate = true;
      }
    }

    /* ---------- sound ---------- */

    const notes = {
      C3: 130.81,
      D3: 146.83,
      E3: 164.81,
      F3: 174.61,
      G3: 196.0,
      A3: 220.0,
      B3: 246.94,
      C4: 261.63,
      D4: 293.66,
      E4: 329.63,
      F4: 349.23,
      G4: 392.0,
      A4: 440.0,
      B4: 493.88,
      C5: 523.25,
      D5: 587.33,
      E5: 659.25
    };

    const chords = {
      C: [notes.C3, notes.E3, notes.G3],
      F: [notes.F3, notes.A3, notes.C4],
      G: [notes.G3, notes.B3, notes.D4]
    };

    // Silent Night — a soft, looping music-box arrangement
    const carol = [
      { chord: "C", notes: [["G4", 1], ["A4", 2], ["G4", 1], ["E4", 2]] },
      { chord: "C", notes: [["G4", 1], ["A4", 2], ["G4", 1], ["E4", 2]] },
      { chord: "G", notes: [["D5", 1], ["D5", 2], ["B4", 1], ["C5", 2]] },
      { chord: "C", notes: [["C5", 1], ["G4", 2], ["A4", 1], ["G4", 2]] },
      { chord: "F", notes: [["A4", 1], ["A4", 2], ["C5", 1], ["B4", 1], ["A4", 1]] },
      { chord: "C", notes: [["G4", 1], ["A4", 2], ["G4", 1], ["E4", 2]] },
      { chord: "F", notes: [["A4", 1], ["A4", 2], ["C5", 1], ["B4", 1], ["A4", 1]] },
      { chord: "C", notes: [["G4", 1], ["A4", 2], ["G4", 1], ["E4", 2]] }
    ];
    const beat = 0.62;

    let audio = null;
    let master = null;
    let musicOn = false;
    let voices = [];
    let loopTimer = 0;
    let stopTimer = 0;

    function setSoundUI(on) {
      soundBtn.setAttribute("aria-pressed", String(on));
      soundBtn.setAttribute(
        "aria-label",
        on ? "Sound on — pause soft Christmas music" : "Sound off — play soft Christmas music"
      );
      const label = soundBtn.querySelector(".sound-label");
      if (label) label.textContent = on ? "sound on" : "sound off";
    }

    function makeReverbImpulse() {
      const rate = audio.sampleRate;
      const length = Math.floor(rate * 2.4);
      const impulse = audio.createBuffer(2, length, rate);

      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.6);
        }
      }
      return impulse;
    }

    function ensureAudio() {
      if (!audio) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audio = new AudioContextClass();

        master = audio.createGain();
        master.gain.value = 0;
        master.connect(audio.destination);

        const convolver = audio.createConvolver();
        convolver.buffer = makeReverbImpulse();
        const wet = audio.createGain();
        wet.gain.value = 0.3;
        master.connect(convolver);
        convolver.connect(wet);
        wet.connect(audio.destination);
      }
      if (audio.state === "suspended") audio.resume();
      return audio;
    }

    function musicBox(frequency, start, duration) {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(0.07, start + 0.015);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
      voices.push(oscillator);

      const shimmer = audio.createOscillator();
      const shimmerGain = audio.createGain();
      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(frequency * 2, start);
      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.exponentialRampToValueAtTime(0.012, start + 0.02);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.7);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(master);
      shimmer.start(start);
      shimmer.stop(start + duration + 0.05);
      voices.push(shimmer);
    }

    function pad(frequencies, start, duration) {
      for (const frequency of frequencies) {
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.linearRampToValueAtTime(0.018, start + 0.9);
        envelope.gain.setValueAtTime(0.018, start + Math.max(1.2, duration - 0.6));
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(envelope);
        envelope.connect(master);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.1);
        voices.push(oscillator);
      }
    }

    function scheduleCarol(startTime) {
      let cursor = startTime;

      for (const phrase of carol) {
        const phraseBeats = phrase.notes.reduce((total, note) => total + note[1], 0);
        const phraseDuration = phraseBeats * beat;
        pad(chords[phrase.chord], cursor, phraseDuration);

        for (const [name, beats] of phrase.notes) {
          const duration = beats * beat;
          musicBox(notes[name], cursor, duration * 0.92);
          cursor += duration;
        }
      }

      const total = (cursor - startTime) * 1000;
      loopTimer = window.setTimeout(() => {
        if (!musicOn) return;
        scheduleCarol(audio.currentTime + 0.3);
      }, Math.max(2000, total - 250));
    }

    function startMusic() {
      if (!ensureAudio()) return;
      musicOn = true;
      setSoundUI(true);
      const now = audio.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.22, now, 0.3);
      scheduleCarol(now + 0.25);
    }

    function stopMusic() {
      if (!audio || !musicOn) return;
      musicOn = false;
      window.clearTimeout(loopTimer);
      setSoundUI(false);

      const now = audio.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, 0.25);

      window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(() => {
        for (const voice of voices) {
          try {
            voice.stop();
          } catch (error) {
            /* already stopped */
          }
        }
        voices = [];
      }, 900);
    }

    function toggleMusic() {
      if (musicOn) stopMusic();
      else startMusic();
    }

    soundBtn.addEventListener("click", toggleMusic);

    window.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "m" || event.key === "M") {
        event.preventDefault();
        toggleMusic();
      }
    });

    /* ---------- resize ---------- */

    function onResize() {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const nextAspect = width / height;

      viewWidth = width;
      viewHeight = height;

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
      renderer.setSize(width, height);

      camera.aspect = nextAspect;
      camera.fov = nextAspect < 0.7 ? 50 : nextAspect < 0.95 ? 44 : 38;
      camera.updateProjectionMatrix();

      glowMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      glowMaterial.uniforms.uResolution.value.set(width, height);
      glowMaterial.uniforms.uCursorRadius.value = Math.max(
        80,
        Math.min(width, height) * 0.24
      );
    }

    window.addEventListener("resize", onResize);

    /* ---------- interaction ---------- */

    let idleTimer = 0;

    controls.addEventListener("start", () => {
      controls.autoRotate = false;
      clearTimeout(idleTimer);
    });

    controls.addEventListener("end", () => {
      if (reduceMotion) return;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        controls.autoRotate = true;
      }, 12000);
    });

    /* ---------- cursor interaction ---------- */

    const projectedPoint = new THREE.Vector3();
    const screenPoint = { x: 0, y: 0 };
    const swingMatrix = new THREE.Matrix4();
    const swingTemp = new THREE.Matrix4();
    const rotationMatrix = new THREE.Matrix4();
    const popMatrix = new THREE.Matrix4();
    const resultMatrix = new THREE.Matrix4();
    const swingEuler = new THREE.Euler();
    let topperEnergy = 0;

    /* ---------- character voices ---------- */

    const speech = window.speechSynthesis || null;
    let speechVoices = [];
    let santaTalking = false;
    let santaEnergy = 0;
    let santaCooldown = 0;

    function refreshSpeechVoices() {
      if (speech) speechVoices = speech.getVoices();
    }

    refreshSpeechVoices();
    if (speech) speech.addEventListener?.("voiceschanged", refreshSpeechVoices);

    function unlockSpeech() {
      if (!speech) return;
      refreshSpeechVoices();
      if (speech.paused) speech.resume();
    }

    window.addEventListener("pointerdown", unlockSpeech, { once: true, passive: true });

    function speak(text, options = {}) {
      if (!speech) return false;
      refreshSpeechVoices();
      try {
        speech.cancel();
      } catch (error) {
        /* ignore */
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.pitch = options.pitch ?? 1;
      utterance.rate = options.rate ?? 1;
      utterance.volume = options.volume ?? 0.9;

      const preferred =
        options.pitch < 1
          ? speechVoices.find(
              (voice) => /^en/i.test(voice.lang) && /male|david|alex|fred|guy|mark|george/i.test(voice.name)
            )
          : speechVoices.find(
              (voice) => /^en/i.test(voice.lang) && /female|zira|samantha|karen|aria|susan|hazel/i.test(voice.name)
            );
      const english = speechVoices.find((voice) => /^en/i.test(voice.lang));
      if (preferred) utterance.voice = preferred;
      else if (english) utterance.voice = english;

      let finished = false;
      let timer = 0;
      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        if (options.onEnd) options.onEnd();
      };

      utterance.onstart = () => {
        if (options.onStart) options.onStart();
      };
      utterance.onend = finish;
      utterance.onerror = finish;
      timer = window.setTimeout(finish, options.fallback ?? 4200);

      try {
        speech.speak(utterance);
      } catch (error) {
        finish();
      }
      return true;
    }

    function speakSanta() {
      if (santaTalking) return;
      santaTalking = true;
      speak("Ho ho ho! Ha-ha! Merry Christmas!", {
        pitch: 0.94,
        rate: 1.34,
        volume: 1,
        fallback: 3000,
        onEnd: () => {
          santaTalking = false;
        }
      });
    }

    function projectToScreen(position, out) {
      projectedPoint.copy(position).project(camera);
      out.x = (projectedPoint.x * 0.5 + 0.5) * viewWidth;
      out.y = (-projectedPoint.y * 0.5 + 0.5) * viewHeight;
      return projectedPoint.z < 1;
    }

    function proximityTarget(position, radius) {
      if (!pointer.active) return 0;
      if (!projectToScreen(position, screenPoint)) return 0;
      const dx = screenPoint.x - pointer.x;
      const dy = screenPoint.y - pointer.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const influence = Math.max(0, 1 - distance / radius);
      return influence * influence;
    }

    function updateOrnaments(dt, time) {
      const radius = Math.max(80, Math.min(viewWidth, viewHeight) * 0.24);
      const smooth = 1 - Math.exp(-dt * 9);

      for (const data of ornamentData) {
        const target = proximityTarget(data.center, radius);
        data.energy += (target - data.energy) * smooth;

        if (data.energy > 0.001) {
          const e = data.energy;

          swingEuler.set(
            Math.cos(time * 4.1 + data.phase * 1.7) * 0.28 * e,
            0,
            Math.sin(time * 4.8 + data.phase) * 0.45 * e
          );
          rotationMatrix.makeRotationFromEuler(swingEuler);
          swingMatrix.makeTranslation(data.anchor.x, data.anchor.y, data.anchor.z);
          swingMatrix.multiply(rotationMatrix);
          swingMatrix.multiply(
            swingTemp.makeTranslation(-data.anchor.x, -data.anchor.y, -data.anchor.z)
          );

          const pop = 1 + 0.2 * e;
          popMatrix.makeTranslation(data.center.x, data.center.y, data.center.z);
          popMatrix.multiply(swingTemp.makeScale(pop, pop, pop));
          popMatrix.multiply(
            swingTemp.makeTranslation(-data.center.x, -data.center.y, -data.center.z)
          );

          resultMatrix.multiplyMatrices(swingMatrix, popMatrix);
          resultMatrix.multiply(data.sphereBase);
          data.sphereMesh.setMatrixAt(data.sphereIndex, resultMatrix);
          data.sphereMesh.instanceMatrix.needsUpdate = true;

          resultMatrix.multiplyMatrices(swingMatrix, data.capBase);
          caps.setMatrixAt(data.capIndex, resultMatrix);
          caps.instanceMatrix.needsUpdate = true;

          resultMatrix.multiplyMatrices(swingMatrix, data.threadBase);
          threads.setMatrixAt(data.threadIndex, resultMatrix);
          threads.instanceMatrix.needsUpdate = true;

          data.wasActive = true;
        } else if (data.wasActive) {
          data.sphereMesh.setMatrixAt(data.sphereIndex, data.sphereBase);
          data.sphereMesh.instanceMatrix.needsUpdate = true;
          caps.setMatrixAt(data.capIndex, data.capBase);
          caps.instanceMatrix.needsUpdate = true;
          threads.setMatrixAt(data.threadIndex, data.threadBase);
          threads.instanceMatrix.needsUpdate = true;
          data.wasActive = false;
        }
      }
    }

    function updateGifts(dt, time) {
      const radius = Math.max(90, Math.min(viewWidth, viewHeight) * 0.26);
      const smooth = 1 - Math.exp(-dt * 7.5);

      for (const gift of giftData) {
        const target = proximityTarget(gift.center, radius);
        gift.energy += (target - gift.energy) * smooth;
        const e = gift.energy;

        gift.group.rotation.z = Math.sin(time * 5.5 + gift.phase) * 0.09 * e;
        gift.group.rotation.x = Math.cos(time * 4.7 + gift.phase) * 0.06 * e;
        gift.group.position.y =
          gift.baseY + 0.045 * (1 + Math.sin(time * 7 + gift.phase)) * e;

        gift.open += (gift.openTarget - gift.open) * (1 - Math.exp(-dt * 9));
        gift.lidPivot.rotation.x = -1.35 * gift.open;
        const riseFrom = gift.height * 0.45;
        const riseTo = gift.height * 1.55;
        gift.surprise.position.y = riseFrom + (riseTo - riseFrom) * gift.open;
        gift.surprise.scale.setScalar(0.15 + 0.9 * gift.open);
        gift.surprise.rotation.y = time * 2 * gift.open;
        gift.glow.material.opacity = 0.65 * gift.open;
      }
    }

    function updateHanging(dt, time) {
      const radius = Math.max(80, Math.min(viewWidth, viewHeight) * 0.22);
      const smooth = 1 - Math.exp(-dt * 8);

      for (const item of hangingData) {
        const target = proximityTarget(item.center, radius);
        item.energy += (target - item.energy) * smooth;
        const e = item.energy;

        item.hook.rotation.z = Math.sin(time * 3.2 + item.phase) * 0.16 * e;
        item.hook.rotation.x = Math.cos(time * 2.6 + item.phase) * 0.1 * e;

        if (item.type === "candy") {
          item.hook.rotation.y =
            item.baseRotY + Math.sin(time * 6 + item.phase) * 0.8 * e;
        } else if (item.type === "ginger") {
          item.parts.rightArm.rotation.z =
            0.15 + (1.0 + Math.sin(time * 9 + item.phase) * 0.6) * e;
          item.parts.rightArm.rotation.x =
            Math.sin(time * 7 + item.phase) * 0.4 * e;
          item.parts.leftArm.rotation.z =
            -0.15 - (0.6 + Math.sin(time * 9 + item.phase + 1.7) * 0.4) * e;
          item.parts.leftArm.rotation.x =
            Math.cos(time * 7 + item.phase) * 0.3 * e;
          item.parts.headPivot.rotation.x =
            Math.sin(time * 7 + item.phase) * 0.2 * e;
          item.parts.headPivot.rotation.z =
            Math.sin(time * 5 + item.phase) * 0.18 * e;
          item.parts.leftLeg.rotation.z =
            Math.sin(time * 9 + item.phase) * 0.55 * e;
          item.parts.rightLeg.rotation.z =
            -Math.sin(time * 9 + item.phase) * 0.55 * e;
          item.parts.leftLeg.rotation.x =
            Math.cos(time * 9 + item.phase) * 0.25 * e;
          item.parts.rightLeg.rotation.x =
            -Math.cos(time * 9 + item.phase) * 0.25 * e;
          item.item.rotation.z =
            Math.sin(time * 4.5 + item.phase) * 0.15 * e;
          item.item.rotation.y =
            Math.sin(time * 4 + item.phase) * 0.45 * e;
          item.item.position.y =
            item.itemBaseY + Math.abs(Math.sin(time * 8 + item.phase)) * 0.035 * e;
          item.hook.rotation.y =
            item.baseRotY + Math.sin(time * 3 + item.phase) * 0.06 * e;

          const nowSpeech = performance.now();
          if (e > 0.5 && nowSpeech > (item.nextSpeak || 0)) {
            item.nextSpeak = nowSpeech + 8000;
            speak("Hi! Merry Christmas!", {
              pitch: 1.7,
              rate: 1.05,
              volume: 0.95,
              fallback: 3000
            });
          }
        } else if (item.type === "gift") {
          item.parts.lidPivot.rotation.x = -1.0 * e;
          item.parts.glow.material.opacity = 0.55 * e;
          item.hook.rotation.y =
            item.baseRotY + Math.sin(time * 4 + item.phase) * 0.08 * e;
        } else if (item.type === "bow") {
          item.hook.rotation.y =
            item.baseRotY + Math.sin(time * 4.5 + item.phase) * 0.5 * e;
        }
      }
    }

    const santaAim = new THREE.Vector3();

    function updateSanta(dt, time) {
      // Turn the whole figure toward the camera so the real face stays
      // visible while orbiting. The photograph itself is never deformed.
      const camYaw = Math.atan2(
        camera.position.x - santaGroup.position.x,
        camera.position.z - santaGroup.position.z
      );
      let yawDelta = camYaw - santaGroup.rotation.y;
      yawDelta = Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta));
      santaGroup.rotation.y += yawDelta * (1 - Math.exp(-dt * 2.2));

      santaAim.set(
        santaGroup.position.x,
        2.0 * santaScale,
        santaGroup.position.z
      );
      const radius = Math.max(120, Math.min(viewWidth, viewHeight) * 0.26);
      const target = proximityTarget(santaAim, radius);
      santaEnergy += (target - santaEnergy) * (1 - Math.exp(-dt * 8));

      const hovered = santaEnergy > 0.22;
      const wantedScale = hovered ? santaHoverScale : santaBaseScale;
      santaScale += (wantedScale - santaScale) * (1 - Math.exp(-dt * 14));
      santaGroup.scale.setScalar(santaScale);

      const wantedLift = hovered ? santaHoverAdvance : 0;
      santaLift += (wantedLift - santaLift) * (1 - Math.exp(-dt * 9));
      santaGroup.position.x = santaBaseX + santaLift * 0.12;
      santaGroup.position.z = santaBaseZ + santaLift;
      santaGroup.position.y = Math.sin(time * 1.3) * 0.004;

      santaShadow.position.set(
        santaGroup.position.x,
        0.014,
        santaGroup.position.z
      );
      santaShadow.scale.setScalar(santaScale / santaBaseScale);

      const now = performance.now();
      if (target > 0.3 && !santaTalking && now > santaCooldown) {
        santaCooldown = now + 9000;
        speakSanta();
      }

      const talk = santaTalking ? 1 : 0;
      const wave = Math.max(santaEnergy * 0.92, talk * 0.55);

      santaRightArm.rotation.z = 2.0 * wave + Math.sin(time * 9) * 0.1 * talk;
      santaRightArm.rotation.x = -0.35 * wave;
      santaLeftArm.rotation.z = -0.1 + Math.sin(time * 1.1) * 0.03;
      santaLeftArm.rotation.x = Math.sin(time * 0.8) * 0.04;

      // The face is a still photograph: no lip-sync, no morphing, no cartoon
      // head-bobbing. Only the body and waving arm move.
      santaHead.rotation.set(0, 0, 0);
      santaGroup.rotation.z =
        Math.sin(time * 1.1) * 0.006 + Math.sin(time * 8) * 0.004 * talk;
    }

    function updateTopper(dt, time) {
      const radius = Math.max(90, Math.min(viewWidth, viewHeight) * 0.26);
      const target = proximityTarget(topperGroup.position, radius);
      topperEnergy += (target - topperEnergy) * (1 - Math.exp(-dt * 7));

      const e = topperEnergy;
      topperGroup.rotation.y =
        0.35 + Math.sin(time * 0.45) * 0.75 + Math.sin(time * 7) * 0.12 * e;
      topperGroup.rotation.z =
        -0.04 + Math.sin(time * 0.7) * 0.04 + Math.sin(time * 8) * 0.08 * e;
      topperGroup.scale.setScalar(1 + 0.07 * e);

      topperGlow.material.opacity =
        0.35 + 0.06 * Math.sin(time * 1.4) + 0.3 * e;
      topperHalo.material.opacity =
        0.12 + 0.03 * Math.sin(time * 1.1 + 1) + 0.12 * e;
      starLight.intensity = 1.05 + 0.1 * Math.sin(time * 1.3) + 0.4 * e;
    }

    function updateCursor(dt) {
      let target = 0;

      if (pointer.active) {
        cursorNDC.set(
          (pointer.x / viewWidth) * 2 - 1,
          -(pointer.y / viewHeight) * 2 + 1
        );
        cursorRaycaster.setFromCamera(cursorNDC, camera);

        if (cursorRaycaster.ray.intersectSphere(cursorSphere, cursorHit)) {
          target = 1;
          cursorGlow.position.copy(cursorHit);
          cursorLight.position
            .copy(cursorHit)
            .addScaledVector(cursorRaycaster.ray.direction, -0.22);
        }
      }

      cursorEnergy += (target - cursorEnergy) * (1 - Math.exp(-dt * 11));
      cursorGlow.material.opacity = 0.28 * cursorEnergy;
      cursorLight.intensity = 1.4 * cursorEnergy;

      glowMaterial.uniforms.uResolution.value.set(viewWidth, viewHeight);
      glowMaterial.uniforms.uCursorPx.value.set(pointer.x, pointer.y);
      glowMaterial.uniforms.uPointerActive.value = pointer.active ? 1 : 0;
      glowMaterial.uniforms.uCursorRadius.value = Math.max(
        80,
        Math.min(viewWidth, viewHeight) * 0.24
      );
    }

    function updateHalos(dt, time) {
      for (const ring of haloRings) {
        ring.pivot.rotation.y += dt * ring.speed;
        const pulse = 0.82 + 0.18 * Math.sin(time * 0.55 + ring.phase);
        ring.material.opacity = ring.baseOpacity * pulse;
        const scale = 1 + 0.025 * Math.sin(time * 0.45 + ring.phase);
        ring.plane.scale.set(scale, scale, 1);
      }
    }

    function updateMotes(dt, time) {
      const positions = moteGeometry.attributes.position.array;
      for (let i = 0; i < moteData.length; i++) {
        const mote = moteData[i];
        mote.angle += mote.speed * dt;
        positions[i * 3] = Math.cos(mote.angle) * mote.radius;
        positions[i * 3 + 1] = mote.y + Math.sin(time * 0.6 + mote.phase) * mote.bob;
        positions[i * 3 + 2] = Math.sin(mote.angle) * mote.radius;
      }
      moteGeometry.attributes.position.needsUpdate = true;
    }

    function updateInteraction(dt, time) {
      updateCursor(dt);
      updateOrnaments(dt, time);
      updateHanging(dt, time);
      updateGifts(dt, time);
      updateSanta(dt, time);
      updateTopper(dt, time);
      updateHalos(dt, time);
      updateMotes(dt, time);
    }

    window.addEventListener(
      "pointermove",
      (event) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      (event) => {
        window.clearTimeout(pointerIdleTimer);
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;
      },
      { passive: true }
    );

    window.addEventListener("pointerup", (event) => {
      if (event.pointerType !== "mouse") {
        window.clearTimeout(pointerIdleTimer);
        pointerIdleTimer = window.setTimeout(() => {
          pointer.active = false;
        }, 900);
      }
    });

    window.addEventListener("blur", () => {
      pointer.active = false;
    });

    document.addEventListener("mouseleave", () => {
      pointer.active = false;
    });

    /* ---------- animate ---------- */

    const clock = new THREE.Clock();
    let elapsed = 0;
    let firstFrame = true;

    function animate() {
      requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      controls.update();
      updateSnow(dt, elapsed);
      updateInteraction(dt, elapsed);

      auroraCylinder.rotation.y += dt * 0.0035;
      auroraCylinder.material.opacity = 0.3 + 0.04 * Math.sin(elapsed * 0.3);

      glowMaterial.uniforms.uTime.value = elapsed;
      skyMaterial.uniforms.uTime.value = elapsed;

      for (const light of warmLights) {
        light.intensity =
          light.userData.base * (0.86 + 0.14 * Math.sin(elapsed * 1.35 + light.userData.phase));
      }

      renderer.render(scene, camera);

      if (firstFrame) {
        firstFrame = false;
        window.setTimeout(() => document.body.classList.add("ready"), 450);
      }
    }

    animate();

    window.__scene = {
      scene,
      camera,
      renderer,
      controls,
      treeGroup,
      stars: needleIndex,
      ornaments: ornamentCount,
      debug: {
        pointer,
        ornamentData,
        hangingData,
        giftData,
        cursorLight,
        cursorGlow,
        glowMaterial,
        topperGroup,
        santaGroup,
        get cursorEnergy() {
          return cursorEnergy;
        },
        get topperEnergy() {
          return topperEnergy;
        },
        get santaTalking() {
          return santaTalking;
        }
      }
    };
  }

  if (!window.THREE || !window.THREE.OrbitControls) {
    fail(new Error("Three.js failed to load."));
    return;
  }

  try {
    init();
  } catch (error) {
    fail(error);
  }
})();
