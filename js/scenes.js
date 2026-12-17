// Title, menus, boxer customization, camera setup & training, pre-fight intro,
// the fight wrapper, results, and the championship celebration.
import { basePose, POSES, blendPose, drawBoxer, drawPlayerBack, playerPose, drawArena, Effects, drawStar, drawBelt } from './art.js';
import { OPPONENTS, fill } from './opponents.js';
import { FAMILY, familyMember } from './family.js';
import { Fight } from './fight.js';
import { clamp, lerp, ease, pick } from './gfx.js';
import { NICKNAMES, COACH_NAMES, SKIN_TONES, HAIR_COLORS, HAIR_STYLES, OUTFITS, GLOVES, HOME_GYM, DEFAULT_SETTINGS } from './config.js';
import { DEFAULT_CALIB } from './pose.js';

// ------------------------------------------------------------------ UI helpers
export function drawButton(g, b, selected, t = 0) {
  const pulse = selected && Math.floor(t / 300) % 2 === 0;
  g.panel(b.x, b.y, b.w, b.h, selected ? '#3a2470' : '#1a1030', selected ? (pulse ? '#fff3a0' : '#ffd84a') : '#7a6aa0');
  g.text(b.label, b.x + b.w / 2, b.y + Math.round((b.h - 7) / 2), selected ? '#ffd84a' : '#ffffff', 1, 'center');
}
export const hit = (b, e) => e.x >= b.x && e.x < b.x + b.w && e.y >= b.y && e.y < b.y + b.h;

// Vertical menu controlled by taps, arrow keys, or punches
// (left punch = up, right punch = down, fist up high = select).
export class Nav {
  constructor(n, sel = 0) { this.n = n; this.sel = sel; }
  handle(e, game, buttons) {
    if (e.type === 'nav' && e.dir === 'up') { this.sel = (this.sel + this.n - 1) % this.n; game.sound.sfx('move'); }
    else if (e.type === 'nav' && e.dir === 'down') { this.sel = (this.sel + 1) % this.n; game.sound.sfx('move'); }
    else if (e.type === 'punch' && e.src !== 'key') { this.sel = (this.sel + (e.side === 'L' ? this.n - 1 : 1)) % this.n; game.sound.sfx('move'); }
    else if (e.type === 'punch' && e.src === 'key') { this.sel = (this.sel + (e.side === 'L' ? this.n - 1 : 1)) % this.n; game.sound.sfx('move'); }
    else if (e.type === 'star' || e.type === 'confirm') { game.sound.sfx('select'); return this.sel; }
    else if (e.type === 'tap' && buttons) {
      const i = buttons.findIndex(b => hit(b, e));
      if (i >= 0) { this.sel = i; game.sound.sfx('select'); return i; }
    }
    return -1;
  }
}

export function menuBg(g, t, c1 = '#140a2c', c2 = '#2a1250') {
  const W = g.W, H = g.H;
  const bands = [c1, '#1c0e38', c2, '#3a1866'];
  bands.forEach((c, i) => g.rect(0, i * H / 4, W, H / 4 + 1, c));
  // sweeping spotlights
  for (let i = 0; i < 2; i++) {
    const x = W / 2 + Math.sin(t / 1400 + i * 2.2) * W * 0.4;
    g.alpha(0.08, () => g.poly([x - 8, 0, x + 8, 0, x + 60, H, x - 60, H], '#ffffff'));
  }
  // twinkling arena lights
  for (let i = 0; i < 40; i++) {
    const x = (i * 53 + 17) % W, y = (i * 37 + 11) % 90;
    if ((Math.floor(t / 300) + i) % 5 === 0) g.rect(x, y, 1, 1, '#ffffff');
    else g.rect(x, y, 1, 1, '#6a5aa0');
  }
  g.rect(0, H - 26, W, 26, '#0c0618');
  g.rect(0, H - 26, W, 1, '#ff4fa3');
}

// Text entry. Some embedded browsers block prompt(); then nothing changes.
export function ask(msg, def) {
  try { return window.prompt(msg, def); } catch (e) { return null; }
}

export function hintLine(g, text, short) {
  if (short && g.textWidth(text) > g.W - 6) text = short;
  g.rect(0, g.H - 11, g.W, 11, 'rgba(0,0,0,0.6)');
  g.text(text, g.W / 2, g.H - 9, '#aaaaaa', 1, 'center');
}

export function goldTitle(g, text, x, y, scale, maxW) {
  while (scale > 1 && g.textWidth(text, scale) > (maxW || g.W - 8)) scale--;
  g.otext(text, x, y, '#f0a020', scale, 'center', '#2a0a00');
  const b = g.b;
  b.save();
  b.beginPath();
  b.rect(0, y, g.W, Math.round(3.5 * scale));
  b.clip();
  g.text(text, x, y, '#ffe680', scale, 'center');
  b.restore();
}

export function portrait(g, look, x, y, s, t, mood = 'grin') {
  const p = basePose();
  p.by = Math.sin(t / 300) * 1.5;
  p.eyes = mood === 'smirk' ? 'angry' : 'open';
  p.mouth = mood;
  drawBoxer(g, look, p, x, y, s, t);
}

// ------------------------------------------------------------------ Title
export class TitleScene {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; this.nav = new Nav(2); this.game.input.touchButtons = []; }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    this.buttons = [
      { x: g.W / 2 - 60, y: g.H - 46, w: 120, h: 20, label: 'TAP TO START' },
      { x: g.W - 92, y: g.H - 20, w: 88, h: 14, label: 'NO CAMERA?' },
    ];
    for (const e of events) {
      const i = this.nav.handle(e, this.game, this.buttons);
      if (i === 0) this.game.start('camera');
      else if (i === 1) this.game.start('manual');
    }
  }
  draw(g) {
    const t = this.t, W = g.W, H = g.H, game = this.game;
    menuBg(g, t);
    const p = basePose();
    p.gl = { x: -16, y: 2, s: 1.1 }; p.gr = { x: 16, y: 2, s: 1.1 };
    p.by = Math.sin(t / 300) * 1.5;
    p.eyes = Math.floor(t / 2600) % 6 === 0 ? 'wink' : 'open';
    p.mouth = 'grin';
    drawBoxer(g, game.frontLook, p, W / 2, 118, 1, t);
    goldTitle(g, game.playerName, W / 2, 12, game.playerName.length > 7 ? 4 : 5);
    g.otext('* KNOCKOUT CHAMPIONSHIP *', W / 2, 52, '#ff7ac0', 1, 'center');
    if (game.nickname) g.otext('"' + game.nickname + '"', W / 2, 64, '#5ef0ff', 1, 'center');
    this.buttons && this.buttons.forEach((b, i) => {
      if (i === 0) { if (Math.floor(t / 500) % 2 === 0 || this.nav.sel === 0) drawButton(g, b, this.nav.sel === 0, t); }
      else drawButton(g, b, this.nav.sel === 1, t);
    });
    if (game.save.career.champion) drawBelt(g, W / 2, 150, 0.6);
    if (g.portrait) { g.rect(0, 0, W, 12, '#000'); g.text('TURN YOUR DEVICE SIDEWAYS', W / 2, 3, '#ffd84a', 1, 'center'); }
  }
}

