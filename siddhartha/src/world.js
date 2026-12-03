import * as THREE from 'three';
import { listens } from './story.js';

const START = { x: 15, z: -40, yaw: 0 };
const RIVER = 14;

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, y) {
  return noise(x, y) * 0.6 + noise(x * 2, y * 2) * 0.3 + noise(x * 4, y * 4) * 0.1;
}

export function groundY(x, z) {
  if (Math.abs(x) < RIVER) {
    const t = 1 - Math.abs(x) / RIVER;
    return -1.5 * t * t;
  }
  let y = (fbm(x * 0.07 + 2, z * 0.07) - 0.45) * 0.5;
  if (x < -RIVER) y += (-x - RIVER) * 0.04;
  if (x > 0 && Math.abs(x - 15) < 2.6) y *= 0.3;
  return y;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.94,
    metalness: 0,
    flatShading: true,
  });
}

const waterVertex = `
  uniform float uTime;
  varying float vAcross;
  varying float vAlong;
  varying vec3 vWorld;
  void main() {
    vec3 p = position;
    p.z += sin(p.y * 0.12 + uTime * 0.45) * 0.03 + sin(p.x * 0.25 + uTime * 0.3) * 0.015;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    vAcross = clamp(abs(position.x) / 11.0, 0.0, 1.0);
    vAlong = position.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const waterFragment = `
  uniform float uTime;
  varying float vAcross;
  varying float vAlong;
  varying vec3 vWorld;
  void main() {
    float flow = sin(vAlong * 0.11 - uTime * 0.35) * 0.5 + 0.5;
    float slow = sin(vAlong * 0.045 + vAcross * 1.6 + uTime * 0.22) * 0.5 + 0.5;
    vec3 deep = vec3(0.16, 0.34, 0.40);
    vec3 mid = vec3(0.26, 0.48, 0.52);
    vec3 light = vec3(0.42, 0.60, 0.60);
    vec3 shore = vec3(0.55, 0.66, 0.60);
    vec3 col = mix(deep, mid, flow);
    col = mix(col, light, slow * 0.45);
    col = mix(col, shore, smoothstep(0.55, 1.0, vAcross) * 0.8);
    float dist = length(vWorld - cameraPosition);
    float fogMix = smoothstep(36.0, 112.0, dist);
    col = mix(col, vec3(0.953, 0.894, 0.800), fogMix);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function makePerson(robeMat, hairMat, hemMat, skinMat) {
  const g = new THREE.Group();
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.05, 7), robeMat);
  robe.position.y = 0.62;
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.12, 7), hemMat);
  hem.position.y = 0.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), skinMat);
  head.position.y = 1.32;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), hairMat);
  hair.position.y = 1.4;
  hair.scale.y = 0.72;
  const armGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.42, 6);
  const arm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 1.0, 0.04);
    pivot.rotation.z = -side * 0.22;
    const mesh = new THREE.Mesh(armGeo, robeMat);
    mesh.position.y = -0.2;
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };
  const armL = arm(-1);
  const armR = arm(1);
  g.add(robe, hem, head, hair, armL, armR);
  g.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  g.userData.armL = armL;
  g.userData.armR = armR;
  return g;
}

function ropeBetween(a, b, material) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, length, 4), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.castShadow = true;
  return mesh;
}

