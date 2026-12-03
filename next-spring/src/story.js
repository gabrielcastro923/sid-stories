// Branching springs. Donkey plays tit for tat: he shows up the first year,
// then copies Shrek's last move. A quest-shaped miss is not copied.
// Dev: npm run dev  →  http://127.0.0.1:5173

const NAMES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh']

const HINTS = {
  ordinary:
    'Both of you, and it is one muddy weekend. Only you, and the days go long and sour. Only him, and the fence gets done by somebody keeping count. Neither of you, and it falls, and the dragon comes through to sit where the mud is cool.',
  grudge:
    'You alone: three or four days, and the cat will supervise. He will not be there; that is last spring, copied. Both of you is not on offer this morning. Neither of you, and the gap stays wide enough for her.',
  waffles:
    'Take the hammer with him: one weekend, and the talking is included. Shut the door: neither of you lifts a rail, and the night belongs to whatever fits through the gap.',
  'waffles-easy':
    'Both of you: Sunday, and the fence is just a fence. Only him: he does the rails, and he files the morning away. Only you is not how this morning is built. Neither of you, and the gap belongs to the dragon.',
  abandoned:
    'You alone, and the line might stand, with no one on the step to see it. Neither of you, and what the fire started last time gets the rest of the onions.',
  quest:
    'Stay and work: the quest waits, the fence does not. Go: you miss the weekend and the rails are left in his yard. Stay home and do nothing: you were here, and he will know the difference.',
  payback:
    'You alone this time: the rails can stand and he still will not come look. Neither of you: the fence finishes the falling it started.',
  arrive:
    'You are early. If he comes out, it is one weekend, the short kind.',
}

export function createGame() {
  return {
    phase: 'spring',
    spring: 1,
    history: [],
    scorchLevel: 0,
    refusedPeace: false,
    reconciled: false,
    decisions: 0,
    ending: null,
  }
}

export function currentScene(state) {
  const kind = kindOf(state)
  const donkeyMove = intendedDonkey(state, kind)
  const chip = chipFor(state, kind)
  const meet = meetFor(kind)
  return {
    kind,
    donkeyMove,
    chip,
    approach: approachFor(state, kind),
    nudge: meet === 'door' ? 'The morning is at your door.' : 'The broken stretch is down the fence.',
    prompt: meet === 'door' ? 'E  —  your door' : 'E  —  the loose rails',
    meet,
    start: startFor(kind),
    paragraphs: openingFor(state, kind),
    hint: HINTS[kind] || HINTS.ordinary,
    choices: choicesFor(kind, state),
    visual: visualFor(state, kind, 'open'),
  }
}

export function choose(state, choiceId) {
  const scene = currentScene(state)
  if (!scene.choices.some((c) => c.id === choiceId)) {
    throw new Error(`No choice "${choiceId}" on ${scene.kind}`)
  }
  state.decisions += 1
  return resolve(state, scene, choiceId)
}