// ------------------------------------------------------------------ Loading (camera + tracker)
export class LoadingScene {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; this.nav = new Nav(2); }
  update(dt, events) {
    this.t += dt;
    const pose = this.game.pose;
    if (pose.status === 'ready' && this.t > 600) {
      this.game.afterCameraReady();
      return;
    }
    if (pose.status === 'error') {
      const g = this.game.gfx;
      this.buttons = [
        { x: g.W / 2 - 70, y: 126, w: 140, h: 18, label: 'TRY AGAIN' },
        { x: g.W / 2 - 70, y: 150, w: 140, h: 18, label: 'PLAY WITHOUT CAMERA' },
      ];
      for (const e of events) {
        const i = this.nav.handle(e, this.game, this.buttons);
        if (i === 0) location.reload();
        else if (i === 1) this.game.start('manual');
      }
    }
  }
  draw(g) {
    const W = g.W, t = this.t, pose = this.game.pose;
    menuBg(g, t);
    if (pose.status === 'error') {
      g.otext('CAMERA PROBLEM', W / 2, 26, '#ff6060', 2, 'center');
      g.paragraph(pose.error || 'Unknown error', W / 2, 50, W - 40, '#ffffff', 1, 'center');
      g.paragraph('The camera needs the https:// web address, and permission to use the camera.', W / 2, 92, W - 40, '#aaaaaa', 1, 'center');
      this.buttons && this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
      return;
    }
    const msg = pose.status === 'model' ? 'WARMING UP THE MOTION TRACKER' : 'STARTING THE CAMERA';
    g.otext(msg, W / 2, 70, '#ffd84a', 1, 'center');
    g.text(pose.status === 'camera' ? 'TAP "ALLOW" IF YOUR DEVICE ASKS' : 'THIS TAKES A FEW SECONDS...', W / 2, 86, '#ffffff', 1, 'center');
    for (let i = 0; i < 5; i++) drawStar(g, W / 2 - 24 + i * 12, 108 + Math.sin(t / 150 + i) * 4, (Math.floor(t / 200) % 5) === i ? '#ffd84a' : '#555');
  }
}

// ------------------------------------------------------------------ My Boxer
export class BoxerScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    this.t = 0;
    this.next = arg && arg.next;
    this.sel = 0;
    this.makeRows();
    this.game.input.touchButtons = [];
  }
  makeRows() {
    const custom = !familyMember(this.game.save.settings.family);
    this.rows = [
      { label: 'BOXER', kind: 'family' },
      { label: 'NAME', kind: 'text', key: 'name' },
      ...(custom ? [
        { label: 'NICKNAME', kind: 'list', key: 'nickIndex', list: NICKNAMES },
        { label: 'SKIN', kind: 'list', key: 'skin', list: SKIN_TONES.map((c, i) => 'TONE ' + (i + 1)) },
        { label: 'HAIR', kind: 'list', key: 'hairColor', list: HAIR_COLORS.map(h => h[0]) },
        { label: 'STYLE', kind: 'list', key: 'hairStyle', list: HAIR_STYLES.map(h => h[0]) },
        { label: 'OUTFIT', kind: 'list', key: 'outfit', list: OUTFITS.map(h => h[0]) },
        { label: 'GLOVES', kind: 'list', key: 'gloves', list: GLOVES.map(h => h[0]) },
      ] : []),
      { label: 'COACH', kind: 'coach', key: 'coachName' },
      { label: 'DONE', kind: 'done' },
    ];
    this.sel = Math.min(this.sel, this.rows.length - 1);
  }
  change(row, d) {
    const st = this.game.save.settings;
    if (row.kind === 'family') {
      const ids = ['', ...FAMILY.map(m => m.id)];
      const i = Math.max(0, ids.indexOf(st.family || ''));
      st.family = ids[(i + d + ids.length) % ids.length];
      const m = familyMember(st.family);
      if (m) {
        st.name = m.name; st.spokenName = m.spoken;
      }
      this.makeRows();
    } else if (row.kind === 'list') { st[row.key] = (st[row.key] + d + row.list.length) % row.list.length; }
    else if (row.kind === 'coach') {
      const i = COACH_NAMES.indexOf(st.coachName);
      st.coachName = COACH_NAMES[(i + d + COACH_NAMES.length) % COACH_NAMES.length];
    }
    this.game.sound.sfx('move');
    this.game.settingsChanged();
  }
  activate(row) {
    const st = this.game.save.settings;
    if (row.kind === 'text') {
      const v = ask("Boxer's name:", st.name);
      if (v && v.trim()) { st.name = v.trim().toUpperCase().slice(0, 9); st.spokenName = v.trim(); this.game.settingsChanged(); }
    } else if (row.kind === 'coach') {
      const v = ask("Coach's name (who's in your corner?):", st.coachName);
      if (v && v.trim()) { st.coachName = v.trim().toUpperCase().slice(0, 14); this.game.settingsChanged(); }
    } else if (row.kind === 'done') {
      this.game.save.boxerMade = true;
      this.game.persist();
      this.game.sound.sfx('select');
      if (this.next) this.game.setScene(this.next.scene, this.next.arg);
      else this.game.setScene('menu');
    } else this.change(row, 1);
  }
  layout(g) {
    const x = Math.round(g.W * 0.42), w = g.W - x - 8;
    const step = this.rows.length > 9 ? 16 : 17;
    return this.rows.map((r, i) => ({ x, y: 24 + i * step, w, h: step - 2, row: r }));
  }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    const L = this.layout(g);
    for (const e of events) {
      if (e.type === 'nav' && e.dir === 'up') { this.sel = (this.sel + this.rows.length - 1) % this.rows.length; this.game.sound.sfx('move'); }
      else if (e.type === 'nav' && e.dir === 'down') { this.sel = (this.sel + 1) % this.rows.length; this.game.sound.sfx('move'); }
      else if (e.type === 'nav' && e.dir === 'left') this.change(this.rows[this.sel], -1);
      else if (e.type === 'nav' && e.dir === 'right') this.change(this.rows[this.sel], 1);
      else if (e.type === 'punch') { const r = this.rows[this.sel]; if (r.kind === 'list' || r.kind === 'coach' || r.kind === 'family') this.change(r, e.side === 'L' ? -1 : 1); }
      else if (e.type === 'star') { this.sel = (this.sel + 1) % this.rows.length; this.game.sound.sfx('move'); if (this.rows[this.sel].kind === 'done' && false) this.activate(this.rows[this.sel]); }
      else if (e.type === 'confirm') this.activate(this.rows[this.sel]);
      else if (e.type === 'back') this.activate(this.rows[this.rows.length - 1]);
      else if (e.type === 'tap') {
        const i = L.findIndex(b => hit(b, e));
        if (i < 0) continue;
        this.sel = i;
        const b = L[i], r = b.row;
        if (r.kind === 'list' || r.kind === 'coach' || r.kind === 'family') {
          if (e.x < b.x + 16) this.change(r, -1);
          else if (e.x > b.x + b.w - 16) this.change(r, 1);
          else this.activate(r);
        } else this.activate(r);
      }
    }
  }
  draw(g) {
    const t = this.t, W = g.W, game = this.game, st = game.save.settings;
    menuBg(g, t);
    g.otext('MY BOXER', W / 2, 6, '#ffd84a', 2, 'center');
    const px = Math.round(W * 0.21);
    const p = basePose(); p.mouth = 'grin'; p.by = Math.sin(t / 300);
    drawBoxer(g, game.frontLook, p, px, 70, 0.95, t);
    g.panel(px - 46, 150, 92, 30, '#120a26', '#ff4fa3');
    g.text(game.playerName, px, 155, '#ffffff', 1, 'center');
    g.text(game.nickname || '', px, 165, '#5ef0ff', 1, 'center');
    this.layout(g).forEach((b, i) => {
      const r = b.row, selected = i === this.sel;
      g.panel(b.x, b.y, b.w, b.h, selected ? '#3a2470' : '#1a1030', selected ? '#ffd84a' : '#5a4a80', null);
      if (r.kind === 'done') { g.text('DONE - LET\'S FIGHT!', b.x + b.w / 2, b.y + 4, selected ? '#ffd84a' : '#8dff6a', 1, 'center'); return; }
      let val = '';
      if (r.kind === 'text') val = st.name;
      else if (r.kind === 'coach') val = st.coachName;
      else if (r.kind === 'family') { const m = familyMember(st.family); val = m ? m.name : 'MAKE MY OWN'; }
      else val = r.list[st[r.key]];
      g.text(r.label, b.x + 5, b.y + 4, '#aaaaaa');
      const vx = b.x + Math.round(b.w * 0.62);
      if (r.kind !== 'text') { g.text('<', b.x + Math.round(b.w * 0.33), b.y + 4, '#ffd84a'); g.text('>', b.x + b.w - 8, b.y + 4, '#ffd84a'); }
      g.text(val.slice(0, 14), vx, b.y + 4, r.kind === 'family' ? '#ffd84a' : '#ffffff', 1, 'center');
      if (r.key === 'skin') g.rect(b.x + b.w - 20, b.y + 4, 7, 7, SKIN_TONES[st.skin]);
      if (r.key === 'hairColor') g.rect(b.x + b.w - 20, b.y + 4, 7, 7, HAIR_COLORS[st.hairColor][1]);
      if (r.key === 'outfit') g.rect(b.x + b.w - 20, b.y + 4, 7, 7, OUTFITS[st.outfit][1]);
      if (r.key === 'gloves') g.rect(b.x + b.w - 20, b.y + 4, 7, 7, GLOVES[st.gloves][1]);
    });
    hintLine(g, 'TAP < > TO CHANGE. TAP NAME OR COACH TO TYPE.', 'TAP < > TO CHANGE. TAP A NAME TO TYPE.');
  }
}

