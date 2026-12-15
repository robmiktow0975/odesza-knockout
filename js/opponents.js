// The Neon Circuit: five original opponents, easiest to hardest.
// {name} is replaced with the player's name and {coach} with the coach's name.

export const OPPONENTS = [
  {
    id: 'dale',
    name: 'DIZZY DALE',
    nick: 'THE SLEEPWALKER',
    from: 'SNOOZEVILLE',
    record: '1-22',
    quote: "Huh? Oh, the fight! Yeah... I'm totally awake.",
    look: {
      skin: '#f2c49b', hair: '#f07a1a', hairStyle: 'mop', headband: '#3fbf5a', freckles: true, bigNose: true,
      top: 'tank', topColor: '#3fbf5a', topColor2: '#e9f7ea', trunks: '#2f9e4a', trunks2: '#e9f7ea', gloves: '#ff8a2a', headRy: 17,
    },
    arena: { id: 'gym', wall: ['#2b2140', '#3a2c55', '#4a386a', '#5a4680'], crowd: ['#7a6aa0', '#5a8a6a', '#a07050', '#506090'], ropes: ['#e23b3b', '#f0f0f0', '#3b6ee2'], floor: '#cfd8e6', apron: '#2a3256', banner: 'COMMUNITY GYM', lights: '#fff6c0', seed: 11 },
    hp: 70, power: 0.7, block: 0.4, idle: [1500, 2700], open: 1900, kdToKO: 2, getUp: [4, 7], getUpHp: [0.6, 0.4],
    defaultEyes: 'half',
    moves: [
      { type: 'jab', w: 3, tell: 1150, fx: 'zzz' },
      { type: 'hook', w: 2, tell: 1350, fx: 'zzz' },
      { name: 'BIG YAWN', w: 1, minRound: 2, cooldown: 14000, seq: [{ type: 'hook', tell: 1800, fx: 'yawn', say: '*YAAAWN*' }] },
      { name: 'SLEEPWALK', w: 1, minRound: 2, cooldown: 12000, seq: [{ type: 'jab', tell: 950, fx: 'zzz' }, { type: 'jab', tell: 800, fx: 'zzz' }] },
    ],
    taunts: ['Is it nap time yet?', 'Five more minutes...', 'I had a dream about this fight. I won!', 'Zzz... huh? I\'m up!'],
    hurt: ["Ow! I'm awake! I'm awake!", 'Okay, THAT woke me up.'],
    winLine: 'Wait... did I win? Mom! I won!',
    loseLine: 'Time for a nap...',
    tips: [
      'Dale closes his eyes before he swings. When the Z\'s float up, get ready to dodge!',
      'Dodge his punch, then hit him while he\'s wide open. Quick hands, {name}!',
      'Hooks swing wide. DUCK under those!',
    ],
    intro: 'From Snoozeville, with a record of one win and twenty-two losses... Dizzy Dale!',
  },
  {
    id: 'bree',
    name: 'BREE STERLING',
    nick: 'SELFIE QUEEN',
    from: 'FOLLOWERTON',
    record: '8-4',
    quote: 'Like and subscribe... to LOSING!',
    look: {
      skin: '#e8b48c', hair: '#ff4fa3', hairStyle: 'ponytailHigh', bow: '#ffe14d', sunglasses: '#7a2bd9', lashes: true, lips: '#d0306a', blush: '#f08aa0',
      top: 'tank', slim: true, topColor: '#9b4dff', topColor2: '#ffe14d', trunks: '#d62e8a', trunks2: '#ffe14d', gloves: '#ff7ac0', gloveMark: 'heart', browColor: '#a0206a',
    },
    arena: { id: 'studio', wall: ['#2a0f3a', '#45145a', '#61207a', '#7e2c94'], crowd: ['#ff6fb5', '#b77dff', '#ffe14d', '#5ef0ff', '#ffffff'], ropes: ['#ff4fa3', '#ffffff', '#b77dff'], floor: '#f3d6ea', apron: '#3d1252', banner: 'LIVE STREAM ARENA', lights: '#ffd0f0', seed: 23 },
    hp: 90, power: 0.85, block: 0.5, idle: [1300, 2300], open: 1600, kdToKO: 3, getUp: [4, 7], getUpHp: [0.65, 0.45],
    moves: [
      { type: 'jab', w: 3, tell: 950, fx: 'kiss' },
      { type: 'hook', w: 2, tell: 1050, fx: 'flip' },
      { type: 'upper', w: 2, tell: 1150, fx: 'pose' },
      { name: 'SELFIE FLASH', w: 2, minRound: 1, minTime: 15000, cooldown: 15000, seq: [{ type: 'jab', tell: 1500, fx: 'selfie', say: 'SAY CHEESE!', flash: true, travel: 150 }] },
      { name: 'HAIR FLIP COMBO', w: 1, minRound: 2, cooldown: 14000, seq: [{ type: 'hook', side: 'R', tell: 900, fx: 'flip' }, { type: 'hook', side: 'L', tell: 700, fx: 'flip' }] },
    ],
    taunts: ['Like and subscribe... to LOSING!', "Ugh, you're totally in my shot.", 'My followers are watching!', 'Hashtag... KNOCKOUT!'],
    hurt: ['My HAIR!', "Not the face! I'm LIVE!", 'Ugh, that is SO not cute.'],
    winLine: "And that's a wrap, besties!",
    loseLine: 'Ugh. Deleting this video.',
    tips: [
      'When Bree pulls out her phone, a punch comes right after the FLASH. Dodge as soon as you see it!',
      'Her uppercut has to be dodged to the side. Ducking won\'t save you, {name}.',
      'Watch her ponytail. A hair flip means a hook is coming. DUCK!',
    ],
    intro: 'From Followerton, with eight wins and four losses... the Selfie Queen... Bree Sterling!',
  },
  {
    id: 'rusty',
    name: 'RUSTY BOLTS',
    nick: 'THE RATTLER',
    from: 'SECTOR 7',
    record: '15-3',
    quote: 'CALCULATING... YOUR CHANCE OF VICTORY: 0.0001%',
    look: {
      skin: '#9aa7b0', metal: '#9aa7b0', hair: '#000000', hairStyle: 'robot', top: 'none',
      trunks: '#c0602a', trunks2: '#f0c040', gloves: '#e23b3b',
    },
    arena: { id: 'factory', wall: ['#101a1a', '#16282a', '#1d383a', '#25484a'], crowd: ['#5a7a7a', '#8aa0a0', '#4a6a8a', '#a0805a', '#70d0c0'], ropes: ['#f0c040', '#303030', '#f0c040'], floor: '#b7c2c2', apron: '#1c2a2c', banner: 'ROBO-BRAWL ARENA', lights: '#c0fff0', seed: 37 },
    hp: 110, power: 1.0, block: 0.6, idle: [1100, 2000], open: 1400, kdToKO: 3, getUp: [5, 7], getUpHp: [0.65, 0.45],
    glitch: true,
    moves: [
      { type: 'jab', w: 3, tell: 880, fx: 'beep' },
      { type: 'hook', w: 2, tell: 960, fx: 'antenna' },
      { type: 'upper', w: 2, tell: 1020, fx: 'steam' },
      { name: 'ROCKET UPPERCUT', w: 2, minRound: 1, minTime: 12000, cooldown: 14000, seq: [{ type: 'upper', tell: 1700, fx: 'countdown', dmg: 22, say: 'ROCKET... ARMED.' }] },
      { name: 'DOUBLE TAP', w: 2, minRound: 2, cooldown: 9000, seq: [{ type: 'jab', side: 'L', tell: 700, fx: 'beep' }, { type: 'jab', side: 'R', tell: 520, fx: 'beep' }] },
    ],
    taunts: ['CALCULATING... YOUR DEFEAT.', "BEEP BOOP. THAT IS ROBOT FOR 'GIVE UP'.", 'ERROR 404: YOUR SKILLS NOT FOUND.', 'I WAS BUILT FOR THIS.'],
    hurt: ['DOES NOT COMPUTE!', 'WARNING: DENT DETECTED.'],
    winLine: 'VICTORY.EXE COMPLETE.',
    loseLine: 'SHUTTING... DOWN... *BZZT*',
    tips: [
      "Watch Rusty's eyes. When they turn RED, a jab is coming!",
      'Antenna spinning means a hook. Steam means an uppercut. Hooks: duck. Uppercuts: dodge sideways.',
      'Sometimes Rusty glitches out. When you see ERROR, punch as fast as you can, {name}!',
    ],
    intro: 'From Sector Seven, with fifteen wins and three losses... the Rattler... Rusty Bolts!',
  },
  {
    id: 'captain',
    name: 'CAPTAIN CALAMARI',
    nick: 'TERROR OF THE TIDES',
    from: 'THE SEVEN SEAS',
    record: '22-5',
    quote: "Yarr! Ye'll be walkin' the plank, little guppy!",
    look: {
      skin: '#d9a277', pecs: true, hair: '#2a1a12', hairStyle: 'none', beard: '#3a2418', eyepatch: true, hat: true, bigNose: true,
      top: 'coat', topColor: '#b52a2a', trunks: '#1f2a5a', trunks2: '#e8c040', gloves: '#e8c040', headRx: 15,
    },
    arena: { id: 'docks', wall: ['#0c1a33', '#10264a', '#163563', '#1e467e'], crowd: ['#3a6a9a', '#e0e0e0', '#b52a2a', '#7a5a3a', '#2a4a6a'], ropes: ['#c8a060', '#c8a060', '#c8a060'], floor: '#d8c8a0', apron: '#4a3020', banner: 'THE SALTY DOCKS', lights: '#ffe8a0', post: '#7a5a3a', pad: '#1f2a5a', seed: 51 },
    hp: 130, power: 1.1, block: 0.62, idle: [1000, 1900], open: 1250, kdToKO: 3, getUp: [5, 8], getUpHp: [0.7, 0.5],
    moves: [
      { type: 'jab', w: 3, tell: 820, fx: 'arr', say: 'ARR!' },
      { type: 'hook', w: 2, tell: 900, fx: 'hat' },
      { type: 'upper', w: 2, tell: 980, fx: 'none' },
      { name: 'BROADSIDE', w: 2, minRound: 1, minTime: 10000, cooldown: 14000, seq: [{ type: 'hook', side: 'R', tell: 1100, fx: 'arr', say: 'BROADSIDE!' }, { type: 'hook', side: 'L', tell: 600, fx: 'none' }, { type: 'hook', side: 'R', tell: 600, fx: 'none' }] },
      { name: 'ANCHOR DROP', w: 2, minRound: 2, cooldown: 13000, seq: [{ type: 'overhead', tell: 1400, fx: 'anchor', dmg: 24, say: 'ANCHOR\'S AWEIGH!' }] },
    ],
    taunts: ['Ye fight like a seasick sardine!', 'Me parrot hits harder than ye!', 'Yo ho ho!', "I've wrestled krakens tougher than ye!"],
    hurt: ['Shiver me timbers!', 'Blimey!'],
    winLine: 'The sea be mine! Yarr har har!',
    loseLine: 'Abandon ship!',
    tips: [
      'When the Captain yells BROADSIDE he throws THREE hooks. Duck, duck, duck!',
      'The Anchor Drop comes down from way up high. Dodge it sideways!',
      'Every time you dodge, he\'s wide open. Make him pay, {name}!',
    ],
    intro: 'From the Seven Seas, with twenty-two wins and five losses... the Terror of the Tides... Captain Calamari!',
  },
  {
    id: 'lyra',
    name: 'LYRA VOLTZ',
    nick: 'LIGHTNING',
    from: 'STORM CITY',
    record: '50-0',
    quote: "Fifty fights. Zero losses. Let's make it interesting.",
    look: {
      skin: '#8d5a3b', hair: '#2f7bff', hairStyle: 'buns', streak: '#ffffff', earrings: '#ffe34a', lashes: true, lips: '#5a2a3a',
      top: 'tank', slim: true, topColor: '#14141e', topColor2: '#ffe34a', trunks: '#14141e', trunks2: '#ffe34a', gloves: '#2f7bff', gloveMark: 'bolt', belt: '#e8c040', browColor: '#1a1a3a',
    },
    arena: { id: 'stadium', wall: ['#05050f', '#0b0b22', '#121238', '#1a1a50'], crowd: ['#2f7bff', '#ffe34a', '#ffffff', '#ff4f9a', '#8dff6a', '#b77dff'], ropes: ['#ffe34a', '#2f7bff', '#ffe34a'], floor: '#e7ecff', apron: '#0d0d2a', banner: 'NEON CIRCUIT TITLE FIGHT', lights: '#ffffff', post: '#ffe34a', pad: '#2f7bff', seed: 77 },
    hp: 150, power: 1.2, block: 0.68, idle: [900, 1700], open: 1080, kdToKO: 3, getUp: [6, 8], getUpHp: [0.75, 0.55],
    feint: 0.2,
    moves: [
      { type: 'jab', w: 3, tell: 720, fx: 'spark' },
      { type: 'hook', w: 2, tell: 800, fx: 'spark' },
      { type: 'upper', w: 2, tell: 860, fx: 'spark' },
      { name: 'CHAIN LIGHTNING', w: 2, minRound: 1, minTime: 12000, cooldown: 12000, seq: [{ type: 'jab', side: 'L', tell: 750, fx: 'spark' }, { type: 'jab', side: 'R', tell: 520, fx: 'spark' }, { type: 'hook', side: 'L', tell: 560, fx: 'spark' }] },
      { name: 'THUNDERSTORM', w: 2, minRound: 2, cooldown: 16000, seq: [{ type: 'jab', tell: 900, fx: 'storm', say: 'THUNDERSTORM!' }, { type: 'hook', tell: 520, fx: 'spark' }, { type: 'upper', tell: 560, fx: 'spark' }, { type: 'jab', tell: 480, fx: 'spark' }, { type: 'upper', tell: 560, fx: 'spark' }] },
    ],
    taunts: ["You've got spark, kid. I've got LIGHTNING.", "Don't blink.", 'Is that all you got?', 'Nobody lasts three rounds with me.'],
    hurt: ['Okay... you\'re actually good.', 'Hmph. Lucky shot.'],
    winLine: 'Still champ. Come back stronger, kid.',
    loseLine: 'The belt is yours, {name}. You earned it.',
    tips: [
      "Lyra FAKES you out. Don't punch until she actually swings!",
      'Thunderstorm is five punches in a row. Stay calm and read every one.',
      'This is it, {name}. Everything we trained for. Go get that belt!',
    ],
    intro: 'And now... the undefeated champion of the Neon Circuit... from Storm City... fifty wins, zero losses... Lyra... LIGHTNING... VOLTZ!',
  },
];

