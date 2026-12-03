import { createAudio } from "./audio.js";
import { panelImage } from "./panels.js";
import {
  BOARDS,
  BRIDGE,
  CHAPTER,
  CHOICES,
  CHOICE_PROMPT,
  CLIMBS,
  CODA,
  LESSON,
  RETURN,
  SLIP,
  WHISPERS,
} from "./story.js";
import { createWorld } from "./world.js";

const canvas = document.querySelector("#view");
const title = document.querySelector("#title");
const narration = document.querySelector("#narration");
const lineEl = document.querySelector("#line");
const choicesEl = document.querySelector("#choices");
const endActions = document.querySelector("#end-actions");
const continueHint = document.querySelector("#continue-hint");
const chapterEl = document.querySelector("#chapter");
const whisperEl = document.querySelector("#whisper");
const pushHint = document.querySelector("#push-hint");
const storyboard = document.querySelector("#storyboard");
const illustrations = [panelImage(BOARDS[0].art)];
const boardArt = document.querySelector("#board-art");
const boardLine = document.querySelector("#board-line");
const boardNum = document.querySelector("#board-num");
const boardHint = document.querySelector("#board-hint");
const beginBtn = document.querySelector("#begin");
const keepBtn = document.querySelector("#keep");
const againBtn = document.querySelector("#again");
const muteBtn = document.querySelector("#mute");
const freeNote = document.querySelector("#free-note");
const fallback = document.querySelector("#fallback");

const world = createWorld(canvas);
const audio = createAudio();