// ------------------------------------------------------------------ Camera check + move training
const STEPS = [
  { id: 'guard', title: 'GLOVES UP!', text: 'Face the screen with your fists up by your chin. Hold still...' },
  { id: 'jabL', title: 'LEFT PUNCHES', text: 'Throw 3 quick punches with your LEFT hand, straight at the screen.' },
  { id: 'jabR', title: 'RIGHT PUNCHES', text: 'Now throw 3 punches with your RIGHT hand.' },
  { id: 'leanL', title: 'DODGE LEFT', text: 'Lean (or step) to your LEFT, then come back to the middle.' },
  { id: 'leanR', title: 'DODGE RIGHT', text: 'Lean (or step) to your RIGHT, then come back.' },
  { id: 'duck', title: 'DUCK!', text: 'Bend your knees and DUCK down quickly, then stand back up.' },
  { id: 'block', title: 'BLOCK', text: 'Put BOTH gloves up in front of your eyes and hold them there.' },
  { id: 'star', title: 'STAR PUNCH', text: 'Shoot one fist HIGH into the air, way above your head!' },
];
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

export class SetupScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    this.t = 0;
    this.mode = arg && arg.train ? 'train' : 'check';
    this.goodT = 0;
    this.stepI = 0;
    this.stepT = 0;
    this.doneT = 0;
    this.calib = JSON.parse(JSON.stringify(this.game.save.calib || DEFAULT_CALIB));
    this.resetStep();
    this.game.input.touchButtons = [];
    this.game.sound.playMusic('menu');
  }
  resetStep() {
    this.stepT = 0; this.samples = []; this.peaks = []; this.count = 0; this.inEx = false; this.ex = null; this.holdT = 0; this.peak = 0; this.stepDone = false; this.doneT = 0;
  }
  get step() { return STEPS[this.stepI]; }
  update(dt, events) {
    this.t += dt;
    const game = this.game, d = game.detector, g = game.gfx;
    this.buttons = [{ x: g.W - 74, y: g.H - 34, w: 70, h: 16, label: this.mode === 'train' ? 'SKIP STEP' : 'SKIP' }];
    for (const e of events) {
      if ((e.type === 'tap' && hit(this.buttons[0], e)) || e.type === 'back') {
        game.sound.sfx('select');
        if (this.mode === 'check') { this.finishCheck(); return; }
        this.completeStep(true);
      }
    }
    if (this.mode === 'check') {
      if (d.present && d.quality === 'good') this.goodT += dt; else this.goodT = Math.max(0, this.goodT - dt);
      if (this.goodT > 1300) this.finishCheck();
      return;
    }
    // ---- training
    if (this.stepI >= STEPS.length) {
      this.doneT += dt;
      if (this.doneT > 2500 || (this.doneT > 800 && events.some(e => e.type === 'tap' || e.type === 'confirm'))) game.setScene('menu');
      return;
    }
    if (this.stepDone) {
      this.doneT += dt;
      if (this.doneT > 900) { this.stepI++; this.resetStep(); if (this.stepI >= STEPS.length) this.finishTraining(); }
      return;
    }
    this.stepT += dt;
    const raw = d.present ? d.raw : null;
    const id = this.step.id;
    if (id === 'guard') {
      if (raw && this.stepT > 900) this.samples.push(raw);
      if (this.samples.length > 30 && this.stepT > 2400) {
        for (const s of ['L', 'R']) {
          this.calib.ext[s].g = clamp(median(this.samples.map(r => r.ext[s])), 0.2, 0.8);
          this.calib.elb[s].g = clamp(median(this.samples.map(r => r.elb[s])), 0.2, 1.4);
        }
        d.setCalib(this.calib);
        d.base = null;
        this.completeStep();
      }
    } else if (id === 'jabL' || id === 'jabR') {
      const s = id === 'jabL' ? 'L' : 'R';
      for (const e of events) if (e.type === 'punch' && e.side === s && e.src !== 'key') this.detected = (this.detected || 0) + 1;
      if (raw) {
        const dExt = raw.ext[s] - this.calib.ext[s].g, dElb = this.calib.elb[s].g - raw.elb[s];
        if (!this.inEx && (dExt > 0.12 || dElb > 0.3)) { this.inEx = true; this.ex = { ext: raw.ext[s], elb: raw.elb[s] }; }
        if (this.inEx) {
          this.ex.ext = Math.max(this.ex.ext, raw.ext[s]); this.ex.elb = Math.min(this.ex.elb, raw.elb[s]);
          if (dExt < 0.06 && dElb < 0.15) { this.inEx = false; this.peaks.push(this.ex); this.count++; game.sound.sfx('hit'); }
        }
      }
      if (this.count >= 3 || this.stepT > 15000) {
        if (this.peaks.length >= 2) {
          const pe = median(this.peaks.map(p => p.ext)), pb = median(this.peaks.map(p => p.elb));
          if (pe - this.calib.ext[s].g >= 0.1) this.calib.ext[s].p = Math.min(1, pe);
          if (this.calib.elb[s].g - pb >= 0.18) this.calib.elb[s].p = pb;
          d.setCalib(this.calib);
        }
        this.detected = 0;
        this.completeStep(this.peaks.length < 2);
      }
    } else if (id === 'leanL' || id === 'leanR' || id === 'duck') {
      if (raw) {
        const v = id === 'leanL' ? -raw.dx : id === 'leanR' ? raw.dx : raw.dy;
        this.peak = Math.max(this.peak, v);
        if (v > 0.28) this.holdT += dt; else this.holdT = 0;
      }
      if (this.holdT > 220) {
        this.calib['_' + id] = this.peak;
        this.completeStep();
      } else if (this.stepT > 12000) this.completeStep(true);
    } else if (id === 'block') {
      if (d.present && d.block) this.holdT += dt; else this.holdT = 0;
      if (this.holdT > 450) this.completeStep();
      else if (this.stepT > 12000) this.completeStep(true);
    } else if (id === 'star') {
      if (events.some(e => e.type === 'star')) this.completeStep();
      else if (this.stepT > 12000) this.completeStep(true);
    }
  }
  completeStep(skipped) {
    if (this.mode !== 'train' || this.stepDone) return;
    this.stepDone = true;
    this.doneT = 0;
    this.skipped = !!skipped;
    this.game.sound.sfx(skipped ? 'move' : 'ok');
  }
  finishTraining() {
    const c = this.calib;
    const lp = Math.min(c._leanL || 0, c._leanR || 0);
    if (lp > 0.3) c.leanT = clamp(0.55 * lp, 0.22, 0.55);
    if ((c._duck || 0) > 0.3) c.duckT = clamp(0.55 * c._duck, 0.22, 0.55);
    delete c._leanL; delete c._leanR; delete c._duck;
    c.done = true;
    this.game.save.calib = c;
    this.game.detector.setCalib(c);
    this.game.persist();
    this.game.sound.sfx('star');
  }
  finishCheck() {
    if (this.game.save.calib && this.game.save.calib.done) { this.game.setScene('menu'); return; }
    this.mode = 'train';
    this.stepI = 0;
    this.resetStep();
  }
  draw(g) {
    const game = this.game, d = game.detector, W = g.W, H = g.H, t = this.t;
    menuBg(g, t);
    // camera view
    const cw = Math.min(150, Math.round(W * 0.47)), ch = Math.round(cw * 0.75);
    const cx = 8, cy = 26;
    g.rect(cx - 2, cy - 2, cw + 4, ch + 4, d.present ? '#5cff6a' : '#ff4a4a');
    const b = g.b;
    b.save(); b.translate(cx + cw, cy); b.scale(-1, 1);
    try { b.drawImage(game.pose.video, 0, 0, cw, ch); } catch (e) { g.rect(0, 0, cw, ch, '#000'); }
    b.restore();
    if (d.pts) {
      const a = d.pts.aspect, P = d.pts;
      const m = q => [cx + q.x / a * cw, cy + q.y * ch];
      const segs = [[P.sh.L, P.sh.R], [P.sh.L, P.el.L], [P.el.L, P.wr.L], [P.sh.R, P.el.R], [P.el.R, P.wr.R], [P.sh.L, P.hip.L], [P.sh.R, P.hip.R], [P.hip.L, P.hip.R]];
      for (const [p1, p2] of segs) { const A = m(p1), B = m(p2); g.capsule(A[0], A[1], B[0], B[1], 1, '#5cff6a'); }
      for (const q of [P.wr.L, P.wr.R]) { const A = m(q); g.oval(A[0], A[1], 3, 3, '#ffd84a'); }
      const N = m(P.nose); g.oval(N[0], N[1], 2, 2, '#ff4fa3');
    }
    const tx = cx + cw + 10, tw = W - tx - 8;
    if (this.mode === 'check') {
      g.otext('CAMERA CHECK', W / 2, 6, '#ffd84a', 2, 'center');
      const q = d.present ? d.quality : 'none';
      const msgs = {
        none: ['STAND IN FRONT OF THE CAMERA', 'About 6 to 8 feet back, facing the screen.'],
        close: ['STEP BACK A LITTLE', 'I need to see you from your head down to your hips.'],
        far: ['COME A LITTLE CLOSER', "You're a bit far away."],
        left: ['MOVE TO YOUR RIGHT', 'Get to the middle of the picture.'],
        right: ['MOVE TO YOUR LEFT', 'Get to the middle of the picture.'],
        good: ['LOOKING GOOD! HOLD IT...', 'Perfect spot. Remember it!'],
      }[q];
      g.paragraph(msgs[0], tx, 40, tw, q === 'good' ? '#8dff6a' : '#ffd84a');
      g.paragraph(msgs[1], tx, 70, tw, '#ffffff');
      g.paragraph('Tip: clear some space so you can punch, lean and duck safely.', tx, 110, tw, '#aaaaaa');
    } else if (this.stepI >= STEPS.length) {
      g.otext('TRAINING COMPLETE!', W / 2, 6, '#8dff6a', 2, 'center');
      g.paragraph(game.coachName + ': "You\'re ready, ' + game.playerName + '! Let\'s go win that belt!"', tx, 40, tw, '#ffffff');
    } else {
      const st = this.step;
      g.otext('TRAINING ' + (this.stepI + 1) + '/' + STEPS.length, W / 2, 6, '#ffd84a', 2, 'center');
      g.otext(st.title, tx, 30, '#ff7ac0', 1);
      g.paragraph(st.text, tx, 44, tw, '#ffffff');
      if (st.id === 'jabL' || st.id === 'jabR') {
        for (let i = 0; i < 3; i++) drawStar(g, tx + 6 + i * 14, 104, i < this.count ? '#ffd84a' : '#444', true);
      }
      if (this.stepDone) g.otext(this.skipped ? 'OKAY, MOVING ON' : 'NICE!', tx + tw / 2, 120, this.skipped ? '#aaaaaa' : '#8dff6a', 2, 'center');
      else if (!d.present) g.paragraph("I can't see you! Step into the camera view.", tx, 122, tw, '#ff8a8a');
    }
    this.buttons && drawButton(g, this.buttons[0], false, t);
    { const full = 'MOTION TRACKING RUNS ON THIS DEVICE. NO VIDEO IS SAVED.';
      g.text(g.textWidth(full) > W - 12 ? 'NO VIDEO IS SAVED OR SENT ANYWHERE.' : full, 6, H - 9, '#6a6a8a'); }
  }
}

