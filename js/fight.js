// The fight: opponent AI, attacks and tells, dodging, countering,
// star punches, knockdowns, rounds, and the corner between rounds.
import { basePose, blendPose, sideG, ATTACK_FRAMES, POSES, drawBoxer, drawBoxerDown, drawGloveOnly, drawPlayerBack, playerPose, drawArena, Effects, drawStar, drawDizzy } from './art.js';
import { ATTACK_INFO, DIFFICULTY, fill } from './opponents.js';
import { bubble, clamp, lerp, ease, rand, pick } from './gfx.js';
import { COACH_LOOK } from './config.js';

const ROUNDS = 3;
const NECK_Y = 72;      // where the opponent's neck sits on screen
const OPP_S = 1.2;      // opponent drawing scale
const PLAYER_S = 0.9;   // player drawing scale (seen from behind)
const PLAYER_DROP = 8;  // push the player lower on screen

export class Fight {
  constructor(game, opp) {
    this.game = game;
    this.opp = opp;
    const st = game.save.settings;
    const race = game.match && game.match.mode === 'race' ? game.match : null; // online race: both use the host's settings
    this.diff = DIFFICULTY[race ? race.diff : st.difficulty] || DIFFICULTY.NORMAL;
    this.tv = !!st.tvMode;
    this.grace = 150 + (this.tv ? 170 : 0);
    this.pre = 340 + (this.tv ? 80 : 0);
    this.roundMs = (race ? race.secs : st.roundSecs) * 1000;
    this.hints = st.hints;
    this.fx = new Effects();
    this.time = 0;
    this.round = 1;
    this.roundStart = 0;
    this.clock = this.roundMs;
    this.phase = 'intro';
    this.phaseT = 0;
    this.p = { hp: 100, stars: 0, kd: 0, kdRound: 0, hitT: 0, punch: null, pose: playerPose(), defend: null, mash: 0, mashNeed: 10 };
    this.o = {
      hp: opp.hp, maxHp: opp.hp, kd: 0, state: 'idle', t: 0, timer: 1700, step: null, seq: null, seqI: 0,
      flinchT: 0, flinchDir: 1, blockT: 0, pressure: 0, openMs: 0, combo: 0, lastSpecial: {}, pose: basePose(),
      recoverMs: 600, lastOutcome: null,
    };
    this.o.pose.eyes = opp.defaultEyes || 'open';
    this.stats = { thrown: 0, landed: 0, blocked: 0, dodges: 0, hitsTaken: 0, stars: 0, starPunches: 0, kdGiven: 0, kdTaken: 0, maxCombo: 0 };
    this.points = { p: 0, o: 0 };
    this.evades = [];
    this.bubbles = [];
    this.bannerText = null;
    this.paused = false;
    this.pauseSel = 0;
    this.absent = false;
    this.absentT = 0;
    this.excite = 0.2;
    this.count = 0;
    this.result = null;
    this.prevDef = null;
    this.tipIndex = 0;
    this.ctx = { name: game.playerName, coach: game.coachName };
  }

  // ------------------------------------------------------------ helpers
  get sound() { return this.game.sound; }
  say(text, ms = 1600) { this.bubbles = [{ text: fill(text, this.ctx), t: ms }]; }
  banner(text, ms = 1100, color = '#ffd84a') { this.bannerText = { text, t: ms, max: ms, color }; }
  idleTime() {
    const [a, b] = this.opp.idle;
    const roundF = [1, 0.88, 0.78][this.round - 1] || 0.78;
    const hpF = this.o.hp < this.o.maxHp * 0.35 ? 0.85 : 1;
    return rand(a, b) * this.diff.idle * roundF * hpF;
  }
  roundElapsed() { return this.roundMs - this.clock; }
  oppHead() {
    const pose = this.o.pose;
    return { x: this.game.gfx.W / 2 + (pose.bx + pose.hx) * OPP_S, y: NECK_Y + (pose.by - 16 + pose.hy) * OPP_S };
  }

  // ------------------------------------------------------------ opponent moves
  chooseMove() {
    const o = this.o, opp = this.opp;
    const avail = opp.moves.filter(m => {
      if (!m.seq) return true;
      if ((m.minRound || 1) > this.round) return false;
      if (m.minTime && this.round === 1 && this.roundElapsed() < m.minTime) return false;
      const last = o.lastSpecial[m.name];
      return last === undefined || this.time - last > (m.cooldown || 10000);
    });
    let total = 0;
    for (const m of avail) total += m.w;
    let r = Math.random() * total, m = avail[0];
    for (const mm of avail) { r -= mm.w; if (r <= 0) { m = mm; break; } }
    if (m.seq) {
      o.lastSpecial[m.name] = this.time;
      return { name: m.name, steps: m.seq.map(s => ({ ...s })) };
    }
    return { name: null, steps: [{ type: m.type, tell: m.tell, fx: m.fx, say: m.say, sayPick: m.sayPick }] };
  }

  startStep() {
    const o = this.o;
    const st = o.seq.steps[o.seqI];
    st.side = this.opp.oneHand || st.side || (Math.random() < 0.5 ? 'L' : 'R');
    const roundF = [1, 0.94, 0.88][this.round - 1] || 0.88;
    st.tellMs = Math.max(360, st.tell * this.diff.tell * roundF * (this.tv ? 1.12 : 1));
    st.travel = st.travel || ATTACK_INFO[st.type].travel;
    st.feint = !!(this.opp.feint && this.round >= 2 && o.seqI === 0 && !o.seq.name && Math.random() < this.opp.feint);
    o.state = 'tell';
    o.t = 0;
    o.step = st;
    this.sound.sfx(ATTACK_INFO[st.type].sfx);
    const extra = { kiss: 'kiss', beep: 'robot', arr: 'arr', yawn: 'yawn', spark: 'zap', storm: 'zap', countdown: 'robot', giggle: 'giggle', tongue: 'giggle', sip: 'sip', puff: 'puff', sarge: 'arr', momlook: 'tell2', glint: 'flash' }[st.fx];
    if (extra) this.sound.sfx(extra);
    if (st.sayPick) this.say(pick(st.sayPick), Math.min(2600, st.tellMs + 900));
    else if (st.say) this.say(st.say, Math.min(1500, st.tellMs + 300));
    if (st.fx === 'count') { st.counted = 0; }
  }

  resolveAttack() {
    const o = this.o, p = this.p, st = o.step;
    const info = ATTACK_INFO[st.type];
    const impact = o.strikeAt + st.travel;
    const from = impact - this.pre, to = impact + this.grace;
    const evaded = this.evades.some(e => e.t >= from && e.t <= to && info.evade.includes(e.kind));
    const blocked = !evaded && this.evades.some(e => e.t >= impact - 180 && e.t <= to && e.kind === 'block');
    const last = o.seqI >= o.seq.steps.length - 1;
    if (evaded) {
      this.stats.dodges++;
      this.points.p += 20;
      this.sound.sfx('whiff');
      if (Math.random() < 0.35) this.fx.pop(pick(['NICE!', 'SMOOTH!', 'MISSED!', 'TOO FAST!']), this.game.gfx.W / 2 + p.pose.x, 120, '#8dff6a');
      if (!last) { o.seqI++; o.state = 'gap'; o.t = 0; return; }
      const full = o.seq.steps.length > 1 || !!o.seq.name;
      o.state = 'vulnerable';
      o.t = 0;
      o.whiff = true;
      o.openMs = this.opp.open * this.diff.open * (full ? 1.5 : 1) * (this.tv ? 1.12 : 1);
      o.combo = 0;
      o.perfectGiven = false;
      if (full) this.banner('WIDE OPEN!', 900, '#8dff6a');
    } else if (blocked) {
      const dmg = Math.round((st.dmg || info.dmg) * this.opp.power * this.diff.dmg * info.blockMult);
      this.sound.sfx('blocked');
      this.fx.pop('BLOCKED', this.game.gfx.W / 2 + p.pose.x, 110, '#5ef0ff');
      if (dmg > 0) this.playerHit(dmg, true);
      if (this.phase !== 'fight') return;
      if (!last) { o.seqI++; o.state = 'gap'; o.t = 0; return; }
      o.state = 'recover'; o.t = 0; o.recoverMs = 450; o.lastOutcome = 'blocked';
    } else {
      const dmg = Math.round((st.dmg || info.dmg) * this.opp.power * this.diff.dmg);
      this.playerHit(dmg, false);
      if (this.phase !== 'fight') return;
      if (!last) { o.seqI++; o.state = 'gap'; o.t = 0; return; }
      o.state = 'recover'; o.t = 0; o.recoverMs = 750; o.lastOutcome = 'hit';
      if (Math.random() < 0.35) this.say(pick(this.opp.taunts), 1500);
    }
  }

