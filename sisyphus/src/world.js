import * as THREE from "three";

const PATH_LEN = 52;
const HILL_HEIGHT = 26;
const PUSH_BASE = 0.068;
const BOULDER_R = 1.12;
const PUSH_GAP = 1.92;
const SLIP_GAP = 2.7;
const SLIP_AT = 0.9;

const SUN_OFFSET = new THREE.Vector3(-14, 16, -18);

const MOODS = {
  dawn: {
    sun: 0xffc492,
    hemiSky: 0x9ec0dc,
    hemiGround: 0xd7b48a,
    rim: 0x8eb4d4,
    fill: 0xffe0c0,
    fog: 0xe7c4a4,
    skyTop: 0x2f6eab,
    skyHorizon: 0xf2c4a0,
    fogDensity: 0.0125,
    exposure: 1.12,
    cloth: 0x9c4032,
    dust: 0xd9c4a4,
    sunIntensity: 2.8,
  },
  rage: {
    sun: 0xff6434,
    hemiSky: 0x7a4450,
    hemiGround: 0xa05038,
    rim: 0x6a3048,
    fill: 0xff9060,
    fog: 0xd48462,
    skyTop: 0x2a1428,
    skyHorizon: 0xe07848,
    fogDensity: 0.024,
    exposure: 1.02,
    cloth: 0xb43324,
    dust: 0xe09070,
    sunIntensity: 3.1,
  },
  numb: {
    sun: 0xc8c6c0,
    hemiSky: 0xa4a8ae,
    hemiGround: 0xb0aaa2,
    rim: 0x9aa0a8,
    fill: 0xd0cec8,
    fog: 0xc2c0ba,
    skyTop: 0x3c4452,
    skyHorizon: 0xc8c6c0,
    fogDensity: 0.03,
    exposure: 0.9,
    cloth: 0x7d746e,
    dust: 0xc8c4bc,
    sunIntensity: 2.3,
  },
  own: {
    sun: 0xffe0b0,
    hemiSky: 0xc5dff6,
    hemiGround: 0xe2c49a,
    rim: 0xb7d4ee,
    fill: 0xfff0d4,
    fog: 0xf3d4b0,
    skyTop: 0x3a74ae,
    skyHorizon: 0xffd7aa,
    fogDensity: 0.0115,
    exposure: 1.18,
    cloth: 0xa64b38,
    dust: 0xf0d8b0,
    sunIntensity: 3.7,
  },
};

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}

function dampAngle(current, target, lambda, dt) {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export function pathX(t) {
  return Math.sin(clamp(t, 0, 1) * Math.PI) * 7;
}

function hillProfile(t) {
  const u = clamp(t, 0, 1);
  return Math.pow(u, 1.35) * HILL_HEIGHT;
}

export function terrainHeight(x, z) {
  const tRaw = z / PATH_LEN;
  const t = clamp(tRaw, 0, 1);
  const px = pathX(t);
  const dx = x - px;
  const shelf = Math.exp(-(dx * dx) / 42);
  const rise = hillProfile(t);
  const banks = (1 - shelf) * (1.15 + t * 2.4);
  const ridges =
    (1 - shelf) *
    (Math.sin(x * 0.085) * 1.15 + Math.sin(x * 0.21 + 1.7) * 0.45);
  const grain =
    (1 - shelf * 0.92) *
    Math.sin(x * 0.72 + z * 0.21) *
    Math.cos(z * 0.33) *
    0.14;
  let peaks = 0;
  const list = [
    [-26, 78, 7.5, 16],
    [24, 86, 6.2, 14],
    [-34, 30, 4.2, 18],
    [32, 24, 3.4, 16],
    [8, 108, 8, 22],
    [-18, 112, 5, 18],
  ];
  for (const [cx, cz, amp, rad] of list) {
    const ddx = x - cx;
    const ddz = z - cz;
    peaks += amp * Math.exp(-(ddx * ddx + ddz * ddz) / (rad * rad));
  }
  peaks *= 1 - shelf;
  let h = rise + banks + ridges + grain + peaks;
  if (z < 6) {
    const u = clamp((z + 28) / 34, 0, 1);
    const coast = u * u * (3 - 2 * u);
    h = 0.55 + (h - 0.55) * coast;
  }
  return h;
}

function terrainNormal(x, z) {
  const e = 0.45;
  const dx = terrainHeight(x + e, z) - terrainHeight(x - e, z);
  const dz = terrainHeight(x, z + e) - terrainHeight(x, z - e);
  return new THREE.Vector3(-dx, e * 2, -dz).normalize();
}

function samplePath(t) {
  const tt = clamp(t, 0, 1);
  const z = tt * PATH_LEN;
  const x = pathX(tt);
  return new THREE.Vector3(x, terrainHeight(x, z), z);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTexture(paint, { color = true, repeat = 1 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext("2d");
  paint(g, canvas.width);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace || THREE.LinearSRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const s0 = new THREE.Vector3();
const s1 = new THREE.Vector3();

function bone(len, radius, material, direction = 1) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.02, len - radius * 2), 3, 6),
    material,
  );
  mesh.position.y = (direction * len) / 2;
  mesh.castShadow = true;
  return mesh;
}

function lump(geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  return mesh;
}

