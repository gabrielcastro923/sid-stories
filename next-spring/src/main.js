// Dev: npm run dev → http://127.0.0.1:5173
import { createGame, currentScene, choose, endingCard } from './story.js'
import { World } from './world.js'
import { Ambience } from './ambience.js'

const canvas = document.getElementById('view')
const world = new World(canvas)
const ambience = new Ambience()

const title = document.getElementById('title')
const card = document.getElementById('card')
const kicker = document.getElementById('kicker')
const prose = document.getElementById('prose')
const choices = document.getElementById('choices')
const hint = document.getElementById('hint')
const payoff = document.getElementById('payoff')
const actions = document.getElementById('actions')
const chip = document.getElementById('chip')
const approach = document.getElementById('approach')
const prompt = document.getElementById('prompt')
const fadeEl = document.getElementById('fade')
const soundBtn = document.getElementById('sound')

let state = createGame()
let scene = null
let pending = null
let mode = 'title'
let exploreTime = 0
let lastE = 0
let approachTimer = 0

world.hooks.fade = async (fn) => {
  await fade(1)
  if (fn) await fn()
  await fade(0)
}

function fade(opacity) {
  fadeEl.classList.toggle('on', opacity >= 1)
  return new Promise((resolve) => setTimeout(resolve, 560))
}

function showApproach(text) {
  approach.textContent = text
  approach.hidden = false
  requestAnimationFrame(() => approach.classList.add('show'))
  approachTimer = 4.8
}

function hideApproach() {
  approach.classList.remove('show')
  approach.hidden = true
}

function clearCard() {
  prose.replaceChildren()
  choices.replaceChildren()
  actions.replaceChildren()
  hint.hidden = true
  payoff.hidden = true
  hint.textContent = ''
  payoff.textContent = ''
}

function showCard({ kickerText, paragraphs, choiceList, hintText, payoffText, action, lessonFrom, ending }) {
  clearCard()
  kicker.textContent = kickerText || ''
  paragraphs.forEach((text, i) => {
    const p = document.createElement('p')
    p.textContent = text
    if (lessonFrom != null && i >= lessonFrom) p.classList.add('lesson')
    prose.appendChild(p)
  })
  if (choiceList) {
    for (const choice of choiceList) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'choice'
      button.dataset.choice = choice.id
      const key = document.createElement('span')
      key.className = 'key'
      key.textContent = choice.key
      const label = document.createElement('span')
      label.textContent = choice.label
      button.append(key, label)
      button.addEventListener('click', () => pick(choice.id))
      choices.appendChild(button)
    }
  }
  if (hintText) {
    hint.hidden = false
    hint.textContent = hintText
  }
  if (payoffText) {
    payoff.hidden = false
    payoff.textContent = payoffText
  }
  if (action) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = action
    button.addEventListener('click', () => advance())
    actions.appendChild(button)
  }
  card.hidden = false
  card.dataset.ending = ending || ''
  document.body.dataset.phase = ending ? 'ending' : choiceList ? 'choice' : 'outcome'
}

function hideCard() {
  card.hidden = true
  document.body.dataset.phase = mode
}

function beginSpring() {
  scene = currentScene(state)
  pending = null
  world.applyVisual(scene.visual, { placePlayer: true, rain: true })
  world.mode = 'play'
  mode = 'explore'
  exploreTime = 0
  chip.hidden = false
  chip.textContent = scene.chip
  showApproach(scene.approach)
  prompt.hidden = true
  hideCard()
  document.body.dataset.kind = scene.kind
  document.body.dataset.phase = 'explore'
}

let booting = false
async function startGame() {
  if (mode !== 'title' || booting) return
  booting = true
  ambience.start()
  syncSound()
  await fade(1)
  title.hidden = true
  beginSpring()
  await fade(0)
}

function openStory() {
  if (!scene || mode !== 'explore') return
  mode = 'talk'
  world.mode = 'look'
  hideApproach()
  prompt.hidden = true
  showCard({
    kickerText: scene.chip,
    paragraphs: scene.paragraphs,
    choiceList: scene.choices,
    hintText: scene.hint,
  })
  document.body.dataset.kind = scene.kind
}

