import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/inter/latin-400.css';
import './style.css';
import { createWorld, stops } from './world.js';
import { efforts, endings, outcome, ROUNDS, MACHINE_STEP, HITS } from './story.js';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const roman = ['I','II','III','IV','V'];
const acts = ['The Mountain','The Machine Arrives','The Night Before','The Race','The Hammer Passes On'];
let world;
try {
  world = createWorld($('world'));
} catch {
  $('world').hidden = true;
}
let cutscene=null;
let state, task, walk, lastFrame, heading = 0, audio, audible = false;
const keys = new Set();
const pointers = new Map();
const position = world?.player ?? { x: 0, z: 5 };
const bindings = {
  w:'forward', ArrowUp:'forward', s:'back', ArrowDown:'back',
  a:'left', ArrowLeft:'left', d:'right', ArrowRight:'right',
};

function sound(kind, delay=0) {
  if (!audible || audio?.state !== 'running') return;
  const start=audio.currentTime+delay;
  const oscillator=audio.createOscillator(), gain=audio.createGain();
  oscillator.type=kind==='hit' ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(kind==='hit' ? 640 : 72,start);
  oscillator.frequency.exponentialRampToValueAtTime(kind==='hit' ? 180 : 42,start+.13);
  gain.gain.setValueAtTime(kind==='hit' ? .15 : .18,start);
  gain.gain.exponentialRampToValueAtTime(.001,start+.17);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start+.18);
}
$('sound').onclick=async () => {
  if (!audible) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      audio ??= new Audio();
      await audio.resume();
    } catch { return; }
  }
  audible=!audible;
  $('sound').textContent=audible ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed',audible);
};

