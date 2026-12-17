// 2-player modes:
//  * BOX ONLINE  - two people box each other live from two devices, anywhere.
//  * RACE ONLINE - both fight the same computer opponent at once; fastest knockout wins.
//  * TAKE TURNS  - two people on one device fight the same opponent, one after the other.
//
// Online: each device runs its own camera tracking. Only moves travel between
// the devices (through the match relay), never video. Each device is in charge
// of its own player's health and dodges; the host's device runs the round clock.
import { Fight } from './fight.js';
import { FightScene, drawButton, Nav, menuBg, hintLine, goldTitle, portrait, ask } from './scenes.js';
import { OPPONENTS as NEON, DIFFICULTY, fill } from './opponents.js';
import { FAMILY, familyMember } from './family.js';
const OPPONENTS = [...NEON, ...FAMILY]; // races and turns can use either circuit
import { basePose, POSES, blendPose, drawBoxer } from './art.js';
import { Net, makeCode, cleanCode } from './net.js';
import { DEFAULT_SETTINGS, makeLook, NICKNAMES, OUTFITS, GLOVES } from './config.js';
import { clamp, lerp, pick } from './gfx.js';

const WIND = 420;        // ms of visible wind-up before a punch lands
const STAR_WIND = 650;   // star punches wind up longer (and glow)
const OPEN_WIND = 240;   // a punch thrown right after a dodge comes fast
const TRAVEL = 170;
const HOLD_MAX = 1200;   // a dodge held longer than this stops protecting you
const PUNCH_GAP = 330;   // fastest you can throw punches
const DMG = { jab: 7, open: 9, counter: 12 };

const GRUDGE_ARENA = {
  id: 'grudge', wall: ['#1a0a18', '#2c1028', '#3e1838', '#52204a'], crowd: ['#ff6fb5', '#5ef0ff', '#ffd84a', '#8dff6a', '#ffffff', '#b77dff'],
  ropes: ['#2f7bff', '#ffffff', '#e8283c'], floor: '#e6dcc8', apron: '#2a0f2a', banner: 'FAMILY GRUDGE MATCH', lights: '#fff0d0', seed: 61,
};

const fmtTime = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ------------------------------------------------------------------ profiles
export function myProfile(game) {
  const s = game.save.settings;
  return {
    name: game.playerName.slice(0, 14), spoken: game.spokenName.slice(0, 30), nick: game.nickname,
    look: { skin: s.skin, hairColor: s.hairColor, hairStyle: s.hairStyle, outfit: s.outfit, gloves: s.gloves },
    fam: familyMember(s.family) ? s.family : '',
  };
}
function cleanProfile(p) {
  p = p || {};
  const name = String(p.name || 'PLAYER 2').toUpperCase().replace(/[^A-Z0-9 .'!-]/g, '').slice(0, 14) || 'PLAYER 2';
  const look = {};
  for (const k of ['skin', 'hairColor', 'hairStyle', 'outfit', 'gloves']) look[k] = Math.abs(Math.floor(Number((p.look || {})[k]) || 0)) % 20;
  const fam = familyMember(p.fam) ? p.fam : '';
  return { name, spoken: String(p.spoken || name).slice(0, 30), nick: String(p.nick || '').toUpperCase().slice(0, 20), look, fam };
}
export function profileLook(p) { return makeLook({ ...DEFAULT_SETTINGS, ...p.look, family: p.fam || '' }); }

// Close any online match and forget it.
export function leaveMatch(game, tell = true) {
  const m = game.match;
  if (!m) return;
  if (m.net && tell) m.net.send({ t: 'quit' });
  if (m.net) m.net.close();
  game.match = null;
  game.matchHook = null;
}

// Ranking used to decide races and turns: a knockout beats a decision win,
// a faster knockout beats a slower one, then the most points.
function rank(r) {
  if (!r) return -1;
  if (r.outcome === 'win' && r.method !== 'DECISION') return 3e6 - Math.min(r.time, 2e6);
  if (r.outcome === 'win') return 1e6 + r.points;
  return r.points;
}
function describe(r) {
  if (!r) return '...';
  if (r.outcome === 'win') return r.method === 'DECISION' ? 'WON ON POINTS' : r.method + ' IN ' + fmtTime(r.time);
  return 'LOST (' + r.method + ')';
}

// ------------------------------------------------------------------ 2 PLAYERS menu
export class TwoPlayerScene {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; this.nav = this.nav || new Nav(5); this.game.input.touchButtons = []; leaveMatch(this.game); }
  items() {
    const g = this.game;
    return [
      { label: 'BOX ONLINE', act: () => g.setScene('lobby', { host: true, mode: 'box' }) },
      { label: 'RACE ONLINE', act: () => g.setScene('lobby', { host: true, mode: 'race' }) },
      {
        label: 'JOIN WITH A CODE', act: () => {
          const c = cleanCode(ask("Type the 4-letter match code from the other player's screen:", ''));
          if (c.length === 4) g.setScene('lobby', { host: false, code: c });
          else if (c) g.sound.sfx('blocked');
        },
      },
      { label: 'TAKE TURNS (1 DEVICE)', act: () => g.setScene('turns') },
      { label: 'BACK', act: () => g.setScene('menu') },
    ];
  }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    const items = this.items();
    const bw = Math.min(156, Math.round(g.W * 0.52));
    this.buttons = items.map((it, i) => ({ x: 10, y: 34 + i * 22, w: bw, h: 18, label: it.label }));
    for (const e of events) {
      if (e.type === 'back') { this.game.setScene('menu'); return; }
      const i = this.nav.handle(e, this.game, this.buttons);
      if (i >= 0) { items[i].act(); return; }
    }
  }
  draw(g) {
    const t = this.t, W = g.W;
    menuBg(g, t);
    goldTitle(g, '2 PLAYERS', 10 + Math.min(156, Math.round(W * 0.52)) / 2, 6, 2);
    this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    const x = Math.round(W * 0.58), w = W - x - 8;
    const help = [
      ['BOX ONLINE', 'Box each other live, from anywhere. You get a code to send the other player.'],
      ['RACE ONLINE', 'Both fight the same opponent at the same time. Fastest knockout wins.'],
      ['JOIN WITH A CODE', 'Join the match the other player made.'],
      ['TAKE TURNS', 'Two players, one device. Same opponent, one after the other.'],
      ['', ''],
    ][this.nav.sel];
    if (help[0]) {
      g.panel(x - 4, 34, w + 8, 96, 'rgba(15,8,35,0.92)', '#5ef0ff');
      g.text(help[0], x, 40, '#5ef0ff');
      g.paragraph(help[1], x, 54, w, '#ffffff');
    }
    hintLine(g, this.game.controlMode === 'camera' ? 'L PUNCH: UP  R PUNCH: DOWN  FIST UP HIGH: PICK' : 'TAP A BUTTON', 'PUNCH TO MOVE  FIST UP: PICK');
  }
}

