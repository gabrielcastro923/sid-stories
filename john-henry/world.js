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

  const hammer = new T.Group();
  camera.add(hammer);
  scene.add(camera);
  cylinder(.023,.031,.56,'#a67950',0,0,0,hammer);
  box(.29,.13,.14,'#8a918a',0,.29,0,hammer);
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

  let strikeAt=-1000;
  function draw(now, heading, working, moving) {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (canvas.width !== Math.floor(w*renderer.getPixelRatio()) || camera.aspect !== w/h) {
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
    lift=player.z<stops.dawn+.08 ? Math.min(1,lift+.045) : 0;
    passedHammer.rotation.z=-1.52+lift*1.16;
    passedHammer.position.y=.76+lift*.27;
    const hit=Math.max(0,1-(now-strikeAt)/310);
    camera.position.copy(player);
    camera.position.y += moving ? Math.sin(now*.013)*.035 : 0;
    camera.rotation.set(-.055-hit*.034,heading,0);
    hammer.visible=working;
    hammer.position.set(.34,-.36,-.68-hit*.22);
    hammer.rotation.z=-.35-hit*1.1;
    bill.rotation.y=raceBill.rotation.y=.44+Math.sin(now*.004)*.09;
    for (const {cloud,x,z,offset} of steam) {
      const age=(now/2100+offset)%1;
      cloud.position.set(x-age*.63,2.1+age*1.7,z+age*.27);
      cloud.scale.setScalar(.08+age*.4);
      cloud.material.opacity=.28*(1-age);
    }
    fire.scale.y=.85+Math.sin(now*.013)*.15;
    campLight.intensity=24+Math.sin(now*.017)*5;
    renderer.render(scene,camera);
  }
  return { player, draw, strike: () => { strikeAt=performance.now(); } };
}