// ------------------------------------------------------------------ Main menu
export class MenuScene {
  constructor(game) { this.game = game; }
  enter() {
    this.t = 0;
    this.nav = this.nav || new Nav(7);
    this.game.input.touchButtons = [];
    this.game.clearMatch();
    this.game.sound.playMusic('title');
  }
  items() {
    const next = this.game.nextOpponent();
    return [
      { label: next ? 'FIGHT: ' + next.name : 'DEFEND YOUR TITLE', act: () => this.game.setScene('intro', { opp: next || OPPONENTS[OPPONENTS.length - 1] }) },
      { label: 'THE CIRCUIT', act: () => this.game.setScene('circuit') },
      { label: 'FAMILY CIRCUIT', act: () => this.game.setScene('circuit', { family: true }) },
      { label: '2 PLAYERS', act: () => this.game.setScene('twoplayer') },
      { label: 'MY BOXER', act: () => this.game.setScene('boxer') },
      { label: 'TRAIN MY MOVES', act: () => this.game.controlMode === 'camera' ? this.game.setScene('setup', { train: true }) : this.game.setScene('howto') },
      { label: 'SETTINGS', act: () => this.game.setScene('settings') },
    ];
  }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    const items = this.items();
    const bw = Math.min(150, Math.round(g.W * 0.5));
    this.buttons = items.map((it, i) => ({ x: 10, y: 51 + i * 18, w: bw, h: 16, label: it.label }));
    for (const e of events) {
      const i = this.nav.handle(e, this.game, this.buttons);
      if (i >= 0) { items[i].act(); return; }
    }
  }
  draw(g) {
    const t = this.t, W = g.W, game = this.game;
    menuBg(g, t);
    goldTitle(g, game.playerName, 10 + Math.min(150, Math.round(g.W * 0.5)) / 2, 6 + (game.playerName.length > 8 ? 4 : 0), 3, Math.min(150, Math.round(g.W * 0.5)));
    g.text(game.nickname ? '"' + game.nickname + '"' : '', 10 + Math.min(150, Math.round(W * 0.5)) / 2, 30, '#5ef0ff', 1, 'center');
    const c = game.save.career, r = game.save.records;
    g.text('RECORD ' + c.wins + '-' + c.losses + (c.champion ? '  * CHAMPION *' : ''), 10 + Math.min(150, Math.round(W * 0.5)) / 2, 41, '#ffd84a', 1, 'center');
    this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    // next opponent preview
    const next = game.nextOpponent() || OPPONENTS[OPPONENTS.length - 1];
    const px = Math.round(W * 0.77);
    portrait(g, next.look, px, 80, 0.85, t, 'smirk');
    g.panel(px - 60, 118, 120, 46, '#120a26', '#ff4fa3');
    g.text(game.nextOpponent() ? 'NEXT OPPONENT' : 'REMATCH THE CHAMP', px, 122, '#aaaaaa', 1, 'center');
    g.text(next.name, px, 132, '#ffffff', 1, 'center');
    g.text('"' + next.nick + '"', px, 142, '#5ef0ff', 1, 'center');
    g.text('PUNCHES: ' + r.lifetimePunches.toLocaleString('en-US'), px, 154, '#8dff6a', 1, 'center');
    hintLine(g, game.controlMode === 'camera' ? 'L PUNCH: UP  R PUNCH: DOWN  FIST UP HIGH: PICK' : 'TAP A BUTTON, OR ARROW KEYS + ENTER', 'L PUNCH: UP  R PUNCH: DOWN  FIST UP: PICK');
  }
}