// ------------------------------------------------------------------ Lobby (online)
export class LobbyScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    const game = this.game;
    this.t = 0;
    this.game.input.touchButtons = [];
    this.nav = new Nav(3);
    this.oppIdx = 0;
    if (arg.rematch && game.match) {
      // keep the connection, back to the waiting room
      this.match = game.match;
      this.match.again = { h: false, g: false };
    } else {
      leaveMatch(game);
      const net = new Net();
      this.match = game.match = { net, mode: arg.mode || null, host: !!arg.host, them: null, sentHi: false };
      if (arg.host) net.open(makeCode(), 'host');
      else net.open(arg.code, 'guest');
    }
    this.match.sentHi = false;
    game.sound.playMusic('menu');
  }
  get net() { return this.match.net; }
  start() {
    const m = this.match, g = this.game;
    const opp = OPPONENTS[this.oppIdx];
    const msg = { t: 'start', mode: m.mode, opp: opp.id, diff: g.save.settings.difficulty, secs: g.save.settings.roundSecs };
    this.net.send(msg);
    beginMatch(g, msg);
  }
  update(dt, events) {
    this.t += dt;
    const game = this.game, m = this.match, net = this.net;
    if (net.status === 'error' && net.error === 'taken' && m.host) { net.close(); net.open(makeCode(), 'host'); }
    const msgs = net.take();
    for (const msg of msgs) {
      if (msg.t === 'peer') { if (!msg.on) m.them = m.them && { ...m.them, gone: true }; m.sentHi = false; }
      else if (msg.t === 'hi') {
        const was = m.them && !m.them.gone;
        m.them = cleanProfile(msg.p);
        if (!m.host && msg.mode) m.mode = msg.mode === 'race' ? 'race' : 'box';
        if (!was) { game.sound.sfx('ok'); if (!msg.reply) { net.send({ t: 'hi', p: myProfile(game), mode: m.host ? m.mode : undefined, reply: true }); } }
      } else if (msg.t === 'start' && !m.host) { requeue(net, msgs, msg); beginMatch(game, msg); return; }
      else if (msg.t === 'quit') { m.them = null; }
    }
    if (net.status === 'open' && net.peer && !m.sentHi) {
      m.sentHi = true;
      net.send({ t: 'hi', p: myProfile(game), mode: m.host ? m.mode : undefined });
    }
    const g = game.gfx, W = g.W, H = g.H;
    const ready = net.status === 'open' && m.them && !m.them.gone && net.peer;
    this.items = [];
    if (m.host && m.mode === 'race') this.items.push({ label: '< ' + OPPONENTS[this.oppIdx].name + ' >', act: () => { this.oppIdx = (this.oppIdx + 1) % OPPONENTS.length; } });
    if (m.host) this.items.push({ label: ready ? 'START!' : 'WAITING...', act: () => { if (ready) this.start(); else game.sound.sfx('blocked'); } });
    if (net.status === 'error' && !m.host) this.items.push({ label: 'TRY ANOTHER CODE', act: () => game.setScene('twoplayer') });
    this.items.push({ label: 'LEAVE', act: () => { leaveMatch(game); game.setScene('twoplayer'); } });
    if (this.nav.n !== this.items.length) { this.nav = new Nav(this.items.length, Math.min(this.nav.sel, this.items.length - 1)); }
    this.buttons = this.items.map((it, i) => ({ x: Math.round(W / 2) + 6, y: H - 34 - (this.items.length - 1 - i) * 20, w: Math.round(W / 2) - 14, h: 17, label: it.label }));
    for (const e of events) {
      if (e.type === 'back') { leaveMatch(game); game.setScene('twoplayer'); return; }
      if (m.host && m.mode === 'race' && this.nav.sel === 0 && e.type === 'nav' && (e.dir === 'left' || e.dir === 'right')) {
        this.oppIdx = (this.oppIdx + (e.dir === 'left' ? OPPONENTS.length - 1 : 1)) % OPPONENTS.length; game.sound.sfx('move'); continue;
      }
      const i = this.nav.handle(e, game, this.buttons);
      if (i >= 0) { this.items[i].act(); return; }
    }
  }
  draw(g) {
    const t = this.t, W = g.W, H = g.H, m = this.match, net = this.net, game = this.game;
    menuBg(g, t);
    const title = m.mode === 'race' ? 'RACE ONLINE' : m.mode === 'box' ? 'BOX ONLINE' : 'JOINING...';
    g.otext(title, W / 2, 4, '#ffd84a', 2, 'center');
    // left: the code / status
    const lx = 8, lw = Math.round(W / 2) - 12;
    g.panel(lx, 24, lw, H - 50, 'rgba(15,8,35,0.92)', '#5ef0ff');
    const cx = lx + lw / 2;
    if (net.status === 'error') {
      const why = { nohost: 'NO MATCH WITH THAT CODE. CHECK THE LETTERS AND TRY AGAIN.', lost: 'THE CONNECTION WAS LOST.', nolink: 'CAN\'T REACH THE MATCH SERVER.', taken: 'MAKING A NEW CODE...' }[net.error] || 'SOMETHING WENT WRONG.';
      g.otext('CODE ' + (net.code || ''), cx, 34, '#ff8a8a', 1, 'center');
      g.paragraph(why, lx + 8, 52, lw - 16, '#ffffff');
    } else if (m.host) {
      g.text('YOUR MATCH CODE', cx, 32, '#aaaaaa', 1, 'center');
      g.otext(net.code || '....', cx, 44, '#ffd84a', 4, 'center');
      g.paragraph(m.them && !m.them.gone ? 'CONNECTED!' : 'SEND THIS CODE TO THE OTHER PLAYER. THEY TAP 2 PLAYERS, THEN JOIN WITH A CODE.', lx + 8, 78, lw - 16, m.them && !m.them.gone ? '#8dff6a' : '#ffffff');
    } else {
      g.text('JOINING MATCH', cx, 32, '#aaaaaa', 1, 'center');
      g.otext(net.code || '', cx, 44, '#ffd84a', 4, 'center');
      g.paragraph(m.them && !m.them.gone ? 'CONNECTED! WAITING FOR ' + m.them.name + ' TO START...' : 'CONNECTING...', lx + 8, 78, lw - 16, m.them ? '#8dff6a' : '#ffffff');
    }
    if (net.status === 'open') g.text(net.rtt ? 'PING ' + Math.round(net.rtt) + ' MS' : '', cx, H - 36, '#777777', 1, 'center');
    else if (net.status === 'connecting' || net.status === 'lost') g.text('CONNECTING' + '...'.slice(0, 1 + Math.floor(t / 400) % 3), cx, H - 36, '#aaaaaa', 1, 'center');
    // right: the two boxers
    const rx = Math.round(W * 0.75);
    if (m.them && !m.them.gone) {
      portrait(g, game.frontLook, rx - 34, 62, 0.62, t, 'grin');
      portrait(g, profileLook(m.them), rx + 34, 62, 0.62, t + 400, 'smirk');
      g.otext('VS', rx, 60, '#ff4fa3', 2, 'center');
      g.text(game.playerName, rx - 34, 100, '#ffffff', 1, 'center');
      g.text(m.them.name, rx + 34, 100, '#ffffff', 1, 'center');
    } else {
      portrait(g, game.frontLook, rx, 62, 0.7, t, 'grin');
      g.text('WAITING FOR PLAYER 2', rx, 104, '#aaaaaa', 1, 'center');
    }
    if (m.host && m.mode === 'race') g.text('OPPONENT TO RACE:', Math.round(W / 2) + 8, this.buttons[0].y - 9, '#5ef0ff');
    this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    hintLine(g, game.controlMode === 'camera' ? 'L PUNCH: UP  R PUNCH: DOWN  FIST UP HIGH: PICK' : 'TAP A BUTTON');
  }
}

// Put back the messages that arrived after `msg`, for the next screen to read.
function requeue(net, msgs, msg) { net.inbox = msgs.slice(msgs.indexOf(msg) + 1).concat(net.inbox); }

// Both devices call this with the host's start message.
function beginMatch(game, msg) {
  const m = game.match;
  m.mode = msg.mode === 'race' ? 'race' : 'box';
  m.diff = DIFFICULTY[msg.diff] ? msg.diff : 'NORMAL';
  m.secs = [60, 90, 120, 180].includes(msg.secs) ? msg.secs : 90;
  m.opp = OPPONENTS.find(o => o.id === msg.opp) || OPPONENTS[0];
  m.again = { h: false, g: false };
  m.theirResult = null; m.theirProg = null; m.myResult = null;
  if (m.mode === 'box') {
    game.matchHook = res => game.setScene('vsresults', res);
    game.setScene('vsintro');
  } else {
    game.matchHook = res => game.setScene('raceresults', res);
    m.onFightUpdate = raceTick;
    m.onFightDraw = drawRace;
    game.setScene('intro', { opp: m.opp });
  }
}

