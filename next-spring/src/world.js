import * as THREE from 'three'

const TERRAIN = (x, z) =>
  Math.sin(x * 0.37 + 1.2) * Math.cos(z * 0.31) * 0.08 +
  Math.sin(x * 0.15 + z * 0.19) * 0.05

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v))
}

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0.02,
    flatShading: true,
    ...extra,
  })
}

function ease(k) {
  return k * k * (3 - 2 * k)
}

export class World {
  constructor(canvas) {
    this.canvas = canvas
    this.mode = 'title'
    this.time = 0
    this.tweens = []
    this.keys = new Set()
    this.orbit = 0.4
    this.pitch = 0.32
    this.gait = 0
    this.rainLife = 5
    this.donkeyBusy = false
    this.hooks = { fade: async (fn) => fn?.() }

    this.spot = {
      porch: new THREE.Vector3(-6.2, 0, 12.4),
      gap: new THREE.Vector3(-2.35, 0, 0.45),
      door: new THREE.Vector3(-4.35, 0, 6.15),
      far: new THREE.Vector3(-3.3, 0, -11.4),
      bath: new THREE.Vector3(-5.35, 0, -3.15),
      edge: new THREE.Vector3(-4.2, 0, -14.2),
      work: new THREE.Vector3(-2.15, 0, 0.2),
    }
    this.hutPos = new THREE.Vector3(-10.2, 0, 10.2)
    this.currentMeet = this.spot.gap

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.96
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.scene = new THREE.Scene()
    this.scene.background = this.makeSky()
    this.scene.fog = new THREE.Fog(0xd7e4c6, 18, 52)

    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 180)
    this.raycaster = new THREE.Raycaster()
    this.blockers = []
    this.treeBlocks = []
    this._forward = new THREE.Vector3()
    this._right = new THREE.Vector3()
    this._move = new THREE.Vector3()
    this._target = new THREE.Vector3()
    this._camDesired = new THREE.Vector3()

    this.mats = {
      wood: mat(0x8d6b43),
      woodDark: mat(0x5c412c),
      newWood: mat(0xc4a06a),
      ruin: mat(0x4a3828),
      post: mat(0x6e5134),
    }
    this.onionMats = []

    this.buildLights()
    this.buildLand()
    this.buildFence()
    this.buildHut()
    this.buildCottage()
    this.buildProps()
    this.buildTrees()
    this.buildCharacters()
    this.buildWeather()
    this.bindInput()