export function endingCard(id) {
  const lesson = [
    'When the same two neighbors get the same bad weekend every spring, skipping stops paying, because the other one remembers. Tit for tat is the plain version: show up the first time, then do what he did last time. The tournaments Robert Axelrod ran on this bind kept landing on that, and on a softer cousin of it that forgives a miss when the years around the miss were honest.',
    'Play the weekend once and the mud bath looks like the clever move. Both of you lose the swamp you live in. Play it every spring and each of you knows you will see the other one next year, so the shared job comes out ahead of the grudge.',
    'The trap is thinking only about your own best move. The way out is a string of dealings, a reputation, and enough trust to pick up the hammer when it is offered.',
  ]

  if (id === 'forgiven') {
    return {
      kicker: 'The fence held',
      paragraphs: [
        'One week a quest had your name on it. He did your rails and wrote, under the drawing of a waffle, not to be weird about it. You were early the next spring. He came out already talking, and neither of you itemized the miss.',
        'He had copied you before that. The year you stayed in the mud, he stayed away, and the logs were yours, and a cat in boots watched from a tree and did not help. The morning he brought waffles, you copied him back. The job took a weekend. You told the boards it went faster. He heard you.',
        ...lesson,
      ],
      lessonFrom: 2,
    }
  }

  if (id === 'steady') {
    return {
      kicker: 'The fence held',
      paragraphs: [
        'You stayed. The quest can sit under a rock. He talked for the length of the nails, and the line was straight by Sunday, and nothing in the yard was on fire.',
        'You never made him read a missed year. After this many mornings of actually showing up, one absence would have looked like a quest, or weather, or luck. He would have done the rails. A forgiveness you have not had to spend is still part of why the fence is standing.',
        'He started by showing up. Had you skipped, he would have skipped the next time; that is the whole of his strategy, though he would hate the word. When the work is the same work every spring, copying each other turns into sharing it.',
        ...lesson.slice(0, 1),
        lesson[2],
      ],
      lessonFrom: 3,
    }
  }

  if (id === 'collapse') {
    return {
      kicker: 'The fence is down',
      paragraphs: [
        'She napped in the shallows. The onions are a black stripe. His door has taken on the look of a door that is going to stay shut.',
        'You took the weekends that were easiest. He copied them. After enough copies, the thing he had learned to bring to the fence was absence.',
        'Reputation is the way out. It is also the thing you spent.',
        'One spring, the mud is the clever move. A row of springs, and that cleverness is how a fence ends up flat. He would have matched a hammer as faithfully as he matched a shut yard. Next spring will still come. Whether he does is the part you taught him.',
      ],
      lessonFrom: 2,
    }
  }

  if (id === 'lonely') {
    return {
      kicker: 'Your work, unseen',
      paragraphs: [
        'The rails are up because you put them up. The step is empty. He came back for the plate, once, and not for the job.',
        'He had offered the first move. A shut door is an easy thing to copy, and he copied it until copying it felt like sense.',
        'Reputation was the exit. The latch still sounds like the morning you used it.',
        lesson[2],
      ],
      lessonFrom: 2,
    }
  }

  if (id === 'bitter') {
    return {
      kicker: 'He noticed you were home',
      paragraphs: [
        'The rails are up. He did not come out to see them. A missed year with your chimney smoking is not bad luck to him. It is a sentence, and he has answered it.',
        'The forgiveness was real. It was for a quest, or for weather — for a miss that showed up after years of you being there. It was never a second helping of the mud bath.',
        'Reputation is particular. It remembers why you were gone. That is still the way out: another spring, and a weekend that looks like you mean it.',
      ],
      lessonFrom: 2,
    }
  }

  throw new Error(`Unknown ending ${id}`)
}

function kindOf(state) {
  if (state.phase === 'quest') return 'quest'
  if (state.phase === 'arrive') return 'arrive'
  if (state.phase === 'payback') return 'payback'

  const donkeyMove = state.spring === 1 ? 'work' : last(state).you
  const hadSlack = state.history.some((h) => h.you === 'slack' || h.donkey === 'slack')
  const prev = last(state)

  if (state.refusedPeace && donkeyMove === 'slack') return 'abandoned'
  if (donkeyMove === 'slack') return 'grudge'
  if (prev && prev.you === 'work' && prev.donkey === 'slack') return 'waffles'
  if (state.spring >= 3 && !hadSlack) return 'waffles-easy'
  if (state.spring >= 3) return 'waffles'
  return 'ordinary'
}

function intendedDonkey(state, kind) {
  if (kind === 'quest' || kind === 'arrive') return 'work'
  if (kind === 'payback' || kind === 'abandoned' || kind === 'grudge') return 'slack'
  if (state.spring === 1) return 'work'
  return last(state).you
}

function last(state) {
  return state.history[state.history.length - 1] || null
}

function chipFor(state, kind) {
  if (kind === 'quest') return 'A later spring'
  if (kind === 'arrive') return 'The spring after'
  if (kind === 'payback') return 'The spring after that'
  return `${NAMES[state.spring - 1] || 'Another'} spring`
}

function meetFor(kind) {
  if (kind === 'waffles' || kind === 'waffles-easy' || kind === 'quest') return 'door'
  return 'gap'
}

function startFor(kind) {
  if (kind === 'waffles' || kind === 'waffles-easy') return 'gap'
  if (kind === 'quest') return 'far'
  if (kind === 'arrive') return 'porch'
  return 'porch'
}

function approachFor(state, kind) {
  if (kind === 'quest') return 'The fence has been behaving. Something else has not.'
  if (kind === 'arrive') return 'You meant to be early. You are.'
  if (kind === 'payback') return 'His yard is a closed door.'
  if (kind === 'abandoned') return 'No knock this morning.'
  if (kind === 'waffles') return 'Someone is on your step.'
  if (kind === 'waffles-easy') return 'He is early, and he has brought breakfast.'
  if (kind === 'grudge' && state.scorchLevel >= 2) return 'The mud still remembers the heat.'
  if (kind === 'grudge') return 'His side of the fence is empty.'
  if (state.spring === 1) return 'The rain is letting go.'
  return 'Same rain. Same rails.'
}