  // ------------------------------------------------------------ player actions
  playerPunch(side) {
    const p = this.p, o = this.o;
    if (p.hitT > 0) return;
    if (p.punch && p.punch.t < 170) return;
    p.punch = { side, t: 0, kind: 'jab' };
    this.stats.thrown++;
    this.sound.sfx('swing');
    if (o.state === 'down') return;
    switch (o.state) {
      case 'vulnerable': {
        this.landHit(side, 4 + Math.min(o.combo, 3), 'open');
        o.combo++;
        this.stats.maxCombo = Math.max(this.stats.maxCombo, o.combo);
        if (o.combo >= 3) this.fx.pop(o.combo + ' HITS!', this.game.gfx.W / 2 + 40, 50, '#ffd84a');
        if (!o.perfectGiven && o.t < 450 && !o.glitch) { o.perfectGiven = true; this.giveStar('PERFECT!'); }
        return;
      }
      case 'tell': {
        const prog = o.t / o.step.tellMs;
        if (prog >= 0.55 && !o.step.feint && !o.step.spoiled) { this.counter(side); return; }
        o.step.spoiled = true; // punching too early (or mashing) gives away the counter
        this.blockedPunch(side);
        return;
      }
      case 'strike':
        if (o.t < 70 && !o.step.spoiled) { this.counter(side); return; }
        this.blockedPunch(side);
        return;
      case 'gap': case 'recover':
        this.blockedPunch(side);
        return;
      default: { // idle
        const bc = clamp(this.opp.block + this.diff.block + (this.round - 1) * 0.04, 0.1, 0.9);
        if (Math.random() < bc) { this.blockedPunch(side); o.pressure += 1; }
        else { this.landHit(side, 2, 'jab'); o.pressure += 1.4; }
        if (o.pressure >= 4 && o.state === 'idle') { o.pressure = 0; o.timer = 0; this.forceCounter = true; }
      }
    }
  }

  counter(side) {
    const o = this.o;
    this.landHit(side, 8, 'counter');
    if (this.phase !== 'fight') return;
    this.giveStar('COUNTER!');
    o.state = 'vulnerable'; o.t = 0; o.whiff = false;
    o.openMs = 950 * this.diff.open;
    o.combo = 1; o.perfectGiven = true;
  }

  starPunch() {
    const p = this.p, o = this.o;
    if (p.hitT > 0) return;
    if (p.stars <= 0) { this.playerPunch(this.lastSide === 'L' ? 'R' : 'L'); this.lastSide = this.lastSide === 'L' ? 'R' : 'L'; return; }
    if (o.state === 'down' || (o.state === 'strike' && o.t > 70)) return;
    p.punch = { side: 'R', t: 0, kind: 'star' };
    const stars = p.stars;
    p.stars = 0;
    this.stats.thrown++;
    this.stats.starPunches++;
    this.sound.sfx('starpunch');
    this.fx.flash('#ffffff', 0.7);
    this.fx.shake(7);
    const h = this.oppHead();
    this.fx.burst(h.x, h.y, 30, ['#ffd84a', '#ffffff', '#ff4f9a'], 2.6, 600);
    this.fx.pop(stars >= 3 ? 'SUPER STAR PUNCH!' : 'STAR PUNCH!', this.game.gfx.W / 2, 44, '#ffd84a', 2, 1100);
    this.landHit('R', 10 + 10 * stars, 'star');
    if (this.phase === 'fight' && o.state !== 'down') {
      o.state = 'vulnerable'; o.t = 0; o.whiff = false; o.openMs = 900; o.combo = 0; o.perfectGiven = true; o.seq = null;
    }
  }

  landHit(side, dmg, kind) {
    const o = this.o;
    o.hp -= dmg;
    this.stats.landed++;
    this.points.p += dmg * 10;
    o.flinchT = kind === 'star' ? 500 : 220;
    o.flinchDir = side === 'L' ? 1 : -1;
    const h = this.oppHead();
    this.fx.burst(h.x - o.flinchDir * 6, h.y + 4, kind === 'jab' ? 6 : 12, ['#ffffff', '#ffd84a'], 1.6, 320);
    this.fx.shake(kind === 'star' ? 8 : 2.5);
    this.sound.sfx(kind === 'star' ? 'bighit' : 'hit');
    this.excite = Math.min(1, this.excite + 0.12);
    if (kind !== 'jab' && Math.random() < 0.08) this.say(pick(this.opp.hurt), 1300);
    if (o.hp <= 0) this.knockdownOpp();
  }

  blockedPunch(side) {
    const o = this.o;
    this.stats.blocked++;
    o.blockT = 260;
    this.sound.sfx('blocked');
    const h = this.oppHead();
    this.fx.burst(h.x + (side === 'L' ? -6 : 6), h.y + 10, 4, ['#cccccc', '#ffffff'], 1.2, 220);
  }

  giveStar(label) {
    const p = this.p;
    if (p.stars < 3) { p.stars++; this.stats.stars++; }
    this.sound.sfx('star');
    this.fx.pop('* ' + label, this.game.gfx.W / 2 + p.pose.x, 112, '#ffd84a');
  }

  playerHit(dmg, light) {
    const p = this.p;
    p.hp -= dmg;
    p.hitT = light ? 200 : 450;
    this.stats.hitsTaken++;
    this.points.o += dmg * 10;
    this.sound.sfx('hurt');
    this.fx.shake(light ? 3 : 8);
    this.fx.flash('#ff2a2a', light ? 0.2 : 0.45);
    if (!light && p.stars > 0) { p.stars--; this.fx.pop('-*', 30, 30, '#ff6060'); }
    if (p.hp <= 0) this.knockdownPlayer();
  }

  knockdownOpp() {
    const o = this.o, opp = this.opp;
    o.hp = 0;
    o.kd++;
    this.stats.kdGiven++;
    this.points.p += 100;
    o.state = 'down'; o.t = 0; o.seq = null; o.step = null;
    this.phase = 'oppDown'; this.phaseT = 0; this.count = 0;
    this.kdFinal = o.kd >= opp.kdToKO;
    this.getUpAt = this.kdFinal ? 99 : opp.getUp[Math.min(o.kd - 1, opp.getUp.length - 1)] + (Math.random() < 0.5 ? 0 : 1);
    this.sound.sfx('bighit');
    this.sound.sfx('cheer');
    this.fx.shake(10);
    this.excite = 1;
    this.banner('DOWN!', 1200, '#ffd84a');
    this.bubbles = [];
  }

  knockdownPlayer() {
    const p = this.p, o = this.o;
    p.hp = 0;
    p.kd++;
    p.kdRound++;
    p.punch = null;
    this.stats.kdTaken++;
    this.points.o += 100;
    this.phase = 'playerDown'; this.phaseT = 0; this.count = 0;
    p.mash = 0;
    const easy = this.game.save.settings.difficulty === 'EASY';
    p.mashNeed = Math.round([10, 14, 18][Math.min(p.kd - 1, 2)] * (easy ? 0.7 : 1));
    o.state = 'cheer'; o.t = 0; o.seq = null;
    this.say(pick(this.opp.taunts), 2000);
    this.sound.sfx('down');
    this.fx.shake(12);
    this.tko = p.kdRound >= 3;
  }