// ------------------------------------------------------------------ How to play (shown in no-camera mode)
export class HowToScene {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; }
  update(dt, events) {
    this.t += dt;
    if (this.t > 400 && events.some(e => ['tap', 'confirm', 'back', 'star', 'punch'].includes(e.type))) this.game.setScene('menu');
  }
  draw(g) {
    const W = g.W;
    menuBg(g, this.t);
    g.otext('HOW TO FIGHT', W / 2, 6, '#ffd84a', 2, 'center');
    const lines = [
      ['PUNCH', 'Throw a punch straight at the screen.', 'KEY: Z / X'],
      ['DODGE', 'Lean left or right.', 'LEFT/RIGHT'],
      ['DUCK', 'Bend your knees, dip down.', 'KEY: DOWN'],
      ['BLOCK', 'Both gloves up in front of your eyes.', 'KEY: UP'],
      ['STAR PUNCH', 'Fist high into the air (needs a star).', 'KEY: SPACE'],
    ];
    const showKeys = this.game.controlMode !== 'camera';
    lines.forEach(([a, b, c], i) => {
      const y = 30 + i * 22;
      g.text(a, 10, y, '#ff7ac0');
      if (showKeys) g.text(c, 10, y + 9, '#777777');
      g.paragraph(b, 80, y, W - 86, '#ffffff');
    });
    g.paragraph('Earn stars by dodging and punching right away, or by punching just as your opponent winds up.', W / 2, 146, W - 30, '#ffd84a', 1, 'center');
    hintLine(g, 'TAP TO GO BACK');
  }
}

// ------------------------------------------------------------------ The Circuit (pick an opponent)
export class CircuitScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    this.t = 0;
    this.fam = !!(arg && arg.family);
    this.idx = this.fam ? 0 : Math.max(0, OPPONENTS.indexOf(this.game.nextOpponent() || OPPONENTS[0]));
    this.game.input.touchButtons = [];
  }
  get list() { return this.fam ? FAMILY : OPPONENTS; }
  unlocked(i) { return this.fam || i === 0 || this.game.save.career.beaten.includes(OPPONENTS[i - 1].id); }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx, W = g.W, H = g.H;
    this.btn = {
      prev: { x: 4, y: 70, w: 24, h: 40, label: '<' },
      next: { x: W - 28, y: 70, w: 24, h: 40, label: '>' },
      fight: { x: W - 108, y: H - 24, w: 100, h: 18, label: this.unlocked(this.idx) ? 'FIGHT!' : 'LOCKED' },
      back: { x: 6, y: H - 22, w: 50, h: 16, label: 'BACK' },
      swap: { x: 60, y: H - 22, w: Math.min(110, W - 172), h: 16, label: this.fam ? 'NEON CIRCUIT' : 'FAMILY CIRCUIT' },
    };
    const list = this.list;
    const go = d => { this.idx = (this.idx + d + list.length) % list.length; this.game.sound.sfx('move'); };
    for (const e of events) {
      if ((e.type === 'nav' && e.dir === 'left') || (e.type === 'punch' && e.side === 'L') || (e.type === 'tap' && hit(this.btn.prev, e))) go(-1);
      else if ((e.type === 'nav' && e.dir === 'right') || (e.type === 'punch' && e.side === 'R') || (e.type === 'tap' && hit(this.btn.next, e))) go(1);
      else if (e.type === 'back' || (e.type === 'tap' && hit(this.btn.back, e))) { this.game.sound.sfx('select'); this.game.setScene('menu'); return; }
      else if ((e.type === 'nav' && (e.dir === 'up' || e.dir === 'down')) || (e.type === 'tap' && hit(this.btn.swap, e))) { this.game.sound.sfx('select'); this.enter({ family: !this.fam }); return; }
      else if (e.type === 'star' || e.type === 'confirm' || (e.type === 'tap' && hit(this.btn.fight, e))) {
        if (this.unlocked(this.idx)) { this.game.sound.sfx('select'); this.game.setScene('intro', { opp: list[this.idx] }); return; }
        this.game.sound.sfx('blocked');
      }
    }
  }
  draw(g) {
    const list = this.list;
    const t = this.t, W = g.W, H = g.H, opp = list[this.idx];
    menuBg(g, t);
    g.otext(this.fam ? 'THE FAMILY CIRCUIT' : 'THE NEON CIRCUIT', W / 2, 5, this.fam ? '#ff9ac0' : '#ffd84a', 2, 'center');
    for (let i = 0; i < list.length; i++) {
      const x = W / 2 - (list.length - 1) * 8 + i * 16;
      const beaten = this.game.save.career.beaten.includes(list[i].id);
      g.rect(x - 3, 22, 6, 6, i === this.idx ? '#ffd84a' : beaten ? '#8dff6a' : this.unlocked(i) ? '#ffffff' : '#444');
    }
    const un = this.unlocked(this.idx);
    const px = Math.round(W * 0.3);
    if (un) portrait(g, opp.look, px, 70, 0.9, t, 'smirk');
    else {
      g.oval(px, 56, 16, 18, '#2a2040'); g.oval(px, 110, 30, 32, '#2a2040');
      g.otext('?', px, 46, '#7a6aa0', 3, 'center');
    }
    const tx = Math.round(W * 0.53), tw = W - tx - 32;
    let y = 36;
    g.text('#' + (this.idx + 1) + ' OF ' + list.length, tx, y, '#aaaaaa'); y += 11;
    if (un) {
      for (const ln of g.wrap(opp.name, tw)) { g.otext(ln, tx, y, '#ffffff', 1); y += 10; }
      y += g.paragraph('"' + opp.nick + '"', tx, y, tw, '#5ef0ff') + 5;
      y += g.paragraph('FROM: ' + opp.from, tx, y, tw, '#ffd84a');
      y += g.paragraph('RECORD: ' + opp.record, tx, y, tw, '#ffd84a') + 4;
      const beaten = this.game.save.career.beaten.includes(opp.id);
      g.text(beaten ? 'BEATEN!' : 'NOT BEATEN YET', tx, y, beaten ? '#8dff6a' : '#ff8a8a'); y += 10;
      const best = this.game.save.records.fastestKO[opp.id];
      if (best) { y += g.paragraph('FASTEST KO: ' + fmtTime(best), tx, y, tw, '#8dff6a'); }
      y += 5;
      const quote = g.wrap('"' + opp.quote + '"', tw);
      const room = Math.floor((H - 30 - y) / 9);
      if (room >= 2) quote.slice(0, room).forEach((ln, i) => g.text(i === room - 1 && quote.length > room ? ln.replace(/\S*$/, '...') : ln, tx, y + i * 9, '#aaaaaa'));
    } else {
      g.otext('???', tx, y, '#ffffff', 1); y += 16;
      g.paragraph('Beat ' + OPPONENTS[this.idx - 1].name + ' to unlock.', tx, y, tw, '#aaaaaa');
    }
    for (const k of ['prev', 'next', 'back', 'swap']) drawButton(g, this.btn[k], false, t);
    drawButton(g, this.btn.fight, un, t);
  }
}