function choicesFor(kind, state) {
  if (kind === 'arrive') {
    return [{ id: 'early', key: '1', label: 'Start before he does.' }]
  }
  if (kind === 'quest') {
    return [
      { id: 'quest', key: '1', label: 'Go. The fence will have to survive you.' },
      { id: 'work', key: '2', label: 'Pull the quest down and pick up the hammer.' },
      { id: 'slack', key: '3', label: 'Stay home. Leave the rails where they fell.' },
    ]
  }
  if (kind === 'waffles') {
    return [
      { id: 'work', key: '1', label: 'Take a waffle. Pick up the hammer.' },
      { id: 'slack', key: '2', label: 'Shut the door.' },
    ]
  }
  if (kind === 'waffles-easy') {
    return [
      { id: 'work', key: '1', label: 'Eat, then take the far end of the rails.' },
      { id: 'slack', key: '2', label: 'Leave him in the yard with the plate.' },
    ]
  }
  if (kind === 'grudge' || kind === 'payback' || kind === 'abandoned') {
    return [
      { id: 'work', key: '1', label: 'Haul the logs yourself.' },
      { id: 'slack', key: '2', label: 'Go back inside.' },
    ]
  }
  if (kind === 'ordinary' && state.spring > 1) {
    return [
      { id: 'work', key: '1', label: 'Pick up the hammer. He saved you the shady side.' },
      { id: 'slack', key: '2', label: 'Let the saved nails be his problem.' },
    ]
  }
  if (kind === 'ordinary') {
    return [
      { id: 'work', key: '1', label: 'Take the west run of rails.' },
      { id: 'slack', key: '2', label: 'Stay in the mud. Ogres don’t do fences.' },
    ]
  }
  throw new Error(kind)
}

function openingFor(state, kind) {
  if (kind === 'quest') {
    return [
      'The springs between then and now have been the same spring. He shows up. You show up. The fence has started to expect you, which you dislike and rely on.',
      'This morning a quest is spiked to the door. Real mud, far from here, and it leaves today. Donkey is in his yard with the hammer, arranging his face into a face that is not counting.',
    ]
  }
  if (kind === 'arrive') {
    return [
      'The note is still on the nail. You have chosen not to reread it. The rails are down in the usual place, and the light is not up yet, and his door is shut because he is not the early one. You are.',
    ]
  }
  if (kind === 'payback') {
    return [
      'The note on his door is one word. OUT. Not large, and not cheerful. The rails on your side are in the mud in a way that feels personal.',
      'Last spring you were home. The chimney was going. He did the weekend alone and left nothing drawn on the paper. A missed year can be luck. A missed year with you in the house is a different animal.',
    ]
  }
  if (kind === 'abandoned') {
    return [
      'No knock. The step is only a step. Down at the line, the gap is wide enough for a bad idea, and the black fan in the mud has gone pale at the edges, like a scar that means it.',
      'He is not coming. You taught him a simple lesson, and he is a very good student when the lesson is simple.',
    ]
  }
  if (kind === 'waffles') {
    const scar = state.scorchLevel > 0
    return [
      scar
        ? 'You are up before the knock, already tired, which is inconvenient, because then there is a knock. The scorch by the shallows has faded to the color of old tea.'
        : 'You are up before the knock, already angry, which is inconvenient, because then there is a knock.',
      'Donkey is on the step. Hammer in one fist. A plate of waffles in the other, one edge darker than the plan. He has prepared a sentence and misplaced it somewhere on the walk over.',
      'The door shuts, if you want it to. The mud bath is warm and has no opinions. So is the fact that he came back, which is new information, and heavier than the plate.',
    ]
  }
  if (kind === 'waffles-easy') {
    return [
      'He is at the door with waffles because the sky is up and so is he. Nothing is wrong. He would like this noted and then immediately buried under a story about somebody’s cousin.',
      'The fence only needs the usual. Two people. One weekend. His voice the entire time, like weather.',
    ]
  }
  if (kind === 'grudge' && state.spring <= 2) {
    return [
      'His yard is empty. A note is tacked to his door in large cheerful letters: OUT WITH DRAGON. VERY IMPORTANT. BACK UNKNOWN.',
      'The logs are on your side anyway. In the cypress, Puss is sitting in his little boots, watching the timber with professional interest. He does not come down. Help, the tail seems to say, is for other stories.',
      'Last spring the work got done without you. The work remembers who was missing.',
    ]
  }
  if (kind === 'grudge') {
    return [
      state.scorchLevel >= 2
        ? 'His door is shut and means it. The blackened onions have not come back. Up in the cypress the boots are dangling, and Puss is studying a cloud as if the cloud owed him money.'
        : 'His door is shut and means it. A shorter note this time: PLANS. The boots are in the tree again, tail hung down like a small verdict. Puss offers the same help as last time, which is none.',
      'The rain took more rails than it needed to. Keeping score does not hold a post in the ground.',
    ]
  }
  if (state.spring === 1) {
    return [
      'The middle rails are in the mud. Donkey is on his side of them, hammer up, already halfway through a story about the seating at the wedding. He has told it before. He will tell it again. He thinks that is what neighbors are for.',
      'He thinks this morning is shared. If you both take it, you will be done by Sunday night. If you do not, he will still be out here when the frogs start, explaining the unfairness of a post to the post.',
      'Behind you, the mud bath is warm. It has never asked for help with anything.',
    ]
  }
  return [
    'Second spring. The rain took the same three rails it always takes. Donkey is early. He has brought two nails he saved from last year, and he is proud of them in a way you refuse to examine.',
    'He saved you the side with the shade. He tells you this. He tells you a few other things that do not concern nails.',
  ]
}