  finish(outcome, method) {
    if (this.phase === 'over') return;
    this.phase = 'over'; this.phaseT = 0;
    this.result = { outcome, method, stats: { ...this.stats }, points: { ...this.points }, round: this.round, time: this.time, opp: this.opp };
    const name = this.game.spokenName;
    if (outcome === 'win') {
      this.game.sound.playMusic('win');
      this.banner(method === 'DECISION' ? 'YOU WIN!' : method === 'TKO' ? 'T.K.O.!' : 'K.O.!', 3000, '#ffd84a');
      this.sound.sfx('cheer');
      this.sound.say(method === 'DECISION' ? `The winner, by decision... ${name}!` : `Knockout! The winner... ${name}!`);
      this.fx.confetti(this.game.gfx.W, 70);
      this.excite = 1;
    } else {
      this.game.sound.playMusic('lose');
      this.banner(method === 'DECISION' ? 'DECISION...' : method === 'TKO' ? 'T.K.O.' : 'K.O.', 3000, '#ff6060');
      this.say(this.opp.winLine, 3000);
      this.o.state = 'cheer';
    }
  }

  // ------------------------------------------------------------ main update
  update(dt, events, input) {
    const det = this.game.detector;
    // Pause menu
    if (this.paused) { this.updatePause(events); return; }
    for (const e of events) if (e.type === 'back' || (e.type === 'tap' && e.x > this.game.gfx.W - 30 && e.y > 26 && e.y < 46)) { this.paused = true; this.pauseSel = 0; this.game.sound.hush(); return; }

    // Auto-pause when the player steps out of the camera's view.
    if (this.game.controlMode === 'camera' && (this.phase === 'fight' || this.phase === 'intro')) {
      if (!det.present) {
        this.absentT += dt;
        if (this.absentT > 1500) this.absent = true;
      } else {
        if (this.absent) { this.absentT -= dt * 2; if (this.absentT <= 0) { this.absent = false; this.absentT = 0; } }
        else this.absentT = 0;
      }
      if (this.absent) return;
    }

    this.time += dt;
    this.phaseT += dt;
    this.fx.update(dt);
    this.excite = Math.max(0.15, this.excite - dt / 4000);
    for (const b of this.bubbles) b.t -= dt;
    this.bubbles = this.bubbles.filter(b => b.t > 0);
    if (this.bannerText) { this.bannerText.t -= dt; if (this.bannerText.t <= 0) this.bannerText = null; }

    // defensive state from the body / keys
    const s = input.state;
    let def = null;
    if (s.duck) def = 'duck';
    else if (s.lean < 0) def = 'dodgeL';
    else if (s.lean > 0) def = 'dodgeR';
    else if (s.block) def = 'block';
    this.p.defend = def;
    if (def) this.evades.push({ t: this.time, kind: def });
    while (this.evades.length && this.evades[0].t < this.time - 2000) this.evades.shift();
    if (def && def !== this.prevDef && def !== 'block' && this.phase === 'fight') this.sound.sfx('dodge');
    this.prevDef = def;
    if (this.p.hitT > 0) this.p.hitT -= dt;

    const ph = this.phase;
    if (ph === 'intro') this.updateIntro(events);
    else if (ph === 'fight') this.updateFighting(dt, events);
    else if (ph === 'oppDown') this.updateOppDown(events);
    else if (ph === 'oppUp') { if (this.phaseT > 900) { this.phase = 'fight'; this.phaseT = 0; this.banner('FIGHT!', 700); this.o.state = 'idle'; this.o.t = 0; this.o.timer = 1000; } }
    else if (ph === 'playerDown') this.updatePlayerDown(events);
    else if (ph === 'playerUp') { if (this.phaseT > 800) { this.phase = 'fight'; this.phaseT = 0; this.banner('FIGHT!', 700); this.o.state = 'idle'; this.o.t = 0; this.o.timer = 1200; } }
    else if (ph === 'roundEnd') { if (this.phaseT > 2200) this.afterRound(); }
    else if (ph === 'break') this.updateBreak(dt, events);
    else if (ph === 'decision') { if (this.phaseT > 4200) this.finish(this.points.p >= this.points.o ? 'win' : 'lose', 'DECISION'); }
    else if (ph === 'over') { if (this.phaseT > 3800 || (this.phaseT > 1500 && events.some(e => e.type === 'tap' || e.type === 'confirm'))) this.game.endFight(this.result); }

    if (this.o.state !== 'down') this.updateOppPose(dt);
    this.updatePlayerPose(dt);
  }

  updateIntro(events) {
    if (this.phaseT < 30 && !this.introSaid) {
      this.introSaid = true;
      this.banner('ROUND ' + this.round, 1400, '#ffffff');
      this.sound.say(this.round === ROUNDS ? 'Final round!' : 'Round ' + this.round + '!');
    }
    if (this.phaseT > 1400 && !this.belled) { this.belled = true; this.sound.sfx('bell'); this.banner('FIGHT!', 800, '#ffd84a'); this.sound.playMusic('fight'); }
    if (this.phaseT > 2100) { this.phase = 'fight'; this.phaseT = 0; this.o.timer = 1400; }
  }

