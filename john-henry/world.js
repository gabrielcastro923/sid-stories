import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const stops = { bill: -7, machine: -21, camp: -34, race: -49, dawn: -61 };

export function createWorld(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.background = new T.Color('#7d8277');
  scene.fog = new T.FogExp2('#626a60', .033);
  const camera = new T.PerspectiveCamera(59, 1, .08, 180);
  const player = new T.Vector3(0, 1.66, 5);
  const materials = new Map();
  function mesh(geometry, color, x, y, z, parent = scene) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({
      color, roughness: .91, flatShading: true,
    }));
    const piece = new T.Mesh(geometry, materials.get(color));
    piece.position.set(x, y, z);
    parent.add(piece);
    return piece;
  }
  const box = (w,h,d,c,x,y,z,p) => mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);
  const cylinder = (a,b,h,c,x,y,z,p,n=12) => mesh(new T.CylinderGeometry(a,b,h,n),c,x,y,z,p);
  let seed = 37;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const rock = new T.IcosahedronGeometry(1, 1);
  scene.add(new T.HemisphereLight('#e9dcc2','#3b2a25', 1.65));
  const sun = new T.DirectionalLight('#ffce8a', 2.35);
  sun.position.set(-8, 12, 9);
  scene.add(sun);
  box(60,.5,104,'#51473c',0,-.38,-31);
  box(6,.11,91,'#706252',0,-.1,-34);
  for (let z = 10; z >= -76; z -= .78) {
    box(2.15,.11,.24,'#382c24',0,.015,z).rotation.y = (rand()-.5)*.13;
    for (let j = 0; j < 4; j++) {
      const grit = mesh(rock, j%2 ? '#726857' : '#514841', (rand()-.5)*7,.01,z+rand());
      grit.scale.set(.09+rand()*.16,.06+rand()*.06,.12+rand()*.2);
    }
  }
  for (const x of [-.76,.76]) {
    box(.08,.14,87,'#363331',x,.13,-33);
    box(.105,.035,87,'#9b8871',x,.21,-33);
  }
  for (let i = 0; i < 180; i++) {
    const side = i % 2 ? 1 : -1;
    const wall = mesh(rock, ['#51483f','#75685a','#60574c','#857765'][i%4],
      side*(4.8+rand()*5),rand()*5-1,13-rand()*85);
    wall.scale.set(1.2+rand()*2.8,1.3+rand()*4,1+rand()*3);
    wall.rotation.set(rand(),rand()*6,rand());
  }
  for (let i=0;i<64;i++) {
    const side = i%2 ? 1 : -1;
    const x = side*(7+rand()*18), z = 15-rand()*90, h=2+rand()*5;
    cylinder(.09,.19,h,'#4a3b2d',x,h/2+2,z);
    for (let j=0;j<3;j++) cylinder(0,h*(.23-j*.045),h*.62,['#384437','#455245','#536051'][j],x,2+h*(.75+j*.17),z,scene,7);
  }
  for (let z=-42; z>=-58; z-=3.5) {
    for (const x of [-3,3]) box(.32,4,.4,'#4c3525',x,2,z);
    box(6.6,.42,.5,'#765437',0,4,z);
    const ceiling = mesh(rock,'#51483f',0,5.25,z);
    ceiling.scale.set(5,1.35,3.3);
  }
  for (const z of Object.values(stops)) {
    box(.13,2,.13,'#60462e',-2.6,1,z+.8);
    box(.25,.28,.25,'#ffbe65',-2.6,1.83,z+.8).material =
      new T.MeshBasicMaterial({color:'#ffd593'});
    box(.34,.07,.34,'#44352b',-2.6,2,z+.8);
    const lamp = new T.PointLight('#ffaf55', 38, 9, 2);
    lamp.position.set(-2.55,1.83,z+.73);
    scene.add(lamp);
  }
  function worker(x,z,shirt,turn=0) {
    const g = new T.Group();
    g.position.set(x,0,z);
    g.rotation.y = turn;
    scene.add(g);
    for (const side of [-1,1]) {
      box(.17,.64,.2,'#392f29',side*.12,.39,0,g);
      box(.19,.15,.32,'#2e2722',side*.12,.09,.08,g);
      box(.14,.41,.15,shirt,side*.3,1.04,.03,g).rotation.z = side*.13;
      mesh(new T.SphereGeometry(.081,8,6),'#764936',side*.32,.8,.045,g);
    }
    box(.46,.58,.29,shirt,0,1.04,0,g);
    for(const side of [-1,1]) box(.048,.55,.025,'#382b24',side*.12,1.05,.157,g);
    mesh(new T.SphereGeometry(.19,12,8),'#764936',0,1.56,0,g).scale.y=1.13;
    box(.055,.055,.065,'#87563e',0,1.54,.18,g);
    cylinder(.26,.27,.045,'#312921',0,1.7,0,g);
    cylinder(.16,.19,.14,'#554035',0,1.78,0,g);
    return g;
  }
  const bill = worker(-1.7,stops.bill-2.3,'#6d897d',.44);
  const raceBill = worker(-1.75,stops.race-2.2,'#6d897d',.44);
  worker(1.95,stops.machine-1.6,'#95735c',-.5);
  worker(-2.2,stops.machine-1.9,'#586870',.35);
  const polly = worker(-1.75,stops.camp-2.3,'#924f41',.55);
  box(.53,.67,.4,'#63443f',0,.52,0,polly);
  worker(1.9,stops.camp-2,'#74794d',-.4);
  worker(-2.5,stops.camp-2.5,'#826744',.65);
  const dawnPolly=worker(-1.4,stops.dawn-2.8,'#924f41',.45);
  const passedHammer=new T.Group();
  dawnPolly.add(passedHammer);
  passedHammer.position.set(.36,.8,.26);
  cylinder(.024,.031,.62,'#a67950',0,0,0,passedHammer);
  box(.28,.13,.14,'#8a918a',0,.3,0,passedHammer);
  let lift=0;

  const steam = [];
  for (const z of [stops.machine-1,stops.race-1.2]) {
    const x=1.9;
    box(1.45,.3,2.35,'#3d3026',x,.42,z);
    cylinder(.49,.49,1.63,'#3e5552',x,1.03,z).rotation.x=Math.PI/2;
    for (const dz of [-.63,.63]) {
      cylinder(.515,.515,.085,'#a17a50',x,1.03,z+dz).rotation.x=Math.PI/2;
      for (const side of [-1,1]) cylinder(.31,.31,.14,'#534b42',x+side*.69,.31,z+dz).rotation.z=Math.PI/2;
    }
    cylinder(.1,.16,.72,'#3b342d',x,1.68,z-.48);
    cylinder(.17,.17,.09,'#876345',x,2.05,z-.48);
    for (let i=0;i<8;i++) {
      const cloud=new T.Mesh(rock,new T.MeshBasicMaterial({
        color:'#e0d8bf',transparent:true,depthWrite:false,
      }));
      scene.add(cloud);
      steam.push({cloud,x,z:z-.48,offset:i/8});
    }
  }
  for(const z of [stops.bill-3.5,stops.race-3.5]) {
    const face = mesh(rock,'#65574b',-1.7,.6,z);
    face.scale.set(.89,1.35,.73);
    cylinder(.04,.04,.92,'#aab0a6',-1.63,1.05,z+.83).rotation.x=Math.PI/2;
  }
  for(let i=0;i<10;i++) box(.52,.38,.58,'#715236',2.55,.2+(i%2)*.38,-29-Math.floor(i/2)*1.1);
  for(let i=0;i<5;i++) cylinder(.09,.12,.65,'#493226',1.1,.08,-35.4).rotation.set(Math.PI/2,i,0);
  const fire=mesh(new T.ConeGeometry(.22,.47,7),'#ed873c',1.1,.24,-35.4);
  fire.material=new T.MeshBasicMaterial({color:'#ffab54'});
  const campLight=new T.PointLight('#ff8b43',30,7);
  campLight.position.set(1.1,.65,-35.4);
  scene.add(campLight);

  const group = (parent, x = 0, y = 0, z = 0) => {
    const joint = new T.Group();
    joint.position.set(x, y, z);
    parent.add(joint);
    return joint;
  };
  const skin = "#633a29",
    denim = "#304859",
    linen = "#ead3a4";
  function oval(parent, color, x, y, z, width, height, depth) {
    const shape = mesh(new T.SphereGeometry(1, 14, 10), color, x, y, z, parent);
    shape.scale.set(width, height, depth);
    return shape;
  }
  function sledge(parent) {
    const tool = group(parent);
    cylinder(0.032, 0.041, 1.16, "#bc7641", 0, 0.48, 0, tool);
    box(0.18, 0.18, 0.32, "#474e53", 0, 1, 0, tool);
    for (const side of [-1, 1]) {
      cylinder(
        0.112,
        0.112,
        0.045,
        "#acb1ae",
        0,
        1,
        side * 0.17,
        tool,
        8,
      ).rotation.x = Math.PI / 2;
    }
    return tool;
  }
  const john = group(scene);
  const body = group(john);
  const limbs = [];
  let carried;
  cylinder(0.34, 0.235, 0.58, linen, 0, 1.23, 0, body).scale.z = 0.66;
  oval(body, linen, 0, 1.48, 0, 0.39, 0.14, 0.22);
  oval(body, denim, 0, 0.91, 0, 0.265, 0.18, 0.19);
  cylinder(0.115, 0.12, 0.23, skin, 0, 1.6, 0, body);
  oval(body, skin, 0, 1.78, 0, 0.155, 0.195, 0.156);
  oval(body, "#251d1a", 0, 1.86, 0.026, 0.161, 0.143, 0.155);
  cylinder(0.176, 0.177, 0.064, "#ac3827", 0, 1.84, 0, body);
  box(0.068, 0.27, 0.028, "#ac3827", 0.05, 1.72, 0.16, body).rotation.z = 0.31;
  for (const side of [-1, 1]) {
    oval(body, skin, side * 0.15, 1.77, 0, 0.032, 0.052, 0.022);
    box(
      0.052,
      0.62,
      0.035,
      "#60402b",
      side * 0.15,
      1.25,
      0.166,
      body,
    ).rotation.x = 0.11;
    const hip = group(body, side * 0.134, 0.92);
    cylinder(0.12, 0.091, 0.43, denim, 0, -0.21, 0, hip);
    const knee = group(hip, 0, -0.42);
    cylinder(0.093, 0.071, 0.39, denim, 0, -0.19, 0, knee);
    oval(knee, "#39271e", 0, -0.4, -0.055, 0.099, 0.1, 0.17);
    const arm = group(body, side * 0.36, 1.44);
    oval(arm, linen, 0, -0.09, 0, 0.144, 0.2, 0.13);
    cylinder(0.13, 0.13, 0.055, "#cdb388", 0, -0.21, 0, arm);
    oval(arm, skin, 0, -0.31, 0, 0.09, 0.16, 0.088);
    const elbow = group(arm, 0, -0.39);
    elbow.rotation.x = 0.36;
    cylinder(0.084, 0.056, 0.3, skin, 0, -0.15, 0, elbow);
    oval(elbow, skin, 0, -0.32, 0, 0.075, 0.098, 0.075);
    if (side === 1) {
      carried = sledge(elbow);
      carried.position.set(0.02, -0.32, -0.26);
      carried.rotation.x = 1.22;
    }
    limbs.push({ hip, knee, arm, side });
  }
  const shade = oval(john, "#211b16", 0, 0.004, 0, 0.54, 0.012, 0.39);
  shade.material = new T.MeshBasicMaterial({
    color: "#201915",
    transparent: true,
    opacity: 0.42,
  });
  const hammer = sledge(scene);
  const arms = [];
  for (const side of [-1, 1]) {
    const hand = oval(
      hammer,
      skin,
      0,
      side === 1 ? 0.22 : 0,
      0,
      0.078,
      0.083,
      0.07,
    );
    for (let i = 0; i < 4; i++)
      oval(
        hammer,
        "#805039",
        0,
        hand.position.y - 0.046 + i * 0.029,
        0.048,
        0.06,
        0.017,
        0.026,
      );
    const forearm = cylinder(0.055, 0.095, 1, skin, 0, 0, 0, group(scene));
    arms.push({ hand, forearm, side });
  }
  const wheel = group(scene, 1.29, 1.03, -50.48);
  mesh(
    new T.TorusGeometry(0.39, 0.045, 8, 32),
    "#bd8344",
    0,
    0,
    0,
    wheel,
  ).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++)
    box(0.05, 0.78, 0.043, "#94653c", 0, 0, 0, wheel).rotation.x =
      (i * Math.PI) / 4;
  const piston = group(scene, 1.9, 1.03, -51.4);
  cylinder(0.16, 0.16, 0.9, "#ab7845", 0, 0, 0, piston).rotation.x =
    Math.PI / 2;
  cylinder(0.058, 0.058, 1.35, "#b1bdbc", 0, 0, -0.84, piston).rotation.x =
    Math.PI / 2;
  mesh(rock, "#65574b", 2, 1, -53.84).scale.set(0.73, 1.87, 1.07);
  const linkage = box(0.045, 1, 0.065, "#d7ae72", 0, 0, 0, group(scene));
  const up = new T.Vector3(0, 1, 0);
  function connect(piece, start, end) {
    piece.position.lerpVectors(start, end, 0.5);
    piece.scale.y = start.distanceTo(end);
    piece.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  }
  const sparks = group(scene);
  const flash = new T.PointLight("#ff9234", 0, 3);
  sparks.add(flash);
  const embers = Array.from({ length: 38 }, (_, i) => {
    const shard = new T.Mesh(
      new T.BoxGeometry(0.009, 0.07, 0.009),
      new T.MeshBasicMaterial({
        color: i % 3 ? "#ffab33" : "#fff5b8",
        toneMapped: false,
      }),
    );
    sparks.add(shard);
    return {
      shard,
      velocity: new T.Vector3(rand() * 6 - 3, 1 + rand() * 3, rand() * 4 - 2),
    };
  });
  function burst(age, reduced, count) {
    sparks.visible = age >= 0 && age < 0.48;
    flash.intensity =
      !reduced && sparks.visible ? 9 * Math.max(0, 1 - age * 9) : 0;
    if (!sparks.visible) return;
    embers.forEach(({ shard, velocity }, i) => {
      shard.position.copy(velocity).multiplyScalar(age + 0.012);
      shard.position.y -= 5 * age * age;
      shard.visible = i < (reduced ? 6 : count) && shard.position.y > -0.04;
      shard.scale.setScalar(1 - age * 1.95);
      shard.quaternion.setFromUnitVectors(
        up,
        new T.Vector3(
          velocity.x,
          velocity.y - 10 * age,
          velocity.z,
        ).normalize(),
      );
    });
  }
  // Bake static scenery by material so the rails and stone render in batches.
  scene.updateMatrixWorld(true);
  for (const material of materials.values()) {
    const pieces=scene.children.filter(piece => piece.isMesh && piece.material===material);
    if (pieces.length<2) continue;
    const parts=pieces.map(piece => piece.geometry.clone().applyMatrix4(piece.matrixWorld));
    const batch=new T.Mesh(mergeGeometries(parts),material);
    parts.forEach(part => part.dispose());
    scene.remove(...pieces);
    scene.add(batch);
  }

  let strikeAt = -1000;
  let stride = 0,
    clean = false;
  const previous = player.clone();
  function draw(now, heading, { working, walking, fallen, drill, reduced }) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      camera.aspect !== w / h
    ) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    lift = player.z < stops.dawn + 0.08 ? Math.min(1, lift + 0.045) : 0;
    passedHammer.rotation.z = -1.52 + lift * 1.16;
    passedHammer.position.y = 0.76 + lift * 0.27;
    john.visible = walking;
    // A member of the crew leads the walk out if John has died.
    if (walking) {
      carried.visible = !fallen;
      materials.get(linen).color.set(fallen ? "#6d897d" : linen);
      materials.get("#ac3827").color.set(fallen ? "#312921" : "#ac3827");
    }
    hammer.visible = working;
    arms.forEach(({ forearm }) => {
      forearm.visible = working;
    });
    sparks.visible = false;
    flash.intensity = 0;
    const crank = now * 0.016;
    wheel.rotation.x = crank;
    piston.position.z = -51.4 + 0.24 * Math.sin(crank);
    connect(
      linkage,
      new T.Vector3(
        1.25,
        1.03 + 0.25 * Math.cos(crank),
        -50.48 + 0.25 * Math.sin(crank),
      ),
      new T.Vector3(1.76, 1.03, piston.position.z - 0.29),
    );

    if (walking) {
      const dx = player.x - previous.x,
        dz = player.z - previous.z;
      const distance = Math.hypot(dx, dz);
      stride += distance * 4.1;
      const turn = dx ? -Math.atan2(dx, Math.abs(dz)) : 0;
      john.rotation.y = T.MathUtils.lerp(john.rotation.y, turn, 0.22);
      john.position.set(player.x, 0.08, player.z);
      const step = distance ? Math.sin(stride) : 0;
      body.position.y = Math.abs(step) * 0.042;
      for (const { hip, knee, arm, side } of limbs) {
        hip.rotation.x = side * step * 0.56 + 0.12;
        knee.rotation.x = -0.12 - Math.max(0, side * step) * 0.44;
        arm.rotation.x = -side * step * (side === 1 ? 0.21 : 0.42);
      }
      camera.position.set(player.x * 0.65, 2.05, player.z + 3.35);
      camera.lookAt(player.x, 1.08, player.z - 0.65);
    } else if (working) {
      const age = (now - strikeAt) / 1000;
      const drop =
        age < 0
          ? 0
          : age < 0.14
            ? (age / 0.14) ** 2
            : 1 - T.MathUtils.smoothstep(age, 0.18, 0.57);
      const swing = drop * (clean ? 1 : 0.72);
      const x = -0.76,
        z = player.z;
      camera.position.set(
        x + 0.17,
        1.62 - (reduced ? 0 : 0.32 * swing),
        z + 0.55,
      );
      camera.rotation.set(
        reduced ? -0.43 : -0.29 - 0.23 * swing,
        0.08,
        0,
        "YXZ",
      );
      hammer.position.set(x + 0.29 * (1 - swing), 0.87 - 0.45 * swing, z - 0.4);
      hammer.rotation.set(
        -0.46 - (Math.PI / 2 - 0.46) * swing,
        0,
        -0.12 * (1 - swing),
      );
      for (const { forearm, side, hand } of arms) {
        connect(
          forearm,
          new T.Vector3(x + side * 0.32, 0.74 - 0.19 * swing, z + 0.12),
          hand.getWorldPosition(new T.Vector3()),
        );
      }
      sparks.position.set(x, 0.23, z - 1.4);
      if (clean) burst(age - 0.14, reduced, 38);
    } else if (drill !== null) {
      const pan = reduced ? 0.5 : T.MathUtils.smoothstep(drill, 0, 1);
      camera.position.set(camera.aspect < 1 ? -1.24 : -0.89, 1.28 - 0.35 * pan, -49.3 - 1.85 * pan);
      camera.lookAt(1.65, 1.14, -50.25 - 2.35 * pan);
      sparks.position.set(1.88, 1.03, -52.84);
      burst(((crank + Math.PI / 2) % (2 * Math.PI)) / 16, reduced, 16);
    } else {
      camera.position.copy(player);
      camera.rotation.set(-0.055, heading, 0, "YXZ");
    }
    previous.copy(player);
    bill.rotation.y = raceBill.rotation.y = 0.44 + Math.sin(now * 0.004) * 0.09;
    for (const { cloud, x, z, offset } of steam) {
      const age = (now / 2100 + offset) % 1;
      cloud.position.set(x - age * 0.63, 2.1 + age * 1.7, z + age * 0.27);
      cloud.scale.setScalar(0.08 + age * 0.4);
      cloud.material.opacity = 0.28 * (1 - age);
    }
    fire.scale.y = 0.85 + Math.sin(now * 0.013) * 0.15;
    campLight.intensity = 24 + Math.sin(now * 0.017) * 5;
    renderer.render(scene, camera);
  }
  return {
    player,
    draw,
    strike: (time, success) => {
      strikeAt = time;
      clean = success;
    },
  };
}