// ------------------------------------------------------------------ Box online: intro
export class VsIntroScene {
  constructor(game) { this.game = game; }
  enter() {
    const game = this.game, m = game.match;
    this.t = 0;
    this.game.input.touchButtons = [];
    game.sound.playMusic('menu');
    const red = m.host ? myProfile(game) : m.them, blue = m.host ? m.them : myProfile(game);
    this.red = red; this.blue = blue;
    game.sound.say(`In the red corner... ${red.spoken}! And in the blue corner... ${blue.spoken}!`);
    game.sound.sfx('cheer');
  }
  update(dt, events) {
    this.t += dt;
    const m = this.game.match;
    if (!m) { this.game.setScene('menu'); return; }
    // The host's fight starts the clock; don't keep the guest waiting.
    if (this.t > 5200 || (m.net.inbox.some(x => x.t === 'ph') && this.t > 1500)) { this.game.sound.hush(); this.game.setScene('vsfight'); }
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, game = this.game;
    menuBg(g, t, '#2a0a18', '#40102a');
    g.otext('GRUDGE MATCH', W / 2, 6, '#ffd84a', 2, 'center');
    const lx = Math.round(W * 0.25), rx = Math.round(W * 0.75);
    const pr = basePose(); pr.mouth = 'grin'; pr.by = Math.sin(t / 300) * 1.5;
    const pb = basePose(); pb.mouth = 'smirk'; pb.eyes = 'angry'; pb.by = Math.sin(t / 300 + 1) * 1.5;
    Object.assign(pr, blendPose(pr, POSES.cheer, clamp((t - 600) / 400, 0, 1) * (Math.floor(t / 900) % 2 ? 1 : 0.8)));
    drawBoxer(g, profileLook(this.red), pr, lx, 86, 0.95, t);
    drawBoxer(g, profileLook(this.blue), pb, rx, 86, 0.95, t + 300);
    g.otext('VS', W / 2, 70, '#ff4fa3', 3, 'center');
    g.otext(this.red.name, lx, 142, '#ff6060', 1, 'center');
    g.otext(this.blue.name, rx, 142, '#5ea0ff', 1, 'center');
    if (this.red.nick) g.text('"' + this.red.nick + '"', lx, 152, '#ffd84a', 1, 'center');
    if (this.blue.nick) g.text('"' + this.blue.nick + '"', rx, 152, '#ffd84a', 1, 'center');
    g.text('RED CORNER', lx, 26, '#ff8080', 1, 'center');
    g.text('BLUE CORNER', rx, 26, '#80b0ff', 1, 'center');
    hintLine(g, 'GET READY: 6-8 FEET FROM THE CAMERA');
  }
}

// ------------------------------------------------------------------ Box online: the fight
class VersusFight extends Fight {
  constructor(game, match) {
    const them = match.them;
    const opp = {
      id: 'vs', name: them.name, nick: them.nick, look: profileLook(them), arena: GRUDGE_ARENA,
      hp: 100, power: 1, block: 0, idle: [1000, 2000], open: 700, kdToKO: 3, getUp: [10], getUpHp: [0.5],
      moves: [], taunts: ['COME ON!', 'IS THAT ALL?', 'TOO SLOW!'], hurt: [], winLine: 'GOOD FIGHT!', loseLine: 'GOOD FIGHT!',
      tips: [
        'Watch for the wind-up. When their glove pulls back, DODGE or DUCK!',
        "Dodge, then punch right away. That's when they're wide open!",
        'Punch just as they wind up to COUNTER them and earn a star.',
        "Don't hold a dodge too long. You get tired and it stops working!",
        'Blocking only stops part of the damage, and you can\'t punch while you block.',
      ],
      defaultEyes: 'open',
    };
    super(game, opp);
    this.match = match;
    this.net = match.net;
    this.host = match.host;
    this.me = this.net.letter;
    this.them = this.net.other;
    this.roundMs = match.secs * 1000;
    this.clock = this.roundMs;
    this.incoming = [];
    this.myAtk = {};
    this.nextId = 1;
    this.defStart = 0;
    this.openUntil = 0;
    this.lastEvadeT = -1e9;
    this.lastPunchT = -1e9;
    this.cock = null;           // my glove pulling back before a punch
    this.away = { h: false, g: false };
    this.sentAway = false;
    this.theirDef = null;
    this.defOff = { x: 0, y: 0, b: 0 };
    this.connLost = false;
    this.lostT = 0;
    this.lastClkSent = 0;
    this.ctx = { name: game.playerName, coach: game.coachName };
    this.hs = { ph: 'intro', phT: 0, round: 1, clock: this.roundMs, who: null, count: 0, tko: false, kd: { h: 0, g: 0 }, kdRound: { h: 0, g: 0 }, ready: { h: false, g: false }, done: false };
    this.phase = 'intro';
    if (this.host) this.setPh({ ph: 'intro' });
  }

  // ---------------------------------------------------------- host: rounds, clock, knockdowns
  setPh(o) {
    const H = this.hs;
    H.ph = o.ph; H.phT = 0;
    if (o.ph === 'intro') { H.clock = this.roundMs; H.ready = { h: false, g: false }; }
    if (o.ph === 'down') H.count = 0;
    const msg = { t: 'ph', ph: o.ph, round: H.round, clock: Math.round(H.clock), who: o.who || null, tko: !!o.tko, kd: H.kd, winner: o.winner || null, method: o.method || null, pts: o.pts || null };
    this.net.send(msg);
    this.applyPh(msg);
  }
  hostKD(who) {
    const H = this.hs;
    if (H.ph !== 'fight') return;
    H.kd[who]++; H.kdRound[who]++;
    H.who = who;
    H.tko = H.kdRound[who] >= 3;
    this.setPh({ ph: 'down', who, tko: H.tko });
  }
  hostUp(who) {
    const H = this.hs;
    if (H.ph === 'down' && H.who === who && H.count < 10 && !H.tko) this.setPh({ ph: 'up', who });
  }
  hostOver(winner, method) {
    if (this.hs.done) return;
    this.hs.done = true;
    const pts = {}; pts[this.me] = this.points.p; pts[this.them] = this.points.o;
    this.setPh({ ph: 'over', winner, method, pts });
  }
  hostTick(dt) {
    const H = this.hs;
    if (this.connLost || H.done) return;
    const frozen = this.away.h || this.away.g;
    if (frozen && (H.ph === 'fight' || H.ph === 'intro')) return;
    H.phT += dt;
    switch (H.ph) {
      case 'intro': if (H.phT > 2300) this.setPh({ ph: 'fight' }); break;
      case 'fight':
        H.clock -= dt;
        if (H.clock <= 0) { H.clock = 0; this.setPh({ ph: 'roundEnd' }); }
        else if (this.time - this.lastClkSent > 500) { this.lastClkSent = this.time; this.net.send({ t: 'clk', c: Math.round(H.clock) }); this.clock = H.clock; }
        break;
      case 'down': {
        const other = H.who === 'h' ? 'g' : 'h';
        if (H.tko) { if (H.phT > 1800) this.hostOver(other, 'TKO'); break; }
        const n = Math.floor((H.phT - 1100) / 1050) + 1;
        if (H.phT > 1100 && n > H.count) {
          H.count = n;
          this.net.send({ t: 'cnt', n });
          this.onCount(n);
          if (n >= 10) this.hostOver(other, 'KO');
        }
        break;
      }
      case 'up': if (H.phT > 900) this.setPh({ ph: 'fight' }); break;
      case 'roundEnd':
        if (H.phT > 2200) {
          if (H.round >= 3) this.setPh({ ph: 'decision' });
          else { H.kdRound = { h: 0, g: 0 }; this.setPh({ ph: 'break' }); }
        }
        break;
      case 'break':
        if (H.phT > 25000 || (H.ready.h && H.ready.g && H.phT > 2500)) { H.round++; this.setPh({ ph: 'intro' }); }
        break;
      case 'decision':
        if (H.phT > 4200) {
          const w = this.points.p === this.points.o ? (Math.random() < 0.5 ? this.me : this.them) : this.points.p > this.points.o ? this.me : this.them;
          this.hostOver(w, 'DECISION');
        }
        break;
    }
  }