function resolve(state, scene, choice) {
  const kind = scene.kind

  if (kind === 'arrive') {
    state.phase = 'ending'
    state.ending = 'forgiven'
    return pack(state, {
      kind,
      paragraphs: [
        'He comes out mid-sentence, as if winter had only been a pause for breath. You do not mention the note. He does not mention the quest. The boards go in clean, and you are both a little careful with each other, and then he stops being careful and talks for the rest of the morning.',
        'You are home by Sunday. There is no score on the door. There is a fence.',
      ],
      payoff: 'Both of you, and early. The weekend was short.',
      beat: 'repair-both',
      result: 'both',
      ending: 'forgiven',
      continueLabel: 'Sunday',
    })
  }

  if (kind === 'quest' && choice === 'quest') {
    state.phase = 'arrive'
    state.spring += 1
    return pack(state, {
      kind,
      paragraphs: [
        'You leave while he is still arranging his face. The quest is mud of a different kind. You are gone a week.',
        'You come home to a mended line and a note in his letters: DID YOUR SIDE. DON’T BE WEIRD ABOUT IT. Underneath, a waffle, drawn from memory, with legs.',
        'He does not present a bill. One missed spring, after a row of springs you were actually there, did not look like a betrayal. It looked like a week.',
      ],
      payoff: 'You were gone. He did the rails, and he did not write them down as a debt.',
      beat: 'depart',
      result: 'miss',
      ending: null,
      continueLabel: 'The spring after',
    })
  }

  if (kind === 'quest' && choice === 'work') {
    state.phase = 'ending'
    state.ending = 'steady'
    return pack(state, {
      kind,
      paragraphs: [
        'You pull the quest off the nail and weigh it down with a rock. Later, maybe. He sees you coming and launches a story that will last exactly as long as the nails do.',
        'You finish on Sunday. Nothing is on fire. He does not say this is how it should be. He does not have to.',
      ],
      payoff: 'Both of you stayed with it. The quest can wait. The fence did not.',
      beat: 'repair-both',
      result: 'both',
      ending: 'steady',
      continueLabel: 'Sunday',
    })
  }

  if (kind === 'quest' && choice === 'slack') {
    state.phase = 'payback'
    state.history.push({ you: 'slack', donkey: 'work' })
    return pack(state, {
      kind,
      paragraphs: [
        'You are home. The quest can wait, and so, you decide, can the rails. He watches the door for a while. Then the hammer starts, and it is the old hammer, the three-day one.',
        'He finishes. There is no note. There is no drawing. The chimney was lit the whole time, so there is no story you can tell in which you were somewhere else.',
      ],
      payoff: 'He worked alone. You were home. He noticed both.',
      beat: 'him-works',
      result: 'him',
      ending: null,
      continueLabel: 'Next spring',
    })
  }

  if (kind === 'payback' && choice === 'work') {
    state.phase = 'ending'
    state.ending = 'bitter'
    return pack(state, {
      kind,
      paragraphs: [
        'You reset the rails by yourself. They hold. The cypress is empty this time. His door does not open to see the line stand, and the standing, without him, feels thinner than it should.',
      ],
      payoff: 'You worked alone. The fence is up. The yard is not fooled.',
      beat: 'repair-alone',
      result: 'you',
      ending: 'bitter',
      continueLabel: 'Morning',
    })
  }

  if (kind === 'payback' && choice === 'slack') {
    state.scorchLevel = 2
    state.phase = 'ending'
    state.ending = 'collapse'
    return pack(state, {
      kind,
      paragraphs: [
        'You leave the rails down. He is out, being out. By the end of the week the center of the fence has given up, and the dragon comes through because a gap is an invitation if you are large and fond of warmth.',
        'The shallows steam. What is left of the onion patch smells like a burnt spoon.',
      ],
      payoff: 'Neither of you worked. The fence is down, and she has been in the swamp.',
      beat: 'neglect',
      result: 'neither',
      ending: 'collapse',
      continueLabel: 'Morning',
    })
  }

  if (kind === 'abandoned' && choice === 'work') {
    state.phase = 'ending'
    state.ending = 'lonely'
    return pack(state, {
      kind,
      paragraphs: [
        'You rebuild it alone. It takes the week. The patches show, and the scar in the shallows shows, and when you are done there is nobody to tell that it went slower.',
      ],
      payoff: 'You worked alone. The fence is up. Nobody came to see it.',
      beat: 'repair-alone',
      result: 'you',
      ending: 'lonely',
      continueLabel: 'Morning',
    })
  }

  if (kind === 'abandoned' && choice === 'slack') {
    state.scorchLevel = 2
    state.phase = 'ending'
    state.ending = 'collapse'
    return pack(state, {
      kind,
      paragraphs: [
        'You let it lie. The gap widens on its own, the way a grudge does if you feed it rain. She comes through again, less careful this time. The black stripe reaches the step.',
      ],
      payoff: 'Neither of you worked. There is no fence to speak of.',
      beat: 'neglect',
      result: 'neither',
      ending: 'collapse',
      continueLabel: 'Morning',
    })
  }

  // Ordinary dilemma: work or slack, Donkey's intention already fixed.
  const donkeyPlan = scene.donkeyMove
  let you = choice === 'work' ? 'work' : 'slack'
  let donkey = donkeyPlan
  let result

  if (kind === 'waffles' && you === 'slack') {
    donkey = 'slack'
    result = 'neither'
    state.refusedPeace = true
    state.scorchLevel = 2
  } else if (you === 'work' && donkey === 'work') {
    result = 'both'
  } else if (you === 'work') {
    result = 'you'
  } else if (donkey === 'work') {
    result = 'him'
  } else {
    result = 'neither'
    state.scorchLevel = 2
  }

  state.history.push({ you, donkey })

  if ((kind === 'waffles' || kind === 'waffles-easy') && you === 'work') {
    state.reconciled = true
    state.phase = 'quest'
    if (state.scorchLevel > 1) state.scorchLevel = 1
    const apology = kind === 'waffles'
    return pack(state, {
      kind,
      paragraphs: apology
        ? [
            'You eat the burnt one so he does not have to have a feeling about it. Then you take the hammer. He talks the entire weekend, without brakes, about nothing that matters, which is how you can tell he is relieved.',
            'The job takes the weekend and no more. When the last rail seats, you say it into the boards, not to him: it went faster. He hears you. He tries to be normal about this. The attempt is loud.',
          ]
        : [
            'You eat. You work. He talks. Sunday arrives on time. The fence is a fence. You will deny, later, that any of this was pleasant, and he will not believe you, correctly.',
          ],
      payoff: 'Both of you worked. One muddy weekend, and the fence is up.',
      beat: 'repair-both',
      result: 'both',
      ending: null,
      continueLabel: 'The springs after',
    })
  }

  if (kind === 'waffles' && you === 'slack') {
    state.spring += 1
    state.phase = 'spring'
    return pack(state, {
      kind,
      paragraphs: [
        'You shut the door. The latch is a small sound and a large one. He stays on the step until the waffles cool and the sentence he brought has nowhere to sit. Then his footsteps go back across the gap.',
        'You do not fix the rails. Neither does he. In the dark she comes through, careful with her wings and not careful with the heat. The onion patch goes black. In the morning the plate is still on the step, full of rain.',
      ],
      payoff: 'Neither of you worked. The fence is down, and the swamp is scorched.',
      beat: 'slam',
      result: 'neither',
      ending: null,
      continueLabel: 'Next spring',
    })
  }

  if (result === 'neither' && state.spring >= 3) {
    state.phase = 'ending'
    state.ending = 'collapse'
    return pack(state, {
      kind,
      paragraphs: [
        'You leave it. So does he. By the end of the week she has stepped through, drawn by the gap and the cool mud, and the shallows steam until the lilies give up.',
        'The onions are gone. What is left of the fence is a line you can trip on. His door stays shut. You know why. He knows you know.',
      ],
      payoff: 'Neither of you worked. The fence is down, and she has been in the swamp.',
      beat: 'neglect',
      result: 'neither',
      ending: 'collapse',
      continueLabel: 'Morning',
    })
  }

  state.spring += 1
  state.phase = 'spring'

  return pack(state, {
    kind,
    paragraphs: continuedCopy(kind, result, state),
    payoff: payoffLine(result),
    beat: beatFor(result, kind),
    result,
    ending: null,
    continueLabel: 'Next spring',
  })
}

