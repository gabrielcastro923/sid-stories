import { createGame, currentScene, choose, endingCard } from '../src/story.js'

const norm = (s) => s.replace(/[’‘]/g, "'").toLowerCase()

function clone(state) {
  return structuredClone(state)
}

function play(ids) {
  const state = createGame()
  const texts = []
  const kinds = []
  for (const id of ids) {
    const scene = currentScene(state)
    kinds.push(scene.kind)
    texts.push(...scene.paragraphs, scene.hint, ...scene.choices.map((c) => c.label))
    if (!scene.choices.some((c) => c.id === id)) {
      throw new Error(`Path ${ids.join(',')} stuck on ${scene.kind}, cannot ${id}`)
    }
    const result = choose(state, id)
    texts.push(...result.paragraphs, result.payoff || '')
    if (result.ending) {
      const card = endingCard(result.ending)
      texts.push(...card.paragraphs)
      return { ending: result.ending, texts, kinds, decisions: state.decisions, state }
    }
  }
  return { ending: state.ending, texts, kinds, decisions: state.decisions, state, open: currentScene(state).kind }
}

function joined(result) {
  return norm(result.texts.join('\n'))
}

const paths = []
function walk(state, trail, depth) {
  if (depth > 10) throw new Error(`Too deep: ${trail.join(' > ')}`)
  const scene = currentScene(state)
  if (!scene.choices?.length) throw new Error(`No choices at ${scene.kind}`)
  if (scene.kind !== 'quest' && scene.choices.length >= 2 && !/neither|dragon/i.test(scene.hint)) {
    throw new Error(`Hint missing the bad outcome on ${scene.kind}: ${scene.hint}`)
  }
  for (const choice of scene.choices) {
    const next = clone(state)
    const before = JSON.stringify(state)
    const result = choose(next, choice.id)
    if (JSON.stringify(next) === before) throw new Error(`Choice did not move state ${scene.kind}:${choice.id}`)
    const step = `${scene.kind}:${choice.id}`
    if (result.ending) {
      endingCard(result.ending)
      paths.push({ trail: [...trail, step], ending: result.ending, decisions: next.decisions })
    } else {
      walk(next, [...trail, step], depth + 1)
    }
  }
}

walk(createGame(), [], 0)

const endings = {}
for (const path of paths) {
  endings[path.ending] = (endings[path.ending] || 0) + 1
  if (path.decisions > 8) throw new Error(`Path too long (${path.decisions}): ${path.trail.join(' > ')}`)
}

const expect = [
  [['slack', 'work', 'work', 'quest', 'early'], 'forgiven'],
  [['work', 'work', 'work', 'work'], 'steady'],
  [['work', 'work', 'work', 'quest', 'early'], 'forgiven'],
  [['slack', 'slack', 'slack'], 'collapse'],
  [['slack', 'work', 'slack', 'slack'], 'collapse'],
  [['slack', 'work', 'slack', 'work'], 'lonely'],
  [['work', 'work', 'work', 'slack', 'work'], 'bitter'],
  [['work', 'work', 'work', 'slack', 'slack'], 'collapse'],
  [['slack', 'slack', 'work', 'work', 'quest', 'early'], 'forgiven'],
  [['work', 'work', 'slack', 'work', 'work', 'quest', 'early'], 'forgiven'],
]

for (const [ids, ending] of expect) {
  const result = play(ids)
  if (result.ending !== ending) {
    throw new Error(`Expected ${ending} for ${ids.join(',')} got ${result.ending} via ${result.kinds.join('>')}`)
  }
}

const canon = play(['slack', 'work', 'work', 'quest', 'early'])
const blob = joined(canon)
for (const phrase of [
  "ogres don't do fences",
  'out with dragon',
  'puss',
  'waffle',
  'it went faster',
  'did your side',
  'tit for tat',
  'axelrod',
  'reputation',
  "don't be weird",
]) {
  if (!blob.includes(phrase)) throw new Error(`Canonical path missing: ${phrase}`)
}

const allText = paths
  .map((p) => joined(play(p.trail.map((step) => step.split(':')[1]))))
  .join('\n')
for (const banned of ['priya', 'walt', 'coffee', 'sisyphus']) {
  if (allText.includes(banned)) throw new Error(`Banned word present: ${banned}`)
}

const early = play(['slack']).texts.join('\n')
if (/tit for tat|axelrod/i.test(early)) throw new Error('Lecture leaked before the last card')

console.log(`paths ${paths.length}`)
console.log(endings)
console.log('canonical', canon.kinds.join(' > '), '->', canon.ending, `(${canon.decisions} choices)`)
console.log('ok')