  // ---------------------------------------------------------- both: follow the host
  applyPh(m) {
    const p = this.p, o = this.o;
    const prev = this.phase;
    this.round = m.round;
    this.clock = m.clock;
    this.phaseT = 0;
    if (m.kd) { p.kd = m.kd[this.me]; o.kd = m.kd[this.them]; }
    switch (m.ph) {
      case 'intro':
        this.phase = 'intro'; this.introSaid = false; this.belled = false;
        this.incoming = []; o.state = 'idle'; o.seq = null; o.step = null;
        this.game.sound.stopMusic();
        this.readySent = false;
        break;
      case 'fight':
        this.phase = 'fight';
        o.state = 'idle'; o.t = 0;
        if (prev === 'oppUp' || prev === 'playerUp') this.banner('FIGHT!', 700);
        this.downSent = false;
        break;
      case 'down':
        this.incoming = []; this.cock = null; this.count = 0;
        if (m.who === this.me) {
          this.phase = 'playerDown';
          p.hp = 0; p.punch = null; p.mash = 0; p.kdRound++;
          const easy = this.game.save.settings.difficulty === 'EASY';
          p.mashNeed = Math.round([10, 14, 18][Math.min(p.kd - 1, 2)] * (easy ? 0.7 : 1));
          this.tko = m.tko; this.upSent = false;
          this.stats.kdTaken++;
          o.state = 'cheer'; o.t = 0;
          this.sound.sfx('down'); this.fx.shake(12);
        } else {
          this.phase = 'oppDown';
          o.hp = 0; o.state = 'down'; o.t = 0; o.step = null;
          this.kdFinal = m.tko; this.thudded = false;
          this.stats.kdGiven++;
          this.points.p += 100;
          this.sound.sfx('bighit'); this.sound.sfx('cheer'); this.fx.shake(10); this.excite = 1;
          this.banner('DOWN!', 1200, '#ffd84a');
          this.bubbles = [];
        }
        if (m.who === this.me) this.points.o += 100;
        break;
      case 'up':
        if (m.who === this.me) { this.phase = 'playerUp'; this.sound.sfx('cheer'); this.banner(this.game.playerName + ' IS UP!', 1000, '#8dff6a'); }
        else { this.phase = 'oppUp'; o.state = 'idle'; o.t = 0; o.pose = basePose(); o.pose.by = 50; o.pose.eyes = 'angry'; }
        break;
      case 'roundEnd':
        this.phase = 'roundEnd';
        this.incoming = []; this.cock = null;
        this.sound.sfx('bell3'); this.sound.stopMusic();
        this.banner('END OF ROUND ' + this.round, 2000, '#ffffff');
        o.state = 'idle'; o.step = null; this.bubbles = [];
        break;
      case 'break':
        this.phase = 'break';
        p.hp = Math.min(100, p.hp + 30); o.hp = Math.min(100, o.hp + 30);
        p.kdRound = 0;
        this.tip = fill(pick(this.opp.tips), this.ctx);
        this.game.sound.playMusic('menu');
        this.readySent = false;
        break;
      case 'decision':
        this.phase = 'decision';
        this.sound.say("It goes to the judges' scorecards!");
        break;
      case 'over': {
        if (m.pts) { this.points.p = m.pts[this.me]; this.points.o = m.pts[this.them]; }
        this.incoming = [];
        const win = m.winner === this.me;
        this.finish(win ? 'win' : 'lose', m.method || 'KO');
        if (!win) this.say('GOOD FIGHT, ' + this.game.playerName + '!', 3000);
        break;
      }
    }
  }
  onCount(n) { this.count = n; this.sound.sfx('count'); }

  // ---------------------------------------------------------- messages from the other device
  onMsg(m) {
    const H = this.hs;
    switch (m.t) {
      case 'ph': if (!this.host) this.applyPh(m); break;
      case 'clk': if (!this.host && this.phase === 'fight') this.clock = m.c; break;
      case 'cnt': if (!this.host) this.onCount(m.n); break;
      case 'atk': this.receiveAttack(m); break;
      case 'res': this.receiveResult(m); break;
      case 'def': this.theirDef = ['dodgeL', 'dodgeR', 'duck', 'block'].includes(m.d) ? m.d : null; break;
      case 'kd': if (this.host) { this.o.hp = 0; this.hostKD(this.them); } break;
      case 'up': this.o.hp = clamp(Number(m.hp) || 50, 1, 100); if (this.host) this.hostUp(this.them); break;
      case 'hp': this.o.hp = clamp(Number(m.hp) || 0, 0, 100); break;
      case 'away': this.away[this.them] = !!m.on; break;
      case 'ready': if (this.host) H.ready[this.them] = true; break;
      case 'quit':
        if (!this.result) {
          this.theyQuit = true;
          if (this.host) this.hostOver(this.me, 'FORFEIT');
          else this.applyPh({ ph: 'over', round: this.round, clock: this.clock, winner: this.me, method: 'FORFEIT' });
        }
        break;
      case 'peer': if (!m.on) this.away[this.them] = false; break;
    }
  }

  // ---------------------------------------------------------- my punches
  myPunch(kind0, side) {
    const p = this.p;
    if (this.phase !== 'fight' || p.hitT > 0 || this.away.h || this.away.g || this.connLost) return;
    if (p.defend === 'block') { this.fx.pop('GUARD UP', this.game.gfx.W / 2, 120, '#aaaaaa'); return; }
    if (this.time - this.lastPunchT < PUNCH_GAP) return;
    this.lastPunchT = this.time;
    let kind = kind0 === 'star' && p.stars > 0 ? 'star' : 'jab';
    if (kind === 'star') side = 'R';
    // Punching while they wind up: late = COUNTER, early = no counter on that punch.
    const inc = this.incoming.find(a => a.state === 'tell');
    if (kind === 'jab' && inc) {
      const prog = inc.t / inc.tellMs;
      if (prog >= 0.5 && !inc.spoiled && inc.kind !== 'star' && inc.kind !== 'counter') kind = 'counter';
      else inc.spoiled = true;
    }
    if (kind === 'jab' && this.time < this.openUntil) {
      kind = 'open';
      if (this.time - this.lastEvadeT < 450) this.giveStar('PERFECT!');
      this.openUntil = 0;
    }
    const id = this.nextId++;
    const stars = kind === 'star' ? p.stars : 0;
    this.stats.thrown++;
    if (kind === 'star') {
      p.stars = 0;
      this.stats.starPunches++;
      this.sound.sfx('starpunch');
      this.fx.flash('#ffffff', 0.5);
      this.fx.pop(stars >= 3 ? 'SUPER STAR PUNCH!' : 'STAR PUNCH!', this.game.gfx.W / 2, 44, '#ffd84a', 2, 1100);
    }
    const wind = kind === 'star' ? STAR_WIND : kind === 'open' ? OPEN_WIND : kind === 'counter' ? 0 : WIND;
    // My glove pulls back during the wind-up the other player sees, then fires.
    if (wind > 60) this.cock = { side, until: this.time + wind - 40, kind: kind === 'star' ? 'star' : 'jab' };
    else { p.punch = { side, t: 0, kind: 'jab' }; this.sound.sfx('swing'); }
    this.myAtk[id] = { t: this.time, kind, side };
    this.net.send({ t: 'atk', id, side, kind, stars });
    if (kind === 'counter') { this.giveStar('COUNTER!'); this.resolveIncoming(inc, 'counter'); }
  }

  // ---------------------------------------------------------- their punches
  receiveAttack(m) {
    const kind = ['jab', 'open', 'counter', 'star'].includes(m.kind) ? m.kind : 'jab';
    const a = {
      id: m.id, kind, stars: clamp(Number(m.stars) || 0, 0, 3),
      side: m.side === 'L' ? 'R' : 'L', // their left glove is on my right
      t: 0, state: 'tell',
      tellMs: (kind === 'star' ? STAR_WIND : kind === 'open' ? OPEN_WIND : WIND) * (this.tv ? 1.12 : 1),
      travel: TRAVEL,
    };
    if (this.phase !== 'fight' || this.downSent) { this.net.send({ t: 'res', id: a.id, out: 'void', dmg: 0, hp: this.p.hp }); return; }
    a.step = { type: kind === 'star' ? 'upper' : 'jab', side: a.side, tellMs: a.tellMs, travel: a.travel, fx: kind === 'star' ? 'spark' : 'none' };
    if (kind === 'counter') { this.resolveIncoming(a, 'unblockable'); return; }
    this.incoming.push(a);
    this.sound.sfx(kind === 'star' ? 'tell3' : 'tell1');
    if (kind === 'star') this.sound.sfx('zap');
  }

  updateIncoming(dt) {
    const o = this.o;
    for (const a of this.incoming) {
      if (a.done) continue;
      a.t += dt;
      if (a.state === 'tell' && a.t >= a.tellMs) { a.state = 'strike'; a.t = 0; a.strikeAt = this.time; this.sound.sfx('swing'); }
      else if (a.state === 'strike' && a.t >= a.travel + this.grace) this.resolveIncoming(a);
    }
    this.incoming = this.incoming.filter(a => !a.done);
    o.flinchT -= dt; o.blockT -= dt;
    const cur = this.incoming[0];
    if (cur) { o.step = cur.step; o.state = cur.state; o.t = cur.t; return; }
    o.t += dt;
    if (o.state === 'tell' || o.state === 'strike') { o.state = 'idle'; o.t = 0; }
    else if (o.state === 'vulnerable' && o.t >= o.openMs) { o.state = 'idle'; o.t = 0; }
    else if (o.state === 'recover' && o.t >= o.recoverMs) { o.state = 'idle'; o.t = 0; o.lastOutcome = null; }
  }