function continuedCopy(kind, result, state) {
  if (kind === 'ordinary' && result === 'both' && state.spring === 2) {
    return [
      'You set the west rails. He sets the east, and describes your work to you while you are doing it. By Sunday the line is straight enough. Your back is bad in an ordinary way.',
      'He is still talking when you go in. The boards hold, which is all a fence is for.',
    ]
  }
  if (kind === 'ordinary' && result === 'him' && state.spring === 2) {
    return [
      'You sink until the mud covers your ears and you say it over the steam: ogres don’t do fences. He laughs, the way a person laughs at a joke they want to be real. Then he doesn’t.',
      'He is out there three days. You hear all of it from the bath. The unfairness, the wedding, the way a rail is supposed to sit. He is talking to nobody the entire time. On the third evening the fence is up. It looks like one person’s grudge. He does not knock.',
    ]
  }
  if (kind === 'ordinary' && result === 'both') {
    return [
      'You are finished before the Sunday stew. He calls it a tradition. You call it not falling over. The fence looks almost willing, which you do not say out loud in case it hears you.',
    ]
  }
  if (kind === 'ordinary' && result === 'him') {
    return [
      'From the bath you hear his hammer find a rhythm, lose it, and pick it up meaner. He does your half too. At dusk your hammer is on the post, handle out. Placed. Not thrown.',
      'A free weekend, itemized. The fence is up. The pride on the nails has gone somewhere else.',
    ]
  }
  if (kind === 'grudge' && result === 'you' && state.spring === 3 && state.scorchLevel < 2) {
    return [
      'You haul the logs yourself. It takes until Monday, and the patches show. Puss watches a beetle for a while, which is the only mercy on offer. He does not share the beetle or the work.',
      'When you finish, the fence stands lower than it did. You are keeping score. The empty yard is keeping it too.',
    ]
  }
  if (kind === 'grudge' && result === 'you') {
    return [
      'Four days, alone, in a yard that still smells faintly of heat. The line barely deserves the name. Puss offers one solemn nod, which is worse than silence.',
      'Still the worst of the gap is closed. Your resentment fits in the wheelbarrow with the spare nails.',
    ]
  }
  if (kind === 'grudge' && result === 'neither') {
    return [
      'You look at the logs. The logs do not look back. You go inside. By midweek the center of the fence has given up, and something large steps over the line in the night, polite and enormous, and lies down in the shallows because the shallows are cool.',
      'In the morning the onion patch is cooked. The mud has a black fan in it, dry at the edges. She is back on his roof by the time you look. Nobody is happy. The fence is a rumor. The score, if you are the sort of person who needs one, is even.',
    ]
  }
  if (kind === 'waffles-easy' && result === 'him') {
    return [
      'You leave the plate and the morning outside. He waits longer than pride would recommend. Then he does his half and stops dead at the property line, as if the line had finally become real to him.',
      'Your rails stay down until he finishes them anyway, angry and careful, because a dragon does not respect a philosophical half-fence. He takes the plate home. The hammer he leaves on your post again. He is building a file.',
    ]
  }
  return [
    'The weekend ends the way these weekends end when only one person believes in them. The fence is different than it was on Thursday. So are you. So is he.',
  ]
}