function fmtTime(ms) { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

// ------------------------------------------------------------------ Settings
export class SettingsScene {
  constructor(game) { this.game = game; }
  enter() {
    this.t = 0; this.sel = 0; this.scroll = 0; this.confirmReset = false;
    this.game.input.touchButtons = [];
    const st = this.game.save.settings;
    const onoff = v => v ? 'ON' : 'OFF';
    this.rows = [
      { label: 'DIFFICULTY', get: () => st.difficulty, change: d => { const L = ['EASY', 'NORMAL', 'HARD']; st.difficulty = L[(L.indexOf(st.difficulty) + d + 3) % 3]; } },
      { label: 'ROUND LENGTH', get: () => st.roundSecs + ' SEC', change: d => { const L = [60, 90, 120, 180]; st.roundSecs = L[(L.indexOf(st.roundSecs) + d + L.length) % L.length]; } },
      { label: 'MOVE HINTS', get: () => onoff(st.hints), change: () => { st.hints = !st.hints; } },
      { label: 'TV MODE (WIRELESS)', get: () => onoff(st.tvMode), change: () => { st.tvMode = !st.tvMode; } },
      { label: 'PUNCH SENSITIVITY', get: () => ['LOW', 'MEDIUM', 'HIGH'][st.sensitivity], change: d => { st.sensitivity = (st.sensitivity + d + 3) % 3; } },
      { label: 'CAMERA PREVIEW', get: () => onoff(st.showCam), change: () => { st.showCam = !st.showCam; } },
      { label: 'MUSIC', get: () => onoff(st.music), change: () => { st.music = !st.music; } },
      { label: 'SOUND EFFECTS', get: () => onoff(st.sfx), change: () => { st.sfx = !st.sfx; } },
      { label: 'ANNOUNCER VOICE', get: () => onoff(st.voice), change: () => { st.voice = !st.voice; } },
      { label: 'ANNOUNCER SAYS', get: () => st.spokenName, tap: () => { const v = ask('How should the announcer say your name? (spell it how it sounds)', st.spokenName); if (v && v.trim()) st.spokenName = v.trim(); this.game.sound.say(st.spokenName + '!'); } },
      { label: 'MOTION METERS', get: () => onoff(this.game.debug), change: () => { this.game.debug = !this.game.debug; } },
      { label: 'RETRAIN MY MOVES', get: () => '', tap: () => this.game.setScene('setup', { train: true }) },
      { label: 'RESET CAREER', get: () => this.confirmReset ? 'TAP AGAIN!' : '', tap: () => { if (this.confirmReset) { this.game.resetCareer(); this.confirmReset = false; } else this.confirmReset = true; } },
      { label: 'BACK', get: () => '', tap: () => this.game.setScene('menu') },
    ];
  }
  act(row, d = 1) {
    this.game.sound.sfx('move');
    if (row.change) row.change(d); else if (row.tap) row.tap();
    if (row.label !== 'RESET CAREER') this.confirmReset = false;
    this.game.settingsChanged();
  }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    const rowH = 12, top = 24, vis = Math.floor((g.H - top - 14) / rowH);
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + vis) this.scroll = this.sel - vis + 1;
    this.vis = vis;
    for (const e of events) {
      if (e.type === 'nav' && e.dir === 'up') { this.sel = (this.sel + this.rows.length - 1) % this.rows.length; this.game.sound.sfx('move'); }
      else if (e.type === 'nav' && e.dir === 'down') { this.sel = (this.sel + 1) % this.rows.length; this.game.sound.sfx('move'); }
      else if (e.type === 'nav' && (e.dir === 'left' || e.dir === 'right')) { const r = this.rows[this.sel]; if (r.change) this.act(r, e.dir === 'left' ? -1 : 1); }
      else if (e.type === 'confirm' || e.type === 'star') this.act(this.rows[this.sel]);
      else if (e.type === 'punch') { this.sel = (this.sel + (e.side === 'L' ? this.rows.length - 1 : 1)) % this.rows.length; this.game.sound.sfx('move'); }
      else if (e.type === 'back') { this.game.setScene('menu'); return; }
      else if (e.type === 'tap') {
        const i = Math.floor((e.y - top) / rowH) + this.scroll;
        if (e.y >= top && i >= 0 && i < this.rows.length && i < this.scroll + vis) { this.sel = i; this.act(this.rows[i], e.x < g.W * 0.55 && this.rows[i].change ? 1 : 1); }
        else if (e.y < top) { this.scroll = Math.max(0, this.scroll - 3); this.sel = this.scroll; }
        else if (e.y > g.H - 14) { this.sel = Math.min(this.rows.length - 1, this.scroll + vis); }
      }
    }
  }
  draw(g) {
    const W = g.W, H = g.H;
    menuBg(g, this.t);
    g.otext('SETTINGS', W / 2, 5, '#ffd84a', 2, 'center');
    const rowH = 12, top = 24;
    for (let k = 0; k < this.vis && k + this.scroll < this.rows.length; k++) {
      const i = k + this.scroll, r = this.rows[i], y = top + k * rowH;
      const sel = i === this.sel;
      g.rect(8, y, W - 16, rowH - 1, sel ? '#3a2470' : 'rgba(20,10,40,0.8)');
      if (sel) g.frame(8, y, W - 16, rowH - 1, '#ffd84a');
      g.text(r.label, 14, y + 2, sel ? '#ffd84a' : '#ffffff');
      g.text(String(r.get()).toUpperCase().slice(0, 16), W - 14, y + 2, '#5ef0ff', 1, 'right');
    }
    if (this.scroll > 0) g.text('^ MORE', W / 2, 16, '#888', 1, 'center');
    if (this.scroll + this.vis < this.rows.length) g.text('_ MORE', W / 2, H - 11, '#888', 1, 'center');
    if (this.rows[this.sel].label.startsWith('TV MODE')) g.text('ADDS EXTRA TIME TO REACT FOR SCREEN-MIRRORING DELAY', W / 2, H - 20, '#aaaaaa', 1, 'center');
  }
}