  resolveIncoming(a, forced) {
    if (!a || a.done) return;
    a.done = true;
    const p = this.p, o = this.o;
    const evadeKinds = a.kind === 'star' ? ['dodgeL', 'dodgeR'] : ['dodgeL', 'dodgeR', 'duck'];
    let out;
    if (forced === 'counter') out = 'counter';
    else if (forced === 'unblockable') out = 'hit';
    else {
      const impact = a.strikeAt + a.travel, from = impact - this.pre, to = impact + this.grace;
      const evaded = this.evades.some(e => e.t >= from && e.t <= to && evadeKinds.includes(e.kind) && e.t - e.start < HOLD_MAX);
      const blocked = !evaded && this.evades.some(e => e.t >= impact - 180 && e.t <= to && e.kind === 'block');
      out = evaded ? 'dodge' : blocked ? 'block' : 'hit';
    }
    const base = a.kind === 'star' ? 10 + 8 * a.stars : DMG[a.kind] || 7;
    let dmg = out === 'hit' ? base : out === 'block' ? Math.round(base * (a.kind === 'star' ? 0.5 : 0.25)) : 0;
    if (out === 'dodge') {
      this.stats.dodges++;
      this.points.p += 20;
      this.sound.sfx('whiff');
      this.openUntil = this.time + 700;
      this.lastEvadeT = this.time;
      if (Math.random() < 0.4) this.fx.pop(pick(['NICE!', 'SMOOTH!', 'MISSED!', 'TOO FAST!']), this.game.gfx.W / 2 + p.pose.x, 120, '#8dff6a');
      o.state = 'vulnerable'; o.whiff = true; o.t = 0; o.openMs = 700; o.step = a.step; o.combo = 0;
    } else if (out === 'counter') {
      this.fx.pop('COUNTERED!', this.game.gfx.W / 2, 100, '#ffd84a');
      o.state = 'vulnerable'; o.whiff = false; o.t = 0; o.openMs = 500;
    } else if (out === 'block') {
      this.sound.sfx('blocked');
      this.fx.pop('BLOCKED', this.game.gfx.W / 2 + p.pose.x, 110, '#5ef0ff');
      o.state = 'recover'; o.t = 0; o.recoverMs = 300; o.lastOutcome = 'blocked';
    } else {
      o.state = 'recover'; o.t = 0; o.recoverMs = 450; o.lastOutcome = 'hit';
    }
    if (dmg > 0) this.playerHit(dmg, out === 'block'); // adds their points; may knock me down
    this.net.send({ t: 'res', id: a.id, out, dmg, hp: Math.max(0, p.hp) });
  }

  knockdownPlayer() {
    // My health ran out: tell the host (who runs the count).
    const p = this.p;
    p.hp = 0;
    if (this.downSent) return;
    this.downSent = true;
    this.incoming = [];
    if (this.host) this.hostKD(this.me);
    else this.net.send({ t: 'kd' });
  }

  receiveResult(m) {
    const a = this.myAtk[m.id];
    delete this.myAtk[m.id];
    const o = this.o;
    if (typeof m.hp === 'number') o.hp = clamp(m.hp, 0, 100);
    if (m.out === 'void') return;
    const dmg = clamp(Number(m.dmg) || 0, 0, 40);
    const side = a ? a.side : 'R';
    const h = this.oppHead();
    if (m.out === 'hit') {
      this.stats.landed++;
      this.points.p += dmg * 10;
      o.combo = (o.combo || 0) + 1;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, o.combo);
      o.flinchT = a && a.kind === 'star' ? 500 : 220;
      o.flinchDir = side === 'L' ? 1 : -1;
      const big = a && (a.kind === 'star' || a.kind === 'counter');
      this.fx.burst(h.x - o.flinchDir * 6, h.y + 4, big ? 14 : 7, ['#ffffff', '#ffd84a'], 1.6, 320);
      this.fx.shake(big ? 7 : 2.5);
      this.sound.sfx(big ? 'bighit' : 'hit');
      this.excite = Math.min(1, this.excite + 0.12);
      if (o.combo >= 3) this.fx.pop(o.combo + ' HITS!', this.game.gfx.W / 2 + 40, 50, '#ffd84a');
    } else if (m.out === 'block') {
      this.stats.blocked++;
      this.points.p += dmg * 10;
      o.blockT = 260;
      o.combo = 0;
      this.sound.sfx('blocked');
      this.fx.burst(h.x + (side === 'L' ? -6 : 6), h.y + 10, 4, ['#cccccc', '#ffffff'], 1.2, 220);
    } else if (m.out === 'dodge') {
      this.points.o += 20;
      o.combo = 0;
      this.sound.sfx('whiff');
      this.fx.pop('MISSED!', this.game.gfx.W / 2, 80, '#ff8a8a');
    } else if (m.out === 'counter') {
      o.combo = 0;
      this.fx.pop('COUNTERED!', this.game.gfx.W / 2, 80, '#ff8a8a');
    }
  }

  // ---------------------------------------------------------- per frame
  update(dt, events, input) {
    const net = this.net, game = this.game;
    for (const m of net.take()) this.onMsg(m);
    this.connLost = (net.status !== 'open' || !net.peer) && !this.theyQuit;
    if (this.connLost && this.phase !== 'over') {
      this.lostT += dt;
      if (this.lostT > 30000 && !this.result) { this.noContest = true; this.finish('lose', 'NO CONTEST'); }
    } else this.lostT = 0;

    // Pause menu: you are "away" while it's open.
    if (this.paused) { this.setAway(true); this.updatePause(events); return; }
    for (const e of events) if (e.type === 'back' || (e.type === 'tap' && e.x > game.gfx.W - 30 && e.y > 26 && e.y < 46)) { this.paused = true; this.pauseSel = 0; game.sound.hush(); return; }

    // Stepping out of the camera's view pauses both players.
    let absent = false;
    if (game.controlMode === 'camera' && (this.phase === 'fight' || this.phase === 'intro')) {
      if (!game.detector.present) { this.absentT += dt; if (this.absentT > 1500) this.absent = true; }
      else if (this.absent) { this.absentT -= dt * 2; if (this.absentT <= 0) { this.absent = false; this.absentT = 0; } }
      else this.absentT = 0;
      absent = this.absent;
    } else this.absent = false;
    this.setAway(absent);
    const frozen = this.away.h || this.away.g || this.connLost;

    this.time += dt;
    this.phaseT += dt;
    this.fx.update(dt);
    this.excite = Math.max(0.15, this.excite - dt / 4000);
    for (const b of this.bubbles) b.t -= dt;
    this.bubbles = this.bubbles.filter(b => b.t > 0);
    if (this.bannerText) { this.bannerText.t -= dt; if (this.bannerText.t <= 0) this.bannerText = null; }

    // my defence (dodges held too long stop counting)
    const s = input.state;
    let def = null;
    if (s.duck) def = 'duck';
    else if (s.lean < 0) def = 'dodgeL';
    else if (s.lean > 0) def = 'dodgeR';
    else if (s.block) def = 'block';
    this.p.defend = def;
    if (def !== this.prevDef) {
      this.defStart = this.time;
      net.send({ t: 'def', d: def });
      if (def && def !== 'block' && this.phase === 'fight') this.sound.sfx('dodge');
    }
    this.prevDef = def;
    if (def) this.evades.push({ t: this.time, kind: def, start: this.defStart });
    while (this.evades.length && this.evades[0].t < this.time - 2000) this.evades.shift();
    if (this.p.hitT > 0) this.p.hitT -= dt;

    // my glove fires after its wind-up
    if (this.cock && this.time >= this.cock.until) {
      this.p.punch = { side: this.cock.side, t: 0, kind: this.cock.kind };
      this.sound.sfx('swing');
      this.cock = null;
    }

    if (this.host) this.hostTick(dt);

    const ph = this.phase;
    if (ph === 'intro') {
      if (this.phaseT < 30 && !this.introSaid) { this.introSaid = true; this.banner('ROUND ' + this.round, 1400, '#ffffff'); this.sound.say(this.round === 3 ? 'Final round!' : 'Round ' + this.round + '!'); }
      if (this.phaseT > 1400 && !this.belled) { this.belled = true; this.sound.sfx('bell'); this.banner('FIGHT!', 800, '#ffd84a'); this.sound.playMusic('fight'); }
    } else if (ph === 'fight') {
      for (const e of events) {
        if (e.type === 'punch') this.myPunch('jab', e.side);
        else if (e.type === 'star') this.myPunch('star', 'R');
      }
      if (!frozen) {
        this.updateIncoming(dt);
        if (!this.host) this.clock = Math.max(0, this.clock - dt);
      }
    } else if (ph === 'playerDown') {
      if (!this.tko) for (const e of events) if (e.type === 'punch' || e.type === 'star') { this.p.mash++; this.sound.sfx('move'); }
      if (!this.tko && !this.upSent && this.p.mash >= this.p.mashNeed && this.count < 10) {
        this.upSent = true;
        this.p.hp = [60, 45, 30][Math.min(this.p.kd - 1, 2)];
        net.send({ t: 'up', hp: this.p.hp });
        if (this.host) this.hostUp(this.me);
      }
    } else if (ph === 'oppDown') {
      if (this.phaseT > 600 && !this.thudded) { this.thudded = true; this.sound.sfx('down'); this.fx.shake(6); }
    } else if (ph === 'break') {
      const go = events.some(e => e.type === 'punch' || e.type === 'star' || e.type === 'confirm' || e.type === 'tap');
      if (go && this.phaseT > 2500 && !this.readySent) {
        this.readySent = true;
        this.sound.sfx('ok');
        if (this.host) this.hs.ready[this.me] = true; else net.send({ t: 'ready' });
      }
    } else if (ph === 'over') {
      if (this.phaseT > 4500 || (this.phaseT > 1500 && events.some(e => e.type === 'tap' || e.type === 'confirm' || e.type === 'star'))) game.endFight(this.result);
    }

    if (this.o.state !== 'down') this.updateOppPose(dt);
    this.updatePlayerPose(dt);
    // their dodges and blocks, mirrored (their left is my right)
    const d = this.theirDef, k = 1 - Math.exp(-dt / 50);
    const tx = d === 'dodgeL' ? 20 : d === 'dodgeR' ? -20 : 0, ty = d === 'duck' ? 22 : 0, tb = d === 'block' ? 1 : 0;
    this.defOff.x += (tx - this.defOff.x) * k; this.defOff.y += (ty - this.defOff.y) * k; this.defOff.b += (tb - this.defOff.b) * k;
  }

  setAway(on) {
    if (on !== this.sentAway) { this.sentAway = on; this.net.send({ t: 'away', on }); }
    this.away[this.me] = on;
  }

  updatePlayerPose(dt) {
    super.updatePlayerPose(dt);
    if (this.cock) { // pull the glove back and down while winding up
      const key = this.cock.side === 'L' ? 'gl' : 'gr';
      const g = this.p.pose[key];
      this.p.pose[key] = { x: g.x * 1.15, y: g.y + 14, s: g.s * 1.08 };
    }
  }

  pauseChoose(i) {
    this.sound.sfx('select');
    if (i === 0) { this.paused = false; this.absent = false; this.absentT = 0; this.setAway(false); }
    else { this.game.sound.stopMusic(); leaveMatch(this.game); this.game.setScene('twoplayer'); }
  }

  draw(g) {
    const o = this.o;
    const saved = o.pose;
    if (this.phase !== 'break' && (this.defOff.x || this.defOff.y || this.defOff.b)) {
      const P = { ...saved, bx: saved.bx + this.defOff.x, hx: saved.hx + this.defOff.x * 0.3, by: saved.by + this.defOff.y };
      if (this.defOff.b > 0.05 && (o.state === 'idle' || o.state === 'recover')) Object.assign(P, blendPose(P, POSES.block, this.defOff.b));
      o.pose = P;
    }
    super.draw(g);
    o.pose = saved;
    const W = g.W, H = g.H;
    if (this.phase === 'break') return;
    if (this.connLost && this.phase !== 'over') {
      g.rect(0, H / 2 - 20, W, 40, 'rgba(0,0,0,0.75)');
      g.otext('RECONNECTING...', W / 2, H / 2 - 14, '#ffd84a', 2, 'center');
      g.stext('WAITING FOR ' + this.opp.name, W / 2, H / 2 + 6, '#ffffff', 1, 'center');
    } else if (this.away[this.them] && !this.absent && !this.paused && (this.phase === 'fight' || this.phase === 'intro')) {
      g.rect(0, H / 2 - 20, W, 40, 'rgba(0,0,0,0.7)');
      g.otext('PAUSED', W / 2, H / 2 - 14, '#ffd84a', 2, 'center');
      g.stext(this.opp.name + ' STEPPED AWAY', W / 2, H / 2 + 6, '#ffffff', 1, 'center');
    }
    if (this.phase === 'break') return;
    if (this.net.rtt) g.text(Math.round(this.net.rtt) + 'MS', 4, H - 9, this.net.rtt > 250 ? '#ff8a8a' : '#666666');
  }
}