export class RiverWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    if (!this.renderer.getContext()) throw new Error('WebGL unavailable');
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3e4cc);
    this.scene.fog = new THREE.Fog(0xf3e4cc, 34, 108);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 280);

    this.time = 0;
    this.yaw = START.yaw;
    this.pitch = 0.04;
    this.phase = 0;
    this.speed = 0;
    this.colliders = [];
    this.floaters = [];
    this.rings = [];
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._look = new THREE.Vector3();
    this._shot = '';

    this._buildLights();
    this._buildSky();
    this._buildGround();
    this._buildWater();
    this._buildLife();
    this._buildPeople();
    this.resize();
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xfff1dc, 0x8d7358, 0.82);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffe2b8, 1.55);
    sun.position.set(-48, 64, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const cam = sun.shadow.camera;
    cam.left = -60;
    cam.right = 60;
    cam.top = 60;
    cam.bottom = -60;
    cam.near = 8;
    cam.far = 180;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.035;
    sun.target.position.set(12, 0, 0);
    this.scene.add(sun);
    this.scene.add(sun.target);
    const fill = new THREE.DirectionalLight(0xd5e4ee, 0.38);
    fill.position.set(30, 14, 24);
    this.scene.add(fill);
  }

  _buildSky() {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(200, 28, 16),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL1,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#e2b98a') },
          horizon: { value: new THREE.Color('#f6e7d2') },
          bottom: { value: new THREE.Color('#f3e4cc') },
        },
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vPos;
          uniform vec3 top;
          uniform vec3 horizon;
          uniform vec3 bottom;
          void main() {
            float h = normalize(vPos).y;
            vec3 col = mix(horizon, top, smoothstep(0.0, 0.5, h));
            col = mix(bottom, col, smoothstep(-0.15, 0.08, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    this.scene.add(sky);
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(7, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3d4, fog: false }),
    );
    sunDisc.position.set(-78, 46, -24);
    this.scene.add(sunDisc);
  }

  _buildGround() {
    const geo = new THREE.PlaneGeometry(130, 150, 70, 80);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const sandC = new THREE.Color('#e4c89a');
    const wet = new THREE.Color('#c9b48a');
    const grass = new THREE.Color('#7d8f55');
    const grassDark = new THREE.Color('#5c7344');
    const hill = new THREE.Color('#8d7b5c');
    const path = new THREE.Color('#d9c4a0');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = groundY(x, z);
      pos.setY(i, y);
      const n = fbm(x * 0.15, z * 0.15);
      if (y < -0.12) tmp.copy(wet).lerp(sandC, 0.35);
      else if (x > 0 && Math.abs(x - 15) < 2.3) tmp.copy(path).lerp(sandC, n * 0.45);
      else if (Math.abs(x) < 20) tmp.copy(sandC).lerp(grass, Math.min(1, (Math.abs(x) - 9) / 10) * 0.45 + n * 0.08);
      else if (x < -16) tmp.copy(grassDark).lerp(hill, Math.min(1, (-x - 16) / 22));
      else tmp.copy(grass).lerp(grassDark, n);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        metalness: 0,
        flatShading: true,
      }),
    );
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  _buildWater() {
    this.water = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL1,
      uniforms: { uTime: { value: 0 } },
      vertexShader: waterVertex,
      fragmentShader: waterFragment,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(22, 140, 24, 40), this.water);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.28;
    this.scene.add(mesh);
  }

  _addTree(x, z, scale, kind, materials) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.15, 5), materials.trunk);
    trunk.position.y = 0.55 * scale;
    trunk.scale.setScalar(scale);
    trunk.castShadow = true;
    group.add(trunk);
    const geo = kind === 'fig' ? materials.figGeo : materials.coneGeo;
    const foliage = new THREE.Mesh(geo, kind === 'fig' ? materials.leafA : materials.leafB);
    foliage.castShadow = true;
    if (kind === 'fig') {
      foliage.position.y = 1.7 * scale;
      foliage.scale.set(1.5 * scale, 0.85 * scale, 1.5 * scale);
    } else {
      foliage.position.y = 1.85 * scale;
      foliage.scale.setScalar(scale);
    }
    group.add(foliage);
    if (kind === 'fig') {
      const top = new THREE.Mesh(materials.figGeo, materials.leafC);
      top.position.set(0.4 * scale, 2.15 * scale, 0.1);
      top.scale.setScalar(0.85 * scale);
      top.castShadow = true;
      group.add(top);
    }
    const gy = groundY(x, z);
    group.position.set(x, gy, z);
    this.scene.add(group);
    this.colliders.push({ x, z, r: kind === 'fig' ? 0.85 * scale : 0.55 * scale });
  }

  _addStone(x, z, s, flat, material, collide = true) {
    const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), material);
    mesh.scale.set(s, s * flat, s * 0.92);
    mesh.position.set(x, groundY(x, z) + s * flat * 0.45, z);
    mesh.rotation.y = x * 0.7 + z;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (collide) this.colliders.push({ x, z, r: s * 0.62 });
  }

  _buildLife() {
    const M = {
      trunk: mat(0x6b5038),
      leafA: mat(0x3e5644),
      leafB: mat(0x4d6744),
      leafC: mat(0x6d8654),
      rock: mat(0x8a8174),
      rockDark: mat(0x6e675e),
      reed: mat(0x7f8f56),
      pad: mat(0x2f5c48),
      wood: mat(0x6a4b34),
      woodDark: mat(0x4a3424),
      plaster: mat(0xd9c6a4),
      roof: mat(0x8d5436),
      door: mat(0x5c4034),
    };
    M.coneGeo = new THREE.ConeGeometry(0.95, 1.7, 6);
    M.figGeo = new THREE.IcosahedronGeometry(0.85, 0);
    this.materials = M;

    const rand = mulberry32(11);
    for (let i = 0; i < 26; i += 1) {
      const far = i < 12;
      const x = far ? -18 - rand() * 22 : 23 + rand() * 14;
      const z = -58 + rand() * 116;
      const kind = rand() > 0.72 ? 'fig' : 'sal';
      this._addTree(x, z, 0.85 + rand() * 0.85, kind, M);
    }
    this._addTree(19, 16.2, 1.35, 'fig', M);
    this._addTree(22, -2, 1.15, 'sal', M);
    this._addTree(24, -28, 1.25, 'fig', M);

    const reeds = listens[0];
    const reedGroup = new THREE.Group();
    for (let i = 0; i < 10; i += 1) {
      const h = 0.75 + (i % 4) * 0.28;
      const reed = new THREE.Mesh(new THREE.ConeGeometry(0.045, h, 4), M.reed);
      reed.position.set((i % 4) * 0.2, h / 2, Math.floor(i / 4) * 0.22);
      reed.castShadow = true;
      reedGroup.add(reed);
    }
    reedGroup.position.set(reeds.x - 1.5, groundY(reeds.x - 1.5, reeds.z), reeds.z);
    this.scene.add(reedGroup);
    this.colliders.push({ x: reeds.x - 1.5, z: reeds.z, r: 0.55 });

    const bend = listens[1];
    this._addStone(bend.x - 1.15, bend.z + 0.3, 0.72, 0.42, M.rock);
    const sitting = listens[2];
    this._addStone(sitting.x - 1.2, sitting.z, 1.15, 0.32, M.rock);

    for (let i = 0; i < 14; i += 1) {
      const far = i < 5;
      const x = far ? -16 - rand() * 16 : 12 + rand() * 18;
      const z = -50 + rand() * 100;
      if (!far && Math.abs(x - 15) < 1.6) continue;
      this._addStone(x, z, 0.35 + rand() * 0.55, 0.5 + rand() * 0.3, rand() > 0.5 ? M.rock : M.rockDark, !far);
    }
    this._addStone(-22, -8, 2.1, 0.62, M.rockDark, false);
    this._addStone(-28, 20, 1.6, 0.7, M.rock, false);

    const tuftGeo = new THREE.ConeGeometry(0.16, 0.55, 4);
    tuftGeo.translate(0, 0.275, 0);
    const tufts = new THREE.InstancedMesh(tuftGeo, M.leafC, 160);
    tufts.castShadow = false;
    tufts.receiveShadow = true;
    const dummy = new THREE.Object3D();
    let n = 0;
    for (let i = 0; i < 160; i += 1) {
      const side = rand() > 0.35 ? 1 : -1;
      const x = side > 0 ? 17.5 + rand() * 14 : -16 - rand() * 18;
      const z = -55 + rand() * 110;
      dummy.position.set(x, groundY(x, z), z);
      dummy.scale.set(0.8 + rand() * 0.5, 0.7 + rand() * 0.9, 0.8 + rand() * 0.5);
      dummy.rotation.y = rand() * Math.PI;
      dummy.updateMatrix();
      tufts.setMatrixAt(n, dummy.matrix);
      n += 1;
    }
    tufts.count = n;
    this.scene.add(tufts);

    const padGeo = new THREE.CircleGeometry(0.42, 7);
    for (let i = 0; i < 8; i += 1) {
      const pad = new THREE.Mesh(padGeo, M.pad);
      pad.rotation.x = -Math.PI / 2;
      const x = 3 + rand() * 4.5;
      const z = -30 + i * 9;
      pad.position.set(x, -0.2, z);
      this.scene.add(pad);
      this.floaters.push({ mesh: pad, base: -0.2, phase: i });
    }

    const ferry = listens[3];
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 3.6), M.wood);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.15, 4), M.wood);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 2.15;
    const stern = nose.clone();
    stern.rotation.x = -Math.PI / 2;
    stern.position.z = -2.15;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.7), M.woodDark);
    seat.position.y = 0.18;
    boat.add(hull, nose, stern, seat);
    boat.position.set(5.1, -0.16, ferry.z + 0.6);
    this.scene.add(boat);
    this.boat = boat;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 5), M.woodDark);
    post.position.set(10.4, groundY(10.4, ferry.z) + 0.4, ferry.z - 0.4);
    post.castShadow = true;
    this.scene.add(post);
    this.scene.add(
      ropeBetween(
        new THREE.Vector3(10.4, post.position.y + 0.3, ferry.z - 0.4),
        new THREE.Vector3(5.7, 0.05, ferry.z + 0.2),
        M.woodDark,
      ),
    );

    const hut = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.45, 2.5), M.plaster);
    wall.position.y = 0.75;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.05, 4), M.roof);
    roof.position.y = 1.9;
    roof.rotation.y = Math.PI / 4;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.08), M.door);
    door.position.set(0, 0.48, 1.28);
    hut.add(wall, roof, door);
    hut.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const hx = 23.5;
    const hz = ferry.z + 3.5;
    hut.position.set(hx, groundY(hx, hz), hz);
    hut.rotation.y = -Math.PI / 2;
    this.scene.add(hut);
    this.colliders.push({ x: hx, z: hz, r: 1.9 });

    const ringGeo = new THREE.RingGeometry(0.72, 0.88, 28);
    listens.forEach((spot) => {
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: 0xe6d3b0,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(spot.x, groundY(spot.x, spot.z) + 0.06, spot.z);
      this.scene.add(ring);
      this.rings.push({ mesh: ring, spot });
    });
  }

  _buildPeople() {
    const skin = mat(0xd39a72);
    const ivory = mat(0xf4efe6);
    const saffron = mat(0xc4552a);
    const dark = mat(0x241c18);
    const indigo = mat(0x3d4c57);
    const grey = mat(0xc9c3b8);
    const hem = mat(0x6a6048);
    this.player = makePerson(ivory, dark, saffron, skin);
    this.player.position.set(START.x, groundY(START.x, START.z), START.z);
    this.scene.add(this.player);

    this.vasudeva = makePerson(indigo, grey, hem, skin);
    const spot = listens[3];
    const vx = spot.x - 1.35;
    this.vasudeva.position.set(vx, groundY(vx, spot.z), spot.z);
    this.vasudeva.rotation.y = -1.15;
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.034, 1.35, 5),
      this.materials.wood,
    );
    staff.position.set(0.32, 0.68, 0.12);
    staff.rotation.z = 0.12;
    staff.castShadow = true;
    this.vasudeva.add(staff);
    this.scene.add(this.vasudeva);
    this.colliders.push({ x: vx, z: spot.z, r: 0.7 });
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  reset() {
    this.yaw = START.yaw;
    this.pitch = 0.04;
    this.speed = 0;
    this.player.position.set(START.x, groundY(START.x, START.z), START.z);
    this.player.rotation.y = this.yaw;
    this._shot = '';
  }

  followPose() {
    const px = this.player.position.x;
    const py = this.player.position.y;
    const pz = this.player.position.z;
    const dist = 7.1;
    const side = 0.7;
    const pos = new THREE.Vector3(
      px - Math.sin(this.yaw) * dist + Math.cos(this.yaw) * side,
      py + 3.05,
      pz - Math.cos(this.yaw) * dist - Math.sin(this.yaw) * side,
    );
    const look = new THREE.Vector3(
      px + Math.sin(this.yaw) * 2.4,
      py + 1.05 + this.pitch * 2.6,
      pz + Math.cos(this.yaw) * 2.4,
    );
    return { pos, look };
  }

  _cinematicPose(shot) {
    const shots = {
      wide: { pos: [26, 6.2, -49], look: [10, 1.15, -20] },
      mid: { pos: [24, 6.4, -22], look: [6, 0.8, 8] },
      ferry: { pos: [20, 4.4, 16], look: [8, 1.15, 30] },
    };
    if (shot === 'start' || shot === 'play') return this.followPose();
    const chosen = shots[shot] || shots.wide;
    const drift = this.reduceMotion ? 0 : Math.sin(this.time * 0.15);
    return {
      pos: new THREE.Vector3(chosen.pos[0] + drift * 0.35, chosen.pos[1] + drift * 0.08, chosen.pos[2]),
      look: new THREE.Vector3(...chosen.look),
    };
  }

  _separate(x, z) {
    for (let pass = 0; pass < 2; pass += 1) {
      for (const c of this.colliders) {
        const dx = x - c.x;
        const dz = z - c.z;
        const d = Math.hypot(dx, dz) || 0.0001;
        if (d < c.r) {
          x += (dx / d) * (c.r - d);
          z += (dz / d) * (c.r - d);
        }
      }
    }
    return {
      x: Math.max(10.8, Math.min(33, x)),
      z: Math.max(-48, Math.min(40, z)),
    };
  }

  move(dt, input) {
    const lookScale = 0.0022;
    this.yaw -= input.lookX * lookScale;
    this.pitch -= input.lookY * 0.0015;
    this.pitch = Math.max(-0.28, Math.min(0.55, this.pitch));

    const turn = (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0)
      - (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0);
    this.yaw += turn * 1.55 * dt;

    const forward = (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0)
      - (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0);
    const target = forward * 3.7;
    this.speed += (target - this.speed) * Math.min(1, dt * 8);
    const step = this.speed * dt;
    let x = this.player.position.x + Math.sin(this.yaw) * step;
    let z = this.player.position.z + Math.cos(this.yaw) * step;
    ({ x, z } = this._separate(x, z));
    const moving = Math.abs(this.speed) > 0.15;
    this.phase += dt * (moving ? 7.2 : 1.4);
    const bob = moving ? Math.abs(Math.sin(this.phase)) * 0.04 : 0;
    this.player.position.set(x, groundY(x, z) + bob, z);
    this.player.rotation.y = this.yaw;
    const swing = moving ? Math.sin(this.phase) * 0.5 : Math.sin(this.time * 1.1) * 0.04;
    this.player.userData.armL.rotation.x = swing;
    this.player.userData.armR.rotation.x = -swing;
  }

  nearest(radius = 3.5) {
    let best = null;
    let bestD = radius;
    const x = this.player.position.x;
    const z = this.player.position.z;
    for (const spot of listens) {
      const d = Math.hypot(x - spot.x, z - spot.z);
      if (d < bestD) {
        best = spot;
        bestD = d;
      }
    }
    return best;
  }

  waterCloseness() {
    const d = Math.abs(this.camera.position.x);
    return 1 - THREE.MathUtils.clamp((d - 4) / 30, 0, 1);
  }

  _nudgeCamera(pos) {
    const nudged = pos.clone();
    for (const c of this.colliders) {
      const dx = nudged.x - c.x;
      const dz = nudged.z - c.z;
      const d = Math.hypot(dx, dz) || 0.001;
      const min = c.r + 0.55;
      if (d < min) {
        nudged.x += (dx / d) * (min - d);
        nudged.z += (dz / d) * (min - d);
      }
    }
    return nudged;
  }

  update(dt, view) {
    this.time += dt;
    if (!this.reduceMotion) this.water.uniforms.uTime.value = this.time;
    const idle = Math.sin(this.time * 0.8) * 0.05;
    this.vasudeva.userData.armL.rotation.x = idle;
    this.vasudeva.userData.armR.rotation.x = 0.18 - idle;
    if (!this.reduceMotion) {
      this.boat.position.y = -0.16 + Math.sin(this.time * 0.8) * 0.035;
      this.boat.rotation.z = Math.sin(this.time * 0.45) * 0.015;
      for (const floater of this.floaters) {
        floater.mesh.position.y = floater.base + Math.sin(this.time * 0.9 + floater.phase) * 0.025;
      }
    }

    const px = this.player.position.x;
    const pz = this.player.position.z;
    for (const ring of this.rings) {
      const d = Math.hypot(px - ring.spot.x, pz - ring.spot.z);
      const heard = view.heard && view.heard.has(ring.spot.id);
      const close = d < 8;
      ring.mesh.material.opacity = heard ? 0.07 : close ? 0.38 : 0.14;
      const pulse = this.reduceMotion ? 1 : 1 + Math.sin(this.time * 2 + ring.spot.z) * 0.04;
      ring.mesh.scale.setScalar(heard ? 1 : pulse);
    }

    const follow = view.mode === 'play' || view.mode === 'ending' || view.shot === 'start';
    const pose = follow ? this.followPose() : this._cinematicPose(view.shot || 'wide');
    const desired = this._nudgeCamera(pose.pos);
    if (view.shot !== this._shot && !follow) {
      this.camera.position.copy(desired);
      this._look.copy(pose.look);
      this._shot = view.shot;
    } else if (this.camera.position.distanceTo(desired) > 14) {
      this.camera.position.copy(desired);
      this._look.copy(pose.look);
      this._shot = view.shot || 'play';
    } else {
      const k = 1 - Math.pow(0.0015, dt);
      this.camera.position.lerp(desired, k);
      this._look.lerp(pose.look, k);
      this._shot = view.shot || 'play';
    }
    this.camera.lookAt(this._look);
    this.renderer.render(this.scene, this.camera);
  }
}