  updateFighting(dt, events) {
    for (const e of events) {
      if (e.type === 'punch') { this.playerPunch(e.side); this.lastSide = e.side; }
      else if (e.type === 'star') this.starPunch();
      if (this.phase !== 'fight') return;
    }
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.phase = 'roundEnd'; this.phaseT = 0;
      this.sound.sfx('bell3');
      this.sound.stopMusic();
      this.banner('END OF ROUND ' + this.round, 2000, '#ffffff');
      this.o.state = 'idle'; this.o.seq = null;
      this.bubbles = [];
      return;
    }
    this.updateOpp(dt);
  }

  updateOpp(dt) {
    const o = this.o, opp = this.opp;
    o.t += dt;
    o.flinchT -= dt;
    o.blockT -= dt;
    switch (o.state) {
      case 'idle': {
        o.timer -= dt;
        if (!this.bubbles.length && Math.random() < dt / 11000) this.say(pick(opp.taunts), 1700);
        if (opp.glitch && Math.random() < dt / 22000 && this.time - (o.lastGlitch || -1e9) > 16000 && this.roundElapsed() > 8000) {
          o.lastGlitch = this.time;
          o.state = 'vulnerable'; o.t = 0; o.glitch = true; o.whiff = false;
          o.openMs = 1800 * this.diff.open; o.combo = 0; o.perfectGiven = true;
          this.sound.sfx('glitch');
          this.banner('SYSTEM ERROR!', 1100, '#ffb000');
          break;
        }
        if (o.timer <= 0) {
          if (this.forceCounter) {
            this.forceCounter = false;
            o.seq = { name: null, steps: [{ type: 'jab', tell: 520, fx: 'none', say: pick(['HEY!', 'NOPE!', 'TOO SLOW!', 'MY TURN!']) }] };
          } else o.seq = this.chooseMove();
          o.seqI = 0;
          if (o.seq.name) this.banner(o.seq.name + '!', 1000, '#ff9a3a');
          this.startStep();
        }
        break;
      }
      case 'gap':
        if (o.t > 130) this.startStep();
        break;
      case 'tell': {
        const st = o.step;
        if (st.feint && o.t > st.tellMs * 0.68) {
          o.state = 'idle'; o.t = 0; o.timer = rand(350, 650);
          this.say(pick(['GOTCHA!', 'FAKE!', 'HA!']), 800);
          break;
        }
        if (st.flash && !st.flashed && o.t >= st.tellMs - 40) { st.flashed = true; this.fx.flash('#ffffff', 1.1); this.sound.sfx('flash'); }
        if (st.fx === 'storm' && Math.random() < dt / 300) this.fx.flash('#c8d8ff', 0.35);
        if (st.fx === 'count') {
          const n = Math.min(3, 1 + Math.floor(o.t / st.tellMs * 3.2));
          if (n > st.counted) { st.counted = n; this.sound.sfx('count'); }
        }
        if (o.t >= st.tellMs) { o.state = 'strike'; o.t = 0; o.strikeAt = this.time; this.sound.sfx('swing'); }
        break;
      }
      case 'strike':
        if (o.t >= o.step.travel + this.grace) this.resolveAttack();
        break;
      case 'recover':
        if (o.t >= o.recoverMs) { o.state = 'idle'; o.t = 0; o.timer = this.idleTime(); o.lastOutcome = null; }
        break;
      case 'vulnerable':
        if (o.t > 320) o.whiff = false;
        if (o.t >= o.openMs) {
          o.state = 'idle'; o.t = 0; o.timer = this.idleTime() * 0.7;
          o.glitch = false; o.combo = 0; o.pressure = 0;
        }
        break;
    }
  }

  updateOppDown(events) {
    const t = this.phaseT;
    if (t > 600 && !this.thudded) { this.thudded = true; this.sound.sfx('down'); this.fx.shake(6); }
    const interval = this.kdFinal ? 650 : 1000;
    const n = Math.floor((t - 1100) / interval) + 1;
    if (t > 1100 && n > this.count && this.count < 10) {
      this.count = n;
      this.sound.sfx('count');
      if (this.count >= this.getUpAt) {
        this.thudded = false;
        this.phase = 'oppUp'; this.phaseT = 0;
        const o = this.o;
        o.hp = Math.round(o.maxHp * this.opp.getUpHp[Math.min(o.kd - 1, this.opp.getUpHp.length - 1)]);
        o.state = 'idle'; o.t = 0;
        o.pose = basePose(); o.pose.by = 50; o.pose.eyes = 'angry';
        return;
      }
      if (this.count >= 10) { this.thudded = false; this.finish('win', this.kdFinal && this.o.kd >= 3 && this.stats.kdGiven >= 3 ? 'KO' : 'KO'); }
    }
  }

  updatePlayerDown(events) {
    const p = this.p, t = this.phaseT;
    if (this.tko) { if (t > 1800) this.finish('lose', 'TKO'); return; }
    for (const e of events) if (e.type === 'punch' || e.type === 'star') { p.mash++; this.sound.sfx('move'); }
    const easy = this.game.save.settings.difficulty === 'EASY';
    const interval = easy ? 1250 : 1050;
    const n = Math.floor((t - 1200) / interval) + 1;
    if (t > 1200 && n > this.count) { this.count = n; this.sound.sfx('count'); }
    if (p.mash >= p.mashNeed) {
      p.hp = [60, 45, 30][Math.min(p.kd - 1, 2)];
      this.phase = 'playerUp'; this.phaseT = 0;
      this.sound.sfx('cheer');
      this.banner(this.game.playerName + ' IS UP!', 1000, '#8dff6a');
      return;
    }
    if (this.count >= 10) this.finish('lose', 'KO');
  }

  afterRound() {
    if (this.round >= ROUNDS) {
      this.phase = 'decision'; this.phaseT = 0;
      this.sound.say("It goes to the judges' scorecards!");
      return;
    }
    this.phase = 'break'; this.phaseT = 0;
    this.p.hp = Math.min(100, this.p.hp + 30);
    this.o.hp = Math.min(this.o.maxHp, this.o.hp + Math.round(this.o.maxHp * 0.1));
    this.p.kdRound = 0;
    const tips = this.opp.tips.concat([
      'Shake out those arms and take a deep breath, {name}.',
      'Grab a sip of water, champ!',
      'Remember: dodge FIRST, then punch while they\'re open.',
    ]);
    this.tip = fill(tips[(this.round - 1 + Math.floor(Math.random() * 2)) % tips.length], this.ctx);
    this.game.sound.playMusic('menu');
  }

  updateBreak(dt, events) {
    const t = this.phaseT;
    const skip = t > 3000 && events.some(e => e.type === 'punch' || e.type === 'star' || e.type === 'confirm' || e.type === 'tap');
    if (skip || t > 25000) {
      this.round++;
      this.clock = this.roundMs;
      this.phase = 'intro'; this.phaseT = 0;
      this.introSaid = false; this.belled = false;
      this.o.state = 'idle'; this.o.timer = 1500;
      this.game.sound.stopMusic();
    }
  }

  updatePause(events) {
    for (const e of events) {
      if (e.type === 'nav' && (e.dir === 'up' || e.dir === 'down')) { this.pauseSel = 1 - this.pauseSel; this.sound.sfx('move'); }
      if (e.type === 'confirm' || e.type === 'star') this.pauseChoose(this.pauseSel);
      if (e.type === 'back') this.pauseChoose(0);
      if (e.type === 'tap') {
        const W = this.game.gfx.W;
        if (Math.abs(e.x - W / 2) < 60 && e.y > 84 && e.y < 102) this.pauseChoose(0);
        else if (Math.abs(e.x - W / 2) < 60 && e.y > 108 && e.y < 126) this.pauseChoose(1);
      }
    }
  }
  pauseChoose(i) {
    this.sound.sfx('select');
    if (i === 0) { this.paused = false; this.absent = false; this.absentT = 0; }
    else { this.game.sound.stopMusic(); this.game.setScene('menu'); }
  }

  // ------------------------------------------------------------ poses
  updateOppPose(dt) {
    const o = this.o, opp = this.opp, t = this.time;
    const P = basePose();
    P.eyes = opp.defaultEyes || 'open';
    P.mouth = 'flat';
    P.by = Math.sin(t / 260) * 1.5;
    P.bx = Math.sin(t / 720) * 2.5;
    let snap = false;
    const st = o.step;
    if (this.phase === 'oppUp') {
      const u = ease(this.phaseT / 900);
      P.by = lerp(50, 0, u); P.eyes = 'angry';
      snap = true;
    } else if (o.state === 'tell' && st) {
      const fr = ATTACK_FRAMES[st.type];
      const prog = o.t / st.tellMs;
      const amt = ease(Math.min(1, prog / 0.55));
      const g = sideG(st.side, fr.wind);
      const tgt = { bx: P.bx + (st.side === 'L' ? -fr.windBody.bx : fr.windBody.bx), hx: st.side === 'L' ? -fr.windBody.hx : fr.windBody.hx, by: P.by + fr.windBody.by };
      tgt[st.side === 'L' ? 'gl' : 'gr'] = g;
      Object.assign(P, blendPose(P, tgt, amt));
      P.eyes = 'angry';
      P.mouth = 'grin';
      if (prog > 0.55 && Math.floor(t / 70) % 2 === 0) P.flash = st.side;
      // shake the wound-up glove a little
      const key = st.side === 'L' ? 'gl' : 'gr';
      P[key] = { ...P[key], x: P[key].x + Math.sin(t / 30) * 0.8 * amt };
      switch (st.fx) {
        case 'zzz': P.eyes = prog < 0.6 ? 'closed' : 'angry'; P.mouth = prog < 0.6 ? 'o' : 'grin'; break;
        case 'yawn': P.eyes = 'closed'; P.mouth = prog < 0.75 ? 'yawn' : 'open'; break;
        case 'kiss': P.mouth = prog < 0.5 ? 'kiss' : 'smirk'; P.eyes = prog < 0.5 ? 'wink' : 'angry'; break;
        case 'flip': P.eyes = 'happy'; P.mouth = 'smirk'; break;
        case 'pose': P.eyes = 'wink'; P.mouth = 'grin'; break;
        case 'selfie': P.eyes = 'happy'; P.mouth = 'grin'; break;
        case 'beep': P.eyes = 'glow'; break;
        case 'antenna': P.antennaSpin = true; break;
        case 'steam': P.steam = true; P.eyes = 'glow'; break;
        case 'countdown': P.panel = String(Math.max(1, 3 - Math.floor(prog * 3))); P.eyes = 'glow'; break;
        case 'arr': P.mouth = 'open'; break;
        case 'anchor': P.mouth = 'open'; break;
        case 'spark': case 'storm': P.mouth = 'smirk'; break;
        case 'giggle': P.eyes = 'happy'; P.mouth = 'grin'; break;
        case 'ladybug': P.eyes = 'happy'; P.mouth = 'smile'; break;
        case 'stomp': P.mouth = 'open'; P.by += Math.abs(Math.sin(t / 90)) * -3; break;
        case 'tongue': P.eyes = prog < 0.6 ? 'happy' : 'angry'; P.mouth = 'tongue'; break;
        case 'twirl': P.eyes = 'happy'; P.mouth = 'grin'; P.hx += Math.sin(t / 80) * 3; break;
        case 'tantrum': P.eyes = 'angry'; P.mouth = 'open'; P.bx += Math.sin(t / 35) * 2; break;
        case 'glint': P.glint = prog > 0.25 && prog < 0.75; P.mouth = 'smirk'; break;
        case 'slide': P.eyes = 'happy'; P.mouth = 'open'; break;
        case 'corn': P.mouth = 'grin'; P.eyes = 'happy'; break;
        case 'momlook': P.eyes = 'angry'; P.mouth = 'flat'; P.hy += 2; break;
        case 'count': P.eyes = 'angry'; P.mouth = 'open'; break;
        case 'dadjoke': P.eyes = prog < 0.7 ? 'happy' : 'angry'; P.mouth = prog < 0.7 ? 'grin' : 'open'; break;
        case 'taco': P.mouth = prog < 0.45 ? 'open' : 'grin'; P.eyes = prog < 0.45 ? 'closed' : 'angry'; break;
        case 'hug': P.eyes = 'happy'; P.mouth = 'smile'; break;
        case 'cookie': P.eyes = prog < 0.7 ? 'happy' : 'angry'; P.mouth = prog < 0.7 ? 'smile' : 'grin'; break;
        case 'puff': P.mouth = 'o'; P.eyes = 'half'; break;
        case 'sarge': P.eyes = 'angry'; P.mouth = 'open'; break;
        case 'sip': {
          // the drink hand comes up to the mouth for a sip
          const key = this.opp.look.drinkHand === 'R' ? 'gr' : 'gl', d = key === 'gr' ? 1 : -1;
          const u = prog < 0.7 ? ease(Math.min(1, prog / 0.3)) : 1 - ease((prog - 0.7) / 0.3);
          P[key] = { x: lerp(P[key].x, d * 6, u), y: lerp(P[key].y, -12, u), s: lerp(P[key].s, 1.1, u) };
          P.eyes = prog < 0.7 ? 'closed' : 'angry'; P.mouth = prog < 0.7 ? 'flat' : 'grin';
          break;
        }
      }
    } else if (o.state === 'strike' && st) {
      const fr = ATTACK_FRAMES[st.type];
      const u = ease(Math.min(1, o.t / st.travel));
      const a = sideG(st.side, fr.wind), b = sideG(st.side, fr.strike);
      let g;
      if (fr.arc) {
        const c = sideG(st.side, { x: fr.arc.x, y: fr.arc.y, s: 1.6 });
        const q = 1 - u;
        g = { x: q * q * a.x + 2 * q * u * c.x + u * u * b.x, y: q * q * a.y + 2 * q * u * c.y + u * u * b.y, s: lerp(a.s, b.s, u) };
      } else g = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u) };
      P[st.side === 'L' ? 'gl' : 'gr'] = g;
      const sb = st.side === 'L' ? -1 : 1;
      P.bx += lerp(fr.windBody.bx, fr.strikeBody.bx, u) * sb;
      P.hx = lerp(fr.windBody.hx, fr.strikeBody.hx, u) * sb;
      P.by += lerp(fr.windBody.by, fr.strikeBody.by, u);
      P.eyes = st.fx === 'beep' || st.fx === 'countdown' || st.fx === 'steam' ? 'glow' : 'angry';
      P.mouth = 'open';
      if (st.fx === 'countdown') P.panel = 'GO!';
      snap = true;
    } else if (o.state === 'vulnerable') {
      if (o.whiff && o.step) {
        const fr = ATTACK_FRAMES[o.step.type];
        const b = sideG(o.step.side, fr.strike);
        P[o.step.side === 'L' ? 'gl' : 'gr'] = { x: b.x * 1.3, y: b.y + 8, s: 1.3 };
        P.bx += (o.step.side === 'L' ? -10 : 10);
        P.eyes = 'open'; P.mouth = 'o';
        P.look = o.step.side === 'L' ? -1 : 1;
      } else {
        Object.assign(P, blendPose(P, POSES.low, 1));
        P.hx = Math.sin(t / 90) * 3;
        P.eyes = o.glitch ? 'open' : 'dizzy';
        P.mouth = 'ouch';
        if (o.glitch) { P.panel = 'ERR'; P.bx += Math.round(Math.sin(t / 25) * 2); }
      }
    } else if (o.state === 'recover' && o.lastOutcome === 'hit') {
      P.eyes = 'happy'; P.mouth = 'grin';
    } else if (o.state === 'cheer') {
      Object.assign(P, blendPose(P, POSES.cheer, 1));
      P.eyes = 'happy'; P.mouth = 'grin';
      P.by += Math.abs(Math.sin(t / 150)) * -4;
    }
    if (o.blockT > 0 && (o.state === 'idle' || o.state === 'tell' || o.state === 'recover' || o.state === 'gap')) {
      Object.assign(P, blendPose(P, POSES.block, 1));
      P.eyes = 'angry';
    }
    if (o.flinchT > 0) {
      const f = o.flinchT / 220;
      P.hx += o.flinchDir * 8 * Math.min(1, f);
      P.hy -= 2 * Math.min(1, f);
      P.bx += o.flinchDir * 3 * Math.min(1, f);
      P.eyes = 'hurt'; P.mouth = 'ouch';
    }
    // smooth movement
    const cur = o.pose;
    const k = snap ? 1 : 1 - Math.exp(-dt / 45);
    const out = blendPose(cur, P, k);
    for (const key of ['eyes', 'mouth', 'flash', 'look', 'panel', 'glow', 'antennaSpin', 'steam', 'glint']) out[key] = P[key];
    o.pose = out;
  }

  updatePlayerPose(dt) {
    const p = this.p, pose = p.pose;
    const W = this.game.gfx.W;
    let tx = 0, ty = 0, tilt = 0;
    const active = this.phase === 'fight' || this.phase === 'intro' || this.phase === 'oppUp' || this.phase === 'playerUp';
    const def = active ? p.defend : null;
    if (def === 'dodgeL') { tx = -48; tilt = -7; }
    else if (def === 'dodgeR') { tx = 48; tilt = 7; }
    else if (def === 'duck') { ty = 32; }
    if (this.phase === 'oppDown') { tx = -Math.min(110, W / 2 - 40); ty = 12; }
    if (this.phase === 'playerDown') { ty = 130; tilt = 10; }
    if (this.phase === 'break') { ty = 160; }
    const k = 1 - Math.exp(-dt / (this.phase === 'playerDown' ? 180 : 40));
    pose.x += (tx - pose.x) * k;
    pose.y += (ty - pose.y) * k;
    pose.tilt += (tilt - pose.tilt) * k;
    let gl = { x: -19, y: -80, s: 1 }, gr = { x: 19, y: -80, s: 1 };
    if (def === 'block') { gl = { x: -8, y: -86, s: 1.12 }; gr = { x: 8, y: -86, s: 1.12 }; }
    const won = this.phase === 'over' && this.result && this.result.outcome === 'win';
    if (won || (this.phase === 'oppDown' && this.count > 0)) {
      const b = Math.sin(this.time / 140) * 4;
      gl = { x: -26, y: -118 + b, s: 1 }; gr = { x: 26, y: -118 - b, s: 1 };
    }
    const kk = 1 - Math.exp(-dt / 35);
    const sm = (a, b) => ({ x: a.x + (b.x - a.x) * kk, y: a.y + (b.y - a.y) * kk, s: a.s + (b.s - a.s) * kk });
    pose.gl = sm(pose.gl, gl);
    pose.gr = sm(pose.gr, gr);
    if (p.punch) {
      p.punch.t += dt;
      const star = p.punch.kind === 'star';
      const T = star ? 420 : 230;
      const u = p.punch.t / T;
      if (u >= 1) p.punch = null;
      else {
        const ext = u < 0.35 ? ease(u / 0.35) : u < 0.55 ? 1 : 1 - ease((u - 0.55) / 0.45);
        const h = this.oppHead();
        const H = this.game.gfx.H;
        const baseY = H + 4 + pose.y + PLAYER_DROP;
        const side = p.punch.side;
        const rest = side === 'L' ? gl : gr;
        const target = { x: (h.x + (side === 'L' ? -5 : 5) - W / 2) / PLAYER_S - pose.x, y: (h.y + 8 - H) / PLAYER_S + H - baseY, s: 0.72 };
        let g;
        if (star) {
          const low = { x: 8, y: -36, s: 1.1 };
          g = u < 0.3 ? { x: lerp(rest.x, low.x, u / 0.3), y: lerp(rest.y, low.y, u / 0.3), s: 1.1 } : { x: lerp(low.x, target.x, ext), y: lerp(low.y, target.y - 10, ext), s: lerp(1.1, 0.85, ext) };
        } else g = { x: lerp(rest.x, target.x, ext), y: lerp(rest.y, target.y, ext), s: lerp(rest.s, target.s, ext) };
        if (side === 'L') pose.gl = g; else pose.gr = g;
      }
    }
    pose.hurt = Math.max(0, p.hitT);
  }

  // ------------------------------------------------------------ drawing
  draw(g) {
    const W = g.W, H = g.H, t = this.time, o = this.o, p = this.p, opp = this.opp;
    if (this.phase === 'break') { this.drawBreak(g); this.drawOverlays(g); return; }
    const off = this.fx.offset();
    drawArena(g, opp.arena, t, this.excite);
    const ox = W / 2 + off.x, oy = NECK_Y + off.y;

    // opponent
    if (this.phase === 'oppDown' || (this.phase === 'over' && o.state === 'down')) {
      if (this.phaseT < 600 && this.phase === 'oppDown') {
        const u = ease(this.phaseT / 600);
        const P = { ...o.pose, by: lerp(0, 40, u), eyes: 'dizzy', mouth: 'o', gl: { x: -26, y: 30, s: 1 }, gr: { x: 26, y: 30, s: 1 } };
        drawBoxer(g, opp.look, P, ox, oy, OPP_S, t);
      } else {
        drawBoxerDown(g, opp.look, ox + 12, 140 + off.y, 1.15, t);
        drawDizzy(g, ox - 44, 116, t);
      }
    } else {
      drawBoxer(g, opp.look, o.pose, ox, oy, OPP_S, t);
      this.drawTellFx(g, ox, oy);
      if (o.state === 'vulnerable' && !o.whiff && !o.glitch) { const h = this.oppHead(); drawDizzy(g, h.x + off.x, h.y - 20, t); }
    }

    // player
    const pp = p.pose;
    if (pp.y < 150) {
      const shake = p.hitT > 0 ? { x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 4 } : { x: 0, y: 0 };
      // Draw the player into a separate layer, then shrink it a little and
      // make it slightly see-through so the opponent stays visible.
      if (!this.layer || this.layer.width !== W) { this.layer = document.createElement('canvas'); this.layer.width = W; this.layer.height = H; }
      const lc = this.layer.getContext('2d');
      lc.clearRect(0, 0, W, H);
      const saved = g.b; g.b = lc;
      drawPlayerBack(g, this.game.look, { ...pp, x: pp.x + shake.x, y: pp.y + shake.y + PLAYER_DROP }, this.game.playerName, t);
      if (p.punch && p.punch.kind === 'star') {
        const gp = pp.gr;
        for (let i = 0; i < 6; i++) drawStar(g, W / 2 + pp.x + gp.x + (Math.random() - 0.5) * 20, H + 4 + pp.y + PLAYER_DROP + gp.y + 10 + Math.random() * 20, i % 2 ? '#fff' : '#ffd84a');
      }
      g.b = saved;
      const b = g.b;
      b.save();
      b.imageSmoothingEnabled = false;
      b.globalAlpha = 0.88;
      b.drawImage(this.layer, 0, 0, W, H, Math.round(W / 2 * (1 - PLAYER_S)) + off.x, Math.round(H * (1 - PLAYER_S)) + off.y, Math.round(W * PLAYER_S), Math.round(H * PLAYER_S));
      b.restore();
    }
    // the incoming glove is drawn on top so it's always visible
    if ((o.state === 'tell' || o.state === 'strike') && o.step && this.phase === 'fight') {
      drawGloveOnly(g, opp.look, o.pose, ox, oy, OPP_S, o.step.side);
    }

    this.fx.drawParts(g);
    this.drawHints(g);
    this.fx.drawTexts(g);
    this.drawHUD(g);
    // speech bubbles
    for (const b of this.bubbles) {
      const h = this.oppHead();
      bubble(g, b.text, h.x + 62, h.y + 26, 118, { tail: -26 });
    }
    this.drawCam(g);
    this.drawOverlays(g);
    this.fx.drawFlash(g);
    if (this.game.debug) this.drawDebug(g);
    if (this.absent) this.drawAbsent(g);
    if (this.paused) this.drawPause(g);
  }

  drawTellFx(g, ox, oy) {
    const o = this.o, st = o.step, t = this.time;
    if (!st || (o.state !== 'tell' && o.state !== 'strike')) return;
    const h = this.oppHead();
    const prog = o.state === 'tell' ? o.t / st.tellMs : 1;
    const P = o.pose;
    const glove = st.side === 'L' ? P.gl : P.gr;
    const gx = ox + (P.bx + glove.x) * OPP_S, gy = oy + (P.by + glove.y) * OPP_S;
    switch (st.fx) {
      case 'zzz': case 'yawn':
        if (prog < 0.7) for (let i = 0; i < 3; i++) {
          const ph = ((t / 600) + i / 3) % 1;
          g.otext('Z', h.x + 16 + ph * 12, h.y - 12 - ph * 22, '#ffffff', 1 + (i === 0 ? 1 : 0));
        }
        break;
      case 'kiss': {
        const u = clamp((prog - 0.15) / 0.5, 0, 1);
        if (prog < 0.8) {
          const x = lerp(h.x + 4, g.W / 2 + this.p.pose.x, u), y = lerp(h.y + 8, 120, u);
          g.text('@', x - 2, y, '#ff4f9a', 2);
        }
        break;
      }
      case 'flip': case 'pose':
        for (let i = 0; i < 4; i++) { const a = t / 150 + i * 1.6; drawStar(g, h.x + Math.cos(a) * 24, h.y + Math.sin(a) * 14, i % 2 ? '#fff' : '#ffe14d'); }
        break;
      case 'selfie': {
        const other = st.side === 'L' ? P.gr : P.gl;
        const px = ox + (P.bx + other.x * 1.6) * OPP_S, py = oy + (P.by - 30) * OPP_S;
        g.orect(px - 6, py - 9, 12, 18, '#222');
        g.rect(px - 5, py - 7, 10, 13, prog > 0.9 ? '#ffffff' : '#7a2bd9');
        g.rect(px - 1, py - 8, 2, 1, '#555');
        break;
      }
      case 'countdown':
        if (prog > 0.6 || o.state === 'strike') for (let i = 0; i < 3; i++) g.oval(gx + (Math.random() - 0.5) * 6, gy + 12 + i * 5, 4 - i, 4 - i, i ? '#ffd84a' : '#ff7a2a', 'rgba(0,0,0,0)', 0);
        break;
      case 'anchor':
        g.otext('!', gx, gy - 22, '#ff4040', 2, 'center');
        break;
      case 'giggle':
        if (prog < 0.8) for (let i = 0; i < 2; i++) { const ph = ((t / 700) + i / 2) % 1; g.otext('HEE', h.x + 18 + ph * 8, h.y - 6 - ph * 18, '#ff9ac0', 1); }
        break;
      case 'ladybug':
        for (let i = 0; i < 3; i++) {
          const a = t / 220 + i * 2.1, x = h.x + Math.cos(a) * 26, y = h.y - 4 + Math.sin(a * 1.3) * 12;
          g.oval(x, y, 2.6, 2.2, '#e23a3a', '#000', 1); g.rect(x - 0.5, y - 2, 1, 4, '#000'); g.rect(x - 2, y - 1, 1, 1, '#000'); g.rect(x + 1, y, 1, 1, '#000');
        }
        break;
      case 'stomp':
        for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI, r = 30 + (t / 8 % 20); g.oval(ox + Math.cos(a) * r * 1.6, 186 + Math.sin(a) * r * 0.5, 2, 3, '#5ab8ff', '#1a4a8a', 1); }
        break;
      case 'tantrum':
        for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const ph = ((t / 350) + i / 2) % 1; g.alpha(1 - ph, () => g.ellipse(h.x + d * (20 + ph * 8), h.y - 8 - ph * 12, 3 + ph * 3, 2 + ph * 2, '#ffffff')); }
        g.otext('!', h.x + 22, h.y - 26, '#ff4040', 2, 'center');
        break;
      case 'twirl':
        for (let i = 0; i < 4; i++) { const a = t / 120 + i * 1.6; drawStar(g, h.x + Math.cos(a) * 26, h.y + 30 + Math.sin(a) * 8, i % 2 ? '#fff' : '#c9a8ec'); }
        break;
      case 'glint':
        if (prog > 0.25 && prog < 0.8) { drawStar(g, h.x - 8, h.y - 6, '#ffffff', true); drawStar(g, h.x + 9, h.y - 4, '#ffffff'); }
        break;
      case 'slide':
        for (let i = 0; i < 4; i++) g.rect(h.x - 30 + i * 4, h.y + 20 + i * 9, 18, 1, 'rgba(255,255,255,0.7)');
        break;
      case 'corn':
        for (let i = 0; i < 10; i++) { const ph = ((t / 900) + i / 10) % 1, a = i * 2.4; g.rect(h.x + Math.cos(a) * (10 + ph * 40), h.y + 20 - ph * 50 + ph * ph * 40, 2, 3, i % 3 ? '#ffd84a' : '#e8a020'); }
        break;
      case 'momlook':
        g.otext('!!', h.x + 26, h.y - 22, '#ff4040', 2, 'center');
        for (const d of [-1, 1]) g.line(h.x + d * 6, h.y - 2, h.x + d * 26, h.y + 4, '#ff4040');
        break;
      case 'count': {
        const n = Math.min(3, 1 + Math.floor(prog * 3.2));
        g.otext(['1', '2', '2 1/2'][n - 1], h.x + 34, h.y - 18, n === 3 ? '#ff4040' : '#ffd84a', 2, 'center');
        break;
      }
      case 'dadjoke':
        if (prog > 0.7) g.otext('BA-DUM-TSS!', h.x, h.y - 26, '#ffd84a', 1, 'center');
        break;
      case 'taco': case 'cookie': {
        const other = st.side === 'L' ? P.gr : P.gl;
        const px = ox + (P.bx + other.x * 1.2) * OPP_S, py = oy + (P.by + other.y - 18) * OPP_S;
        if (st.fx === 'taco') {
          g.poly([px - 10, py + 4, px + 10, py + 4, px + 8, py - 2, px + 4, py - 6, px - 4, py - 6, px - 8, py - 2], '#000');
          g.poly([px - 9, py + 3, px + 9, py + 3, px + 7, py - 2, px + 3, py - 5, px - 3, py - 5, px - 7, py - 2], '#f0c040');
          g.rect(px - 7, py - 4, 14, 2, '#3fbf5a'); g.rect(px - 5, py - 5, 3, 2, '#e23b3b'); g.rect(px + 2, py - 5, 3, 2, '#e23b3b');
        } else {
          g.oval(px, py, 7, 7, '#c8904a', '#000', 1);
          for (const [dx, dy] of [[-3, -2], [2, -3], [3, 2], [-2, 3], [0, 0]]) g.rect(px + dx, py + dy, 2, 2, '#4a2a10');
        }
        break;
      }
      case 'hug':
        for (let i = 0; i < 4; i++) {
          const ph = ((t / 900) + i / 4) % 1, x = h.x + (i - 1.5) * 16, y = h.y + 10 - ph * 34;
          g.alpha(1 - ph, () => { g.ellipse(x - 2, y, 2.4, 2.4, '#ff4f9a'); g.ellipse(x + 2, y, 2.4, 2.4, '#ff4f9a'); g.poly([x - 4.4, y + 0.5, x + 4.4, y + 0.5, x, y + 5], '#ff4f9a'); });
        }
        break;
      case 'puff': {
        // smoke rings floating toward the player
        for (let i = 0; i < 3; i++) {
          const ph = ((prog * 1.4) + i / 3) % 1, r = 4 + ph * 16;
          const x = lerp(h.x + 12, g.W / 2 + this.p.pose.x * 0.5, ph), y = lerp(h.y + 8, 110, ph);
          g.alpha(0.85 * (1 - ph * 0.7), () => { g.ellipse(x, y, r, r * 0.75, '#e4e4e4'); g.ellipse(x, y, r * 0.55, r * 0.4, '#8a8a8a'); });
        }
        break;
      }
      case 'sarge':
        g.otext('!', h.x - 22, h.y - 26, '#ffd84a', 2, 'center');
        g.otext('!', h.x + 22, h.y - 26, '#ffd84a', 2, 'center');
        break;
      case 'sip':
        if (prog < 0.7) g.otext('SIP', h.x - 24, h.y - 20, '#e8a040', 1, 'center');
        break;
      case 'spark': case 'storm':
        for (let i = 0; i < 5; i++) {
          const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 8;
          g.line(gx, gy, gx + Math.cos(a) * r, gy + Math.sin(a) * r, Math.random() < 0.5 ? '#ffe34a' : '#ffffff');
        }
        break;
    }
  }

  drawHints(g) {
    const o = this.o;
    if (!this.hints || this.phase !== 'fight') return;
    if ((o.state === 'tell' || o.state === 'strike') && o.step && !o.step.feint) {
      if (o.state === 'tell' && o.t < o.step.tellMs * 0.25) return;
      const hint = ATTACK_INFO[o.step.type].hint;
      if (Math.floor(this.time / 120) % 3 === 2) return;
      g.otext(hint, g.W / 2, 96, '#ffd84a', 2, 'center');
    } else if (o.state === 'vulnerable' && o.t < 600) {
      g.otext(o.glitch ? 'PUNCH PUNCH PUNCH!' : 'PUNCH NOW!', g.W / 2, 96, '#8dff6a', 2, 'center');
    }
  }

  drawHUD(g) {
    const W = g.W, p = this.p, o = this.o;
    g.rect(0, 0, W, 28, 'rgba(0,0,0,0.55)');
    const bar = (x, y, w, frac, align) => {
      g.rect(x - 1, y - 1, w + 2, 8, '#000');
      g.rect(x, y, w, 6, '#3a1010');
      const fw = Math.max(0, Math.round(w * clamp(frac, 0, 1)));
      const c = frac > 0.5 ? '#5cff6a' : frac > 0.25 ? '#ffd84a' : '#ff4a4a';
      if (align === 'right') g.rect(x + w - fw, y, fw, 6, c); else g.rect(x, y, fw, 6, c);
      g.rect(align === 'right' ? x + w - fw : x, y, fw, 1, 'rgba(255,255,255,0.5)');
    };
    const bw = Math.min(96, Math.round((W - 120) / 2));
    g.stext(this.game.playerName, 5, 3, '#ffffff');
    bar(5, 12, bw, p.hp / 100, 'left');
    for (let i = 0; i < 3; i++) drawStar(g, 9 + i * 9, 23, i < p.stars ? '#ffd84a' : '#3a3a3a');
    g.stext(this.opp.name, W - 5, 3, '#ffffff', 1, 'right');
    bar(W - 5 - bw, 12, bw, o.hp / o.maxHp, 'right');
    for (let i = 0; i < this.opp.kdToKO; i++) g.rect(W - 9 - i * 7, 21, 4, 4, i < o.kd ? '#ff4a4a' : '#3a3a3a');
    const secs = Math.ceil(this.clock / 1000);
    const clock = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    g.stext('ROUND ' + this.round, W / 2, 2, '#ffd84a', 1, 'center');
    g.stext(clock, W / 2, 11, secs <= 10 && this.phase === 'fight' ? '#ff6060' : '#ffffff', 2, 'center');
    // pause button
    g.rect(W - 20, 30, 3, 8, 'rgba(255,255,255,0.35)'); g.rect(W - 15, 30, 3, 8, 'rgba(255,255,255,0.35)');
  }

  drawCam(g) {
    const game = this.game;
    if (!game.save.settings.showCam || game.controlMode !== 'camera' || !game.pose.ready) return;
    const w = 64, h = 48, x = g.W - w - 3, y = g.H - h - 3;
    g.rect(x - 1, y - 1, w + 2, h + 2, '#000');
    const b = g.b;
    b.save();
    b.translate(x + w, y);
    b.scale(-1, 1);
    try { b.drawImage(game.pose.video, 0, 0, w, h); } catch (e) { }
    b.restore();
    const d = game.detector;
    if (d.pts) {
      const a = d.pts.aspect;
      const map = q => [x + q.x / a * w, y + q.y * h];
      const segs = [[d.pts.sh.L, d.pts.sh.R], [d.pts.sh.L, d.pts.el.L], [d.pts.el.L, d.pts.wr.L], [d.pts.sh.R, d.pts.el.R], [d.pts.el.R, d.pts.wr.R]];
      for (const [p1, p2] of segs) { const A = map(p1), B = map(p2); g.line(A[0], A[1], B[0], B[1], '#5cff6a'); }
    }
    g.rect(x + 2, y + 2, 3, 3, d.present ? '#5cff6a' : '#ff4a4a');
  }

  drawOverlays(g) {
    const W = g.W, H = g.H;
    const bt = this.bannerText;
    if (bt) {
      const u = 1 - bt.t / bt.max;
      const sc = bt.text.length > 12 ? 2 : 3;
      const pop = u < 0.1 ? 1 + (0.1 - u) * 3 : 1;
      g.otext(bt.text, W / 2, 62 - (pop - 1) * 10, bt.color, Math.round(sc * pop), 'center');
    }
    if (this.phase === 'oppDown' && this.count > 0) {
      g.otext(String(this.count), W / 2 + 60, 40, '#ffffff', 4, 'center');
    }
    if (this.phase === 'playerDown') {
      g.rect(0, 0, W, H, 'rgba(60,0,0,0.35)');
      if (this.tko) {
        g.otext('3 KNOCKDOWNS', W / 2, 70, '#ffffff', 2, 'center');
      } else {
        if (this.count > 0) g.otext(String(this.count), 40, 40, '#ffffff', 4, 'center');
        g.otext('PUNCH FAST TO GET UP!', W / 2, 124, '#ffd84a', 2, 'center');
        const p = this.p, bw = 160, x = W / 2 - bw / 2, y = 146;
        g.rect(x - 2, y - 2, bw + 4, 14, '#000');
        g.rect(x, y, Math.round(bw * Math.min(1, p.mash / p.mashNeed)), 10, '#8dff6a');
        g.frame(x - 2, y - 2, bw + 4, 14, '#ffffff');
      }
    }
    if (this.phase === 'decision') {
      g.rect(W / 2 - 110, 52, 220, 86, 'rgba(0,0,0,0.75)');
      g.frame(W / 2 - 110, 52, 220, 86, '#ffd84a');
      g.otext("JUDGES' SCORECARDS", W / 2, 60, '#ffd84a', 1, 'center');
      if (this.phaseT > 1200) {
        g.stext(this.game.playerName, W / 2 - 50, 80, '#ffffff', 1, 'center');
        g.stext(this.opp.name, W / 2 + 50, 80, '#ffffff', 1, 'center');
        g.stext(String(this.points.p), W / 2 - 50, 94, '#8dff6a', 2, 'center');
        g.stext(String(this.points.o), W / 2 + 50, 94, '#ff8a8a', 2, 'center');
      }
      if (this.phaseT > 2800) g.otext(this.points.p >= this.points.o ? 'WINNER: ' + this.game.playerName + '!' : 'WINNER: ' + this.opp.name, W / 2, 120, '#ffd84a', 1, 'center');
    }
    if (this.phase === 'over' && this.phaseT > 1500) {
      g.stext('TAP OR WAIT...', W / 2, H - 12, '#ffffff', 1, 'center');
    }
  }

  drawBreak(g) {
    const W = g.W, H = g.H, t = this.phaseT;
    g.clear('#1a1030');
    for (let y = 0; y < H; y += 4) g.rect(0, y, W, 2, '#20143a');
    g.panel(6, 6, W - 12, H - 12, '#120a26', '#ffd84a');
    g.otext('BETWEEN ROUNDS', W / 2, 13, '#ffd84a', 2, 'center');
    // coach
    const cp = basePose();
    cp.eyes = Math.floor(t / 1800) % 4 === 0 ? 'closed' : 'open';
    cp.mouth = Math.floor(t / 180) % 2 && t < 6000 ? 'open' : 'smile';
    cp.gl = { x: -20, y: 32, s: 0.9 }; cp.gr = { x: 22, y: 6 + Math.sin(t / 200) * 4, s: 0.9 };
    g.b.save(); g.b.beginPath(); g.b.rect(8, 30, 96, H - 38); g.b.clip();
    drawBoxer(g, COACH_LOOK, cp, 56, 84, 1, t);
    g.b.restore();
    const x0 = 106;
    g.stext(this.game.coachName.toUpperCase() + ':', x0, 38, '#5ef0ff');
    g.paragraph('"' + this.tip + '"', x0, 50, W - x0 - 14, '#ffffff');
    const s = this.stats;
    const y = 112;
    g.stext('PUNCHES THROWN: ' + s.thrown, x0, y, '#ffd84a');
    g.stext('PUNCHES LANDED: ' + s.landed, x0, y + 10, '#ffd84a');
    g.stext('DODGES: ' + s.dodges + '   STARS: ' + s.stars, x0, y + 20, '#ffd84a');
    const left = Math.max(0, Math.ceil((25000 - t) / 1000));
    g.stext('ROUND ' + (this.round + 1) + ' STARTS IN ' + left, x0, H - 30, '#ffffff');
    if (t > 3000 && Math.floor(t / 400) % 2) g.stext('PUNCH TO START NOW', x0, H - 20, '#8dff6a');
  }

  drawPause(g) {
    const W = g.W, H = g.H;
    g.rect(0, 0, W, H, 'rgba(0,0,0,0.7)');
    g.otext('PAUSED', W / 2, 52, '#ffd84a', 3, 'center');
    ['RESUME', 'QUIT FIGHT'].forEach((label, i) => {
      const y = 86 + i * 24;
      g.panel(W / 2 - 58, y - 2, 116, 18, i === this.pauseSel ? '#3a2a6a' : '#1a1030', i === this.pauseSel ? '#ffd84a' : '#777');
      g.text(label, W / 2, y + 4, '#ffffff', 1, 'center');
    });
    g.text('TAP A BUTTON', W / 2, 146, '#aaaaaa', 1, 'center');
  }

  drawAbsent(g) {
    const W = g.W, H = g.H;
    g.rect(0, 0, W, H, 'rgba(0,0,0,0.65)');
    g.otext("I CAN'T SEE YOU!", W / 2, 66, '#ffd84a', 2, 'center');
    g.stext('STEP BACK INTO THE CAMERA VIEW', W / 2, 92, '#ffffff', 1, 'center');
    g.stext('THE FIGHT IS PAUSED', W / 2, 104, '#aaaaaa', 1, 'center');
  }

  drawDebug(g) {
    const d = this.game.detector;
    if (!d || !d.raw) return;
    const th = d.thresholds();
    const x = 4, y = 130;
    g.rect(x - 2, y - 2, 120, 58, 'rgba(0,0,0,0.7)');
    for (const [i, s] of [[0, 'L'], [1, 'R']]) {
      const yy = y + i * 10;
      g.text(s, x, yy, '#fff');
      g.rect(x + 8, yy + 1, 100, 5, '#333');
      g.rect(x + 8, yy + 1, Math.round(clamp(d.score[s], 0, 1.4) / 1.4 * 100), 5, d.armed[s] ? '#5cff6a' : '#ff9a3a');
      g.rect(x + 8 + Math.round(th.hi / 1.4 * 100), yy, 1, 7, '#fff');
      g.rect(x + 8 + Math.round(th.lo / 1.4 * 100), yy, 1, 7, '#888');
    }
    g.text('DX ' + d.raw.dx.toFixed(2) + ' DY ' + d.raw.dy.toFixed(2), x, y + 22, '#fff');
    g.text('EXT ' + d.raw.ext.L.toFixed(2) + ' ' + d.raw.ext.R.toFixed(2), x, y + 32, '#fff');
    g.text('FPS ' + Math.round(this.game.pose.fps) + ' ' + (this.game.pose.delegate || ''), x, y + 42, '#fff');
  }
}
