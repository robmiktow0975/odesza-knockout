// Camera + body tracking (Google MediaPipe Pose, running on the device;
// no video ever leaves the tablet) and a motion detector that turns body
// positions into game moves: punches, star punch, lean (dodge), duck, block.

import { FilesetResolver, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

export const LM = { nose: 0, lSh: 11, rSh: 12, lEl: 13, rEl: 14, lWr: 15, rWr: 16, lHip: 23, rHip: 24 };
export const SKELETON = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];

export class PoseTracker {
  constructor(video) {
    this.video = video;
    this.ready = false;
    this.status = 'idle';
    this.error = null;
    this.lastVideoTime = -1;
    this.lastTs = 0;
    this.latest = null;
    this.fps = 0;
    this._frames = 0;
    this._fpsT = performance.now();
    this.errors = 0;
  }

  async start() {
    if (this.ready || this.starting) return this.starting;
    this.starting = (async () => {
      try {
        this.status = 'camera';
        if (!window.isSecureContext) throw new Error('The camera only works when the game is opened from an https:// address.');
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser cannot use the camera. Try Safari or Chrome.');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
          audio: false,
        });
        this.stream = stream;
        this.video.srcObject = stream;
        this.video.muted = true;
        this.video.setAttribute('playsinline', '');
        await this.video.play().catch(() => { });
        this.status = 'model';
        const fileset = await FilesetResolver.forVisionTasks(new URL('../vendor/mediapipe/wasm', import.meta.url).href);
        await this.createLandmarker(fileset, 'GPU').catch(async (e) => {
          console.warn('GPU tracking unavailable, using CPU', e);
          await this.createLandmarker(fileset, 'CPU');
        });
        this.fileset = fileset;
        this.ready = true;
        this.status = 'ready';
      } catch (e) {
        console.error(e);
        this.status = 'error';
        this.error = (e && e.name === 'NotAllowedError')
          ? 'Camera permission was denied. Allow camera access for this site in your browser settings, then reload.'
          : (e && e.name === 'NotFoundError') ? 'No camera was found on this device.'
          : (e && e.message) || String(e);
      }
    })();
    return this.starting;
  }

  async createLandmarker(fileset, delegate) {
    this.lm = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: new URL('../vendor/models/pose_landmarker_lite.task', import.meta.url).href, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    this.delegate = delegate;
  }

  get aspect() {
    const v = this.video;
    return v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 4 / 3;
  }

  // Returns a new frame result when the camera has produced a new image.
  poll(now) {
    if (!this.ready || this.video.readyState < 2) return null;
    if (this.video.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = this.video.currentTime;
    const ts = Math.max(Math.round(now), this.lastTs + 1);
    this.lastTs = ts;
    let r;
    try {
      r = this.lm.detectForVideo(this.video, ts);
    } catch (e) {
      console.warn('detect failed', e);
      if (++this.errors > 5 && this.delegate === 'GPU' && !this.switching) {
        this.switching = true;
        this.ready = false;
        this.createLandmarker(this.fileset, 'CPU').then(() => { this.ready = true; this.switching = false; this.errors = 0; });
      }
      return null;
    }
    this._frames++;
    if (now - this._fpsT > 1000) { this.fps = this._frames * 1000 / (now - this._fpsT); this._frames = 0; this._fpsT = now; }
    const lm = r.landmarks && r.landmarks[0];
    const w = r.worldLandmarks && r.worldLandmarks[0];
    this.latest = { lm: lm || null, w: w || null, t: now };
    return this.latest;
  }

  stop() {
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
  }
}

export const DEFAULT_CALIB = {
  ext: { L: { g: 0.5, p: 0.92 }, R: { g: 0.5, p: 0.92 } },   // 3D arm straightness: guard vs punch
  elb: { L: { g: 0.7, p: 0.2 }, R: { g: 0.7, p: 0.2 } },     // elbow height below shoulder (in shoulder widths)
  leanT: 0.42,
  duckT: 0.42,
  done: false,
};