export const ATTACK_INFO = {
  jab: { evade: ['dodgeL', 'dodgeR', 'duck'], blockMult: 0, dmg: 9, travel: 170, hint: '[ DODGE OR DUCK ]', sfx: 'tell1' },
  hook: { evade: ['duck'], blockMult: 0.5, dmg: 13, travel: 200, hint: 'DUCK!', sfx: 'tell2' },
  upper: { evade: ['dodgeL', 'dodgeR'], blockMult: 0.5, dmg: 16, travel: 190, hint: '[ DODGE ]', sfx: 'tell3' },
  overhead: { evade: ['dodgeL', 'dodgeR'], blockMult: 0.6, dmg: 20, travel: 220, hint: '[ DODGE ]', sfx: 'tell3' },
};

export const DIFFICULTY = {
  EASY: { tell: 1.35, open: 1.3, dmg: 0.6, block: -0.15, idle: 1.2, label: 'EASY' },
  NORMAL: { tell: 1.0, open: 1.0, dmg: 1.0, block: 0, idle: 1.0, label: 'NORMAL' },
  HARD: { tell: 0.85, open: 0.85, dmg: 1.25, block: 0.1, idle: 0.85, label: 'HARD' },
};

export function fill(text, ctx) {
  return String(text).replace(/\{name\}/g, ctx.name).replace(/\{coach\}/g, ctx.coach);
}
