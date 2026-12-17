// The Family Circuit: the whole family as opponents (easiest to hardest),
// and as boxers anyone can pick in MY BOXER and the 2-player modes.
// {name} is replaced with the player's name and {coach} with the coach's name.
//
// Each member has:
//   look   - how they're drawn (front view; the back view uses the same look)
//   short  - the name printed on the back of their top (9 letters max)
//   spoken - how the announcer says their name
//   everything else is the same as a Neon Circuit opponent (see opponents.js)

const CAMO = { pants: '#5b6b3a', camo: ['#3e4a26', '#8a7a52', '#2a2a1e'] };

export const FAMILY = [
  {
    id: 'maddie', name: 'MADDIE', short: 'MADDIE', spoken: 'Maddie',
    nick: 'LITTLE LADYBUG', from: 'THE PUMPKIN PATCH', record: '0-0 (FIRST FIGHT!)',
    quote: "I'm a ladybug! Ladybugs are STRONG!",
    look: {
      skin: '#f1cfb4', hair: '#9a6a3e', hairStyle: 'bun', blush: '#f2949a', lashes: true, lips: '#c0505a', browColor: '#6a4426',
      top: 'raincoat', topColor: '#e23a3a', dots: '#1a1a1a', sleeves: '#e23a3a', slim: true, headRx: 16, headRy: 17,
      pants: '#ece6dc', shoes: '#ff9ac0', trunks: '#ece6dc', gloves: '#ff8ac0', outfit: '#e23a3a', tie: '#ff9ac0',
    },
    arena: { id: 'pumpkin', wall: ['#2a1608', '#3a2010', '#4a2c16', '#5c3a1e'], crowd: ['#ff8a1a', '#ffb040', '#e8603a', '#7a5a3a', '#5a8a3a'], ropes: ['#ff8a1a', '#5a8a3a', '#ff8a1a'], floor: '#e8d6b0', apron: '#3a2412', banner: 'PUMPKIN PATCH', lights: '#ffe0a0', post: '#8a6a3a', pad: '#ff8a1a', seed: 13 },
    hp: 60, power: 0.6, block: 0.3, idle: [1600, 2800], open: 2000, kdToKO: 2, getUp: [3, 6], getUpHp: [0.55, 0.4],
    moves: [
      { type: 'jab', w: 3, tell: 1250, fx: 'giggle' },
      { type: 'hook', w: 2, tell: 1450, fx: 'ladybug' },
      { name: 'LADYBUG FLUTTER', w: 1, minRound: 1, minTime: 12000, cooldown: 14000, seq: [{ type: 'hook', tell: 1700, fx: 'ladybug', say: 'FLY AWAY, LADYBUG!' }] },
      { name: 'PUDDLE STOMP', w: 1, minRound: 2, cooldown: 15000, seq: [{ type: 'overhead', tell: 1800, fx: 'stomp', say: 'SPLASH!', dmg: 16 }] },
    ],
    taunts: ["I'm a ladybug!", 'Hee hee hee!', 'Do you like my crocs?', 'Ladybugs are STRONG!'],
    hurt: ['Owie!', 'That tickles!'],
    winLine: "Yay! I'm the champion ladybug!",
    loseLine: 'Can we play again?',
    tips: [
      'When Maddie giggles, a punch is coming. Get ready to dodge!',
      'Little ladybugs flying around her means a hook. DUCK, {name}!',
      'The Puddle Stomp comes down from up high. Dodge it sideways!',
    ],
    intro: 'From the Pumpkin Patch, fighting in her very first fight... the Little Ladybug... Maddie!',
  },
  {
    id: 'jackie', name: 'JACKIE', short: 'JACKIE', spoken: 'Jackie',
    nick: 'THE TUTU TORNADO', from: 'THE PLAYGROUND', record: '99-0 IN TICKLE FIGHTS',
    quote: "Nyah nyah! You can't catch me!",
    look: {
      skin: '#d2a47c', hair: '#3a2216', hairStyle: 'bun', curly: true, blush: '#e88a88', lashes: true, lips: '#a8404a', browColor: '#2a160c',
      top: 'hoodie', topColor: '#d8d6dc', sleeves: '#d8d6dc', slim: true, headRx: 16, headRy: 17,
      tutu: '#c9a8ec', pants: '#d8d6dc', shoes: '#ffffff', trunks: '#d8d6dc', gloves: '#b77dff', outfit: '#c9a8ec', tie: '#b77dff',
    },
    arena: { id: 'playground', wall: ['#3a6ac0', '#4a7ad0', '#5a8ae0', '#6a9af0'], crowd: ['#ff6fb5', '#ffd84a', '#5ef0ff', '#8dff6a', '#b77dff'], ropes: ['#ff6fb5', '#ffd84a', '#5ef0ff'], floor: '#e8dcc8', apron: '#2a5a2a', banner: 'THE PLAYGROUND', lights: '#ffffff', post: '#ffd84a', pad: '#ff6fb5', seed: 29 },
    hp: 70, power: 0.7, block: 0.35, idle: [1500, 2600], open: 1900, kdToKO: 2, getUp: [4, 6], getUpHp: [0.6, 0.4],
    moves: [
      { type: 'jab', w: 3, tell: 1150, fx: 'tongue' },
      { type: 'hook', w: 2, tell: 1300, fx: 'twirl' },
      { name: 'NYAH NYAH', w: 1, minRound: 1, minTime: 10000, cooldown: 12000, seq: [{ type: 'jab', tell: 1500, fx: 'tongue', say: 'NYAH NYAH!' }] },
      { name: 'TUTU TWIRL', w: 1, minRound: 1, minTime: 15000, cooldown: 14000, seq: [{ type: 'hook', side: 'R', tell: 1100, fx: 'twirl', say: 'TWIRL!' }, { type: 'hook', side: 'L', tell: 800, fx: 'twirl' }] },
      { name: 'TANTRUM', w: 1, minRound: 2, cooldown: 16000, seq: [{ type: 'jab', tell: 1000, fx: 'tantrum', say: 'NO NO NO NO!' }, { type: 'jab', tell: 700, fx: 'tantrum' }, { type: 'jab', tell: 700, fx: 'tantrum' }, { type: 'jab', tell: 700, fx: 'tantrum' }] },
    ],
    taunts: ['Nyah nyah!', "I'm NOT tired!", 'Five more minutes!', "You can't catch me!"],
    hurt: ['Hey! No fair!', "I'm telling Mommy!"],
    winLine: 'I WIN! I WIN! I WIN!',
    loseLine: 'Okay... can I have a snack now?',
    tips: [
      'When Jackie sticks her tongue out, a jab is coming. Dodge or duck!',
      'A tutu twirl means a hook. DUCK, {name}!',
      'Watch out for the Tantrum: four jabs in a row! Stay calm and dodge each one.',
    ],
    intro: 'From the Playground, with ninety-nine wins in tickle fights... the Tutu Tornado... Jackie!',
  },
  {
    id: 'odesza', name: 'ODESZA', short: 'ODESZA', spoken: 'Odesza',
    nick: 'THE COMET', from: 'THE CORN PIT', record: '13 YEARS UNDEFEATED',
    quote: "I've been training with Papa Townsend. You're in trouble.",
    look: {
      skin: '#a8714a', hair: '#24160e', hairStyle: 'bun', glasses: '#111111', lashes: true, lips: '#8a3a4a', browColor: '#1a100a',
      top: 'hoodie', topColor: '#6e6a72', sleeves: '#6e6a72', emblem: '#ff6fb5', slim: true,
      pants: '#25212b', shoes: '#1a1a1a', trunks: '#25212b', gloves: '#ff5fb0', outfit: '#6e6a72', tie: '#ff5fb0',
    },
    arena: { id: 'cornpit', wall: ['#3a2a10', '#4a3818', '#5a4620', '#6a5428'], crowd: ['#ffd84a', '#e8b030', '#6e6a72', '#ff5fb0', '#ffffff'], ropes: ['#ffd84a', '#ffffff', '#ffd84a'], floor: '#f0c860', apron: '#4a3410', banner: 'THE CORN PIT', lights: '#fff0c0', post: '#c8a060', pad: '#ff5fb0', seed: 41 },
    hp: 95, power: 0.9, block: 0.5, idle: [1250, 2200], open: 1550, kdToKO: 3, getUp: [4, 7], getUpHp: [0.65, 0.45],
    moves: [
      { type: 'jab', w: 3, tell: 950, fx: 'glint' },
      { type: 'hook', w: 2, tell: 1050, fx: 'none' },
      { type: 'upper', w: 2, tell: 1100, fx: 'none' },
      { name: 'GLASSES GLINT', w: 2, minRound: 1, minTime: 10000, cooldown: 13000, seq: [{ type: 'jab', tell: 1200, fx: 'glint', say: 'I SEE IT!' }, { type: 'hook', tell: 650, fx: 'none' }] },
      { name: 'SLIDE ATTACK', w: 1, minRound: 1, minTime: 15000, cooldown: 14000, seq: [{ type: 'upper', tell: 1300, fx: 'slide', say: 'WHEEEEE!' }] },
      { name: 'CORN PIT CANNONBALL', w: 2, minRound: 2, cooldown: 15000, seq: [{ type: 'overhead', tell: 1500, fx: 'corn', say: 'CANNONBALL!', dmg: 20 }] },
    ],
    taunts: ["You can't beat the Comet!", 'Is that all you got?', 'Too slow!', "I've been practicing!"],
    hurt: ['My glasses!', 'Okay... that was a good one.'],
    winLine: 'Still the Comet! Who wants a rematch?',
    loseLine: 'Rematch. RIGHT NOW.',
    tips: [
      "When Odesza's glasses flash, a jab is coming. Dodge it!",
      'The Slide Attack is an uppercut. Dodge it to the side, {name}!',
      'Corn flying everywhere means the Cannonball. Dodge sideways!',
    ],
    intro: 'From the Corn Pit, thirteen years undefeated... the Comet... Odesza!',
  },
  {
    id: 'krista', name: 'KRISTA', short: 'MOM', spoken: 'Krista',
    nick: 'MAMA BEAR', from: 'THE MINIVAN', record: '3-0 IN BEDTIME BATTLES',
    quote: "Don't make me count to three.",
    look: {
      skin: '#c68a5e', hair: '#2a1810', hairStyle: 'ponytailHigh', hoops: '#ffd84a', lashes: true, lips: '#b0405a', blush: '#d88a7a', browColor: '#1a0e08',
      top: 'tank', topColor: '#12b5a6', topColor2: '#ffffff', slim: true,
      pants: '#1e1e26', shoes: '#ffffff', trunks: '#1e1e26', gloves: '#ff3d97', outfit: '#12b5a6', tie: '#ff3d97',
    },
    arena: { id: 'houserules', wall: ['#3a1e2a', '#4a2838', '#5a3246', '#6a3c54'], crowd: ['#12b5a6', '#ff3d97', '#ffffff', '#ffd84a', '#b77dff'], ropes: ['#12b5a6', '#ffffff', '#ff3d97'], floor: '#f0e0e8', apron: '#3a1530', banner: 'HOUSE RULES', lights: '#ffe8f0', post: '#12b5a6', pad: '#ff3d97', seed: 47 },
    hp: 110, power: 1.0, block: 0.58, idle: [1100, 2000], open: 1400, kdToKO: 3, getUp: [5, 7], getUpHp: [0.65, 0.45],
    moves: [
      { type: 'jab', w: 3, tell: 880, fx: 'none' },
      { type: 'hook', w: 2, tell: 950, fx: 'none' },
      { type: 'upper', w: 2, tell: 1000, fx: 'none' },
      { name: 'THE MOM LOOK', w: 2, minRound: 1, minTime: 10000, cooldown: 13000, seq: [{ type: 'hook', tell: 1300, fx: 'momlook', say: 'EXCUSE ME?!' }] },
      { name: 'CLEAN YOUR ROOM', w: 2, minRound: 1, minTime: 15000, cooldown: 12000, seq: [{ type: 'jab', tell: 900, fx: 'none', say: 'CLEAN! YOUR! ROOM!' }, { type: 'jab', tell: 550, fx: 'none' }, { type: 'jab', tell: 550, fx: 'none' }] },
      { name: 'COUNT TO THREE', w: 2, minRound: 2, cooldown: 15000, seq: [{ type: 'upper', tell: 1900, fx: 'count', dmg: 21 }] },
    ],
    taunts: ["Don't make me count to three.", 'Because I SAID so!', 'I have eyes in the back of my head.', 'Do you want me to turn this ring around?'],
    hurt: ['Not in front of the kids!', "Okay. Now Mama's mad."],
    winLine: 'Mom always wins. Bedtime!',
    loseLine: "I'm so proud of you, baby!",
    tips: [
      'The Mom Look means a hook is coming. DUCK!',
      "When she starts counting, don't move too early. Dodge sideways when she hits THREE, {name}!",
      'Clean Your Room is three jabs in a row. Dodge, dodge, dodge!',
    ],
    intro: 'From the Minivan, undefeated in bedtime battles... Mama Bear... Krista!',
  },
  {
    id: 'jordan', name: 'JORDAN', short: 'DAD', spoken: 'Jordan',
    nick: 'DAD MODE', from: 'TACO TUESDAY', record: '3 KIDS, 0 SLEEP',
    quote: "Hi Hungry, I'm Dad. Ready to rumble?",
    look: {
      skin: '#f0c4a0', hair: '#2a1c14', hairStyle: 'short', cap: '#55603e', mustache: '#2a1c14', stubble: '#3a2a20', browColor: '#2a1c14', headRx: 15,
      top: 'hoodie', topColor: '#5d6847', sleeves: '#5d6847',
      pants: '#2b3446', shoes: '#e0e0e0', trunks: '#2b3446', gloves: '#ff8a2a', outfit: '#5d6847', tie: '#55603e',
    },
    arena: { id: 'taco', wall: ['#2a1206', '#40200c', '#563012', '#6c4018'], crowd: ['#ff8a2a', '#ffd84a', '#3fbf5a', '#e23b3b', '#ffffff'], ropes: ['#ffd84a', '#3fbf5a', '#ff8a2a'], floor: '#f3e3c3', apron: '#4a2410', banner: 'TACO TUESDAY', lights: '#fff0c0', post: '#3fbf5a', pad: '#ff8a2a', seed: 53 },
    hp: 125, power: 1.05, block: 0.6, idle: [1050, 1900], open: 1300, kdToKO: 3, getUp: [5, 8], getUpHp: [0.7, 0.5],
    moves: [
      { type: 'jab', w: 3, tell: 840, fx: 'none' },
      { type: 'hook', w: 2, tell: 920, fx: 'none' },
      { type: 'upper', w: 2, tell: 980, fx: 'none' },
      { name: 'DAD JOKE', w: 2, minRound: 1, minTime: 8000, cooldown: 12000, seq: [{ type: 'jab', tell: 1400, fx: 'dadjoke', sayPick: ['Why did the boxer bring a ladder? To get to the TOP!', "I'd tell you a boxing joke, but it's a KNOCKOUT!", 'What do you call a sleepy boxer? A NAP-OUT!', "I only know 25 letters. I don't know Y!", "I'm reading a book about gloves. I can't put it down!"] }] },
      { name: 'TACO TUESDAY', w: 2, minRound: 1, minTime: 14000, cooldown: 14000, seq: [{ type: 'hook', tell: 1250, fx: 'taco', say: 'TACO TUESDAY!' }, { type: 'upper', tell: 600, fx: 'none' }] },
      { name: 'BACKWARDS CAP COMBO', w: 2, minRound: 2, cooldown: 13000, seq: [{ type: 'jab', side: 'L', tell: 800, fx: 'none', say: 'CAP GAME STRONG!' }, { type: 'jab', side: 'R', tell: 520, fx: 'none' }, { type: 'hook', side: 'L', tell: 600, fx: 'none' }] },
    ],
    taunts: ["Hi Hungry, I'm Dad!", 'Is it nap time? Asking for me.', "I'm not mad. I'm just disappointed... in your DEFENSE.", 'Did you clean your room before this?'],
    hurt: ['Ow! My cap!', "Okay, okay! I'll do the dishes!"],
    winLine: 'Dad wins! Now go brush your teeth.',
    loseLine: 'You got me! ...Want tacos?',
    tips: [
      'When Dad starts telling a joke, a jab is coming at the punchline. Dodge it!',
      'TACO TUESDAY is a hook and then an uppercut. Duck, then dodge, {name}!',
      'The Backwards Cap Combo is three punches fast. Read every one!',
    ],
    intro: 'From Taco Tuesday, with three kids and zero sleep... Dad Mode... Jordan!',
  },
  {
    id: 'bubbie', name: 'BUBBIE', short: 'BUBBIE', spoken: 'Bubbie',
    nick: 'HUGS AND SLUGS', from: "BUBBIE'S KITCHEN", record: 'SPOILED 3 GRANDKIDS',
    quote: 'Come here and give Bubbie a hug... a REAL hard one!',
    look: {
      skin: '#f2c8a8', hair: '#5a3420', hairStyle: 'long', earrings: '#e8e8f4', lashes: true, lips: '#c0202a', blush: '#eaa0a0', browColor: '#3a2014',
      top: 'tank', topColor: '#16141c', topColor2: '#e8c040', slim: true,
      pants: '#16141c', shoes: '#111111', trunks: '#16141c', gloves: '#e8283c', outfit: '#16141c', nameColor: '#e8c040',
    },
    arena: { id: 'parlor', wall: ['#2a0e1a', '#3a1426', '#4a1a32', '#5a223e'], crowd: ['#ff9ac0', '#ffffff', '#e8c040', '#c0202a', '#b77dff'], ropes: ['#e8c040', '#c0202a', '#e8c040'], floor: '#f6e6ee', apron: '#3a0e22', banner: "BUBBIE'S PARLOR", lights: '#ffe8f0', post: '#e8c040', pad: '#c0202a', seed: 59 },
    hp: 135, power: 1.1, block: 0.63, idle: [1000, 1850], open: 1200, kdToKO: 3, getUp: [5, 8], getUpHp: [0.7, 0.5],
    moves: [
      { type: 'jab', w: 3, tell: 800, fx: 'kiss' },
      { type: 'hook', w: 2, tell: 880, fx: 'hug' },
      { type: 'upper', w: 2, tell: 940, fx: 'none' },
      { name: 'SMOOCH ATTACK', w: 2, minRound: 1, minTime: 10000, cooldown: 13000, seq: [{ type: 'jab', tell: 900, fx: 'kiss', say: 'MWAH! MWAH! MWAH!' }, { type: 'jab', tell: 520, fx: 'kiss' }, { type: 'jab', tell: 520, fx: 'kiss' }] },
      { name: 'BEAR HUG', w: 2, minRound: 1, minTime: 14000, cooldown: 14000, seq: [{ type: 'hook', side: 'R', tell: 1000, fx: 'hug', say: 'COME HERE, YOU!' }, { type: 'hook', side: 'L', tell: 560, fx: 'hug' }] },
      { name: 'COOKIE FAKE-OUT', w: 2, minRound: 2, cooldown: 15000, seq: [{ type: 'upper', tell: 1500, fx: 'cookie', say: 'WANT A COOKIE?', dmg: 22 }] },
    ],
    taunts: ['Are you eating enough? You look skinny.', 'Bubbie loves you... but Bubbie WINS.', 'Put a sweater on, it\'s cold!', 'Who wants a kiss?'],
    hurt: ['Oh! My earrings!', 'Watch the hair, sweetie!'],
    winLine: 'Now come give Bubbie a hug.',
    loseLine: "Oh, you're so strong! I'm so proud of you!",
    tips: [
      'Bubbie blows kisses before her jabs. Dodge the smooches!',
      'When the hearts come out, a hug is coming. DUCK, {name}!',
      "Never trust the cookie! It's an uppercut. Dodge sideways!",
    ],
    intro: "From Bubbie's Kitchen, the grandma who spoiled three grandkids... Hugs and Slugs... Bubbie!",
  },
  {
    id: 'papa', name: 'PAPA TOWNSEND', short: 'PAPA T', spoken: 'Papa Townsend',
    nick: 'THE GENERAL', from: 'FORT TOWNSEND', record: 'UNDEFEATED (HE SAYS)',
    quote: "Hold my bourbon. Actually... I'll keep holding it.",
    look: {
      skin: '#f0c09c', hair: '#f0c09c', hairStyle: 'bald', stubble: '#8a6a50', eyeColor: '#2f5f9a', browColor: '#8a6a50', headRx: 15, pecs: true,
      top: 'tank', topColor: '#4a5530', dogtags: true, cigar: true, drinkHand: 'L',
      ...CAMO, boots: '#2a2418', trunks: '#5b6b3a', gloves: '#e8283c', outfit: '#4a5530', nameColor: '#e8e0c0',
    },
    arena: { id: 'fort', wall: ['#141a0e', '#1e2614', '#28321a', '#323e20'], crowd: ['#5b6b3a', '#8a7a52', '#3e4a26', '#c8c0a0', '#2a2a1e'], ropes: ['#8a7a52', '#5b6b3a', '#8a7a52'], floor: '#c8c0a0', apron: '#26301a', banner: 'FORT TOWNSEND', lights: '#fff0c0', post: '#5b6b3a', pad: '#3e4a26', seed: 67 },
    hp: 150, power: 1.2, block: 0.66, idle: [950, 1750], open: 1100, kdToKO: 3, getUp: [6, 8], getUpHp: [0.75, 0.55],
    oneHand: 'R', feint: 0.15,
    moves: [
      { type: 'jab', w: 3, tell: 760, fx: 'none' },
      { type: 'hook', w: 2, tell: 840, fx: 'none' },
      { type: 'upper', w: 2, tell: 900, fx: 'none' },
      { name: 'SIP BREAK', w: 2, minRound: 1, minTime: 8000, cooldown: 13000, seq: [{ type: 'hook', tell: 1400, fx: 'sip', say: '*SIP*... AHHH.' }] },
      { name: 'SMOKE RINGS', w: 2, minRound: 1, minTime: 14000, cooldown: 13000, seq: [{ type: 'jab', tell: 1200, fx: 'puff', say: 'PUFF... PUFF...' }, { type: 'jab', tell: 600, fx: 'puff' }] },
      { name: 'DRILL SERGEANT', w: 2, minRound: 2, cooldown: 15000, seq: [{ type: 'jab', tell: 900, fx: 'sarge', say: 'DROP AND GIVE ME TWENTY!' }, { type: 'jab', tell: 500, fx: 'none' }, { type: 'hook', tell: 560, fx: 'none' }, { type: 'upper', tell: 560, fx: 'none' }] },
      { name: "THE GENERAL'S ORDERS", w: 1, minRound: 3, cooldown: 16000, seq: [{ type: 'overhead', tell: 1400, fx: 'sarge', say: 'TEN-HUT!', dmg: 24 }] },
    ],
    taunts: ['Back in my day, we boxed uphill both ways!', "I've had cigars older than you, kid.", "Didn't spill a drop.", 'You punch like a pillow fight, {name}!'],
    hurt: ['Not the bourbon!', 'Easy on the cigar!'],
    winLine: "And I didn't spill a single drop.",
    loseLine: "Well I'll be... {name}, I taught you that one!",
    tips: [
      'Papa Townsend only punches with ONE hand. The other one is busy holding his bourbon!',
      'When he takes a sip, a hook is coming right after. DUCK!',
      'Drill Sergeant is four punches in a row. You can do this, {name}!',
    ],
    intro: 'And now... the General himself... from Fort Townsend... undefeated, or so he says... Papa... TOWNSEND!',
  },
].map(m => ({ ...m, family: true }));

export const familyMember = id => FAMILY.find(m => m.id === id) || null;

// A family member's look as a pickable boxer (the same look, seen from behind in fights).
export function familyLook(id) {
  const m = familyMember(id);
  return m ? { ...m.look } : null;
}