function act(n) {
  $('chapter').textContent = `${roman[n]} · ${acts[n]}`;
}
function panel(title, line, options, focus=true) {
  document.querySelectorAll('[data-reflection]').forEach(node=>node.remove());
  document.body.className='';
  $('walk').hidden=true;
  $('panel').hidden=false;
  $('timing').hidden=true;
  $('race').hidden=true;
  $('title').textContent=title;
  $('line').textContent=line;
  $('actions').replaceChildren(...options.map(([label, run]) => {
    const btn=document.createElement('button');
    btn.textContent=label;
    btn.onclick=run;
    return btn;
  }));
  if (focus) $('title').focus({preventScroll:true});
}
function travel(stop, label, arrive) {
  heading=0;
  keys.clear();
  pointers.clear();
  if (!world) {
    panel(acts[['bill','machine','camp','race','dawn'].indexOf(stop)], label, [['Continue',arrive]]);
    return;
  }
  document.body.className='walking';
  walk={z:stops[stop], label, arrive};
  $('panel').hidden=true;
  $('walk').hidden=false;
  $('waypoint').textContent=label;
  $('arrows').querySelector('[data-move="forward"]').focus({preventScroll:true});
}
function choose(label, trust, pride, next) {
  return [label, () => {
    state.record.push(label);
    state.trust+=trust;
    state.pride+=pride;
    next();
  }];
}
function start(focus=false) {
  state={strength:100, trust:0, pride:0, depth:0, machine:0, round:0, record:[], counts:{hard:0,steady:0,rest:0}};
  position.x=0;
  position.z=5;
  task=walk=null;
  heading=0;
  act(0);
  panel('John Henry', world ? 'Appalachia, 1870s. The railroad has reached the mountain.' :
    'The 3D view is unavailable. The full story and race are still playable.', [
    ['Walk the rail cut', () => travel('bill','Follow the rails to Li’l Bill.', tutorial)],
  ],focus);
}
function tutorial() {
  heading=.4;
  panel('Li’l Bill', '“I turn the steel. Strike when my hands are clear.”', [
    ['Take up the hammer', () => timing(5, 1450, true, hits => {
      state.trust += hits>=4 ? 2 : -1;
      state.strength -= (5-hits)*2;
      state.record.push(`Practice · ${hits}/5 clean strikes`);
      panel('The first hole', hits>=4 ? 'The steel bites. Bill nods and turns it again.' :
        'Bill pulls his hands back. “Wait for me. Every time.”', [
        ['Follow the steam', () => { act(1); travel('machine','Find the steam drill by the rails.', machine); }],
      ]);
    })],
  ]);
}
function machine() {
  heading=-.3;
  panel('The steam drill', 'Salesman: “One drill can replace your crew.” The foreman asks for a demonstration at dawn.', [
    choose('Challenge the drill',1,2,toCamp),
    choose('Ask him to keep the crew',2,-1,toCamp),
    choose('Stay quiet',-1,0,toCamp),
  ]);
}
function toCamp() {
  act(2);
  travel('camp','Walk to the fire.', () => {
    heading=.32;
    panel('Polly Ann', '“If you win, will they keep the men? If you lose, what will they take from you?”', [
      choose('I’ll hear the crew first',2,-1,crew),
      choose('I need to prove myself',0,2,crew),
    ]);
  });
}
function crew() {
  heading=-.28;
  panel('Around the fire', 'An older driver stirs the coals. “I’ve seen a machine come before. What matters is what we ask for together.”', [
    choose('Race for the crew',2,-1,toRace),
    choose('Race for my name',-1,2,toRace),
    choose('Promise Bill I’ll listen',2,-1,toRace),
  ]);
}
function toRace() {
  act(3);
  travel('race','Enter the tunnel and take your place.', round);
}
function meters() {
  const limit=Math.max(ROUNDS*MACHINE_STEP,state.depth,state.machine);
  $('race').replaceChildren(...[['John Henry',state.depth],['Steam drill',state.machine]].map(([name,value]) => {
    const label=document.createElement('label');
    const progress=document.createElement('progress');
    const reading=document.createElement('span');
    progress.max=limit;
    progress.value=value;
    reading.textContent=`${(value/100).toFixed(2)} ft`;
    label.append(name,progress,reading);
    return label;
  }));
  $('race').hidden=false;
}
function updateRaceReading(lane, value) {
  const meter=$('race').children[lane];
  const progress=meter.querySelector('progress');
  progress.max=Math.max(progress.max,value);
  progress.value=value;
  meter.querySelector('span').textContent=`${(value/100).toFixed(2)} ft`;
}
function round() {
  heading=.35;
  const line=state.strength<=12 ? 'Your chest tightens. Bill watches your hands.' :
    state.strength<=38 ? 'Your grip starts to slip.' : 'Bill turns the steel. The drill hisses.';
  panel(`Round ${state.round+1} of ${ROUNDS}`,line,Object.entries(efforts).map(([name, effort]) =>
    [effort.label, () => runRound(name,effort)]));
  meters();
}
function runRound(name,effort) {
  state.counts[name]++;
  if (name==='rest') {
    state.strength=Math.min(100,state.strength+effort.recovery);
    endRound();
    return;
  }
  state.strength-=effort.cost;
  const period=Math.max(860,1690-(100-Math.max(0,state.strength))*8);
  timing(HITS,period,false,hits => {
    state.depth+=hits*effort.depth;
    state.strength-=HITS-hits;
    endRound();
  },effort.depth);
}
function endRound() {
  state.machine+=MACHINE_STEP;
  state.round++;
  if (state.round<ROUNDS && state.strength>-42) {
    if (!world) return round();
    cutscene={start:performance.now(), beat:-1};
    panel('Steam drill', '', [['Skip',finishCutscene]]);
    document.body.className='cutscene';
    return;
  }
  if (state.round<ROUNDS) state.machine=ROUNDS*MACHINE_STEP;
  const verdict=outcome(state);
  const [title,line]=endings[verdict];
  panel(title,line,[['Follow the crew out', () => {
    act(4);
    travel('dawn','Follow the morning light to Polly Ann.', () => epilogue(verdict));
  }]]);
  meters();
}
function finishCutscene() {
  cutscene=null;
  round();
}
function epilogue(verdict) {
  heading=.3;
  panel('The Hammer Passes On', state.strength<=0 ?
    'Polly Ann picks up your hammer. Bill makes room beside the steel.' :
    'You pass Polly Ann the hammer. Bill braces the steel for her first strike.',[
    ['Remember the race', () => reflect(verdict)],
  ]);
}
function reflect(verdict) {
  const {hard,steady,rest}=state.counts;
  panel('What did the race cost?', `${endings[verdict][0]} · ${hard} hard · ${steady} steady · ${rest} rests`,[
    ['Play again', () => start(true)],
  ]);
  const choices=document.createElement('p');
  choices.textContent=state.record.join(' / ');
  $('actions').before(choices);
  choices.dataset.reflection='';
  const note=document.createElement('details');
  note.dataset.reflection='';
  note.innerHTML='<summary>Behind the legend</summary><p>Black workers drove steel through the Appalachians after the Civil War. Some were formerly enslaved. Others were forced to work through convict leasing. John Henry’s identity and tunnel remain disputed.</p>';
  $('actions').before(note);
}

