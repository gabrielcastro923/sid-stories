import { createAudio } from './audio.js';
import { paintArt } from './draw.js';
import { cards, ending, listens, playChapter, riverLines } from './story.js';
import { RiverWorld } from './world.js';

const $ = (id) => document.getElementById(id);

export function startGame() {
  const canvas = $('scene');
  let world;
  try {
    world = new RiverWorld(canvas);
  } catch (err) {
    const note = document.createElement('p');
    note.className = 'fail';
    note.textContent = 'This walk needs a browser that can draw in WebGL.';
    document.body.appendChild(note);
    return;
  }

  const audio = createAudio();
  const input = { keys: new Set(), lookX: 0, lookY: 0, dragging: false };
  const state = {
    mode: 'title',
    card: 0,
    river: 0,
    spoken: '',
    heard: new Set(),
    endingArmed: false,
    endingShown: false,
  };

  const chapterEl = $('chapter');
  const shade = $('shade');
  const soundBtn = $('sound');
  const catchEl = $('catch');

  function shotFor() {
    if (state.mode === 'title' || state.mode === 'cards') return 'wide';
    if (state.mode === 'river') return riverLines[state.river].shot;
    if (state.mode === 'play' || state.mode === 'ending') return 'play';
    return 'wide';
  }

  function playHint() {
    if (state.endingArmed) return 'Click or Space';
    if (world.nearest(4.6)) return 'E  ·  Listen';
    if (state.heard.size === 0) return 'W S walk   ·   A D turn   ·   E listens';
    return `Walk the bank   ·   ${state.heard.size} of ${listens.length}`;
  }

  function render() {
    const mode = state.mode;
    $('title').hidden = mode !== 'title';
    $('board').hidden = mode !== 'cards';
    $('lines').hidden = !(mode === 'river' || mode === 'play');
    $('ending').hidden = mode !== 'ending';
    chapterEl.style.visibility = mode === 'title' ? 'hidden' : 'visible';
    catchEl.style.pointerEvents = mode === 'cards' || mode === 'river' ? 'auto' : 'none';
    canvas.classList.toggle('live', mode === 'play');
    if (mode !== 'play' && document.pointerLockElement === canvas) document.exitPointerLock();

    let shadeOn = mode === 'cards' || mode === 'river' || mode === 'ending';
    if (mode === 'cards') {
      const card = cards[state.card];
      chapterEl.textContent = card.chapter;
      $('board-text').textContent = card.text;
      $('badge').textContent = `${state.card + 1} / ${cards.length}`;
      $('bar-fill').style.width = `${((state.card + 1) / cards.length) * 100}%`;
      requestAnimationFrame(() => paintArt($('art'), card.art));
    } else if (mode === 'river') {
      const line = riverLines[state.river];
      chapterEl.textContent = line.chapter;
      state.spoken = line.text;
      $('line-text').textContent = state.spoken;
      $('line-hint').textContent = 'Click or Space';
    } else if (mode === 'play') {
      chapterEl.textContent = playChapter;
      $('line-text').textContent = state.spoken;
      $('line-hint').textContent = playHint();
      shadeOn = state.spoken.length > 0;
    } else if (mode === 'ending') {
      chapterEl.textContent = ending.chapter;
      $('ending-text').textContent = ending.text;
    }
    shade.classList.toggle('on', shadeOn);
  }

  function begin() {
    audio.start();
    state.mode = 'cards';
    state.card = 0;
    render();
  }

  function advance() {
    if (state.mode === 'title') {
      begin();
      return;
    }
    if (state.mode === 'cards') {
      if (state.card < cards.length - 1) state.card += 1;
      else {
        state.mode = 'river';
        state.river = 0;
      }
      render();
      return;
    }
    if (state.mode === 'river') {
      if (state.river < riverLines.length - 1) state.river += 1;
      else state.mode = 'play';
      render();
      return;
    }
    if (state.mode === 'play' && state.endingArmed) openEnding();
  }

  function openEnding() {
    if (document.pointerLockElement) document.exitPointerLock();
    state.mode = 'ending';
    state.endingArmed = false;
    state.endingShown = true;
    render();
  }

  function doListen() {
    if (state.mode !== 'play') return;
    const spot = world.nearest(4.6);
    if (!spot) return;
    const first = !state.heard.has(spot.id);
    state.heard.add(spot.id);
    state.spoken = spot.line;
    if (first) audio.chime();
    if (first && state.heard.size === listens.length && !state.endingShown) state.endingArmed = true;
    render();
  }

  function toggleMute() {
    if (!audio.muted) audio.start();
    audio.toggle();
    soundBtn.textContent = audio.muted ? 'Muted' : 'Sound';
    soundBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
  }

  $('begin').addEventListener('click', (event) => {
    event.stopPropagation();
    begin();
  });
  $('keep').addEventListener('click', () => {
    state.mode = 'play';
    state.endingArmed = false;
    state.endingShown = true;
    render();
  });
  $('again').addEventListener('click', () => {
    state.mode = 'title';
    state.card = 0;
    state.river = 0;
    state.spoken = '';
    state.heard = new Set();
    state.endingArmed = false;
    state.endingShown = false;
    world.reset();
    render();
  });
  soundBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMute();
  });
  catchEl.addEventListener('click', () => {
    if (state.mode === 'cards' || state.mode === 'river') advance();
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat && (event.code === 'Space' || event.code === 'Enter' || event.code === 'KeyE')) return;
    input.keys.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'KeyM') toggleMute();
    if (event.code === 'Space' || event.code === 'Enter') {
      if (state.mode !== 'ending') advance();
    }
    if (event.code === 'KeyE') doListen();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());

  let dragDistance = 0;
  canvas.addEventListener('click', () => {
    if (state.mode !== 'play') return;
    if (dragDistance > 8) return;
    if (state.endingArmed) {
      openEnding();
      return;
    }
    if (world.nearest(4.6)) {
      doListen();
      return;
    }
    canvas.requestPointerLock();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (state.mode !== 'play' || event.button !== 0) return;
    dragDistance = 0;
    input.dragging = true;
    canvas.classList.add('dragging');
  });
  window.addEventListener('pointerup', () => {
    input.dragging = false;
    canvas.classList.remove('dragging');
  });
  window.addEventListener('mousemove', (event) => {
    const locked = document.pointerLockElement === canvas;
    if (locked || input.dragging) {
      input.lookX += event.movementX;
      input.lookY += event.movementY;
      dragDistance += Math.abs(event.movementX) + Math.abs(event.movementY);
    }
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('resize', () => {
    world.resize();
    if (state.mode === 'cards') paintArt($('art'), cards[state.card].art);
  });

  render();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    if (state.mode === 'play') world.move(dt, input);
    input.lookX = 0;
    input.lookY = 0;
    world.update(dt, { mode: state.mode, shot: shotFor(), heard: state.heard });
    audio.setWater(world.waterCloseness());
    audio.tick(dt);
    if (state.mode === 'play') {
      const hint = playHint();
      const hintEl = $('line-hint');
      if (hintEl.textContent !== hint) hintEl.textContent = hint;
      shade.classList.toggle('on', state.spoken.length > 0);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