// ------------------------------------------------------------------ Pre-fight intro
export class IntroScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    this.opp = arg.opp;
    this.t = 0;
    this.stage = 0;
    this.game.input.touchButtons = [];
    this.game.sound.playMusic('menu');
    const g = this.game;
    this.game.sound.say(this.opp.intro);
    this.said2 = false;
    this.tip = fill(this.opp.tips[0], { name: g.playerName, coach: g.coachName });
  }
  update(dt, events) {
    this.t += dt;
    const game = this.game;
    const go = events.some(e => e.type === 'punch' || e.type === 'star' || e.type === 'confirm' || e.type === 'tap');
    const back = events.some(e => e.type === 'back');
    if (back) { game.sound.hush(); game.setScene('menu'); return; }
    if (this.stage === 0 && (this.t > 6500 || (go && this.t > 800))) {
      this.stage = 1; this.t = 0;
      const nick = game.nickname ? ', ' + game.nickname.toLowerCase().replace('the ', 'the ') + ',' : '';
      game.sound.say(`And in the blue corner... from ${HOME_GYM.toLowerCase()}... ${game.spokenName}${nick}!`);
      game.sound.sfx('cheer');
      return;
    }
    if (this.stage === 1 && (this.t > 5500 || (go && this.t > 800))) { this.stage = 2; this.t = 0; return; }
    if (this.stage === 2 && go && this.t > 300) {
      game.sound.hush();
      game.setScene('fight', { opp: this.opp });
    }
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, game = this.game, opp = this.opp;
    drawArena(g, opp.arena, t, 0.6);
    g.rect(0, 0, W, H, 'rgba(10,5,25,0.55)');
    if (this.stage === 0 || this.stage === 2) {
      const px = Math.round(W * 0.28);
      portrait(g, opp.look, px, 76, 1, t, 'smirk');
      const tx = Math.round(W * 0.52), tw = W - tx - 8;
      g.panel(tx - 6, 24, tw + 10, 130, 'rgba(15,8,35,0.92)', '#ff4fa3');
      g.text(this.stage === 2 ? 'TONIGHT YOU FIGHT' : 'OPPONENT', tx, 30, '#aaaaaa');
      g.otext(opp.name, tx, 42, '#ffffff', 1);
      g.text('"' + opp.nick + '"', tx, 54, '#5ef0ff');
      g.text('FROM: ' + opp.from, tx, 68, '#ffd84a');
      g.text('RECORD: ' + opp.record, tx, 78, '#ffd84a');
      if (this.stage === 0) g.paragraph('"' + opp.quote + '"', tx, 94, tw, '#ffffff');
      else {
        g.text(game.coachName + ':', tx, 92, '#8dff6a');
        g.paragraph(this.tip, tx, 102, tw, '#ffffff');
      }
    } else {
      const px = Math.round(W * 0.72);
      const p = basePose(); p.mouth = 'grin'; p.by = Math.sin(t / 300) * 1.5;
      Object.assign(p, blendPose(p, POSES.cheer, clamp((t - 600) / 400, 0, 1) * (Math.floor(t / 900) % 2 ? 1 : 0.85)));
      drawBoxer(g, game.frontLook, p, px, 82, 1, t);
      const tx = 10, tw = Math.round(W * 0.48);
      g.panel(tx - 4, 24, tw, 118, 'rgba(15,8,35,0.92)', '#5ef0ff');
      g.text('IN THE BLUE CORNER', tx + 2, 30, '#aaaaaa');
      goldTitle(g, game.playerName, tx + tw / 2 - 2, 44, 2, tw - 6);
      g.text(game.nickname ? '"' + game.nickname + '"' : '', tx + tw / 2 - 2, 64, '#5ef0ff', 1, 'center');
      g.text('FROM: ' + HOME_GYM, tx + 2, 80, '#ffd84a');
      const c = game.save.career;
      g.text('RECORD: ' + c.wins + '-' + c.losses, tx + 2, 90, '#ffd84a');
      g.text('COACH: ' + game.coachName, tx + 2, 100, '#ffd84a');
      g.text('LIFETIME PUNCHES:', tx + 2, 114, '#8dff6a');
      g.text(game.save.records.lifetimePunches.toLocaleString('en-US'), tx + 2, 124, '#8dff6a');
    }
    if (this.stage === 2) {
      if (Math.floor(t / 450) % 2 === 0) g.otext(game.controlMode === 'camera' ? 'THROW A PUNCH TO START!' : 'TAP OR PRESS ENTER TO START!', W / 2, H - 26, '#ffd84a', 1, 'center');
    } else hintLine(g, game.controlMode === 'camera' ? 'PUNCH TO SKIP' : 'TAP TO SKIP');
  }
}

// ------------------------------------------------------------------ Fight wrapper
export class FightScene {
  constructor(game) { this.game = game; }
  enter(arg) {
    this.fight = new Fight(this.game, arg.opp);
    this.game.sound.stopMusic();
    this.setupTouch();
  }
  setupTouch() {
    const game = this.game, g = game.gfx;
    const touch = game.controlMode === 'manual' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0);
    this.touch = touch;
    if (!touch) { game.input.touchButtons = []; return; }
    const s = 26, y = g.H - s - 4;
    game.input.touchButtons = [
      { id: 'dl', x: 4, y, w: s, h: s, label: '[' },
      { id: 'duck', x: 6 + s, y, w: s, h: s, label: '_' },
      { id: 'dr', x: 8 + 2 * s, y, w: s, h: s, label: ']' },
      { id: 'block', x: 6 + s, y: y - s - 2, w: s, h: s, label: 'B' },
      { id: 'pl', x: g.W - 3 * s - 8, y, w: s, h: s, label: 'L' },
      { id: 'pr', x: g.W - s - 4, y, w: s, h: s, label: 'R' },
      { id: 'star', x: g.W - 2 * s - 6, y: y - s - 2, w: s, h: s, label: '*' },
    ];
  }
  update(dt, events, input) {
    this.fight.update(dt, events, input);
    const m = this.game.match;
    if (m && m.onFightUpdate && this.game.scene === this) m.onFightUpdate(this, dt);
  }
  draw(g) {
    this.fight.draw(g);
    const m = this.game.match;
    if (m && m.onFightDraw) m.onFightDraw(g, this);
    if (this.touch && this.fight.phase !== 'break') {
      for (const b of this.game.input.touchButtons) {
        g.alpha(0.45, () => g.panel(b.x, b.y, b.w, b.h, '#000000', '#ffffff', null));
        g.text(b.label, b.x + b.w / 2, b.y + b.h / 2 - 3, '#ffffff', 1, 'center');
      }
    }
  }
}