async function pick(id) {
  if (mode !== 'talk' || !scene) return
  mode = 'cine'
  world.mode = 'cine'
  hideCard()
  const result = choose(state, id)
  pending = result
  await world.playBeat(result.beat, result.visual)
  world.mode = 'look'
  mode = result.ending ? 'outcome' : 'outcome'
  showCard({
    kickerText: scene.chip,
    paragraphs: result.paragraphs,
    payoffText: result.payoff,
    action: result.continueLabel,
  })
  document.body.dataset.phase = 'outcome'
  document.body.dataset.kind = result.kind
}

function showEnding(id) {
  const ending = endingCard(id)
  mode = 'ending'
  world.mode = 'look'
  chip.hidden = true
  showCard({
    kickerText: ending.kicker,
    paragraphs: ending.paragraphs,
    lessonFrom: ending.lessonFrom,
    action: 'From the first rain',
    ending: id,
  })
  document.body.dataset.phase = 'ending'
  document.body.dataset.ending = id
}

async function advance() {
  if (mode === 'ending') {
    await fade(1)
    state = createGame()
    title.hidden = true
    beginSpring()
    await fade(0)
    return
  }
  if (mode !== 'outcome' || !pending) return
  if (pending.ending) {
    showEnding(pending.ending)
    return
  }
  await fade(1)
  beginSpring()
  await fade(0)
}

async function onInteract() {
  if (mode === 'explore') {
    if (world.distanceToMeet() < 3.2) {
      openStory()
      return
    }
    if (world.nearBath() && world.distanceToMeet() > 4) {
      showApproach('The mud is warm. It will still be here after the rails, or instead of them.')
      return
    }
    const now = performance.now()
    if (now - lastE < 800) {
      mode = 'auto'
      world.mode = 'cine'
      prompt.hidden = true
      const m = world.currentMeet
      await world.walkTo(m.x, m.z)
      if (mode === 'auto') openStory()
      return
    }
    lastE = now
    showApproach(scene.nudge + ' Press E again to walk there.')
    return
  }
  if (mode === 'outcome' || mode === 'ending') advance()
}

function choiceByKey(key) {
  if (mode !== 'talk' || !scene) return
  const found = scene.choices.find((c) => c.key === key)
  if (found) pick(found.id)
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
    if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      startGame()
      return
    }
    if (mode !== 'title') onInteract()
  }
  if (e.code === 'Digit1' || e.code === 'Numpad1') choiceByKey('1')
  if (e.code === 'Digit2' || e.code === 'Numpad2') choiceByKey('2')
  if (e.code === 'Digit3' || e.code === 'Numpad3') choiceByKey('3')
})

document.getElementById('begin').addEventListener('click', () => startGame())

function syncSound() {
  const on = ambience.started && !ambience.muted
  soundBtn.textContent = on ? 'Sound on' : 'Sound off'
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false')
}

soundBtn.addEventListener('click', () => {
  ambience.toggle()
  syncSound()
})

window.addEventListener('resize', () => world.resize())

let last = performance.now()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (mode === 'explore') {
    exploreTime += dt
    const near = world.distanceToMeet() < 3.2
    prompt.hidden = false
    prompt.textContent = near ? scene.prompt : exploreTime > 7 ? scene.nudge : ''
    if (!prompt.textContent) prompt.hidden = true
  } else if (mode !== 'auto') {
    prompt.hidden = true
  }
  if (approachTimer > 0) {
    approachTimer -= dt
    if (approachTimer <= 0) hideApproach()
  }
  world.update(dt)
}
requestAnimationFrame(frame)

window.__fence = {
  get mode() { return mode },
  get state() { return state },
  get kind() { return scene?.kind },
  start: () => startGame(),
  interact: () => onInteract(),
  pick: (id) => pick(id),
  advance: () => advance(),
  teleport() {
    const m = world.currentMeet
    world.shrek.position.set(m.x, world.groundY(m.x, m.z), m.z)
  },
  look(yaw) {
    world.orbit = yaw
  },
  pos() {
    const p = world.shrek.position
    return {
      x: +p.x.toFixed(2),
      z: +p.z.toFixed(2),
      dist: +world.distanceToMeet().toFixed(2),
      mode: world.mode,
      orbit: +world.orbit.toFixed(2),
    }
  },
}
