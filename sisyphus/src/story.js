export const BOARDS = [
  {
    art: "king",
    text: "Sisyphus was king of Corinth, and a cunning one. The harbor filled, the markets fattened, and the city grew rich on deals he saw before anyone else.",
  },
  {
    art: "tyrant",
    text: "He was a tyrant as well as a king. He killed travelers who had eaten at his table, breaking the old duty owed to a guest, and he seduced his own niece so the city would know which rules he kept.",
  },
  {
    art: "spring",
    text: "When Zeus carried off the nymph Aegina, Sisyphus told her father where she had gone. His price was a spring of fresh water for Corinth.",
  },
  {
    art: "chains",
    text: "Zeus sent Death to fetch the king in chains. Sisyphus asked to see how the shackles closed, then shut them on Death instead.",
  },
  {
    art: "war",
    text: "While Death was locked away, no mortal could die. Ares, who needs a battle to finish, broke the lock and hauled the king below.",
  },
  {
    art: "return",
    text: "Sisyphus had told his wife to give him no funeral. In the dark he complained of this insult, and Persephone let him climb back to the light to set it right.",
  },
  {
    art: "stay",
    text: "He did not set it right. He stayed among the living until he was old, and only then was death allowed to finish its work.",
  },
  {
    art: "sentence",
    text: "This time Zeus sent no messenger. The sentence was a hill, a boulder, and a top that would never keep either of them.",
  },
];

export const CLIMBS = {
  first: { speed: 1, creep: 0.85, tremble: 1.15 },
  rage: { speed: 1.3, creep: 1.45, tremble: 0.42 },
  numb: { speed: 0.86, creep: 0.2, tremble: 1.5 },
  own: { speed: 1, creep: 0.7, tremble: 1.35 },
};

export const WHISPERS = {
  first: [
    { at: 0.07, text: "The first push is the loud one. After this, it is mostly breath." },
    { at: 0.24, text: "A king gets a blister just the same. It was included in the sentence." },
    { at: 0.46, text: "You learn where your hands belong. This is not friendship. It is practice." },
    { at: 0.64, text: "Halfway is not a place. It is a rumor the hill tells, to keep you moving." },
    { at: 0.8, text: "The light up here is good. You allow yourself one foolish, shining hope." },
  ],
  rage: [
    { at: 0.1, text: "You curse them. The hill has heard worse, from stronger voices." },
    { at: 0.36, text: "Anger is bright, and expensive. You spend it on the steep part." },
    { at: 0.58, text: "You are faster. The stone is not more convinced. It is only moving." },
    { at: 0.78, text: "Near the top the shout thins. The sky was never a listener." },
  ],
  numb: [
    { at: 0.1, text: "Foot. Grade. Hand. Foot. You put the names away." },
    { at: 0.38, text: "It is easier when you are not entirely here. It is also less like a day." },
    { at: 0.6, text: "The light changes. You notice, dimly, that you did not look up." },
    { at: 0.8, text: "There is a view at the top. You let it go past, unopened." },
  ],
  own: [
    { at: 0.1, text: "You do not hurry. Hurry never made the stone lighter." },
    { at: 0.34, text: "One side of the rock is warm. Your breath is loud. The sky has no writing on it." },
    { at: 0.56, text: "This is not a victory. It is a path, and you are the one on it." },
    { at: 0.78, text: "You let yourself look. The top is only a view. Still: a view." },
  ],
};

export const SLIP = {
  first: "The hill takes it back without raising its voice.",
  rage: "Down it goes, innocent as weather.",
  numb: "You step aside. The stone goes by without ceremony.",
  own: "You let it go. You already knew this part.",
};

export const RETURN = [
  {
    shot: "descent",
    text: "It goes down faster than it came up. Gravity has always been the more honest god.",
  },
  {
    shot: "side",
    text: "Sisyphus walks after it. He does not run. Running would suggest he was surprised.",
  },
];

export const CHOICE_PROMPT =
  "The stone is at your feet again. The hill has not moved. How do you meet it?";

export const CHOICES = [
  {
    id: "rage",
    name: "Rage",
    text: "Curse the gods, and drive the stone like an enemy.",
  },
  {
    id: "numb",
    name: "Numbness",
    text: "Go quiet. Let the body work, and let the mind step outside.",
  },
  {
    id: "own",
    name: "On purpose",
    text: "See the hill clearly, and walk it as your own.",
  },
];

export const BRIDGE = {
  rage: "You take the stone as if it had insulted you.",
  numb: "You take the stone. You do not take the view.",
  own: "You take the stone, and you take the hill with it. On purpose.",
};

export const CHAPTER = {
  climb: "I  ·  The climb",
  return: "II  ·  The return",
  choice: "III  ·  A question",
  rage: "IV  ·  The heat",
  numb: "IV  ·  The quiet",
  own: "IV  ·  The hour",
  end: "V  ·  What remains",
};

export const CODA = {
  rage: [
    {
      shot: "descent",
      text: "You come down hot. The hill is unbothered, which is its whole character.",
    },
    {
      shot: "shoulder",
      text: "Fury will move a stone. It has never reached the gods. They were not holding it.",
    },
  ],
  numb: [
    {
      shot: "descent",
      text: "You come down unhurt, and a little elsewhere, as if the walk had happened near you.",
    },
    {
      shot: "shoulder",
      text: "You can live a long time at this distance. The hill will not complain. It also will not tell you what color the evening was.",
    },
  ],
  own: [
    {
      shot: "descent",
      text: "The way down is not part of the sentence. Your hands are free, and the hill is still there, and for a moment both things are true.",
    },
    {
      shot: "wide",
      text: "Camus wrote that one must imagine Sisyphus happy. The stone still rolls. The happiness is a man who knows that, and takes the walk anyway.",
    },
  ],
};

export const LESSON =
  "The work will be at your feet again. That much is settled. The hour you spend on it is still yours to inhabit.";