function payoffLine(result) {
  if (result === 'both') return 'Both of you worked. One muddy weekend, and the fence is up.'
  if (result === 'you') return 'You worked alone. It took longer, and you felt every extra hour.'
  if (result === 'him') return 'He worked alone. The fence is up, and so is the memory.'
  if (result === 'neither') return 'Neither of you worked. The fence is down.'
  return ''
}

function beatFor(result, kind) {
  if (kind === 'waffles' && result === 'neither') return 'slam'
  if (result === 'both') return 'repair-both'
  if (result === 'you') return 'repair-alone'
  if (result === 'him') return 'him-works'
  return 'neglect'
}

function pack(state, spec) {
  return {
    kind: spec.kind,
    paragraphs: spec.paragraphs,
    payoff: spec.payoff,
    beat: spec.beat,
    result: spec.result,
    ending: spec.ending,
    continueLabel: spec.continueLabel,
    visual: visualFor(state, spec.kind, 'after', spec),
  }
}

function visualFor(state, kind, when, spec) {
  const scar = state.scorchLevel
  const base = {
    scorch: scar >= 2 ? 2 : scar === 1 ? 1 : 0,
    dragon: scar >= 2 ? 1.5 : kind === 'grudge' ? 0.85 : 0.35,
    steam: kind === 'ordinary' && state.spring === 1 ? 0.8 : 0.35,
    quest: false,
    plate: false,
    puss: false,
    patchy: false,
    note: null,
    donkey: 'none',
    damage: 2,
    mood: scar >= 2 && !state.reconciled ? 'ash' : 'gold',
    meet: meetFor(kind),
    start: startFor(kind),
  }

  if (when === 'open') {
    if (kind === 'quest') {
      return {
        ...base,
        damage: 1,
        donkey: 'fence',
        quest: true,
        mood: 'gold',
        dragon: 0.4,
        note: null,
      }
    }
    if (kind === 'arrive') {
      return {
        ...base,
        damage: 1,
        donkey: 'none',
        mood: 'gold',
        note: { where: 'shrek', text: 'DID YOUR SIDE.\nDON’T BE WEIRD\nABOUT IT.' },
      }
    }
    if (kind === 'payback') {
      return {
        ...base,
        damage: 2,
        donkey: 'none',
        mood: 'gray',
        note: { where: 'donkey', text: 'OUT.' },
      }
    }
    if (kind === 'abandoned') {
      return {
        ...base,
        damage: 3,
        donkey: 'none',
        mood: 'ash',
        scorch: 2,
        dragon: 1.4,
      }
    }
    if (kind === 'waffles' || kind === 'waffles-easy') {
      return {
        ...base,
        damage: scar >= 2 ? 2 : state.history.length ? 1 : 2,
        donkey: 'door',
        plate: true,
        mood: 'gold',
        puss: false,
      }
    }
    if (kind === 'grudge') {
      const scorched = scar >= 2
      return {
        ...base,
        damage: scorched ? 3 : 2,
        donkey: 'none',
        puss: true,
        mood: scorched ? 'ash' : 'gray',
        note: {
          where: 'donkey',
          text: state.spring <= 2 ? 'OUT WITH DRAGON.\nVERY IMPORTANT.\nBACK UNKNOWN.' : 'PLANS.',
        },
      }
    }
    // ordinary
    const first = state.spring === 1
    return {
      ...base,
      damage: first ? 2 : 1,
      donkey: 'fence',
      mood: 'gold',
    }
  }

  // Outcome look.
  const result = spec?.result
  const mended = result === 'both' || result === 'you' || result === 'him' || result === 'miss'
  return {
    ...base,
    damage: mended ? 0 : 3,
    patchy: result === 'you' || result === 'him' || result === 'miss',
    donkey:
      result === 'both' || result === 'miss' || result === 'him'
        ? 'fence'
        : 'none',
    plate: false,
    puss: false,
    quest: false,
    scorch: result === 'neither' ? 2 : base.scorch,
    dragon: result === 'neither' ? 1.7 : 0.4,
    mood: result === 'neither' ? 'ash' : result === 'both' || result === 'miss' ? 'gold' : 'gray',
    note:
      result === 'miss'
        ? { where: 'shrek', text: 'DID YOUR SIDE.\nDON’T BE WEIRD\nABOUT IT.' }
        : null,
    meet: base.meet,
    start: base.start,
  }
}