export class VersusScene extends FightScene {
  enter() {
    const m = this.game.match;
    if (!m) { this.game.setScene('menu'); return; }
    this.fight = new VersusFight(this.game, m);
    this.game.sound.stopMusic();
    this.setupTouch();
  }
}

// ------------------------------------------------------------------ Box online: results
export class VsResultsScene {
  constructor(game) { this.game = game; }
  enter(res) {
    const game = this.game, m = game.match;
    this.res = res; this.t = 0;
    this.game.input.touchButtons = [];
    this.win = res.outcome === 'win';
    const r = game.save.records;
    r.lifetimePunches += res.stats.thrown; r.lifetimeLanded += res.stats.landed; r.lifetimeDodges += res.stats.dodges;
    game.persist();
    this.items = [];
    if (m && m.net.status !== 'closed' && res.method !== 'FORFEIT' && res.method !== 'NO CONTEST') this.items.push({ label: 'REMATCH!', act: () => this.askAgain() });
    this.items.push({ label: 'LEAVE', act: () => { leaveMatch(game); game.setScene('twoplayer'); } });
    this.nav = new Nav(this.items.length);
    this.wantAgain = false;
    game.sound.playMusic(this.win ? 'title' : 'menu');
  }
  askAgain() {
    const m = this.game.match;
    this.wantAgain = true;
    m.again[m.net.letter] = true;
    m.net.send({ t: 'again' });
    this.maybeRestart();
  }
  maybeRestart() {
    const m = this.game.match;
    if (m && m.host && m.again.h && m.again.g) {
      const msg = { t: 'start', mode: m.mode, opp: m.opp.id, diff: m.diff, secs: m.secs };
      m.net.send(msg);
      beginMatch(this.game, msg);
    }
  }
  update(dt, events) {
    this.t += dt;
    const m = this.game.match, g = this.game.gfx;
    if (m) {
      const msgs = m.net.take();
      for (const msg of msgs) {
        if (msg.t === 'again') { m.again[m.net.other] = true; this.maybeRestart(); }
        else if (msg.t === 'start' && !m.host) { requeue(m.net, msgs, msg); beginMatch(this.game, msg); return; }
        else if (msg.t === 'quit') { this.theyLeft = true; this.items = this.items.filter(i => i.label !== 'REMATCH!'); this.nav = new Nav(this.items.length); }
      }
      if (this.game.match !== m) return;
    }
    this.buttons = this.items.map((it, i) => ({ x: Math.round(g.W * 0.56), y: 120 + i * 22, w: Math.round(g.W * 0.4), h: 18, label: it.label }));
    if (this.t < 900) return;
    for (const e of events) {
      const i = this.nav.handle(e, this.game, this.buttons);
      if (i >= 0) { this.items[i].act(); return; }
    }
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, res = this.res, s = res.stats, game = this.game, m = game.match;
    menuBg(g, t, this.win ? '#1a1406' : '#140a2c', this.win ? '#3a2a08' : '#2a1250');
    const oppName = res.opp.name;
    if (this.win) goldTitle(g, res.method === 'FORFEIT' ? 'YOU WIN!' : res.method === 'DECISION' ? 'YOU WIN!' : 'KNOCKOUT!', W / 2, 6, 3);
    else g.otext(res.method === 'NO CONTEST' ? 'NO CONTEST' : 'GOOD FIGHT!', W / 2, 6, '#ff8a8a', 3, 'center');
    const line = res.method === 'FORFEIT' ? oppName + ' LEFT THE MATCH' : res.method === 'NO CONTEST' ? 'THE CONNECTION WAS LOST' : (this.win ? 'BEAT ' : 'LOST TO ') + oppName + ' BY ' + res.method;
    g.text(line, W / 2, 32, '#ffffff', 1, 'center');
    const rows = [['PUNCHES THROWN', s.thrown], ['PUNCHES LANDED', s.landed], ['DODGES', s.dodges], ['STARS EARNED', s.stars], ['BEST COMBO', s.maxCombo], ['KNOCKDOWNS', s.kdGiven], ['POINTS', res.points.p + ' - ' + res.points.o]];
    rows.forEach(([a, b], i) => { g.text(a, 12, 48 + i * 10, '#aaaaaa'); g.text(String(b), 140, 48 + i * 10, '#ffd84a', 1, 'right'); });
    const rx = Math.round(W * 0.56);
    if (m) {
      const theirs = m.again[m.net.other], mine = this.wantAgain;
      const msg = this.theyLeft ? oppName + ' LEFT.' : mine && !theirs ? 'WAITING FOR ' + oppName + '...' : theirs && !mine ? oppName + ' WANTS A REMATCH!' : '';
      if (msg) g.paragraph(msg, rx, 60, W - rx - 8, theirs ? '#8dff6a' : '#ffffff');
    }
    this.buttons && this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    hintLine(g, game.controlMode === 'camera' ? 'PUNCH TO MOVE   FIST UP HIGH TO PICK' : 'TAP A BUTTON');
  }
}