const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class MotionDetector {
  constructor(calib, sensitivity = 1) {
    this.calib = JSON.parse(JSON.stringify(calib || DEFAULT_CALIB));
    this.sensitivity = sensitivity; // 0 low, 1 medium, 2 high
    this.events = [];
    this.reset();
  }

  reset() {
    this.present = false;
    this.presentSince = 0;
    this.missingSince = performance.now();
    this.base = null;
    this.sw = 0;
    this.armed = { L: true, R: true };
    this.lastPunch = { L: 0, R: 0 };
    this.starArmed = { L: true, R: true };
    this.lean = 0; this.duck = false; this.block = false;
    this.score = { L: 0, R: 0 };
    this.raw = null;
    this.quality = 'none';
    this.pts = null;
  }

  setCalib(c) { this.calib = JSON.parse(JSON.stringify(c)); }

  thresholds() {
    const adj = [0.08, 0, -0.08][this.sensitivity] || 0;
    return { hi: 0.6 + adj, lo: 0.34 + adj * 0.5 };
  }

  update(frame, aspect, t) {
    const lm = frame && frame.lm;
    const vis = i => lm && lm[i] && (lm[i].visibility === undefined ? 1 : lm[i].visibility);
    if (!lm || vis(LM.lSh) < 0.5 || vis(LM.rSh) < 0.5 || vis(LM.nose) < 0.4) {
      if (this.present) this.missingSince = t;
      this.present = false;
      this.lean = 0; this.duck = false; this.block = false;
      this.quality = 'none';
      this.pts = null;
      return;
    }
    if (!this.present) this.presentSince = t;
    this.present = true;

    // Mirror horizontally so the player's left is on the left of the screen,
    // and scale x so distances are in square units.
    const P = i => ({ x: (1 - lm[i].x) * aspect, y: lm[i].y, v: vis(i) });
    const nose = P(LM.nose);
    const sh = { L: P(LM.lSh), R: P(LM.rSh) };
    const el = { L: P(LM.lEl), R: P(LM.rEl) };
    const wr = { L: P(LM.lWr), R: P(LM.rWr) };
    const hip = { L: P(LM.lHip), R: P(LM.rHip) };
    this.pts = { nose, sh, el, wr, hip, aspect };

    const swNow = Math.hypot(sh.L.x - sh.R.x, sh.L.y - sh.R.y) || 0.1;
    this.sw = this.sw ? this.sw + (swNow - this.sw) * 0.25 : swNow;
    const sw = this.sw;

    // Framing quality for the setup screen.
    const hipsVisible = vis(LM.lHip) > 0.5 && vis(LM.rHip) > 0.5;
    const cx = (sh.L.x + sh.R.x) / 2 / aspect;
    if (swNow / aspect > 0.42 || !hipsVisible) this.quality = 'close';
    else if (swNow / aspect < 0.1) this.quality = 'far';
    else if (cx < 0.28) this.quality = 'left';
    else if (cx > 0.72) this.quality = 'right';
    else this.quality = 'good';

    // ---- lean / duck (head movement relative to a slowly-adapting rest position) ----
    if (!this.base) this.base = { x: nose.x, y: nose.y, t };
    const dt = Math.min(200, t - this.base.t);
    this.base.t = t;
    let dx = (nose.x - this.base.x) / sw;
    let dy = (nose.y - this.base.y) / sw;
    const calm = Math.abs(dx) < 0.22 && Math.abs(dy) < 0.22;
    const tau = calm ? 1800 : 9000;
    const a = 1 - Math.exp(-dt / tau);
    this.base.x += (nose.x - this.base.x) * a;
    this.base.y += (nose.y - this.base.y) * a;
    dx = (nose.x - this.base.x) / sw;
    dy = (nose.y - this.base.y) / sw;

    const c = this.calib;
    const lt = c.leanT, dtT = c.duckT;
    if (this.lean === 0) this.lean = dx < -lt ? -1 : dx > lt ? 1 : 0;
    else if (this.lean === -1 && dx > -lt * 0.65) this.lean = dx > lt ? 1 : 0;
    else if (this.lean === 1 && dx < lt * 0.65) this.lean = dx < -lt ? -1 : 0;
    if (!this.duck) this.duck = dy > dtT;
    else if (dy < dtT * 0.65) this.duck = false;

    // ---- block: both fists up in front of the eyes ----
    const wUp = s => wr[s].v > 0.4 && wr[s].y < nose.y - 0.06 * sw && Math.abs(wr[s].x - nose.x) < 0.95 * sw;
    this.block = wUp('L') && wUp('R') && Math.abs(wr.L.x - wr.R.x) < 1.0 * sw;

    // ---- punches ----
    const th = this.thresholds();
    const raw = { ext: {}, elb: {}, dx, dy, sw };
    for (const s of ['L', 'R']) {
      const i = s === 'L' ? [LM.lSh, LM.lEl, LM.lWr] : [LM.rSh, LM.rEl, LM.rWr];
      let ext = 0.5;
      if (frame.w) {
        const S = frame.w[i[0]], E = frame.w[i[1]], W = frame.w[i[2]];
        const len = dist3(S, E) + dist3(E, W);
        ext = len > 0 ? dist3(S, W) / len : 0.5;
      }
      const elb = (el[s].y - sh[s].y) / sw;
      raw.ext[s] = ext; raw.elb[s] = elb;
      const ce = c.ext[s], cb = c.elb[s];
      const extN = clamp((ext - ce.g) / Math.max(0.08, ce.p - ce.g), -0.5, 1.5);
      const elbN = clamp((cb.g - elb) / Math.max(0.12, cb.g - cb.p), -0.5, 1.5);
      const score = 0.6 * extN + 0.4 * elbN;
      this.score[s] = score;
      const w = wr[s];
      const inZone = w.v > 0.35 && w.y > nose.y - 0.45 * sw && w.y < sh[s].y + 0.95 * sw && Math.abs(w.x - sh[s].x) < 1.35 * sw;
      if (score < th.lo) this.armed[s] = true;
      if (this.armed[s] && score > th.hi && inZone && t - this.lastPunch[s] > 140) {
        this.armed[s] = false;
        this.lastPunch[s] = t;
        if (!this.block) this.events.push({ type: 'punch', side: s, t });
      }
      // Star punch: a fist shot high above the head.
      if (w.v > 0.35 && w.y > nose.y + 0.05 * sw) this.starArmed[s] = true;
      if (this.starArmed[s] && w.v > 0.4 && w.y < nose.y - 0.75 * sw) {
        this.starArmed[s] = false;
        this.starArmed[s === 'L' ? 'R' : 'L'] = false;
        this.events.push({ type: 'star', side: s, t });
      }
    }
    this.raw = raw;
  }

  takeEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }
}