const IK_UP = new THREE.Vector3(0, 1, 0);
const ikInv = new THREE.Matrix4();
const ikQ = new THREE.Quaternion();
const ikQ2 = new THREE.Quaternion();
const ikTwist = new THREE.Quaternion();
const ikTarget = new THREE.Vector3();
const ikPole = new THREE.Vector3();
const ikUpHill = new THREE.Vector3();
const ikLateral = new THREE.Vector3();
const ikShoulder = new THREE.Vector3();
const ikTo = new THREE.Vector3();
const ikPoleFlat = new THREE.Vector3();
const ikUpperDir = new THREE.Vector3();
const ikElbow = new THREE.Vector3();
const ikFore = new THREE.Vector3();
const ikHint = new THREE.Vector3();
const handPoint = new THREE.Vector3();
const polePoint = new THREE.Vector3();

function solveArm(arm, targetWorld, poleWorld) {
  const parent = arm.upper.parent;
  ikInv.copy(parent.matrixWorld).invert();
  const shoulder = arm.upper.position;
  ikTarget.copy(targetWorld).applyMatrix4(ikInv);
  ikPole.copy(poleWorld).applyMatrix4(ikInv);

  const L1 = arm.upperLen;
  const L2 = arm.foreLen;
  ikTo.subVectors(ikTarget, shoulder);
  let dist = ikTo.length();
  dist = THREE.MathUtils.clamp(dist, Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.03);
  if (ikTo.lengthSq() < 1e-8) ikTo.set(0, 0, 1);
  ikTo.normalize();

  const cosA = THREE.MathUtils.clamp((dist * dist + L1 * L1 - L2 * L2) / (2 * dist * L1), -1, 1);
  const shoulderAngle = Math.acos(cosA);
  ikPoleFlat.subVectors(ikPole, shoulder);
  ikPoleFlat.addScaledVector(ikTo, -ikPoleFlat.dot(ikTo));
  if (ikPoleFlat.lengthSq() < 1e-8) ikPoleFlat.set(arm.side, 0, 0);
  ikPoleFlat.normalize();
  ikUpperDir
    .copy(ikTo)
    .multiplyScalar(Math.cos(shoulderAngle))
    .addScaledVector(ikPoleFlat, Math.sin(shoulderAngle))
    .normalize();

  ikQ.setFromUnitVectors(IK_UP, ikUpperDir);
  ikHint.copy(ikPoleFlat).applyQuaternion(ikQ2.copy(ikQ).invert());
  ikTwist.setFromAxisAngle(IK_UP, -Math.atan2(ikHint.x, ikHint.z));
  arm._uq.copy(ikQ).multiply(ikTwist);

  ikElbow.copy(shoulder).addScaledVector(ikUpperDir, L1);
  ikFore.subVectors(ikTarget, ikElbow);
  if (ikFore.lengthSq() < 1e-8) ikFore.set(0, 1, 0);
  ikFore.normalize().applyQuaternion(ikQ2.copy(arm._uq).invert());
  arm._fq.setFromUnitVectors(IK_UP, ikFore);
}