// ------------------------------------------------------------------ Race online
// Called by FightScene while racing: share progress, read the other player's.
function raceTick(scene, dt) {
  const game = scene.game, m = game.match, f = scene.fight;
  if (!m) return;
  for (const msg of m.net.take()) {
    if (msg.t === 'prog') m.theirProg = msg;
    else if (msg.t === 'done') {
      m.theirResult = msg.r;
      if (f.phase !== 'over') f.banner((m.them ? m.them.name : 'THEY') + ' FINISHED!', 1600, msg.r && msg.r.outcome === 'win' ? '#ff9a3a' : '#5ef0ff');
    } else if (msg.t === 'quit') m.theirQuit = true;
  }
  scene.raceT = (scene.raceT || 0) + dt;
  if (scene.raceT > 400) {
    scene.raceT = 0;
    m.net.send({ t: 'prog', hp: Math.max(0, f.o.hp) / f.o.maxHp, kd: f.o.kd, round: f.round, myhp: Math.max(0, f.p.hp) / 100, ph: f.phase });
  }
}
function drawRace(g, scene) {
  const m = scene.game.match, f = scene.fight;
  if (!m || f.phase === 'break') return;
  const W = g.W, x = Math.round(W / 2) - 50, y = 30;
  g.rect(x - 2, y - 1, 104, 19, 'rgba(0,0,0,0.6)');
  const name = m.them ? m.them.name : 'PLAYER 2';
  const pr = m.theirProg;
  g.text(m.theirQuit ? name + ' LEFT' : m.theirResult ? name + ': ' + (m.theirResult.outcome === 'win' ? 'DONE!' : 'LOST') : name + (pr ? ' RD ' + pr.round : ''), x, y, '#5ef0ff');
  // their opponent's health: lower means they're closer to winning
  const frac = m.theirResult ? (m.theirResult.outcome === 'win' ? 0 : 1) : pr ? pr.hp : 1;
  g.rect(x, y + 10, 100, 5, '#3a1010');
  g.rect(x, y + 10, Math.round(100 * clamp(frac, 0, 1)), 5, '#ff9a3a');
  if (pr) for (let i = 0; i < (pr.kd || 0); i++) g.rect(x + 102 - (i + 1) * 6, y, 4, 4, '#ff4a4a');
}

export class RaceResultsScene {
  constructor(game) { this.game = game; }
  enter(res) {
    const game = this.game, m = game.match;
    this.t = 0;
    this.game.input.touchButtons = [];
    this.mine = { outcome: res.outcome, method: res.method, time: Math.round(res.time), points: res.points.p, landed: res.stats.landed };
    const r = game.save.records;
    r.lifetimePunches += res.stats.thrown; r.lifetimeLanded += res.stats.landed; r.lifetimeDodges += res.stats.dodges;
    game.persist();
    if (m) { m.myResult = this.mine; m.net.send({ t: 'done', r: this.mine }); }
    this.items = [];
    if (m) this.items.push({ label: 'RACE AGAIN', act: () => this.askAgain() });
    this.items.push({ label: 'LEAVE', act: () => { leaveMatch(game); game.setScene('twoplayer'); } });
    this.nav = new Nav(this.items.length);
    this.wantAgain = false;
    this.announced = false;
    game.sound.playMusic('menu');
  }
  askAgain() {
    const m = this.game.match;
    this.wantAgain = true;
    m.again[m.net.letter] = true;
    m.net.send({ t: 'again' });
    this.maybeRestart();
  }
  maybeRestart() {
    const m = this.game.match;
    if (m && m.host && m.again.h && m.again.g) {
      const msg = { t: 'start', mode: 'race', opp: m.opp.id, diff: m.diff, secs: m.secs };
      m.net.send(msg);
      beginMatch(this.game, msg);
    }
  }
  update(dt, events) {
    this.t += dt;
    const game = this.game, m = game.match, g = game.gfx;
    if (m) {
      const msgs = m.net.take();
      for (const msg of msgs) {
        if (msg.t === 'done') m.theirResult = msg.r;
        else if (msg.t === 'prog') m.theirProg = msg;
        else if (msg.t === 'again') { m.again[m.net.other] = true; this.maybeRestart(); }
        else if (msg.t === 'start' && !m.host) { requeue(m.net, msgs, msg); beginMatch(game, msg); return; }
        else if (msg.t === 'quit') m.theirQuit = true;
      }
      if (game.match !== m) return;
      if (m.theirResult && !this.announced) {
        this.announced = true;
        const won = rank(this.mine) >= rank(m.theirResult);
        game.sound.playMusic(won ? 'win' : 'lose');
        game.sound.say(won ? `${game.spokenName} wins the race!` : `${m.them.spoken} wins the race!`);
      }
    }
    this.buttons = this.items.map((it, i) => ({ x: Math.round(g.W * 0.56), y: 130 + i * 22, w: Math.round(g.W * 0.4), h: 18, label: it.label }));
    if (this.t < 900) return;
    for (const e of events) {
      const i = this.nav.handle(e, game, this.buttons);
      if (i >= 0) { this.items[i].act(); return; }
    }
  }
  draw(g) {
    const W = g.W, t = this.t, game = this.game, m = game.match;
    const theirs = m && m.theirResult;
    const won = theirs ? rank(this.mine) >= rank(theirs) : null;
    menuBg(g, t, won ? '#1a1406' : '#140a2c', won ? '#3a2a08' : '#2a1250');
    if (won === null) g.otext('WAITING...', W / 2, 6, '#ffffff', 3, 'center');
    else if (won) goldTitle(g, 'YOU WIN THE RACE!', W / 2, 8, 2);
    else g.otext((m.them.name + ' WINS!').slice(0, 18), W / 2, 8, '#5ef0ff', 2, 'center');
    const opp = m ? m.opp : null;
    if (opp) g.text('RACE AGAINST ' + opp.name, W / 2, 30, '#aaaaaa', 1, 'center');
    const col = (x, name, r, prog) => {
      g.panel(x, 42, Math.round(W / 2) - 16, 66, 'rgba(15,8,35,0.92)', '#5ef0ff');
      g.otext(name, x + 6, 48, '#ffffff', 1);
      if (r) {
        g.paragraph(describe(r), x + 6, 62, Math.round(W / 2) - 28, r.outcome === 'win' ? '#8dff6a' : '#ff8a8a');
        g.text('POINTS ' + r.points, x + 6, 88, '#ffd84a');
        g.text('LANDED ' + r.landed, x + 6, 98, '#ffd84a');
      } else if (m && m.theirQuit) g.text('LEFT THE MATCH', x + 6, 64, '#ff8a8a');
      else g.paragraph('STILL FIGHTING...' + (prog ? ' ROUND ' + prog.round : ''), x + 6, 64, Math.round(W / 2) - 28, '#ffffff');
    };
    col(8, game.playerName, this.mine);
    col(Math.round(W / 2) + 8, m && m.them ? m.them.name : 'PLAYER 2', theirs, m && m.theirProg);
    if (m) {
      const tA = m.again[m.net.other];
      const msg = this.wantAgain && !tA ? 'WAITING FOR ' + m.them.name + '...' : tA && !this.wantAgain ? m.them.name + ' WANTS TO RACE AGAIN!' : '';
      if (msg) g.text(msg, 10, 116, tA ? '#8dff6a' : '#ffffff');
    }
    this.buttons && this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    hintLine(g, game.controlMode === 'camera' ? 'PUNCH TO MOVE   FIST UP HIGH TO PICK' : 'TAP A BUTTON');
  }
}