// ------------------------------------------------------------------ Results
export class ResultsScene {
  constructor(game) { this.game = game; }
  enter(res) {
    this.res = res;
    this.t = 0;
    this.game.input.touchButtons = [];
    const game = this.game, save = game.save, opp = res.opp, s = res.stats;
    const r = save.records, c = save.career;
    this.newRecords = [];
    r.lifetimePunches += s.thrown;
    r.lifetimeLanded += s.landed;
    r.lifetimeDodges += s.dodges;
    r.fights++;
    if (s.thrown > r.mostPunches) { r.mostPunches = s.thrown; this.newRecords.push('MOST PUNCHES IN A FIGHT'); }
    if (s.maxCombo > r.bestCombo) { r.bestCombo = s.maxCombo; if (s.maxCombo >= 3) this.newRecords.push('BEST COMBO: ' + s.maxCombo + ' HITS'); }
    this.win = res.outcome === 'win';
    this.unlocked = null;
    this.champion = false;
    if (this.win) {
      c.wins++;
      if (res.method !== 'DECISION') {
        const prev = r.fastestKO[opp.id];
        if (!prev || res.time < prev) { r.fastestKO[opp.id] = res.time; if (prev) this.newRecords.push('FASTEST KO OF ' + opp.name); }
      }
      if (opp.family) {
        if (!c.beaten.includes(opp.id)) c.beaten.push(opp.id);
      } else if (!c.beaten.includes(opp.id)) {
        c.beaten.push(opp.id);
        const i = OPPONENTS.indexOf(opp);
        if (i < OPPONENTS.length - 1) this.unlocked = OPPONENTS[i + 1];
        else if (!c.champion) { c.champion = true; this.champion = true; }
      }
    } else c.losses++;
    game.persist();
    const fi = FAMILY.indexOf(opp);
    const next = !this.win ? null : opp.family ? FAMILY[fi + 1] || null : game.nextOpponent();
    this.items = [];
    if (this.champion) this.items.push({ label: 'CELEBRATE!', act: () => game.setScene('champion') });
    else if (this.win && next) this.items.push({ label: 'NEXT: ' + next.name, act: () => game.setScene('intro', { opp: next }) });
    this.items.push({ label: this.win ? 'FIGHT AGAIN' : 'REMATCH!', act: () => game.setScene('intro', { opp }) });
    this.items.push({ label: 'MENU', act: () => game.setScene('menu') });
    this.nav = new Nav(this.items.length);
    if (!this.win) {
      const tips = opp.tips.concat(['Remember: dodge first, THEN punch while they\'re open.', 'Punch right as they wind up to steal a star!']);
      this.tip = fill(pick(tips), { name: game.playerName, coach: game.coachName });
    }
    game.sound.playMusic(this.win ? 'title' : 'menu');
  }
  update(dt, events) {
    this.t += dt;
    const g = this.game.gfx;
    this.buttons = this.items.map((it, i) => ({ x: Math.round(g.W * 0.56), y: 104 + i * 22, w: Math.round(g.W * 0.4), h: 18, label: it.label }));
    if (this.t < 900) return;
    for (const e of events) {
      if (e.type === 'punch' && e.src !== 'key') { this.nav.sel = (this.nav.sel + (e.side === 'L' ? this.items.length - 1 : 1)) % this.items.length; this.game.sound.sfx('move'); continue; }
      const i = this.nav.handle(e, this.game, this.buttons);
      if (i >= 0) { this.items[i].act(); return; }
    }
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, res = this.res, s = res.stats, game = this.game;
    menuBg(g, t, this.win ? '#1a1406' : '#140a2c', this.win ? '#3a2a08' : '#2a1250');
    if (this.win) goldTitle(g, res.method === 'DECISION' ? 'YOU WIN!' : res.method === 'TKO' ? 'T.K.O. WIN!' : 'KNOCKOUT!', W / 2, 6, 3);
    else g.otext(res.method === 'DECISION' ? 'SO CLOSE!' : 'NICE TRY!', W / 2, 6, '#ff8a8a', 3, 'center');
    const x = 12;
    {
      const who = (this.win ? 'BEAT ' : 'LOST TO ') + res.opp.name;
      const opts = [who + ' BY ' + res.method + ' IN ROUND ' + res.round, who + ' (' + res.method + ', RD ' + res.round + ')', who];
      g.text(opts.find(o => g.textWidth(o) <= W - 8) || who, W / 2, 34, '#ffffff', 1, 'center');
    }
    const rows = [
      ['PUNCHES THROWN', s.thrown], ['PUNCHES LANDED', s.landed], ['DODGES', s.dodges], ['STARS EARNED', s.stars],
      ['STAR PUNCHES', s.starPunches], ['BEST COMBO', s.maxCombo], ['KNOCKDOWNS', s.kdGiven], ['FIGHT TIME', fmtTime(res.time)],
    ];
    rows.forEach(([a, b], i) => {
      const y = 48 + i * 10;
      g.text(a, x, y, '#aaaaaa');
      g.text(String(b), x + 118, y, '#ffd84a', 1, 'right');
    });
    let y = 48;
    const rx = Math.round(W * 0.56);
    if (this.unlocked) { y += g.paragraph('UNLOCKED: ' + this.unlocked.name + '!', rx, y, W - rx - 8, '#8dff6a') + 3; }
    for (const nr of this.newRecords) {
      const lines = g.wrap('NEW RECORD! ' + nr, W - rx - 8).length;
      if (y + lines * 9 > 100) break;
      y += g.paragraph('NEW RECORD! ' + nr, rx, y, W - rx - 8, '#ff7ac0') + 3;
    }
    if (!this.win && this.tip && y < 80) { g.text(game.coachName + ':', rx, y, '#5ef0ff'); g.paragraph(this.tip, rx, y + 10, W - rx - 8, '#ffffff'); }
    g.text('LIFETIME PUNCHES: ' + game.save.records.lifetimePunches.toLocaleString('en-US'), x, H - 24, '#8dff6a');
    this.buttons && this.buttons.forEach((b, i) => drawButton(g, b, i === this.nav.sel, t));
    hintLine(g, game.controlMode === 'camera' ? 'PUNCH TO MOVE   FIST UP HIGH TO PICK' : 'TAP A BUTTON');
  }
}

// ------------------------------------------------------------------ Champion!
export class ChampionScene {
  constructor(game) { this.game = game; }
  enter() {
    this.t = 0;
    this.fx = new Effects();
    this.game.input.touchButtons = [];
    this.game.sound.playMusic('champion');
    const g = this.game;
    g.sound.say(`Ladies and gentlemen... the NEW champion of the Neon Circuit... ${g.spokenName}!`);
    this.fx.confetti(g.gfx.W, 90);
  }
  update(dt, events) {
    this.t += dt;
    this.fx.update(dt);
    const W = this.game.gfx.W;
    if (Math.random() < dt / 500) this.fx.burst(20 + Math.random() * (W - 40), 20 + Math.random() * 50, 24, [pick(['#ff4f9a', '#ffd84a', '#5ef0ff', '#8dff6a', '#ffffff'])], 1.8, 900);
    if (Math.random() < dt / 2500) this.fx.confetti(W, 30);
    if (this.t > 3000 && events.some(e => ['tap', 'confirm', 'star', 'punch', 'back'].includes(e.type))) this.game.setScene('menu');
  }
  draw(g) {
    const W = g.W, H = g.H, t = this.t, game = this.game;
    drawArena(g, OPPONENTS[OPPONENTS.length - 1].arena, t, 1);
    g.rect(0, 0, W, H, 'rgba(20,10,0,0.35)');
    const p = basePose();
    Object.assign(p, blendPose(p, POSES.cheer, 1));
    p.by = -Math.abs(Math.sin(t / 220)) * 4;
    p.mouth = 'grin'; p.eyes = Math.floor(t / 1500) % 3 === 0 ? 'happy' : 'open';
    drawBoxer(g, { ...game.frontLook, belt: '#e8c040' }, p, W / 2, 104, 1, t);
    this.fx.drawParts(g);
    goldTitle(g, 'CHAMPION!', W / 2, 8, 4);
    g.otext(game.playerName + (game.nickname ? ' "' + game.nickname + '"' : ''), W / 2, 40, '#ffffff', 1, 'center');
    g.panel(W / 2 - 110, H - 40, 220, 34, 'rgba(15,8,35,0.9)', '#ffd84a');
    g.text('WORLD CHAMPION OF THE NEON CIRCUIT', W / 2, H - 34, '#ffd84a', 1, 'center');
    g.text(game.coachName + ': "I\'M SO PROUD OF YOU!"', W / 2, H - 22, '#8dff6a', 1, 'center');
    if (t > 3000 && Math.floor(t / 500) % 2) g.text('PUNCH OR TAP TO CONTINUE', W / 2, H - 12, '#ffffff', 1, 'center');
  }
}
