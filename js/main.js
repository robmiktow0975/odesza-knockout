import { Gfx } from './gfx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { PoseTracker, MotionDetector, DEFAULT_CALIB } from './pose.js';
import { OPPONENTS } from './opponents.js';
import { familyMember } from './family.js';
import { DEFAULT_SETTINGS, NICKNAMES, makeLook, PLAYER_NAME } from './config.js';
import { TitleScene, LoadingScene, BoxerScene, SetupScene, MenuScene, HowToScene, CircuitScene, SettingsScene, IntroScene, FightScene, ResultsScene, ChampionScene } from './scenes.js';
import { TwoPlayerScene, LobbyScene, VsIntroScene, VersusScene, VsResultsScene, RaceResultsScene, TurnsScene } from './versus.js';

const SAVE_KEY = 'odesza-knockout-v1';

function freshSave() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    career: { beaten: [], wins: 0, losses: 0, champion: false },
    records: { lifetimePunches: 0, lifetimeLanded: 0, lifetimeDodges: 0, fights: 0, mostPunches: 0, bestCombo: 0, fastestKO: {} },
    calib: null,
    boxerMade: false,
  };
}

function loadSave() {
  const base = freshSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const s = JSON.parse(raw);
    if (s.settings && s.settings.coachName === 'GRANDPA') s.settings.coachName = 'PAPA TOWNSEND';
    return {
      settings: { ...base.settings, ...(s.settings || {}) },
      career: { ...base.career, ...(s.career || {}) },
      records: { ...base.records, ...(s.records || {}), fastestKO: { ...((s.records || {}).fastestKO || {}) } },
      calib: s.calib || null,
      boxerMade: !!s.boxerMade,
    };
  } catch (e) { return base; }
}

const canvas = document.getElementById('screen');
const gfx = new Gfx(canvas);
const save = loadSave();
const sound = new Sound(save.settings);
const input = new Input(gfx);
const pose = new PoseTracker(document.getElementById('cam'));
const detector = new MotionDetector(save.calib || DEFAULT_CALIB, save.settings.sensitivity);

const game = {
  gfx, sound, input, pose, detector, save,
  debug: false,
  controlMode: 'camera',
  scene: null,
  scenes: {},
  as: null,       // TAKE TURNS: the player whose turn it is (when not the device owner)
  match: null,    // the current online match, if any
  matchHook: null,
  get playerName() { return this.as ? this.as.name : (save.settings.name || PLAYER_NAME).toUpperCase(); },
  get spokenName() { return this.as ? this.as.spoken : save.settings.spokenName || this.playerName; },
  get coachName() { return (save.settings.coachName || 'PAPA TOWNSEND').toUpperCase(); },
  get nickname() { if (this.as) return this.as.nick; const fm = familyMember(save.settings.family); if (fm) return fm.nick; const n = NICKNAMES[save.settings.nickIndex % NICKNAMES.length]; return n === 'NO NICKNAME' ? '' : n; },
  look: null,
  frontLook: null,

  settingsChanged() {
    this.look = makeLook(save.settings);
    this.frontLook = { ...this.look };
    sound.settings = save.settings;
    detector.sensitivity = save.settings.sensitivity;
    if (!save.settings.music) sound.stopMusic();
    this.persist();
  },
  persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* storage may be unavailable */ }
  },
  resetCareer() {
    const f = freshSave();
    save.career = f.career;
    save.records = f.records;
    this.persist();
    sound.sfx('blocked');
  },
  nextOpponent() { return OPPONENTS.find(o => !save.career.beaten.includes(o.id)) || null; },

  setScene(name, arg) {
    const sc = this.scenes[name];
    if (!sc) throw new Error('no scene ' + name);
    input.clear();
    this.scene = sc;
    this.sceneName = name;
    sc.enter(arg || {});
  },

  // Called from the title screen tap.
  start(mode) {
    sound.unlock();
    requestFullscreen();
    requestWakeLock();
    this.controlMode = mode;
    if (mode === 'camera') {
      input.detector = detector;
      pose.start();
      this.setScene('loading');
    } else {
      input.detector = null;
      if (!save.boxerMade) this.setScene('boxer', { next: { scene: 'howto' } });
      else this.setScene('menu');
    }
  },
  afterCameraReady() {
    if (!save.boxerMade) this.setScene('boxer', { next: { scene: 'setup' } });
    else this.setScene('setup');
  },
  endFight(result) { if (this.matchHook) this.matchHook(result); else this.setScene('results', result); },
  // Drop any 2-player state (an online match, or a TAKE TURNS player).
  clearMatch() {
    if (this.match) { try { this.match.net.send({ t: 'quit' }); this.match.net.close(); } catch (e) { } }
    this.match = null;
    this.matchHook = null;
    if (this.as) { this.as = null; this.settingsChanged(); }
  },
};

game.settingsChanged();
const S = game.scenes;
S.title = new TitleScene(game);
S.loading = new LoadingScene(game);
S.boxer = new BoxerScene(game);
S.setup = new SetupScene(game);
S.menu = new MenuScene(game);
S.howto = new HowToScene(game);
S.circuit = new CircuitScene(game);
S.settings = new SettingsScene(game);
S.intro = new IntroScene(game);
S.fight = new FightScene(game);
S.results = new ResultsScene(game);
S.champion = new ChampionScene(game);
S.twoplayer = new TwoPlayerScene(game);
S.lobby = new LobbyScene(game);
S.vsintro = new VsIntroScene(game);
S.vsfight = new VersusScene(game);
S.vsresults = new VsResultsScene(game);
S.raceresults = new RaceResultsScene(game);
S.turns = new TurnsScene(game);
game.setScene('title');
window.__game = game; // handy for testing from the browser console

function requestFullscreen() {
  try {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fn && !document.fullscreenElement && !document.webkitFullscreenElement) {
      const r = fn.call(el);
      if (r && r.catch) r.catch(() => { });
    }
  } catch (e) { }
}

let wakeLock = null;
async function requestWakeLock() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && game.sceneName !== 'title') requestWakeLock();
  if (document.visibilityState === 'hidden' && game.sceneName === 'fight' && game.scene.fight) game.scene.fight.paused = true;
});

const boot = document.getElementById('boot');
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  try {
    if (game.controlMode === 'camera' && pose.ready) {
      const f = pose.poll(now);
      if (f) detector.update(f, pose.aspect, now);
    }
    const events = input.poll();
    if (events.some(e => e.type === 'debug')) game.debug = !game.debug;
    const sc = game.scene;
    sc.update(dt, events, input);
    if (game.scene !== sc) game.scene.update(0, [], input); // a new scene was entered: let it lay out first
    game.scene.draw(gfx);
    gfx.present();
    if (boot) boot.style.display = 'none';
  } catch (e) {
    console.error(e);
    if (boot) { boot.style.display = 'flex'; boot.textContent = 'Oops: ' + e.message; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