// ------------------------------------------------------------------ Take turns (one device)
export class TurnsScene {
  constructor(game) { this.game = game; this.p2 = null; this.oppIdx = 0; }
  enter(arg) {
    const game = this.game;
    this.t = 0;
    game.input.touchButtons = [];
    leaveMatch(game);
    if (arg && arg.result) { this.onResult(arg.result); return; }
    this.stage = 'setup';
    this.results = [null, null];
    if (!this.p2) {
      const fm = FAMILY.find(m => m.name === game.coachName && m.id !== game.save.settings.family);
      this.p2 = { name: game.coachName, fam: fm ? fm.id : '', outfit: (game.save.settings.outfit + 4) % OUTFITS.length, gloves: (game.save.settings.gloves + 4) % GLOVES.length };
    }
    this.nav = new Nav(5);
    game.sound.playMusic('menu');
  }
  players() {
    const s = this.game.save.settings;
    const fm = familyMember(this.p2.fam);
    const p2look = makeLook({ ...s, family: this.p2.fam || '', outfit: this.p2.outfit, gloves: this.p2.gloves, hairStyle: 4, hairColor: 1 });
    return [
      { name: this.game.playerName, spoken: this.game.spokenName, look: this.game.look, frontLook: this.game.frontLook, nick: this.game.nickname },
      { name: this.p2.name, spoken: fm && fm.name === this.p2.name ? fm.spoken : this.p2.name.toLowerCase(), look: p2look, frontLook: { ...p2look }, nick: fm ? fm.nick : '' },
    ];
  }
  // Step player 2 through the family, then a few custom colour sets.
  nextP2Look() {
    const p2 = this.p2, ids = FAMILY.map(m => m.id);
    const i = ids.indexOf(p2.fam);
    if (i >= 0 && i < ids.length - 1) p2.fam = ids[i + 1];
    else if (i === ids.length - 1) { p2.fam = ''; p2.outfit = 0; p2.gloves = 3; p2.name = 'PLAYER 2'; }
    else if (p2.outfit < 3) { p2.outfit++; p2.gloves = (p2.gloves + 3) % GLOVES.length; }
    else p2.fam = ids[0];
    const fm = familyMember(p2.fam);
    if (fm) p2.name = fm.name;
  }
  startTurn(i) {
    const game = this.game;
    this.turn = i;
    const pl = this.players()[i];
    game.as = pl;
    game.look = pl.look; game.frontLook = pl.frontLook;
    game.matchHook = res => { game.as = null; game.settingsChanged(); game.setScene('turns', { result: res }); };
    game.setScene('intro', { opp: OPPONENTS[this.oppIdx] });
  }
  onResult(res) {
    this.results[this.turn] = { outcome: res.outcome, method: res.method, time: Math.round(res.time), points: res.points.p, landed: res.stats.landed };
    const r = this.game.save.records;
    r.lifetimePunches += res.stats.thrown; r.lifetimeLanded += res.stats.landed; r.lifetimeDodges += res.stats.dodges;
    this.game.persist();
    this.game.matchHook = null;
    this.stage = this.turn === 0 ? 'pass' : 'final';
    this.nav = new Nav(this.stage === 'pass' ? 2 : 3);
    if (this.stage === 'final') {
      const w = rank(this.results[0]) >= rank(this.results[1]) ? 0 : 1;
      this.winner = w;
      this.game.sound.playMusic('win');
      this.game.sound.say(this.players()[w].spoken + ' wins!');
    } else this.game.sound.playMusic('menu');
  }
  update(dt, events) {
    this.t += dt;
    const game = this.game, g = game.gfx, W = g.W, H = g.H;
    let items;
    if (this.stage === 'setup') {
      items = [
        { label: 'P2: ' + this.p2.name, act: () => { const n = ask('Player 2 name:', this.p2.name); if (n) this.p2.name = n.toUpperCase().replace(/[^A-Z0-9 .'!-]/g, '').slice(0, 14) || this.p2.name; } },
        { label: 'P2 LOOK: ' + (familyMember(this.p2.fam) ? familyMember(this.p2.fam).short : 'COLORS ' + (this.p2.outfit + 1)), act: () => this.nextP2Look() },
        { label: '< ' + OPPONENTS[this.oppIdx].name + ' >', act: () => { this.oppIdx = (this.oppIdx + 1) % OPPONENTS.length; } },
        { label: 'START: ' + game.playerName + ' FIRST', act: () => this.startTurn(0) },
        { label: 'BACK', act: () => game.setScene('twoplayer') },
      ];
    } else if (this.stage === 'pass') {
      items = [
        { label: this.p2.name + ': GO!', act: () => this.startTurn(1) },
        { label: 'QUIT', act: () => game.setScene('twoplayer') },
      ];
    } else {
      items = [
        { label: 'PLAY AGAIN', act: () => { this.results = [null, null]; this.startTurn(0); } },
        { label: 'CHANGE OPPONENT', act: () => { this.stage = 'setup'; this.nav = new Nav(5, 2); } },
        { label: 'DONE', act: () => game.setScene('twoplayer') },
      ];
    }
    this.items = items;
    const bw = Math.min(160, Math.round(W * 0.5));
    const y0 = this.stage === 'setup' ? 36 : H - 24 - items.length * 21;
    this.buttons = items.map((it, i) => ({ x: this.stage === 'setup' ? 10 : W - bw - 10, y: y0 + i * 21, w: bw, h: 17, label: it.label }));
    if (this.t < 500) return;
    for (const e of events) {
      if (e.type === 'back') { game.setScene('twoplayer'); return; }
      if (this.stage === 'setup' && this.nav.sel === 2 && e.type === 'nav' && (e.dir === 'left' || e.dir === 'right')) {
        this.oppIdx = (this.oppIdx + (e.dir === 'left' ? OPPONENTS.length - 1 : 1)) % OPPONENTS.length; game.sound.sfx('move'); continue;
      }
      const i = this.nav.handle(e, game, this.buttons);
      if (i >= 0) { items[i].act(); return; }
    }
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, game = this.game;
    menuBg(g, t);
    const pl = this.players();
    if (this.stage === 'setup') {
      g.otext('TAKE TURNS', 10 + Math.min(160, Math.round(W * 0.5)) / 2, 6, '#ffd84a', 2, 'center');
      const rx = Math.round(W * 0.77);
      portrait(g, pl[0].frontLook, rx - 32, 62, 0.62, t, 'grin');
      portrait(g, pl[1].frontLook, rx + 32, 62, 0.62, t + 300, 'grin');
      g.otext('VS', rx, 60, '#ff4fa3', 1, 'center');
      g.text('P1 ' + pl[0].name, rx - 32, 100, '#ffffff', 1, 'center');
      g.text('P2 ' + pl[1].name, rx + 32, 100, '#ffffff', 1, 'center');
      g.paragraph('BOTH FIGHT ' + OPPONENTS[this.oppIdx].name + '. FASTEST KNOCKOUT WINS. NO KO? MOST POINTS WINS.', Math.round(W * 0.56), 116, W - Math.round(W * 0.56) - 8, '#aaaaaa');
    } else if (this.stage === 'pass') {
      g.otext('PASS TO PLAYER 2!', W / 2, 8, '#ffd84a', 2, 'center');
      g.text(pl[0].name + ': ' + describe(this.results[0]), 12, 36, '#8dff6a');
      g.text('POINTS: ' + this.results[0].points, 12, 46, '#ffd84a');
      portrait(g, pl[1].frontLook, Math.round(W * 0.25), 100, 0.8, t, 'grin');
      g.paragraph(pl[1].name + ', STAND 6-8 FEET FROM THE CAMERA, THEN PICK GO!', Math.round(W * 0.45), 64, W - Math.round(W * 0.45) - 10, '#ffffff');
    } else {
      const w = this.winner;
      goldTitle(g, (pl[w].name + ' WINS!').slice(0, 16), W / 2, 6, 2);
      [0, 1].forEach(i => {
        const x = 10 + i * Math.round(W / 4 + 10), r = this.results[i];
        g.text(pl[i].name, x, 36, i === w ? '#ffd84a' : '#ffffff');
        g.paragraph(describe(r), x, 46, Math.round(W / 4), r.outcome === 'win' ? '#8dff6a' : '#ff8a8a');
        g.text('POINTS ' + r.points, x, 72, '#aaaaaa');
        g.text('LANDED ' + r.landed, x, 82, '#aaaaaa');
      });
      portrait(g, pl[w].frontLook, Math.round(W * 0.25), 128, 0.55, t, 'grin');
    }
    this.buttons && this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    hintLine(g, game.controlMode === 'camera' ? 'L PUNCH: UP  R PUNCH: DOWN  FIST UP HIGH: PICK' : 'TAP A BUTTON');
  }
}