function timing(count,period,practice,finish,depth=0) {
  panel(practice ? 'Find the rhythm' : efforts[depth===9 ? 'hard' : 'steady'].label,
    'Strike in the green, when Bill calls “Now.”',[]);
  const button=document.createElement('button');
  button.textContent='Strike · Space';
  button.onclick=strike;
  $('actions').append(button);
  if (!practice) meters();
  document.body.className='working';
  $('timing').hidden=false;
  $('track').hidden=reducedMotion.matches;
  const support=practice ? 0 : Math.max(-2,Math.min(6,state.trust))*.009;
  const from=.66-support, to=.86+support;
  const windowMark=$('track').querySelector('i');
  windowMark.style.left=`${from*99}%`;
  windowMark.style.width=`${(to-from)*99}%`;
  task={ count, period, practice, finish, depth, from, to, start:performance.now(), beat:-1, hits:0, used:false, lastBeat:-1, cue:'' };
  button.focus({preventScroll:true});
}
function strike() {
  if (!task) return;
  const beat=(performance.now()-task.start)/task.period;
  const index=Math.floor(beat);
  if (index<0 || index>=task.count) return;
  if (index!==task.beat) updateTiming(performance.now());
  const phase=beat-index;
  if (!task || task.used) return;
  task.used=true;
  const clean=phase>=task.from && phase<=task.to;
  task.swingAt=performance.now();
  world?.strike(task.swingAt,clean);
  sound(clean ? 'hit' : 'beat',clean && world ? .14 : 0);
  if (clean) {
    task.hits++;
    task.cue='Clean strike';
    if (!task.practice) updateRaceReading(0,state.depth+task.hits*task.depth);
  } else {
    task.cue=phase<task.from ? 'Too early' : 'Too late';
  }
  $('cue').textContent=task.cue;
}
function updateTiming(now) {
  const beat=Math.max(0,(now-task.start)/task.period);
  const index=Math.floor(beat);
  if (index>=task.count) {
    if (world && now-task.swingAt<580) return;
    const {finish,hits}=task;
    task=null;
    finish(hits);
    return;
  }
  if (index!==task.beat) {
    task.beat=index;
    task.used=false;
    task.cue='';
    if (!task.practice) updateRaceReading(1,state.machine+MACHINE_STEP*index/task.count);
  }
  const phase=beat-index;
  $('track').querySelector('b').style.left=`${phase*99}%`;
  const open=phase>=task.from && phase<=task.to;
  const cue=task.cue || (open ? 'Now' : 'Wait');
  const text=`${cue} · ${index+1}/${task.count}`;
  if ($('cue').textContent!==text) $('cue').textContent=text;
  if (open && task.lastBeat!==index) {
    task.lastBeat=index;
    sound('beat');
  }
}

window.addEventListener('keydown',event => {
  if (task && event.code==='Space' && !event.target.closest('a, summary, #sound')) {
    event.preventDefault();
    if (!event.repeat) strike();
  }
  if (walk && bindings[event.key]) {
    event.preventDefault();
    keys.add(event.key);
  }
});
window.addEventListener('keyup',event => keys.delete(event.key));
window.addEventListener('blur',() => { keys.clear(); pointers.clear(); });
for (const button of $('arrows').querySelectorAll('button')) {
  button.onpointerdown=event => {
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,button.dataset.move);
  };
  button.onlostpointercapture=event => pointers.delete(event.pointerId);
  button.onkeydown=event => {
    if (event.key===' ' || event.key==='Enter') {
      event.preventDefault();
      pointers.set(button,button.dataset.move);
    }
  };
  button.onkeyup=event => {
    if (event.key===' ' || event.key==='Enter') pointers.delete(button);
  };
  button.onblur=() => pointers.delete(button);
}

function frame(now) {
  const dt=Math.max(0,Math.min(.12,(now-(lastFrame ?? now))/1000));
  lastFrame=now;

  if (walk) {
    const moves=new Set([...Array.from(keys,key=>bindings[key]),...pointers.values()]);
    const dx=Number(moves.has('right'))-Number(moves.has('left'));
    const dz=Number(moves.has('back'))-Number(moves.has('forward'));
    const step=dt*3.8/(Math.hypot(dx,dz)||1);
    position.x=Math.max(-1.15,Math.min(1.15,position.x+dx*step));
    position.z=Math.max(walk.z,Math.min(5,position.z+dz*step));

    const distance=Math.max(0,position.z-walk.z);
    const waypoint=`${walk.label} · ${Math.ceil(distance)} m`;
    if ($('waypoint').textContent!==waypoint) $('waypoint').textContent=waypoint;
    if (distance<.05) {
      const {arrive}=walk;
      position.x=0;
      position.z=walk.z;
      walk=null;
      arrive();
    }
  }
  if (task) updateTiming(now);
  if (cutscene) {
    const beat=Math.floor((now*.016+Math.PI/2)/(Math.PI*2));
    if (cutscene.beat!==beat) sound('beat');
    cutscene.beat=beat;
    if (now-cutscene.start>=3200) finishCutscene();
  }
  world?.draw(now,heading,{
    working:Boolean(task), walking:Boolean(walk), fallen:state.strength<=0,
    drill:cutscene ? (now-cutscene.start)/3200 : null,
    reduced:reducedMotion.matches,
  });
  requestAnimationFrame(frame);
}
let hiddenAt;
document.addEventListener('visibilitychange',() => {
  if (document.hidden) hiddenAt=performance.now();
  else if (hiddenAt!==undefined) {
    const paused=performance.now()-hiddenAt;
    if (task) task.start+=paused;
    if (cutscene) cutscene.start+=paused;
  }
});
start();
requestAnimationFrame(frame);