    this.applyVisual(this.titleVisual(), { placePlayer: true, rain: true })
    this.mode = 'title'
  }

  titleVisual() {
    return {
      damage: 2,
      patchy: false,
      scorch: 0,
      dragon: 0.45,
      steam: 0.7,
      quest: false,
      plate: false,
      puss: false,
      note: null,
      donkey: 'fence',
      mood: 'gold',
      meet: 'gap',
      start: 'porch',
    }
  }

  makeSky() {
    const c = document.createElement('canvas')
    c.width = 8
    c.height = 512
    const g = c.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, '#6c93ab')
    grad.addColorStop(0.38, '#b9d0e2')
    grad.addColorStop(0.7, '#efe3b6')
    grad.addColorStop(1, '#d7e4c6')
    g.fillStyle = grad
    g.fillRect(0, 0, 8, 512)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
  }

  textTexture(text, { bg = '#f3e7cb', color = '#2a2118', size = 54, w = 512, h = 512 } = {}) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const g = c.getContext('2d')
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(70,48,28,0.35)'
    g.lineWidth = 18
    g.strokeRect(16, 16, w - 32, h - 32)
    g.fillStyle = color
    g.font = `600 ${size}px Georgia, serif`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const lines = String(text).split('\n')
    const lh = size * 1.18
    const top = h / 2 - ((lines.length - 1) * lh) / 2
    lines.forEach((line, i) => g.fillText(line, w / 2, top + i * lh))
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xc9d7aa, 0x3d3428, 0.62)
    this.scene.add(this.hemi)
    this.sun = new THREE.DirectionalLight(0xffd7a4, 1.45)
    this.sun.position.set(18, 20, 12)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(2048, 2048)
    this.sun.shadow.camera.near = 2
    this.sun.shadow.camera.far = 70
    this.sun.shadow.camera.left = -24
    this.sun.shadow.camera.right = 24
    this.sun.shadow.camera.top = 24
    this.sun.shadow.camera.bottom = -24
    this.sun.shadow.bias = -0.00035
    this.scene.add(this.sun)
    this.scene.add(this.sun.target)
    this.fill = new THREE.DirectionalLight(0x9eb6c8, 0.38)
    this.fill.position.set(-12, 8, -10)
    this.scene.add(this.fill)
    this.dragonLight = new THREE.PointLight(0xff5a1a, 0.45, 28, 1.6)
    this.dragonLight.position.set(14.5, 2.2, -7.5)
    this.scene.add(this.dragonLight)
    const windowLight = new THREE.PointLight(0xffb15a, 0.6, 8, 2)
    windowLight.position.set(8.2, 1.6, 3.4)
    this.scene.add(windowLight)
  }

  buildLand() {
    const geo = new THREE.PlaneGeometry(36, 38, 80, 80)
    geo.rotateX(-Math.PI / 2)
    geo.translate(2, 0, 0)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const swamp = new THREE.Color(0x4a4330)
    const mud = new THREE.Color(0x5a4630)
    const yard = new THREE.Color(0x5d783c)
    const wet = new THREE.Color(0x1e2c24)
    const yardMud = new THREE.Color(0x4e6234)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = TERRAIN(x, z)
      pos.setY(i, y)
      if (x < 0) c.copy(swamp).lerp(mud, Math.exp(-(z * z) / 90) * 0.55)
      else c.copy(yard).lerp(yardMud, 0.25 + 0.15 * Math.sin(z * 0.4))
      if (x < -11) c.lerp(wet, clamp((-11 - x) / 4, 0, 1))
      const puddle = Math.exp(-((x + 4.2) ** 2 + (z + 1.2) ** 2) / 8)
      c.lerp(wet, puddle * 0.45)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const ground = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02 }),
    )
    ground.receiveShadow = true
    this.scene.add(ground)

    const waterGeo = new THREE.PlaneGeometry(22, 42, 40, 40)
    this.waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec3 p = position;
          p.z += sin(p.x * 0.55 + uTime * 1.3) * 0.07 + cos(p.y * 0.8 + uTime) * 0.05;
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float r = sin(vUv.x * 28.0 + uTime) * sin(vUv.y * 18.0 - uTime * 0.7);
          vec3 a = vec3(0.10, 0.22, 0.18);
          vec3 b = vec3(0.22, 0.36, 0.28);
          gl_FragColor = vec4(mix(a, b, r * 0.5 + 0.5), 1.0);
        }
      `,
    })
    const water = new THREE.Mesh(waterGeo, this.waterMat)
    water.rotation.x = -Math.PI / 2
    water.position.set(-24, -0.05, 0)
    this.scene.add(water)

    const puddleMat = new THREE.MeshStandardMaterial({ color: 0x1a2820, roughness: 0.22, metalness: 0.12 })
    const puddles = [
      [-8.4, 4.2, 1.1],
      [-7.2, -1.1, 0.7],
      [-3.6, 8.4, 0.55],
      [-9.6, -6.5, 1.35],
      [-4.8, -8.2, 0.65],
    ]
    for (const [x, z, r] of puddles) {
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(r, 14), puddleMat)
      puddle.rotation.x = -Math.PI / 2
      puddle.position.set(x, this.groundY(x, z) + 0.035, z)
      puddle.receiveShadow = true
      this.scene.add(puddle)
    }

    const lilyMat = mat(0x2f6a3c, { roughness: 0.7 })
    for (let i = 0; i < 7; i++) {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.28 + (i % 3) * 0.08, 7), lilyMat)
      pad.rotation.x = -Math.PI / 2
      pad.position.set(-16.4 - (i % 4) * 0.7, 0.02, -8 + i * 2.1)
      this.scene.add(pad)
    }

    const reedGeo = new THREE.ConeGeometry(0.045, 0.9, 4)
    const reeds = new THREE.InstancedMesh(reedGeo, mat(0x6d7a3a), 70)
    const dummy = new THREE.Object3D()
    for (let i = 0; i < 70; i++) {
      const x = -14.6 - Math.random() * 1.1
      const z = -16 + Math.random() * 32
      dummy.position.set(x, 0.4 + TERRAIN(x, z), z)
      dummy.rotation.y = Math.random() * 6
      dummy.rotation.z = (Math.random() - 0.5) * 0.2
      const s = 0.7 + Math.random() * 0.8
      dummy.scale.set(1, s, 1)
      dummy.updateMatrix()
      reeds.setMatrixAt(i, dummy.matrix)
    }
    this.scene.add(reeds)

    const pathMat = mat(0x4a3c28, { roughness: 1 })
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 13.5), pathMat)
    path.rotation.x = -Math.PI / 2
    path.position.set(-4.6, 0.04, 6.4)
    path.receiveShadow = true
    this.scene.add(path)
  }

  groundY(x, z) {
    return TERRAIN(x, z)
  }

  buildFence() {
    this.fence = new THREE.Group()
    this.rails = []
    this.posts = []
    const zs = []
    for (let z = -14; z <= 14; z += 2) zs.push(z)
    zs.forEach((z, i) => {
      const h = 1.25 + ((i * 17) % 5) * 0.03
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), this.mats.post)
      const y = this.groundY(0, z) + h / 2
      post.position.set(0, y, z)
      post.rotation.z = ((i * 13) % 7 - 3) * 0.012
      post.castShadow = true
      post.receiveShadow = true
      post.userData.baseRot = post.rotation.z
      post.userData.baseY = y
      post.userData.z = z
      this.fence.add(post)
      this.posts.push(post)
      if (i === zs.length - 1) return
      const z2 = zs[i + 1]
      const mid = (z + z2) / 2
      ;[0.48, 0.92].forEach((hy, railIndex) => {
        const len = Math.max(0.4, z2 - z - 0.16)
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, len), this.mats.wood)
        const by = this.groundY(0, mid) + hy
        rail.position.set(0, by, mid)
        rail.castShadow = true
        rail.receiveShadow = true
        rail.userData = { z: mid, baseY: by, baseRot: 0, fresh: (i + railIndex) % 3 === 0 }
        this.fence.add(rail)
        this.rails.push(rail)
      })
    })
    this.scene.add(this.fence)
  }

  fallAmount(z, level) {
    const spread = level >= 3 ? 70 : 20
    const center = Math.exp(-(z * z) / spread)
    if (level <= 0) return 0
    if (level === 1) return center > 0.74 ? 0.9 : 0
    if (level === 2) return center > 0.42 ? 1 : center > 0.22 ? 0.25 : 0
    return center > 0.15 ? 1 : 0.5
  }

  poseRail(rail, fall) {
    rail.rotation.z = fall * 1.15
    rail.rotation.x = fall * 0.35
    rail.position.y = rail.userData.baseY - fall * 0.62
  }

  setDamage(level, animate = false) {
    const rails = this.rails.map((rail) => ({
      rail,
      from: rail.userData.fall || 0,
      to: this.fallAmount(rail.userData.z, level),
    }))
    const apply = (k) => {
      for (const r of rails) {
        const fall = r.from + (r.to - r.from) * k
        r.rail.userData.fall = fall
        this.poseRail(r.rail, fall)
      }
      for (const post of this.posts) {
        const lean = level >= 3 ? Math.sin(post.userData.z * 0.7) * 0.16 : 0
        post.rotation.z = post.userData.baseRot + lean * k
      }
    }
    if (!animate) {
      apply(1)
      return Promise.resolve()
    }
    return this.tween(1.15, (e) => apply(e))
  }

  applyPatchy(patchy) {
    for (const rail of this.rails) {
      rail.material = patchy && rail.userData.fresh ? this.mats.newWood : this.mats.wood
    }
  }

  buildHut() {
    const g = new THREE.Group()
    const wall = mat(0x6d5438)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 2.5, 8), wall)
    body.position.y = 1.25
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.7, 8), mat(0x3a2c22))
    roof.position.y = 3.15
    roof.castShadow = true
    g.add(roof)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.78), mat(0x3a291c))
    door.position.set(2.16, 0.75, 0.05)
    g.add(door)
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 6), mat(0x4a4038))
    chimney.position.set(0.7, 3.7, -0.2)
    g.add(chimney)
    this.chimney = new THREE.Vector3()
    const win = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0x1c140e, emissive: 0x5a3018, emissiveIntensity: 0.4 }),
    )
    win.position.set(1.7, 1.7, 0.85)
    win.rotation.y = Math.PI / 2
    g.add(win)

    g.position.copy(this.hutPos)
    this.scene.add(g)
    this.hut = g
    this.blockers.push(body, roof)

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.7),
      new THREE.MeshStandardMaterial({
        map: this.textTexture('KEEP\nOUT', { bg: '#d7c39a', size: 92, h: 360 }),
        roughness: 0.8,
      }),
    )
    sign.position.set(-8.1, 1.35, 13.5)
    sign.rotation.y = -0.5
    this.scene.add(sign)

    this.shrekNote = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.7),
      new THREE.MeshStandardMaterial({ map: this.textTexture(' '), roughness: 0.9 }),
    )
    this.shrekNote.position.set(-7.95, 1.55, 10.55)
    this.shrekNote.rotation.y = Math.PI / 2
    this.shrekNote.visible = false
    this.scene.add(this.shrekNote)

    this.questScroll = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.7),
      new THREE.MeshStandardMaterial({
        map: this.textTexture('QUEST', { bg: '#f6edd4', color: '#6e2a22', size: 64, w: 256, h: 420 }),
        roughness: 0.7,
      }),
    )
    this.questScroll.position.set(-7.9, 1.15, 9.75)
    this.questScroll.rotation.y = 0.4
    this.questScroll.visible = false
    this.scene.add(this.questScroll)
  }

  buildCottage() {
    const g = new THREE.Group()
    const wall = mat(0xe4d2ae, { roughness: 0.8 })
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.15, 2.3), wall)
    body.position.y = 1.08
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 1.25, 4), mat(0x7a3d36))
    roof.position.y = 2.55
    roof.rotation.y = Math.PI / 4
    roof.castShadow = true
    g.add(roof)
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.08), mat(0x8d4a55))
    door.position.set(-1.26, 0.62, 0.15)
    g.add(door)
    const win = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffd7a2,
        emissive: 0xffb15a,
        emissiveIntensity: 0.7,
        roughness: 0.4,
      }),
    )
    win.position.set(-1.26, 1.45, -0.45)
    win.rotation.y = -Math.PI / 2
    g.add(win)
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.28), mat(0x6b4a32))
    box.position.set(-1.35, 0.95, -0.45)
    g.add(box)
    for (let i = 0; i < 3; i++) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mat([0xe25b4a, 0xf0d15a, 0x7a4aa8][i]))
      flower.position.set(-1.35, 1.1, -0.58 + i * 0.14)
      g.add(flower)
    }
    g.position.set(8.5, 0, 3.4)
    this.scene.add(g)
    this.cottage = g

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.85),
      new THREE.MeshStandardMaterial({
        map: this.textTexture('HI,\nNEIGHBOR', { bg: '#f7e7c2', color: '#7a3b45', size: 68 }),
        roughness: 0.75,
      }),
    )
    sign.position.set(3.4, 1.2, 6.4)
    sign.rotation.y = -Math.PI / 2
    this.scene.add(sign)

    this.donkeyNote = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.95),
      new THREE.MeshStandardMaterial({ map: this.textTexture(' '), roughness: 0.9 }),
    )
    this.donkeyNote.position.set(7.15, 1.35, 3.7)
    this.donkeyNote.rotation.y = -Math.PI / 2
    this.donkeyNote.visible = false
    this.scene.add(this.donkeyNote)

    const vanePost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 5), this.mats.woodDark)
    vanePost.position.set(8.5, 3.6, 3.4)
    this.scene.add(vanePost)
    const waffle = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 8), mat(0xe0a04a))
    waffle.position.set(8.5, 4.75, 3.4)
    this.scene.add(waffle)
  }

  buildProps() {
    const bath = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 18),
      new THREE.MeshStandardMaterial({ color: 0x3a2c1c, roughness: 0.35, metalness: 0.08 }),
    )
    bath.rotation.x = -Math.PI / 2
    bath.position.copy(this.spot.bath)
    bath.position.y = this.groundY(bath.position.x, bath.position.z) + 0.04
    bath.receiveShadow = true
    this.scene.add(bath)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 16), mat(0x6a5538))
    rim.rotation.x = Math.PI / 2
    rim.position.copy(bath.position)
    this.scene.add(rim)

    this.onionGroup = new THREE.Group()
    const leaf = mat(0x6f8f3a)
    for (let i = 0; i < 8; i++) {
      const bulbMat = mat(0xefe6d4)
      bulbMat.userData.base = 0xefe6d4
      this.onionMats.push(bulbMat)
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), bulbMat)
      const x = -4.4 + (i % 4) * 0.38
      const z = -7.4 - Math.floor(i / 4) * 0.4
      bulb.position.set(x, this.groundY(x, z) + 0.1, z)
      bulb.scale.y = 1.2
      this.onionGroup.add(bulb)
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.35, 4), leaf)
      stalk.position.set(x, bulb.position.y + 0.22, z)
      this.onionGroup.add(stalk)
    }
    this.scene.add(this.onionGroup)

    const pile = new THREE.Group()
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 6), this.mats.woodDark)
      log.rotation.z = Math.PI / 2
      log.rotation.y = i * 0.4
      log.position.set(0, 0.12 + i * 0.08, 0)
      log.castShadow = true
      pile.add(log)
    }
    pile.position.set(-3.3, this.groundY(-3.3, 1.7), 1.7)
    this.scene.add(pile)

    this.scorch = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 20),
      new THREE.MeshStandardMaterial({
        color: 0x140e0b,
        transparent: true,
        opacity: 0,
        roughness: 1,
        depthWrite: false,
      }),
    )
    this.scorch.rotation.x = -Math.PI / 2
    this.scorch.position.set(-4.3, 0.045, -2.2)
    this.scorch.scale.set(1.35, 1, 0.72)
    this.scene.add(this.scorch)

    this.wing = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 4.5),
      new THREE.MeshBasicMaterial({ color: 0x1a120e, transparent: true, opacity: 0, depthWrite: false }),
    )
    this.wing.rotation.x = -Math.PI / 2
    this.wing.visible = false
    this.scene.add(this.wing)

    const eyeMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x2a0904,
        emissive: 0xff4a12,
        emissiveIntensity: 0.8,
        roughness: 0.4,
      })
    this.eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), eyeMat())
    this.eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), eyeMat())
    const dragon = new THREE.Group()
    const dHide = mat(0x3a221c)
    const dBody = new THREE.Mesh(new THREE.SphereGeometry(1.15, 7, 5), dHide)
    dBody.scale.set(1.5, 0.55, 2.1)
    dBody.position.set(0, 0.45, 0)
    dBody.castShadow = true
    dragon.add(dBody)
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), dHide)
    dHead.scale.set(0.9, 0.7, 1.3)
    dHead.position.set(-0.2, 0.85, 1.35)
    dragon.add(dHead)
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.7), dHide)
    snout.position.set(-0.2, 0.72, 2.05)
    dragon.add(snout)
    this.eyeL.position.set(-0.42, 0.98, 1.7)
    this.eyeR.position.set(0.02, 0.98, 1.72)
    dragon.add(this.eyeL, this.eyeR)
    dragon.position.set(15.2, 0, -9.2)
    dragon.rotation.y = -0.9
    this.scene.add(dragon)
    this.dragonLight.position.set(14.2, 1.6, -7.2)

    this.stepPlate = this.makePlate()
    this.stepPlate.visible = false
    this.scene.add(this.stepPlate)
  }

  makePlate() {
    const g = new THREE.Group()
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.04, 10), mat(0xf4f0e6, { roughness: 0.5 }))
    g.add(plate)
    for (let i = 0; i < 3; i++) {
      const waffle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 6), mat(0xe0a04a))
      waffle.position.set((i - 1) * 0.1, 0.04, (i % 2) * 0.04)
      g.add(waffle)
    }
    return g
  }

  buildTrees() {
    const spots = [
      [-13.6, 5.5, 1.15, false],
      [-13.1, -8.6, 1.3, false],
      [-12.2, 14.2, 0.9, false],
      [4.8, -5.6, 1.25, true],
      [12.4, 8.2, 1.1, false],
      [6.2, 12.6, 0.95, false],
      [13.5, -3.2, 1.35, false],
      [-14.2, -1.5, 1.05, false],
    ]
    for (const [x, z, s, puss] of spots) {
      const tree = this.makeTree(s, puss)
      tree.position.set(x, this.groundY(x, z), z)
      this.scene.add(tree)
      if (x < -1) this.treeBlocks.push({ x, z, r: 0.55 * s })
    }
  }

  makeTree(scale, withBranch) {
    const g = new THREE.Group()
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.22 * scale, 2.6 * scale, 6), mat(0x4a3828))
    trunk.position.y = 1.3 * scale
    trunk.castShadow = true
    g.add(trunk)
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scale, 7, 5), mat(0x2a4526))
    canopy.scale.set(1.25, 0.48, 1.05)
    canopy.position.y = 2.55 * scale
    canopy.castShadow = true
    g.add(canopy)
    const canopy2 = new THREE.Mesh(new THREE.SphereGeometry(0.62 * scale, 6, 5), mat(0x1d3420))
    canopy2.position.y = 2.95 * scale
    canopy2.castShadow = true
    g.add(canopy2)
    if (withBranch) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.1, 5), mat(0x4e3b2c))
      branch.position.set(-1.15, 2.7, 0.15)
      branch.rotation.z = Math.PI / 2.5
      g.add(branch)
      this.pussAnchor = new THREE.Group()
      this.pussAnchor.position.set(-2.15, 2.95, 0.2)
      g.add(this.pussAnchor)
    }
    const mossMat = mat(0x1c3020, { side: THREE.DoubleSide })
    for (const side of [-1, 1]) {
      const moss = new THREE.Mesh(new THREE.PlaneGeometry(0.35 * scale, 1.15 * scale), mossMat)
      moss.position.set(side * 0.28 * scale, 1.55 * scale, 0.12 * scale)
      moss.rotation.y = side * 0.4
      g.add(moss)
    }
    return g
  }

  buildCharacters() {
    this.shrek = new THREE.Group()
    this.parts = { root: new THREE.Group() }
    this.shrek.add(this.parts.root)
    this.buildShrek(this.parts.root)
    this.scene.add(this.shrek)

    this.donkey = new THREE.Group()
    this.dparts = {}
    this.buildDonkey(this.donkey)
    this.donkey.scale.setScalar(1.18)
    this.scene.add(this.donkey)

    this.puss = this.buildPuss()
    if (this.pussAnchor) this.pussAnchor.add(this.puss)
    else this.scene.add(this.puss)
  }

  buildShrek(root) {
    const skin = mat(0x6e9342)
    const belly = mat(0xa3bf72)
    const cloth = mat(0x6b4228)
    const hide = mat(0x4a3424)

    const legL = new THREE.Group()
    const legR = new THREE.Group()
    for (const [leg, x] of [[legL, -0.28], [legR, 0.3]]) {
      leg.position.set(x, 0.85, 0)
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.7, 6), skin)
      thigh.position.y = -0.35
      thigh.castShadow = true
      leg.add(thigh)
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 6), hide)
      foot.scale.set(1.1, 0.55, 1.5)
      foot.position.set(0, -0.72, 0.12)
      foot.castShadow = true
      leg.add(foot)
      root.add(leg)
    }
    this.parts.legL = legL
    this.parts.legR = legR

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), skin)
    torso.scale.set(1.15, 1.05, 0.92)
    torso.position.y = 1.32
    torso.castShadow = true
    root.add(torso)
    this.parts.torso = torso
    const gut = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), belly)
    gut.position.set(0, 1.22, 0.28)
    gut.scale.set(1, 0.9, 0.7)
    root.add(gut)
    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.5), cloth)
    vest.position.set(0, 1.5, 0.08)
    root.add(vest)
    const vestBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.22), cloth)
    vestBack.position.set(0, 1.48, -0.22)
    root.add(vestBack)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.22, 6), skin)
    neck.position.y = 1.95
    root.add(neck)

    const head = new THREE.Group()
    head.position.y = 2.18
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), skin)
    skull.scale.set(1.05, 0.92, 1)
    skull.castShadow = true
    head.add(skull)
    const earGeo = new THREE.SphereGeometry(0.26, 6, 5)
    const earL = new THREE.Mesh(earGeo, skin)
    earL.scale.set(0.42, 1.15, 0.62)
    earL.position.set(-0.58, 0.02, 0)
    earL.rotation.z = 0.15
    const earR = earL.clone()
    earR.position.x = 0.58
    earR.rotation.z = -0.15
    head.add(earL, earR)
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.1), mat(0x3f5a28))
    brow.position.set(0, 0.08, 0.4)
    head.add(brow)
    const eyeWhite = mat(0xf2f0e6, { roughness: 0.45 })
    const pupil = mat(0x1b140e)
    for (const x of [-0.16, 0.16]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), eyeWhite)
      eye.position.set(x, -0.02, 0.4)
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), pupil)
      dot.position.set(x, -0.02, 0.47)
      head.add(eye, dot)
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), skin)
    nose.scale.set(1.3, 0.7, 0.8)
    nose.position.set(0, -0.12, 0.44)
    head.add(nose)
    root.add(head)
    this.parts.head = head

    const armL = new THREE.Group()
    const armR = new THREE.Group()
    for (const [arm, x] of [[armL, -0.62], [armR, 0.62]]) {
      arm.position.set(x, 1.62, 0)
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), skin)
      shoulder.castShadow = true
      arm.add(shoulder)
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.66, 6), skin)
      limb.position.y = -0.36
      limb.castShadow = true
      arm.add(limb)
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), skin)
      hand.position.y = -0.74
      arm.add(hand)
      root.add(arm)
    }
    this.parts.armL = armL
    this.parts.armR = armR
    const hammer = new THREE.Group()
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.7, 5), this.mats.woodDark)
    handle.position.y = 0.15
    const mallet = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.28), mat(0x8d8a86, { metalness: 0.4, roughness: 0.4 }))
    mallet.position.y = 0.5
    hammer.add(handle, mallet)
    hammer.position.set(0, -0.7, 0.05)
    hammer.visible = false
    armR.add(hammer)
    this.parts.hammer = hammer
  }

  buildDonkey(g) {
    const fur = mat(0x8c8478)
    const dark = mat(0x3e3834)
    const nose = mat(0x6d5348)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), fur)
    body.scale.set(0.85, 0.75, 1.25)
    body.position.y = 0.55
    body.castShadow = true
    g.add(body)
    const head = new THREE.Group()
    head.position.set(0, 0.78, 0.42)
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), fur)
    skull.scale.set(0.9, 0.95, 1.15)
    head.add(skull)
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), nose)
    snout.position.set(0, -0.06, 0.22)
    head.add(snout)
    for (const x of [-0.1, 0.1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 4), fur)
      ear.position.set(x, 0.28, -0.02)
      ear.rotation.z = x < 0 ? 0.3 : -0.3
      head.add(ear)
    }
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.45), dark)
    mane.position.set(0, 0.16, -0.12)
    head.add(mane)
    const eyeMat = mat(0xf4f1ea, { roughness: 0.4 })
    for (const x of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), eyeMat)
      eye.position.set(x, 0.05, 0.18)
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 4), mat(0x1a120e))
      dot.position.set(x, 0.05, 0.22)
      head.add(eye, dot)
    }
    g.add(head)
    this.dparts.head = head
    const legs = []
    const spots = [[-0.16, 0.18], [0.16, 0.18], [-0.16, -0.22], [0.16, -0.22]]
    for (const [x, z] of spots) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.38, 5), fur)
      leg.position.set(x, 0.2, z)
      leg.castShadow = true
      g.add(leg)
      legs.push(leg)
    }
    this.dparts.legs = legs
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.35, 4), dark)
    tail.position.set(0, 0.62, -0.5)
    tail.rotation.x = 0.8
    g.add(tail)
    this.dparts.tail = tail

    const hammer = new THREE.Group()
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.42, 4), this.mats.woodDark)
    const headH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.16), mat(0x8a8784, { metalness: 0.35, roughness: 0.45 }))
    headH.position.y = 0.24
    hammer.add(handle, headH)
    hammer.position.set(0.22, 0.45, 0.35)
    hammer.rotation.z = -0.8
    g.add(hammer)
    this.dparts.hammer = hammer

    this.donkeyPlate = this.makePlate()
    this.donkeyPlate.position.set(0.02, 0.55, 0.62)
    this.donkeyPlate.scale.setScalar(1.7)
    this.donkeyPlate.visible = false
    g.add(this.donkeyPlate)
  }

  buildPuss() {
    const g = new THREE.Group()
    const fur = mat(0xd8893a)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), fur)
    body.scale.set(0.8, 0.7, 1.1)
    g.add(body)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), fur)
    head.position.set(0, 0.12, 0.12)
    g.add(head)
    for (const x of [-0.05, 0.05]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 4), fur)
      ear.position.set(x, 0.22, 0.1)
      g.add(ear)
    }
    const bootMat = mat(0x5a3a22)
    for (const x of [-0.06, 0.06]) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.09), bootMat)
      boot.position.set(x, -0.16, 0.04)
      g.add(boot)
    }
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.1, 5), mat(0x6b3a22))
    hat.position.set(0, 0.24, 0.08)
    g.add(hat)
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.28, 4), fur)
    tail.position.set(0, 0.02, -0.2)
    tail.rotation.x = 1.1
    g.add(tail)
    this.dparts.pussTail = tail
    g.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    return g
  }

  buildWeather() {
    const n = 800
    const arr = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = -18 + Math.random() * 40
      arr[i * 3 + 1] = Math.random() * 16
      arr[i * 3 + 2] = -18 + Math.random() * 36
    }
    this.rainGeo = new THREE.BufferGeometry()
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    this.rainMat = new THREE.PointsMaterial({
      color: 0xd5e4f2,
      map: this.rainTexture(),
      size: 0.55,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      sizeAttenuation: true,
    })
    this.rain = new THREE.Points(this.rainGeo, this.rainMat)
    this.scene.add(this.rain)

    const puff = this.softTexture()
    this.smokes = []
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xc8c2b6, transparent: true, opacity: 0.18, depthWrite: false }))
      s.scale.setScalar(0.45)
      s.userData.seed = Math.random() * 3
      this.smokes.push(s)
      this.scene.add(s)
    }
    this.steamPuffs = []
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xe7e2d6, transparent: true, opacity: 0.2, depthWrite: false }))
      s.scale.setScalar(0.5)
      s.userData.seed = Math.random()
      this.steamPuffs.push(s)
      this.scene.add(s)
    }

    const sunTex = this.softTexture()
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, color: 0xffe1a8, transparent: true, opacity: 0.95, depthWrite: false, fog: false }))
    sun.position.set(28, 16, 14)
    sun.scale.setScalar(7)
    this.scene.add(sun)
  }

  rainTexture() {
    const c = document.createElement('canvas')
    c.width = 16
    c.height = 64
    const g = c.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 0, 64)
    grad.addColorStop(0, 'rgba(255,255,255,0)')
    grad.addColorStop(0.35, 'rgba(230,240,250,0.85)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(6, 0, 4, 64)
    const tex = new THREE.CanvasTexture(c)
    return tex
  }

  softTexture() {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,0.9)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
    const tex = new THREE.CanvasTexture(c)
    return tex
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code)
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => this.keys.clear())
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      this.dragging = true
      this.lastX = e.clientX
      this.lastY = e.clientY
    })
    window.addEventListener('pointerup', () => {
      this.dragging = false
    })
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || this.mode === 'title') return
      const dx = e.clientX - this.lastX
      const dy = e.clientY - this.lastY
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.orbit -= dx * 0.005
      this.pitch = clamp(this.pitch + dy * 0.0032, 0.12, 1.05)
    })
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    this.camera.aspect = w / Math.max(1, h)
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  tween(seconds, fn) {
    return new Promise((resolve) => {
      this.tweens.push({ t: 0, seconds: Math.max(0.05, seconds), fn, resolve })
    })
  }

  pumpTweens(dt) {
    const current = this.tweens
    this.tweens = []
    const keep = []
    for (const tw of current) {
      tw.t += dt
      const k = Math.min(1, tw.t / tw.seconds)
      tw.fn(ease(k), k)
      if (k >= 1) tw.resolve()
      else keep.push(tw)
    }
    this.tweens = keep.concat(this.tweens)
  }

  update(dt) {
    this.time += dt
    this.pumpTweens(dt)
    this.waterMat.uniforms.uTime.value = this.time
    this.updateRain(dt)
    this.updateSmoke(dt)
    this.updateCritters(dt)
    if (this.mode === 'play') this.updateLocomotion(dt)
    else if (this.mode !== 'cine') this.poseIdle()
    if (this.mode === 'title') this.updateTitleCam()
    else this.updateFollowCam(dt)
    this.dragonLight.intensity = (this.visual?.dragon || 0.4) * (0.85 + Math.sin(this.time * 3.5) * 0.15)
    this.renderer.render(this.scene, this.camera)
  }

  updateRain(dt) {
    if (this.rainLife > 0) this.rainLife = Math.max(0, this.rainLife - dt)
    const falling = this.rainLife > 0
    this.rain.visible = falling
    if (falling) {
      const arr = this.rainGeo.attributes.position.array
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * 18
        arr[i] -= dt * 2.2
        if (arr[i + 1] < 0.2) {
          arr[i] = -16 + Math.random() * 34
          arr[i + 1] = 5 + Math.random() * 3
          arr[i + 2] = -16 + Math.random() * 32
        }
      }
      this.rainGeo.attributes.position.needsUpdate = true
      this.rainMat.opacity = Math.min(0.55, this.rainLife * 0.35)
    }
  }

  updateSmoke(dt) {
    const origin = this.hutPos
    this.smokes.forEach((s, i) => {
      const age = (this.time * 0.35 + s.userData.seed) % 1
      s.position.set(origin.x + 0.7 + Math.sin(age * 6 + i) * 0.15, origin.y + 3.5 + age * 1.8, origin.z - 0.2)
      s.material.opacity = (1 - age) * 0.16
      s.scale.setScalar(0.35 + age * 0.8)
    })
    const steam = this.visual?.steam ?? 0.4
    const b = this.spot.bath
    this.steamPuffs.forEach((s, i) => {
      const age = (this.time * 0.45 + s.userData.seed) % 1
      s.position.set(b.x + Math.sin(i) * 0.2, this.groundY(b.x, b.z) + 0.2 + age * 1.1, b.z + Math.cos(i) * 0.15)
      s.material.opacity = (1 - age) * 0.22 * steam
      s.scale.setScalar(0.4 + age)
    })
  }

  updateCritters() {
    if (this.donkey.visible && !this.donkeyBusy) {
      const talk = this.donkeyMode === 'fence' || this.donkeyMode === 'door' ? 1 : 0.25
      this.dparts.head.rotation.x = Math.sin(this.time * 3.2) * 0.08 * talk
      this.dparts.head.rotation.y = Math.sin(this.time * 1.3) * 0.12 * talk
      this.dparts.tail.rotation.z = Math.sin(this.time * 2.4) * 0.3
    }
    if (this.puss?.visible && this.dparts.pussTail) {
      this.dparts.pussTail.rotation.z = Math.sin(this.time * 2) * 0.4
    }
    const blink = 0.55 + Math.sin(this.time * 2.2) * 0.45
    this.eyeL.material.emissiveIntensity = blink * (0.3 + (this.visual?.dragon || 0.4))
    this.eyeR.material.emissiveIntensity = this.eyeL.material.emissiveIntensity
  }

  poseIdle() {
    const b = Math.sin(this.time * 1.5) * 0.025
    this.parts.torso.position.y = 1.32 + b
    this.parts.head.position.y = 2.18 + b
    this.parts.legL.rotation.x = 0
    this.parts.legR.rotation.x = 0
    if (!this.parts.hammer.visible) {
      this.parts.armL.rotation.x = Math.sin(this.time * 1.2) * 0.04
      this.parts.armR.rotation.x = -0.08
    }
  }

  poseWalk(phase) {
    const s = Math.sin(phase * Math.PI * 2)
    this.parts.legL.rotation.x = s * 0.55
    this.parts.legR.rotation.x = -s * 0.55
    this.parts.armL.rotation.x = -s * 0.45
    if (!this.parts.hammer.visible) this.parts.armR.rotation.x = s * 0.45
    const bob = Math.abs(s) * 0.05
    this.parts.torso.position.y = 1.32 + bob
    this.parts.head.position.y = 2.18 + bob
  }

  updateLocomotion(dt) {
    let ix = 0
    let iz = 0
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz -= 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1
    this._forward.set(Math.sin(this.orbit), 0, Math.cos(this.orbit))
    this._right.set(-this._forward.z, 0, this._forward.x)
    this._move.set(0, 0, 0)
    this._move.addScaledVector(this._forward, iz)
    this._move.addScaledVector(this._right, ix)
    if (this._move.lengthSq() > 0.0001) {
      this._move.normalize().multiplyScalar(dt * 5.4)
      this.tryMove(this._move.x, this._move.z)
      this.gait += dt * 2.5
      this.poseWalk(this.gait)
      this.shrek.rotation.y = Math.atan2(this._move.x, this._move.z)
    } else {
      this.poseIdle()
    }
  }

  tryMove(dx, dz) {
    const x = this.shrek.position.x
    const z = this.shrek.position.z
    if (!this.blocked(x + dx, z + dz)) {
      this.shrek.position.x += dx
      this.shrek.position.z += dz
    } else if (!this.blocked(x + dx, z)) {
      this.shrek.position.x += dx
    } else if (!this.blocked(x, z + dz)) {
      this.shrek.position.z += dz
    }
    const p = this.shrek.position
    p.y = this.groundY(p.x, p.z)
  }

  blocked(x, z) {
    if (x < -14.6 || x > -1.08 || z < -15 || z > 14.6) return true
    if (Math.hypot(x - this.hutPos.x, z - this.hutPos.z) < 2.45) return true
    if (Math.hypot(x - this.spot.bath.x, z - this.spot.bath.z) < 1.02) return true
    for (const t of this.treeBlocks) {
      if (Math.hypot(x - t.x, z - t.z) < t.r) return true
    }
    return false
  }

  updateTitleCam() {
    const a = this.time * 0.08
    this.camera.position.set(-13.5 + Math.sin(a) * 0.8, 6.4 + Math.sin(a * 0.7) * 0.15, 16.5)
    this.camera.lookAt(1.2, 1.1, 0.5)
  }

  updateFollowCam(dt) {
    this._target.copy(this.shrek.position)
    this._target.y += 1.5
    const dist = 8.7
    const horiz = Math.cos(this.pitch * 0.9)
    this._camDesired.set(
      this._target.x - Math.sin(this.orbit) * dist * horiz,
      this._target.y + 0.45 + this.pitch * 3.5,
      this._target.z - Math.cos(this.orbit) * dist * horiz,
    )
    this.raycaster.set(this._target, this._camDesired.clone().sub(this._target).normalize())
    const len = this._target.distanceTo(this._camDesired)
    const hits = this.raycaster.intersectObjects(this.blockers, false)
    if (hits[0] && hits[0].distance < len) {
      const use = Math.max(1.8, hits[0].distance - 0.35)
      this._camDesired.copy(this._target).addScaledVector(this.raycaster.ray.direction, use)
    }
    const k = 1 - Math.exp(-10 * dt)
    if (this.snapNext) {
      this.camera.position.copy(this._camDesired)
      this.snapNext = false
    } else {
      this.camera.position.lerp(this._camDesired, k)
    }
    this.camera.lookAt(this._target)
  }

  placePlayer(name) {
    const p = this.spot[name] || this.spot.porch
    this.parts.root.position.y = 0
    this.shrek.position.set(p.x, this.groundY(p.x, p.z), p.z)
    const m = this.currentMeet
    this.shrek.rotation.y = Math.atan2(m.x - p.x, m.z - p.z)
    this.orbit = this.shrek.rotation.y
    this.snapNext = true
  }

  placeDonkey(mode) {
    this.donkeyMode = mode
    this.donkey.visible = mode !== 'none'
    if (mode === 'fence') {
      const x = 2.15
      const z = 0.25
      this.donkey.position.set(x, this.groundY(x, z), z)
      this.donkey.rotation.y = Math.atan2(-2.15 - 0.2, 0.2)
    } else if (mode === 'door') {
      const x = -7.75
      const z = 10.15
      this.donkey.position.set(x, this.groundY(x, z), z)
      this.donkey.rotation.y = Math.atan2(-4.35 - x, 6.15 - z)
    }
  }

  setNote(note) {
    this.shrekNote.visible = note?.where === 'shrek'
    this.donkeyNote.visible = note?.where === 'donkey'
    if (!note?.text) return
    const tex = this.textTexture(note.text, { size: note.text.length > 24 ? 42 : 48, bg: '#f4e7c8' })
    const mesh = note.where === 'shrek' ? this.shrekNote : this.donkeyNote
    if (mesh.material.map) mesh.material.map.dispose()
    mesh.material.map = tex
    mesh.material.needsUpdate = true
  }

  blackenOnions(level) {
    const hex = level >= 2 ? 0x1a1612 : level === 1 ? 0x6e6848 : null
    for (const m of this.onionMats) m.color.setHex(hex ?? m.userData.base)
  }

  setMood(mood) {
    if (mood === 'ash') {
      this.sun.color.set(0xcbbda6)
      this.sun.intensity = 1.15
      this.hemi.intensity = 0.42
      this.scene.fog.color.set(0xc9c3b4)
    } else if (mood === 'gray') {
      this.sun.color.set(0xe7d5b4)
      this.sun.intensity = 1.45
      this.hemi.intensity = 0.52
      this.scene.fog.color.set(0xd5d8c8)
    } else {
      this.sun.color.set(0xffe0b0)
      this.sun.intensity = 1.85
      this.hemi.intensity = 0.62
      this.scene.fog.color.set(0xd7e4c6)
    }
  }

  applyVisual(v, { placePlayer = false, rain = false } = {}) {
    this.visual = v
    this.currentMeet = v.meet === 'door' ? this.spot.door : this.spot.gap
    this.setDamage(v.damage, false)
    this.applyPatchy(!!v.patchy)
    this.placeDonkey(v.donkey)
    this.puss.visible = !!v.puss
    this.questScroll.visible = !!v.quest
    const scorch = v.scorch || 0
    this.scorch.visible = scorch > 0
    this.scorch.material.opacity = scorch >= 2 ? 0.72 : scorch === 1 ? 0.32 : 0
    this.setMood(v.mood || 'gold')
    this.donkeyPlate.visible = !!v.plate
    if (!v.plate) this.stepPlate.visible = false
    this.setNote(v.note)
    this.blackenOnions(scorch)
    this.dparts.hammer.visible = v.donkey === 'fence' || v.donkey === 'door'
    this.parts.hammer.visible = false
    if (placePlayer) this.placePlayer(v.start || 'porch')
    if (rain) this.rainLife = 3.6
  }

  distanceToMeet() {
    const m = this.currentMeet
    return Math.hypot(m.x - this.shrek.position.x, m.z - this.shrek.position.z)
  }

  nearBath() {
    const b = this.spot.bath
    return Math.hypot(b.x - this.shrek.position.x, b.z - this.shrek.position.z) < 2.35
  }

  async walkTo(x, z) {
    const sx = this.shrek.position.x
    const sz = this.shrek.position.z
    const dist = Math.hypot(x - sx, z - sz)
    if (dist < 0.12) return
    const facing = Math.atan2(x - sx, z - sz)
    await this.tween(Math.max(0.35, dist / 4.3), (e) => {
      const px = sx + (x - sx) * e
      const pz = sz + (z - sz) * e
      this.shrek.position.set(px, this.groundY(px, pz), pz)
      this.shrek.rotation.y = facing
      this.poseWalk(e * dist * 1.6)
    })
    this.poseIdle()
  }

  async moveDonkeyTo(x, z) {
    this.donkey.visible = true
    this.donkeyBusy = true
    const sx = this.donkey.position.x
    const sz = this.donkey.position.z
    const dist = Math.hypot(x - sx, z - sz)
    const facing = Math.atan2(x - sx, z - sz)
    await this.tween(Math.max(0.3, dist / 3.4), (e) => {
      const px = sx + (x - sx) * e
      const pz = sz + (z - sz) * e
      this.donkey.position.set(px, this.groundY(px, pz), pz)
      this.donkey.rotation.y = facing
      const s = Math.sin(e * dist * 8)
      this.dparts.legs.forEach((leg, i) => {
        leg.position.y = 0.2 + Math.max(0, (i % 2 === 0 ? s : -s)) * 0.05
      })
    })
    this.dparts.legs.forEach((leg) => {
      leg.position.y = 0.2
    })
    this.donkeyBusy = false
  }

  async hammer(seconds) {
    this.parts.hammer.visible = true
    await this.tween(seconds, (_e, k) => {
      const s = Math.sin(k * Math.PI * 8)
      this.parts.armR.rotation.x = -1.1 + (s * 0.5 + 0.5) * 0.9
    })
    this.parts.armR.rotation.x = -0.35
  }

  async donkeyHammer(seconds) {
    this.donkeyBusy = true
    this.dparts.hammer.visible = true
    await this.tween(seconds, (_e, k) => {
      this.dparts.hammer.rotation.z = -0.4 + Math.sin(k * Math.PI * 8) * 0.6
      this.dparts.head.rotation.x = Math.sin(k * 20) * 0.05
    })
    this.donkeyBusy = false
  }

  async sink(depth) {
    await this.tween(0.8, (e) => {
      this.parts.root.position.y = -depth * e
    })
  }

  async sweepWing() {
    this.wing.visible = true
    await this.tween(1.7, (e) => {
      this.wing.position.set(-16 + e * 26, 1.4, -1 + Math.sin(e * 3))
      this.wing.material.opacity = Math.sin(e * Math.PI) * 0.42
      this.dragonLight.intensity = 1.2 + Math.sin(e * Math.PI) * 2
    })
    this.wing.visible = false
  }

  async playBeat(name, visual) {
    this.mode = 'cine'
    if (name === 'repair-both') {
      const jobs = [this.walkTo(this.spot.work.x, this.spot.work.z)]
      if (!this.donkey.visible) {
        this.donkey.visible = true
        this.donkey.position.set(7.2, this.groundY(7.2, 4), 4)
      }
      jobs.push(this.moveDonkeyTo(2.05, 0.15))
      await Promise.all(jobs)
      await Promise.all([this.hammer(2.1), this.donkeyHammer(2.1), this.setDamage(0, true)])
    } else if (name === 'repair-alone') {
      await this.walkTo(this.spot.work.x, this.spot.work.z)
      await Promise.all([this.hammer(2.2), this.setDamage(0, true)])
    } else if (name === 'him-works') {
      await Promise.all([
        (async () => {
          await this.walkTo(this.spot.bath.x, this.spot.bath.z + 0.15)
          this.shrek.rotation.y = Math.atan2(this.spot.bath.x - this.shrek.position.x, this.spot.bath.z - this.shrek.position.z)
          await this.sink(0.95)
        })(),
        (async () => {
          if (!this.donkey.visible) {
            this.donkey.visible = true
            this.donkey.position.set(7.4, this.groundY(7.4, 3), 3)
          }
          await this.moveDonkeyTo(2.05, 0.2)
          await Promise.all([this.donkeyHammer(1.8), this.setDamage(0, true)])
        })(),
      ])
    } else if (name === 'neglect') {
      await this.setDamage(3, true)
      await this.sweepWing()
    } else if (name === 'slam') {
      await this.tween(0.45, () => {})
      this.stepPlate.visible = true
      this.stepPlate.position.set(-7.35, this.groundY(-7.35, 9.7) + 0.15, 9.7)
      this.donkeyPlate.visible = false
      await this.moveDonkeyTo(-2.4, 0.2)
      await this.moveDonkeyTo(3.2, 0.4)
      this.donkey.visible = false
      await this.setDamage(3, true)
      await this.sweepWing()
    } else if (name === 'depart') {
      await this.walkTo(this.spot.edge.x, this.spot.edge.z)
      await this.hooks.fade(async () => {
        this.applyVisual(visual, { placePlayer: false })
        this.currentMeet = this.spot.gap
        this.placePlayer('porch')
        this.parts.hammer.visible = false
      })
      this.mode = 'cine'
      return
    }
    const keepPuss = this.puss.visible && name === 'repair-alone'
    this.applyVisual(visual, { placePlayer: false })
    if (keepPuss) this.puss.visible = true
    if (name === 'him-works') {
      this.placeDonkey('fence')
    }
    if (name !== 'repair-both' && name !== 'repair-alone') this.parts.hammer.visible = false
    this.mode = 'cine'
  }
}