if (!world) {
  fallback.hidden = false;
  title.hidden = true;
} else {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const keys = new Set();
  let holding = false;
  let pointerX = 0;
  let pointerY = 0;
  let whisperLeft = 0;
  let shown = new Set();
  let lastAdvance = 0;
  let climbId = "first";

  const state = {
    mode: "title",
    lines: [],
    index: 0,
    onDone: null,
    mood: "dawn",
  };

  function setChapter(text) {
    if (!text) {
      chapterEl.classList.remove("show");
      chapterEl.hidden = true;
      return;
    }
    chapterEl.hidden = false;
    chapterEl.textContent = text;
    chapterEl.classList.add("show");
  }

  function showWhisper(text, seconds = 5.2) {
    whisperEl.textContent = text;
    whisperEl.classList.add("show");
    whisperLeft = seconds;
  }

  function hideWhisper() {
    whisperEl.classList.remove("show");
    whisperLeft = 0;
  }

  function setLine(text) {
    lineEl.textContent = text;
    lineEl.classList.remove("fresh");
    void lineEl.offsetWidth;
    if (!reduceMotion) lineEl.classList.add("fresh");
  }

  function showReadUI() {
    title.hidden = true;
    narration.hidden = false;
    choicesEl.hidden = true;
    endActions.hidden = true;
    continueHint.hidden = false;
    continueHint.textContent = "Click or space";
    pushHint.hidden = true;
    freeNote.classList.remove("show");
    freeNote.hidden = true;
    hideWhisper();
  }

  function showLines(lines, chapter, onDone) {
    state.mode = "lines";
    state.lines = lines;
    state.index = 0;
    state.onDone = onDone;
    document.body.dataset.ui = "read";
    setChapter(chapter);
    showReadUI();
    renderLine();
  }

  function renderLine() {
    const entry = state.lines[state.index];
    const text = typeof entry === "string" ? entry : entry.text;
    const shot = typeof entry === "string" ? null : entry.shot;
    setLine(text);
    if (shot) world.setShot(shot);
  }

  function advance() {
    const now = performance.now();
    if (now - lastAdvance < 220) return;
    lastAdvance = now;
    if (state.mode === "board") {
      advanceBoard();
      return;
    }
    if (state.mode !== "lines") return;
    if (state.index < state.lines.length - 1) {
      state.index += 1;
      renderLine();
      return;
    }
    const done = state.onDone;
    state.onDone = null;
    done?.();
  }

  function showBoard() {
    state.mode = "board";
    state.index = 0;
    document.body.dataset.ui = "board";
    title.hidden = true;
    narration.hidden = true;
    storyboard.hidden = false;
    setChapter("The myth");
    renderBoard();
  }

  function renderBoard() {
    const panel = BOARDS[state.index];
    boardArt.replaceChildren(illustrations[state.index] ??= panelImage(panel.art));
    const next = state.index + 1;
    if (next < BOARDS.length) illustrations[next] ??= panelImage(BOARDS[next].art);
    boardLine.textContent = panel.text;
    boardLine.classList.remove("fresh");
    void boardLine.offsetWidth;
    if (!reduceMotion) boardLine.classList.add("fresh");
    const pad = (n) => String(n).padStart(2, "0");
    boardNum.textContent = `${pad(state.index + 1)}  /  ${pad(BOARDS.length)}`;
    boardHint.textContent = state.index === BOARDS.length - 1 ? "Step onto the hill" : "Click or space";
  }

  function advanceBoard() {
    if (state.index < BOARDS.length - 1) {
      state.index += 1;
      renderBoard();
      return;
    }
    storyboard.hidden = true;
    startClimb("first");
  }

  function begin() {
    if (state.mode !== "title") return;
    audio.resume();
    showBoard();
  }

  function startClimb(id) {
    climbId = id;
    state.mode = id === "free" ? "free" : "climb";
    shown = new Set();
    document.body.dataset.ui = state.mode === "free" ? "free" : "climb";
    narration.hidden = true;
    choicesEl.hidden = true;
    endActions.hidden = true;
    pushHint.hidden = false;
    hideWhisper();
    if (id === "free") {
      setChapter("");
      freeNote.hidden = false;
      requestAnimationFrame(() => freeNote.classList.add("show"));
      world.arm(CLIMBS[state.mood] || CLIMBS.own);
      world.setShot("follow");
      return;
    }
    freeNote.hidden = true;
    const chapter =
      id === "first" ? CHAPTER.climb : CHAPTER[id];
    setChapter(chapter);
    world.setShot("follow");
    world.arm(CLIMBS[id]);
  }

  function showChoice() {
    state.mode = "choice";
    document.body.dataset.ui = "choice";
    narration.hidden = false;
    endActions.hidden = true;
    pushHint.hidden = true;
    setChapter(CHAPTER.choice);
    setLine(CHOICE_PROMPT);
    world.setShot("shoulder");
    world.disarm();
    choicesEl.replaceChildren();
    CHOICES.forEach((choice, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      const key = document.createElement("span");
      key.className = "key";
      key.textContent = String(index + 1);
      const body = document.createElement("span");
      const name = document.createElement("span");
      name.className = "choice-name";
      name.textContent = choice.name;
      const text = document.createElement("span");
      text.className = "choice-text";
      text.textContent = choice.text;
      body.append(name, text);
      button.append(key, body);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        choose(choice.id);
      });
      choicesEl.append(button);
    });
    choicesEl.hidden = false;
    continueHint.hidden = false;
    continueHint.textContent = "Press 1, 2, or 3";
  }

  function choose(id) {
    if (state.mode !== "choice") return;
    if (!CLIMBS[id]) return;
    state.mood = id;
    document.body.dataset.mood = id;
    world.setMood(id);
    audio.resume();
    audio.setMood(id);
    audio.chime("choice", id);
    showLines([{ text: BRIDGE[id], shot: "shoulder" }], CHAPTER[id], () => startClimb(id));
  }

  function showCoda() {
    showLines(CODA[state.mood] || CODA.own, CHAPTER.end, showLesson);
  }

  function showLesson() {
    state.mode = "end";
    document.body.dataset.ui = "read";
    narration.hidden = false;
    choicesEl.hidden = true;
    endActions.hidden = false;
    continueHint.hidden = true;
    pushHint.hidden = true;
    setChapter(CHAPTER.end);
    setLine(LESSON);
    world.setShot("shoulder");
    audio.chime("end", state.mood);
  }

  function showTitle() {
    state.mode = "title";
    state.mood = "dawn";
    document.body.dataset.ui = "title";
    document.body.dataset.mood = "dawn";
    title.hidden = false;
    storyboard.hidden = true;
    narration.hidden = true;
    pushHint.hidden = true;
    freeNote.hidden = true;
    freeNote.classList.remove("show");
    hideWhisper();
    setChapter("");
    world.setShot("title");
    beginBtn.focus();
  }

  function onSettled() {
    if (state.mode === "free") {
      world.arm(CLIMBS[state.mood] || CLIMBS.own);
      return;
    }
    if (state.mode !== "climb") return;
    if (climbId === "first") {
      showLines(RETURN, CHAPTER.return, showChoice);
      return;
    }
    showCoda();
  }

  function pushWanted() {
    return (
      (state.mode === "climb" || state.mode === "free") &&
      (holding || keys.has("KeyW") || keys.has("ArrowUp"))
    );
  }

  function swayWanted() {
    if (state.mode !== "climb" && state.mode !== "free") return 0;
    const left = keys.has("KeyA") || keys.has("ArrowLeft");
    const right = keys.has("KeyD") || keys.has("ArrowRight");
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  beginBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    begin();
  });
  keepBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (state.mode !== "end") return;
    startClimb("free");
  });
  againBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (state.mode !== "end" && state.mode !== "free") return;
    world.reset();
    audio.setMood("dawn");
    showTitle();
  });
  muteBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    audio.resume();
    const muted = audio.toggleMute();
    muteBtn.textContent = muted ? "Muted" : "Sound";
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  });

  window.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    audio.resume();
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    if (state.mode === "lines" || state.mode === "board") {
      advance();
      return;
    }
    if (state.mode === "title") return;
    if (state.mode === "climb" || state.mode === "free") {
      holding = true;
      canvas.setPointerCapture?.(event.pointerId);
    }
  });
  window.addEventListener("pointerup", () => {
    holding = false;
  });
  window.addEventListener("pointercancel", () => {
    holding = false;
  });
  window.addEventListener("pointermove", (event) => {
    pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    world.setPointer(pointerX, pointerY);
  });

  window.addEventListener("keydown", (event) => {
    const move = ["KeyW", "ArrowUp", "KeyA", "KeyD", "ArrowLeft", "ArrowRight"];
    if (move.includes(event.code)) {
      event.preventDefault();
      keys.add(event.code);
      audio.resume();
      return;
    }
    if (event.repeat) return;
    if (event.code === "KeyM") {
      muteBtn.click();
      return;
    }
    if (event.target.closest("button") && (event.code === "Space" || event.code === "Enter")) {
      return;
    }
    if (state.mode === "choice") {
      if (event.code === "Digit1" || event.code === "Numpad1") choose("rage");
      if (event.code === "Digit2" || event.code === "Numpad2") choose("numb");
      if (event.code === "Digit3" || event.code === "Numpad3") choose("own");
      return;
    }
    if (event.code === "Escape" && state.mode === "free") {
      world.reset();
      audio.setMood("dawn");
      showTitle();
      return;
    }
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      audio.resume();
      if (state.mode === "title") begin();
      else if (state.mode === "lines" || state.mode === "board") advance();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => {
    keys.clear();
    holding = false;
  });
  window.addEventListener("resize", () => world.resize());

  document.body.dataset.ui = "title";
  document.body.dataset.mood = "dawn";
  world.setMood("dawn", true);
  world.setShot("title");

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const info = world.update(dt, { push: pushWanted(), sway: swayWanted() });

    if (whisperLeft > 0) {
      whisperLeft -= dt;
      if (whisperLeft <= 0) whisperEl.classList.remove("show");
    }

    if (state.mode === "climb" || state.mode === "free") {
      const whispers = WHISPERS[climbId];
      if (whispers && state.mode === "climb") {
        for (const whisper of whispers) {
          if (info.maxProgress >= whisper.at && !shown.has(whisper.at)) {
            shown.add(whisper.at);
            showWhisper(whisper.text);
          }
        }
      }
      if (info.event === "slipped" && state.mode === "climb") {
        setChapter(climbId === "first" ? CHAPTER.return : CHAPTER.end);
        showWhisper(SLIP[climbId], 7.5);
      }
      if (info.event === "settled") onSettled();

      const showHint =
        state.mode === "climb" &&
        info.phase === "climb" &&
        !info.pushing &&
        info.maxProgress < 0.08 &&
        whisperLeft <= 0;
      pushHint.hidden = !showHint;
    }

    if (info.pushing) audio.setPush(0.55 + Math.min(1, Math.abs(info.rate) * 12));
    else audio.setPush(0);
    audio.setRumble(info.phase === "slip" ? 1 : info.phase === "tremble" ? 0.28 : 0);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