function createFigure(skin, cloth, clothDark, hair) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.9;
  root.add(hips);

  const sphere = new THREE.SphereGeometry(1, 12, 10);
  const muscle = new THREE.SphereGeometry(0.07, 8, 6);
  const absGeo = new THREE.SphereGeometry(0.038, 7, 6);

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.15, -0.02, 0);
    const thighLen = 0.44;
    const shinLen = 0.42;
    hip.add(bone(thighLen, 0.1, skin, -1));
    hip.add(lump(muscle, skin, side * 0.015, -0.2, 0.05, 0.95, 1.45, 0.62));
    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    hip.add(knee);
    knee.add(lump(muscle, skin, 0, 0.015, 0.015, 1.05, 0.85, 0.9));
    knee.add(bone(shinLen, 0.064, skin, -1));
    knee.add(lump(muscle, skin, 0, -0.16, -0.03, 0.75, 1.35, 0.55));
    knee.add(lump(muscle, skin, side * 0.01, -shinLen + 0.015, 0.045, 1.2, 0.32, 1.7));
    return { hip, knee };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  hips.add(leftLeg.hip, rightLeg.hip);

  const lean = new THREE.Group();
  hips.add(lean);

  lean.add(lump(sphere, skin, 0, 0.03, 0, 0.16, 0.07, 0.11));
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.33, 0.24, 9), cloth);
  skirt.position.y = 0.01;
  skirt.castShadow = true;
  lean.add(skirt);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.024, 5, 12), clothDark);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.11;
  band.castShadow = true;
  lean.add(band);

  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.11, 0.12),
        new THREE.Vector2(0.125, 0.2),
        new THREE.Vector2(0.15, 0.31),
        new THREE.Vector2(0.185, 0.42),
        new THREE.Vector2(0.155, 0.52),
        new THREE.Vector2(0.08, 0.58),
      ],
      14,
    ),
    skin,
  );
  torso.scale.set(1.32, 1, 0.82);
  torso.castShadow = true;
  lean.add(torso);

  const yoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.44, 3, 8), skin);
  yoke.rotation.z = Math.PI / 2;
  yoke.position.y = 0.5;
  yoke.castShadow = true;
  lean.add(yoke);

  lean.add(lump(muscle, skin, -0.085, 0.45, 0.09, 1.65, 0.95, 0.48));
  lean.add(lump(muscle, skin, 0.085, 0.45, 0.09, 1.65, 0.95, 0.48));
  lean.add(lump(sphere, skin, 0, 0.3, 0.07, 0.1, 0.13, 0.045));
  for (const [x, y] of [
    [-0.034, 0.25],
    [0.034, 0.25],
    [-0.036, 0.315],
    [0.036, 0.315],
    [-0.03, 0.375],
    [0.03, 0.375],
  ]) {
    lean.add(lump(absGeo, skin, x, y, 0.105, 0.85, 0.62, 0.32));
  }

  const neck = bone(0.14, 0.048, skin);
  neck.position.y = 0.64;
  lean.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.76;
  lean.add(headPivot);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), skin);
  head.scale.set(1, 1.06, 0.94);
  head.castShadow = true;
  headPivot.add(head);
  head.add(lump(new THREE.SphereGeometry(0.132, 12, 10), hair, 0, 0.035, -0.02, 1.15, 0.8, 1.05));
  head.add(lump(new THREE.SphereGeometry(0.05, 8, 6), hair, -0.09, -0.01, 0.01, 1, 1.15, 0.85));
  head.add(lump(new THREE.SphereGeometry(0.05, 8, 6), hair, 0.09, -0.01, 0.01, 1, 1.15, 0.85));
  head.add(lump(new THREE.SphereGeometry(0.028, 6, 6), skin, 0, 0.02, 0.095, 1.4, 0.38, 0.5));
  head.add(lump(new THREE.SphereGeometry(0.03, 7, 6), skin, 0, -0.012, 0.108, 0.65, 0.9, 1));
  head.add(lump(new THREE.SphereGeometry(0.08, 8, 7), hair, 0, -0.085, 0.035, 1, 0.78, 0.72));
  head.add(lump(new THREE.SphereGeometry(0.046, 7, 6), hair, 0, -0.145, 0.015, 0.75, 0.7, 0.55));

  const UPPER = 0.36;
  const FORE = 0.32;
  function makeArm(side) {
    const upper = new THREE.Group();
    upper.position.set(side * 0.3, 0.5, 0.02);
    upper.add(lump(muscle, skin, 0, 0.02, 0, 1.25, 1.05, 1.15));
    upper.add(bone(UPPER, 0.072, skin));
    upper.add(lump(muscle, skin, 0, UPPER * 0.55, 0.035, 0.85, 1.15, 0.6));
    const fore = new THREE.Group();
    fore.position.y = UPPER;
    fore.add(bone(FORE, 0.052, skin));
    fore.add(lump(muscle, skin, side * 0.01, FORE * 0.45, 0.02, 0.7, 1.15, 0.55));
    const hand = lump(new THREE.SphereGeometry(0.05, 8, 6), skin, 0, FORE + 0.02, 0.015, 1.25, 0.72, 0.95);
    fore.add(hand);
    upper.add(fore);
    lean.add(upper);
    const _uq = new THREE.Quaternion();
    const _fq = new THREE.Quaternion();
    return { upper, fore, side, upperLen: UPPER, foreLen: FORE, _uq, _fq };
  }

  return {
    root,
    lean,
    legL: leftLeg.hip,
    legR: rightLeg.hip,
    kneeL: leftLeg.knee,
    kneeR: rightLeg.knee,
    headPivot,
    arms: [makeArm(-1), makeArm(1)],
  };
}

export function createWorld(canvas) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  if (!renderer.getContext()) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOODS.dawn.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(MOODS.dawn.fog);
  scene.fog = new THREE.FogExp2(MOODS.dawn.fog, MOODS.dawn.fogDensity);

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.12, 800);

  const sun = new THREE.DirectionalLight(MOODS.dawn.sun, MOODS.dawn.sunIntensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(window.innerWidth < 800 ? 1024 : 2048, window.innerWidth < 800 ? 1024 : 2048);
  const shadowExtent = 14;
  sun.shadow.camera.left = -shadowExtent;
  sun.shadow.camera.right = shadowExtent;
  sun.shadow.camera.top = shadowExtent;
  sun.shadow.camera.bottom = -shadowExtent;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 70;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.045;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(MOODS.dawn.hemiSky, MOODS.dawn.hemiGround, 0.72);
  scene.add(hemi);
  const rim = new THREE.DirectionalLight(MOODS.dawn.rim, 0.7);
  rim.position.set(10, 8, 14);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(MOODS.dawn.fill, 0.85);
  fill.position.set(6, 10, -8);
  scene.add(fill);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(420, 28, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: true,
      uniforms: {
        uTop: { value: new THREE.Color(MOODS.dawn.skyTop) },
        uHorizon: { value: new THREE.Color(MOODS.dawn.skyHorizon) },
        uSun: { value: SUN_OFFSET.clone().normalize() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uSun;
        void main() {
          vec3 dir = normalize(vDir);
      float h = smoothstep(-0.02, 0.38, dir.y);
      vec3 col = mix(uHorizon, uTop, pow(h, 0.72));
      float d = max(dot(dir, normalize(uSun)), 0.0);
      col += vec3(1.0, 0.9, 0.7) * pow(d, 70.0) * 1.35;
      col += uHorizon * pow(d, 6.0) * 0.55;
          float below = smoothstep(0.04, -0.2, dir.y);
          col = mix(col, uHorizon * 0.72, below);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const groundDetail = makeTexture((g, size) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, size, size);
    const rand = mulberry32(3);
    for (let i = 0; i < 5000; i += 1) {
      const v = 150 + rand() * 80;
      g.fillStyle = `rgba(${v},${v},${v},${0.05 + rand() * 0.12})`;
      g.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
    }
  }, { color: false, repeat: 18 });

  const geoW = 170;
  const geoD = 210;
  const ground = new THREE.PlaneGeometry(geoW, geoD, 160, 200);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, 62);
  const pos = ground.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    const t = clamp(z / PATH_LEN, 0, 1);
    const shelf = Math.exp(-((x - pathX(t)) ** 2) / 42);
    if (shelf > 0.72) color.set(0xb08960);
    else if (h > 14) color.set(0xe6d6b6);
    else if (shelf > 0.35) color.set(0xd2be96);
    else color.set(0xc9b48a);
    const n = Math.sin(x * 0.37) * Math.cos(z * 0.19);
    color.offsetHSL(0.01 * n, 0, n * 0.03);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  ground.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const terrain = new THREE.Mesh(
    ground,
    new THREE.MeshStandardMaterial({
      map: groundDetail,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0,
    }),
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 220),
    new THREE.MeshStandardMaterial({
      color: 0x8eafbe,
      roughness: 0.45,
      metalness: 0.08,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0.22, -78);
  scene.add(sea);

  const boulderMap = makeTexture((g, size) => {
    g.fillStyle = "#7b746c";
    g.fillRect(0, 0, size, size);
    const rand = mulberry32(9);
    for (let i = 0; i < 1800; i += 1) {
      const v = 50 + rand() * 130;
      g.fillStyle = `rgba(${v},${v * 0.92},${v * 0.82},${0.18 + rand() * 0.3})`;
      g.beginPath();
      g.ellipse(rand() * size, rand() * size, 4 + rand() * 18, 2 + rand() * 8, rand() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(42, 36, 32, 0.45)";
    g.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      g.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      g.moveTo(x, y);
      for (let k = 0; k < 5; k += 1) {
        x += (rand() - 0.5) * 70;
        y += (rand() - 0.4) * 50;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  const boulderBump = makeTexture((g, size) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, size, size);
    const rand = mulberry32(11);
    for (let i = 0; i < 900; i += 1) {
      const v = rand() * 255;
      g.fillStyle = `rgba(${v},${v},${v},${0.25})`;
      g.beginPath();
      g.ellipse(rand() * size, rand() * size, 3 + rand() * 14, 2 + rand() * 7, rand() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }, { color: false });

  const boulder = new THREE.Mesh(
    new THREE.SphereGeometry(BOULDER_R, 36, 26),
    new THREE.MeshStandardMaterial({
      map: boulderMap,
      bumpMap: boulderBump,
      bumpScale: 0.08,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  boulder.scale.set(1.05, 0.96, 1.07);
  boulder.castShadow = true;
  boulder.receiveShadow = true;
  scene.add(boulder);

  const skin = new THREE.MeshStandardMaterial({ color: 0xc48b64, roughness: 0.58 });
  const cloth = new THREE.MeshStandardMaterial({ color: MOODS.dawn.cloth, roughness: 0.86 });
  const clothDark = new THREE.MeshStandardMaterial({ color: 0x6e2c24, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x241c16, roughness: 0.86 });
  const figure = createFigure(skin, cloth, clothDark, hair);
  scene.add(figure.root);

  const cypressMat = new THREE.MeshStandardMaterial({ color: 0x24362c, roughness: 1 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2e, roughness: 0.95 });
  const treeSpots = [
    [-12, 10],
    [14, 16],
    [-16, 34],
    [15, 42],
    [-13, 54],
    [18, 62],
    [-22, 22],
    [24, 70],
  ];
  for (const [x, z] of treeSpots) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.7, 5), trunkMat);
    trunk.position.y = 0.35;
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.1, 7), cypressMat);
    foliage.position.y = 2.05;
    group.add(trunk, foliage);
    group.position.set(x, terrainHeight(x, z) - 0.05, z);
    group.traverse((mesh) => {
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    scene.add(group);
  }

  const rand = mulberry32(21);
  const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x8d816f,
    roughness: 0.95,
    flatShading: true,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 40);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let rockCount = 0;
  while (rockCount < 40) {
    const z = -6 + rand() * 100;
    const x = (rand() - 0.5) * 50;
    const t = clamp(z / PATH_LEN, 0, 1);
    if (Math.abs(x - pathX(t)) < 2.4) continue;
    dummy.position.set(x, terrainHeight(x, z) - 0.12, z);
    dummy.rotation.set(rand() * 3, rand() * 6, rand() * 3);
    const s = 0.35 + rand() * 1.35;
    dummy.scale.set(s, s * (0.55 + rand() * 0.4), s);
    dummy.updateMatrix();
    rocks.setMatrixAt(rockCount, dummy.matrix);
    rockCount += 1;
  }
  rocks.count = rockCount;
  scene.add(rocks);

  const DUST = 64;
  const dustPositions = new Float32Array(DUST * 3);
  const dustLife = new Float32Array(DUST);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute("aLife", new THREE.BufferAttribute(dustLife, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uColor: { value: new THREE.Color(MOODS.dawn.dust) } },
    vertexShader: `
      attribute float aLife;
      varying float vLife;
      void main() {
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (3.5 + (1.0 - aLife) * 7.0) * (160.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
      fragmentShader: `
        uniform vec3 uColor;
      varying float vLife;
      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.12, d) * vLife * 0.6;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);
  const dust = Array.from({ length: DUST }, () => ({
    x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1,
  }));

  const motePositions = new Float32Array(24 * 3);
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteMat = dustMat.clone();
  moteMat.uniforms = { uColor: { value: new THREE.Color(0xffe2b0) } };
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  motes.visible = false;
  scene.add(motes);
  const moteState = Array.from({ length: 24 }, (_, i) => ({
    ang: (i / 24) * Math.PI * 2,
    rad: 1.2 + (i % 5) * 0.35,
    y: 0.4 + (i % 7) * 0.28,
    speed: 0.15 + (i % 4) * 0.05,
  }));

  const hawk = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x1c1612, side: THREE.DoubleSide });
  const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), wingMat);
  leftWing.position.x = -0.8;
  const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), wingMat);
  rightWing.position.x = 0.8;
  hawk.add(leftWing, rightWing);
  hawk.visible = false;
  scene.add(hawk);

  const desiredCam = new THREE.Vector3(18, 6.4, 2);
  const desiredLook = new THREE.Vector3(1.5, 6.5, 34);
  const look = desiredLook.clone();
  camera.position.copy(desiredCam);

  const moodColor = {
    sun: new THREE.Color(MOODS.dawn.sun),
    hemiSky: new THREE.Color(MOODS.dawn.hemiSky),
    hemiGround: new THREE.Color(MOODS.dawn.hemiGround),
    rim: new THREE.Color(MOODS.dawn.rim),
    fill: new THREE.Color(MOODS.dawn.fill),
    fog: new THREE.Color(MOODS.dawn.fog),
    skyTop: new THREE.Color(MOODS.dawn.skyTop),
    skyHorizon: new THREE.Color(MOODS.dawn.skyHorizon),
    cloth: new THREE.Color(MOODS.dawn.cloth),
    dust: new THREE.Color(MOODS.dawn.dust),
  };
  const targets = {};
  for (const key of Object.keys(moodColor)) targets[key] = moodColor[key].clone();

  let moodName = "dawn";
  let fogDensity = MOODS.dawn.fogDensity;
  let fogTarget = MOODS.dawn.fogDensity;
  let exposure = MOODS.dawn.exposure;
  let exposureTarget = MOODS.dawn.exposure;
  let sunIntensity = MOODS.dawn.sunIntensity;
  let sunIntensityTarget = MOODS.dawn.sunIntensity;

  let progress = 0.055;
  let playerT = clamp(0.055 - PUSH_GAP / PATH_LEN, 0, 1);
  let lastProgress = progress;
  let phase = "idle";
  let maxProgress = progress;
  let speedMul = 1;
  let creepMul = 0.85;
  let trembleDur = 1.15;
  let trembleT = 0;
  let slipV = 0;
  let rate = 0;
  let shot = "title";
  let sway = 0;
  let yaw = 0;
  let leanX = 0.44;
  let leanY = 0.42;
  let leanZ = -0.06;
  let gait = 0;
  let time = 0;
  let hawkT = -1;
  let pointerX = 0;
  let pointerY = 0;

  function applyMood(name, immediate) {
    const spec = MOODS[name] || MOODS.dawn;
    moodName = MOODS[name] ? name : "dawn";
    const assign = (key, hex) => {
      targets[key].set(hex);
      if (immediate) moodColor[key].copy(targets[key]);
    };
    assign("sun", spec.sun);
    assign("hemiSky", spec.hemiSky);
    assign("hemiGround", spec.hemiGround);
    assign("rim", spec.rim);
    assign("fill", spec.fill);
    assign("fog", spec.fog);
    assign("skyTop", spec.skyTop);
    assign("skyHorizon", spec.skyHorizon);
    assign("cloth", spec.cloth);
    assign("dust", spec.dust);
    fogTarget = spec.fogDensity;
    exposureTarget = spec.exposure;
    sunIntensityTarget = spec.sunIntensity;
    if (immediate) {
      fogDensity = fogTarget;
      exposure = exposureTarget;
      sunIntensity = sunIntensityTarget;
    }
  }

  function placeFigure(dt, pushing) {
    const boulderPoint = samplePath(progress);
    const normal = terrainNormal(boulderPoint.x, boulderPoint.z);
    boulder.position.copy(boulderPoint).addScaledVector(normal, BOULDER_R * 0.94);

    const moved = (progress - lastProgress) * PATH_LEN;
    lastProgress = progress;
    const ahead = samplePath(clamp(progress + 0.01, 0, 1));
    const tangent = _vA.subVectors(ahead, boulderPoint);
    tangent.y = 0;
    if (tangent.lengthSq() < 1e-6) tangent.set(0, 0, 1);
    tangent.normalize();
    const side = _vB.set(-tangent.z, 0, tangent.x);
    const rollAxis = _vC.crossVectors(_vUp, tangent).normalize();
    if (rollAxis.lengthSq() > 0) boulder.rotateOnWorldAxis(rollAxis, moved / BOULDER_R);
    if (phase === "tremble" && !reduceMotion) {
      boulder.rotateOnWorldAxis(rollAxis, Math.sin(time * 28) * 0.004);
    }

    const gap = phase === "slip" ? SLIP_GAP : -PUSH_GAP;
    const targetT = clamp(progress + gap / PATH_LEN, 0, 1);
    const follow = phase === "slip" ? 2.1 : 10;
    playerT = damp(playerT, targetT, follow, dt);
    const feet = samplePath(playerT);
    feet.addScaledVector(side, sway * 0.38);
    feet.y = terrainHeight(feet.x, feet.z);
    figure.root.position.copy(feet);

    const toStone = _vD.subVectors(boulder.position, feet);
    toStone.y = 0;
    const face = Math.atan2(toStone.x, toStone.z);
    yaw = dampAngle(yaw, face, 7, dt);
    figure.root.rotation.set(0, yaw, 0);

    const pushingNow = pushing && phase === "climb";
    const braced = phase !== "slip";
    leanX = damp(leanX, braced ? (pushingNow ? 0.52 : 0.44) : 0.06, 6, dt);
    leanY = damp(leanY, braced ? 0.42 : 0, 6, dt);
    leanZ = damp(leanZ, braced ? (pushingNow ? -0.1 : -0.06) : 0, 6, dt);
    figure.lean.rotation.set(leanX, leanY, leanZ);

    const moving = pushingNow || phase === "slip";
    gait += dt * (moving ? (phase === "slip" ? 5.2 : 6.4) : 1.15);
    const stride = Math.sin(gait);
    const amp = moving ? 0.46 : 0;
    figure.legL.rotation.x = moving ? stride * amp : -0.48;
    figure.legR.rotation.x = moving ? -stride * amp : 0.55;
    figure.legL.rotation.z = -0.1;
    figure.legR.rotation.z = 0.1;
    const bend = (forward) => (moving ? 0.22 + Math.max(0, forward) * 0.7 : forward > 0 ? 0.9 : 0.18);
    figure.kneeL.rotation.x = bend(moving ? -stride : 1);
    figure.kneeR.rotation.x = bend(moving ? stride : 0);
    figure.lean.position.y = (moving ? Math.abs(stride) * 0.03 : 0) + Math.sin(time * 1.25) * 0.008;
    figure.headPivot.rotation.x = damp(figure.headPivot.rotation.x, braced ? -0.22 : 0.08, 5, dt);
    figure.headPivot.rotation.y = damp(figure.headPivot.rotation.y, braced ? -0.18 : 0, 5, dt);

    if (braced) {
      figure.lean.updateWorldMatrix(true, false);
      ikUpHill.copy(tangent);
      ikLateral.copy(side);
      const reach = 1 - Math.exp(-10 * dt);
      for (const arm of figure.arms) {
        const high = arm.side > 0;
        handPoint
          .set(0, high ? 0.95 : 0.08, 0)
          .addScaledVector(ikUpHill, -1)
          .addScaledVector(ikLateral, high ? 0.28 : -0.48);
        if (handPoint.lengthSq() < 1e-6) handPoint.set(0, 1, 0);
        handPoint.normalize().multiplyScalar(BOULDER_R * 0.98).add(boulder.position);
        ikShoulder.copy(arm.upper.position).applyMatrix4(figure.lean.matrixWorld);
        polePoint.copy(ikShoulder);
        polePoint.y += high ? 0.85 : 0.2;
        polePoint.addScaledVector(ikLateral, arm.side * 0.55);
        polePoint.addScaledVector(ikUpHill, -0.15);
        solveArm(arm, handPoint, polePoint);
        arm.upper.quaternion.slerp(arm._uq, reach);
        arm.fore.quaternion.slerp(arm._fq, reach);
      }
    } else {
      for (const arm of figure.arms) {
        arm.upper.rotation.x = damp(arm.upper.rotation.x, 2.45, 8, dt);
        arm.upper.rotation.y = damp(arm.upper.rotation.y, arm.side * 0.05, 8, dt);
        arm.upper.rotation.z = damp(arm.upper.rotation.z, arm.side * -0.18, 8, dt);
        arm.fore.rotation.x = damp(arm.fore.rotation.x, 0.28, 8, dt);
      }
    }

    if (Math.abs(moved) > 0.002) {
      const n = phase === "slip" ? 3 : pushingNow ? 1 : 0;
      for (let i = 0; i < n; i += 1) spawnDust(boulder.position, tangent, moved);
    }
  }

  function spawnDust(origin, tangent) {
    const p = dust.find((d) => d.life <= 0);
    if (!p) return;
    p.x = origin.x + (Math.random() - 0.5) * 0.9;
    p.y = origin.y - BOULDER_R * 0.7 + Math.random() * 0.25;
    p.z = origin.z + (Math.random() - 0.5) * 0.9;
    p.vx = -tangent.x * 0.4 + (Math.random() - 0.5) * 0.5;
    p.vy = 0.25 + Math.random() * 0.7;
    p.vz = -tangent.z * 0.4 + (Math.random() - 0.5) * 0.5;
    p.life = 0.55 + Math.random() * 0.45;
    p.max = p.life;
  }

  function updateDust(dt) {
    for (let i = 0; i < dust.length; i += 1) {
      const p = dust[i];
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy += dt * 0.15;
      }
      dustPositions[i * 3] = p.x;
      dustPositions[i * 3 + 1] = p.life > 0 ? p.y : -30;
      dustPositions[i * 3 + 2] = p.z;
      dustLife[i] = p.life > 0 ? p.life / p.max : 0;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustGeo.attributes.aLife.needsUpdate = true;
  }

  function updateMotes() {
    const show = moodName === "own";
    motes.visible = show;
    if (!show) return;
    const feet = figure.root.position;
    for (let i = 0; i < moteState.length; i += 1) {
      const m = moteState[i];
      m.ang += 0.016 * m.speed * 2;
      motePositions[i * 3] = feet.x + Math.cos(m.ang + time * m.speed) * m.rad;
      motePositions[i * 3 + 1] = feet.y + m.y + Math.sin(time * 0.6 + i) * 0.15;
      motePositions[i * 3 + 2] = feet.z + Math.sin(m.ang + time * m.speed) * m.rad;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function updateHawk(dt) {
    if (moodName === "own" && maxProgress > 0.4 && hawkT < 0 && phase === "climb") hawkT = 0;
    if (hawkT < 0 || hawkT > 1) {
      hawk.visible = false;
      return;
    }
    hawkT += dt * (reduceMotion ? 0.12 : 0.07);
    hawk.visible = hawkT < 1;
    const u = clamp(hawkT, 0, 1);
    hawk.position.set(
      THREE.MathUtils.lerp(-34, 38, u),
      15.5 + Math.sin(u * Math.PI) * 1.4,
      THREE.MathUtils.lerp(36, 20, u),
    );
    const flap = reduceMotion ? 0.15 : Math.sin(time * 7) * 0.45;
    hawk.children[0].rotation.z = flap;
    hawk.children[1].rotation.z = -flap;
    hawk.lookAt(camera.position);
  }

  function updateCamera(dt) {
    const feet = figure.root.position;
    const stone = boulder.position;
    const flatTan = _vA.set(Math.sin(yaw), 0, Math.cos(yaw));
    const side = _vB.set(-flatTan.z, 0, flatTan.x);
    let fov = 38;
    let lambda = shot === "follow" ? 3.6 : 1.35;
    if (reduceMotion) lambda *= 3;

    if (shot === "title") {
      const a = time * 0.07;
      desiredCam.set(7.2 + Math.sin(a) * 0.3, 3.55, -4.4);
      desiredLook.set(1.35, 1.35, 2.6);
      fov = 40;
      lambda = reduceMotion ? 4 : 0.9;
    } else if (shot === "wide") {
      desiredCam.set(-2.4, 2.35, 0.4);
      desiredLook.set(1.15, 1.7, 4.2);
      fov = 42;
    } else if (shot === "stone") {
      desiredCam.copy(feet).addScaledVector(flatTan, -5.2).addScaledVector(side, 1.5);
      desiredCam.y += 1.7;
      desiredLook.copy(stone).setY(stone.y + 0.35);
      fov = 36;
    } else if (shot === "side") {
      desiredCam.copy(feet).addScaledVector(side, -3.3).addScaledVector(flatTan, 0.7);
      desiredCam.y += 1.2;
      desiredLook.copy(feet).addScaledVector(flatTan, 0.3);
      desiredLook.y += 1.15;
      fov = 33;
    } else if (shot === "shoulder") {
      desiredCam.copy(feet).addScaledVector(flatTan, -4.2).addScaledVector(side, 1.05);
      desiredCam.y += 1.85;
      desiredLook.copy(stone).setY(stone.y + 0.45);
      fov = 36;
    } else if (shot === "descent") {
      const ahead = samplePath(clamp(progress + 0.05, 0, 1));
      const behind = samplePath(Math.max(progress - 0.02, 0));
      const upHill = s0.subVectors(ahead, behind);
      upHill.y = 0;
      if (upHill.lengthSq() < 1e-5) upHill.set(0, 0, 1);
      upHill.normalize();
      const sideHill = s1.set(-upHill.z, 0, upHill.x);
      desiredCam.copy(feet).addScaledVector(upHill, -5.6).addScaledVector(sideHill, 3.4);
      desiredCam.y += 2.3;
      desiredLook.copy(stone).addScaledVector(upHill, 2.5);
      desiredLook.y += 0.9;
      fov = 40;
    } else {
      const widen = phase === "slip" ? 2.2 : phase === "tremble" ? (moodName === "own" ? 1.5 : 0.5) : 0;
      const dist = 5.5 + widen;
      const height = 1.85 + widen * 0.3;
      desiredCam.copy(feet).addScaledVector(flatTan, -dist).addScaledVector(side, 1.05 + sway * 0.3);
      desiredCam.y += height;
      desiredLook.copy(stone).addScaledVector(flatTan, 0.7);
      desiredLook.y += 0.45;
      fov = phase === "slip" ? 44 : 40;
    }

    const groundY = terrainHeight(desiredCam.x, desiredCam.z);
    if (desiredCam.y < groundY + 0.9) desiredCam.y = groundY + 0.9;

    const k = 1 - Math.exp(-lambda * dt);
    camera.position.lerp(desiredCam, k);
    look.lerp(desiredLook, k);
    const parallax = reduceMotion ? 0 : 1;
    const lookWith = look.clone();
    lookWith.x += pointerX * 0.45 * parallax;
    lookWith.y += -pointerY * 0.22 * parallax;
    camera.lookAt(lookWith);
    const nextFov = damp(camera.fov, fov, lambda, dt);
    if (Math.abs(nextFov - camera.fov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  function updateMood(dt) {
    const k = 1 - Math.exp(-1.15 * dt);
    for (const key of Object.keys(moodColor)) moodColor[key].lerp(targets[key], k);
    fogDensity = damp(fogDensity, fogTarget, 1.15, dt);
    exposure = damp(exposure, exposureTarget, 1.15, dt);
    sunIntensity = damp(sunIntensity, sunIntensityTarget, 1.15, dt);
    sun.color.copy(moodColor.sun);
    sun.intensity = sunIntensity;
    hemi.color.copy(moodColor.hemiSky);
    hemi.groundColor.copy(moodColor.hemiGround);
    rim.color.copy(moodColor.rim);
    fill.color.copy(moodColor.fill);
    scene.fog.color.copy(moodColor.fog);
    scene.fog.density = fogDensity;
    scene.background.copy(moodColor.fog);
    sky.material.uniforms.uTop.value.copy(moodColor.skyTop);
    sky.material.uniforms.uHorizon.value.copy(moodColor.skyHorizon);
    cloth.color.copy(moodColor.cloth);
    dustMat.uniforms.uColor.value.copy(moodColor.dust);
    renderer.toneMappingExposure = exposure;
    clothDark.color.copy(moodColor.cloth).multiplyScalar(0.62);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  return {
    resize,
    setPointer(x, y) {
      pointerX = x;
      pointerY = y;
    },
    setShot(name) {
      shot = name;
    },
    setMood(name, immediate = false) {
      applyMood(name, immediate);
    },
    arm(opts) {
      phase = "climb";
      speedMul = opts.speed ?? 1;
      creepMul = opts.creep ?? 0.8;
      trembleDur = opts.tremble ?? 1.1;
      maxProgress = progress;
      hawkT = -1;
      rate = 0;
    },
    disarm() {
      if (phase === "climb" || phase === "idle") phase = "idle";
    },
    reset() {
      progress = 0.055;
      playerT = clamp(progress - PUSH_GAP / PATH_LEN, 0, 1);
      lastProgress = progress;
      phase = "idle";
      maxProgress = progress;
      slipV = 0;
      rate = 0;
      hawkT = -1;
      sway = 0;
      shot = "title";
      applyMood("dawn", true);
    },
    update(dt, input) {
      time += dt;
      let event = null;
      const wantPush = !!input.push && phase === "climb";
      sway = damp(sway, clamp(input.sway || 0, -1, 1), 5, dt);

      if (phase === "climb") {
        const slope = 1 + Math.pow(Math.max(progress, 0), 1.65) * 1.9;
        if (wantPush) {
          rate = (PUSH_BASE * speedMul) / slope;
          progress += rate * dt;
        } else if (progress > 0.025) {
          const creep =
            (0.01 + progress * progress * 0.055) *
            creepMul *
            THREE.MathUtils.smoothstep(progress, 0.05, 0.16);
          progress = Math.max(0.02, progress - creep * dt);
          rate = 0;
        } else {
          rate = 0;
        }
        if (progress >= SLIP_AT) {
          progress = SLIP_AT;
          phase = "tremble";
          trembleT = 0;
          event = "crest";
          rate = 0;
        }
        if (progress > maxProgress) maxProgress = progress;
      } else if (phase === "tremble") {
        trembleT += dt;
        progress = SLIP_AT + (reduceMotion ? 0 : Math.sin(trembleT * 26) * 0.0032);
        rate = 0;
        if (trembleT >= trembleDur) {
          phase = "slip";
          slipV = 0.035;
          event = "slipped";
        }
      } else if (phase === "slip") {
        slipV = Math.min(0.16, slipV + dt * 0.025);
        progress -= slipV * dt;
        rate = -slipV;
        if (progress <= 0.02) {
          progress = 0.02;
          phase = "idle";
          slipV = 0;
          rate = 0;
          event = "settled";
        }
      }

      placeFigure(dt, wantPush);
      updateDust(dt);
      updateMotes();
      updateHawk(dt);
      updateCamera(dt);
      updateMood(dt);

      const focus = boulder.position;
      sun.position.copy(focus).add(SUN_OFFSET);
      sun.target.position.copy(focus);

      sky.position.copy(camera.position);
      renderer.render(scene, camera);

      return {
        phase,
        progress,
        maxProgress,
        pushing: wantPush,
        rate,
        event,
        mood: moodName,
      };
    },
  };
}
