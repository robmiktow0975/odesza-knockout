// All the pixel art is drawn in code: boxers, the ring, effects.
import { clamp, lerp } from './gfx.js';

// ---------------------------------------------------------------- poses
export function basePose() {
  return {
    bx: 0, by: 0, hx: 0, hy: 0,
    gl: { x: -15, y: 5, s: 1 }, gr: { x: 15, y: 5, s: 1 },
    eyes: 'open', mouth: 'flat', flash: null, look: 0, panel: null, glow: null,
  };
}
export const POSES = {
  idle: { gl: { x: -15, y: 5, s: 1 }, gr: { x: 15, y: 5, s: 1 } },
  block: { gl: { x: -7, y: -13, s: 1.2 }, gr: { x: 7, y: -13, s: 1.2 } },
  low: { gl: { x: -24, y: 30, s: 1 }, gr: { x: 24, y: 30, s: 1 } },
  cheer: { gl: { x: -24, y: -44, s: 1 }, gr: { x: 24, y: -44, s: 1 } },
};
function lerpG(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), s: lerp(a.s, b.s, t) }; }
export function blendPose(base, target, t) {
  const p = { ...base };
  for (const k of ['bx', 'by', 'hx', 'hy']) if (target[k] !== undefined) p[k] = lerp(base[k] || 0, target[k], t);
  if (target.gl) p.gl = lerpG(base.gl, target.gl, t);
  if (target.gr) p.gr = lerpG(base.gr, target.gr, t);
  return p;
}
// Mirror a glove target for the other side. side = 'L' | 'R' (screen side)
export function sideG(side, g) { return side === 'L' ? { x: -g.x, y: g.y, s: g.s } : { ...g }; }

// Key frames for opponent attacks. Each: windup glove (for the attacking side 'R'), strike glove, body offsets.
export const ATTACK_FRAMES = {
  jab: { wind: { x: 27, y: 4, s: 0.9 }, windBody: { bx: -3, hx: -2, by: 0 }, strike: { x: 5, y: 46, s: 2.5 }, strikeBody: { bx: 2, hx: 1, by: 2 } },
  hook: { wind: { x: 38, y: -6, s: 1.0 }, windBody: { bx: 5, hx: 3, by: 0 }, strike: { x: -14, y: 42, s: 2.2 }, strikeBody: { bx: -5, hx: -3, by: 2 }, arc: { x: 24, y: 52 } },
  upper: { wind: { x: 17, y: 42, s: 1.0 }, windBody: { bx: 2, hx: 1, by: 9 }, strike: { x: 3, y: 22, s: 2.4 }, strikeBody: { bx: 0, hx: 0, by: -6 } },
  overhead: { wind: { x: 20, y: -58, s: 1.1 }, windBody: { bx: 3, hx: 1, by: -3 }, strike: { x: 3, y: 46, s: 2.6 }, strikeBody: { bx: 0, hx: 0, by: 4 } },
};

// ---------------------------------------------------------------- boxer (front view)
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt), 0, 255); g = clamp(Math.round(g + amt), 0, 255); b = clamp(Math.round(b + amt), 0, 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
export { shade };

const TORSO = [-14, 0, -24, 5, -27, 15, -25, 30, -19, 46, -22, 56, 22, 56, 19, 46, 25, 30, 27, 15, 24, 5, 14, 0];
const TORSO_SLIM = [-12, 0, -21, 5, -23, 15, -21, 30, -16, 46, -20, 56, 20, 56, 16, 46, 21, 30, 23, 15, 21, 5, 12, 0];
const TOP_TANK = [-19, 7, -12, 2, -7, 9, 7, 9, 12, 2, 19, 7, 24, 18, 23, 32, 18, 46, 21, 54, -21, 54, -18, 46, -23, 32, -24, 18];
const TOP_SPORTS = [-19, 7, -12, 2, -7, 9, 7, 9, 12, 2, 19, 7, 24, 18, 22, 30, -22, 30, -24, 18];
// Push polygon points 1px outward (rough outline).
function outlinePts(T, bx, by, s, ol) {
  let cy = 0; for (let i = 1; i < T.length; i += 2) cy += T[i]; cy /= T.length / 2;
  return T.map((v, i) => i % 2 ? by + v * s + (v < cy ? -ol : ol) : bx + v * s + (v < 0 ? -ol : v > 0 ? ol : 0));
}

function drawGlove(g, gx, gy, sx, sy, gs, s, look, flash) {
  const r = 9 * s * gs;
  // cuff toward the shoulder
  const dx = sx - gx, dy = sy - gy, d = Math.hypot(dx, dy) || 1;
  const cx = gx + dx / d * r * 0.85, cy = gy + dy / d * r * 0.85;
  g.oval(cx, cy, r * 0.55, r * 0.55, look.gloveTrim || '#f4f4f4');
  const col = flash ? '#ffffff' : look.gloves;
  const ol = Math.max(1, Math.round(gs * s * 0.9));
  g.oval(gx, gy, r, r * 0.95, col, '#000', ol);
  g.ellipse(gx + r * 0.25, gy + r * 0.25, r * 0.6, r * 0.55, flash ? '#fff7c0' : shade(look.gloves, -40));
  g.ellipse(gx - r * 0.05, gy - r * 0.05, r * 0.7, r * 0.65, col);
  g.ellipse(gx - r * 0.35, gy - r * 0.4, r * 0.28, r * 0.2, flash ? '#fff' : shade(look.gloves, 70));
  if (look.gloveMark === 'bolt' && gs < 1.8) {
    g.poly([gx - 1 * s * gs, gy - 5 * s * gs, gx + 3 * s * gs, gy - 5 * s * gs, gx, gy, gx + 3 * s * gs, gy, gx - 2 * s * gs, gy + 6 * s * gs, gx, gy + 1 * s * gs, gx - 3 * s * gs, gy + 1 * s * gs], '#ffe34a');
  } else if (look.gloveMark === 'heart' && gs < 1.8) {
    const h = 2 * s * gs;
    g.ellipse(gx - h * 0.8, gy - h * 0.3, h, h, '#fff'); g.ellipse(gx + h * 0.8, gy - h * 0.3, h, h, '#fff');
    g.poly([gx - h * 1.8, gy, gx + h * 1.8, gy, gx, gy + h * 2], '#fff');
  }
}

function drawEyes(g, look, pose, cx, cy, s, t) {
  const ex = 5.5 * s, ey = cy - 2 * s;
  const kind = pose.eyes;
  const pupil = look.eyeColor || '#1a1a1a';
  const look_ = pose.look || 0;
  const one = (x, k) => {
    switch (k) {
      case 'closed':
        g.rect(x - 3 * s, ey, 6 * s, Math.max(1, s), '#000'); break;
      case 'happy':
        g.rect(x - 3 * s, ey, 2 * s, Math.max(1, s), '#000'); g.rect(x - 1 * s, ey - 1 * s, 2 * s, Math.max(1, s), '#000'); g.rect(x + 1 * s, ey, 2 * s, Math.max(1, s), '#000'); break;
      case 'hurt': {
        const d = x < cx ? 1 : -1;
        g.line(x - 2.5 * s * d, ey - 2.5 * s, x + 2 * s * d, ey, '#000');
        g.line(x + 2 * s * d, ey, x - 2.5 * s * d, ey + 2.5 * s, '#000');
        break;
      }
      case 'dizzy':
        g.oval(x, ey, 3 * s, 3.2 * s, '#fff');
        g.frame(x - 2 * s, ey - 2 * s, 4 * s, 4 * s, '#000');
        g.rect(x - 0.5 * s, ey - 0.5 * s, Math.max(1, s), Math.max(1, s), '#000');
        break;
      case 'glow': {
        const c = pose.glow || '#ff3030';
        g.oval(x, ey, 3.2 * s, 3.4 * s, c);
        g.ellipse(x, ey, 1.4 * s, 1.6 * s, '#fff');
        break;
      }
      case 'half':
        g.oval(x, ey, 3 * s, 3.4 * s, '#fff');
        g.rect(x - 0.8 * s + look_ * s, ey, 2 * s, 2.2 * s, pupil);
        g.rect(x - 3.6 * s, ey - 3.8 * s, 7.2 * s, 3.4 * s, look.skin);
        g.rect(x - 3.6 * s, ey - 0.6 * s, 7.2 * s, Math.max(1, s * 0.8), '#000');
        break;
      default: // open / angry / wide
        g.oval(x, ey, 3 * s, 3.5 * s, '#fff');
        g.rect(x - 0.8 * s + look_ * s, ey - 0.8 * s, 2 * s, 2.4 * s, pupil);
        if (look.lashes) { g.rect(x - 3.5 * s, ey - 4.5 * s, 7 * s, Math.max(1, s * 0.8), '#000'); g.rect(x + (x < cx ? -4 : 3) * s, ey - 5.5 * s, Math.max(1, s), Math.max(1, s), '#000'); }
    }
  };
  if (kind === 'wink') { one(cx - ex, 'open'); one(cx + ex, 'closed'); }
  else { one(cx - ex, kind); one(cx + ex, kind); }
  // brows
  const bc = look.browColor || look.hairDark || '#000';
  if (kind === 'angry' || kind === 'glow') {
    g.capsule(cx - 9 * s, ey - 6.5 * s, cx - 2.5 * s, ey - 4.3 * s, 0.8 * s, bc);
    g.capsule(cx + 9 * s, ey - 6.5 * s, cx + 2.5 * s, ey - 4.3 * s, 0.8 * s, bc);
  } else if (kind === 'hurt' || kind === 'dizzy') {
    g.capsule(cx - 8 * s, ey - 4.5 * s, cx - 3 * s, ey - 6.5 * s, 0.7 * s, bc);
    g.capsule(cx + 8 * s, ey - 4.5 * s, cx + 3 * s, ey - 6.5 * s, 0.7 * s, bc);
  } else if (!look.noBrows) {
    g.rect(cx - 8 * s, ey - 6.5 * s, 5 * s, Math.max(1, s), bc);
    g.rect(cx + 3 * s, ey - 6.5 * s, 5 * s, Math.max(1, s), bc);
  }
}

function drawMouth(g, look, kind, cx, cy, s) {
  const my = cy + 8 * s;
  const lip = look.lips || '#000';
  switch (kind) {
    case 'smile':
      g.rect(cx - 4 * s, my, 8 * s, Math.max(1, s), lip);
      g.rect(cx - 5 * s, my - 1 * s, Math.max(1, s), Math.max(1, s), lip);
      g.rect(cx + 4 * s, my - 1 * s, Math.max(1, s), Math.max(1, s), lip);
      break;
    case 'grin':
      g.orect(cx - 5 * s, my - 1.5 * s, 10 * s, 4 * s, '#fff');
      g.rect(cx - 5 * s, my + 0.5 * s, 10 * s, Math.max(1, s * 0.6), '#999');
      break;
    case 'open':
      g.oval(cx, my + 1 * s, 4 * s, 3.5 * s, '#3a0a0a');
      g.ellipse(cx, my + 3 * s, 2.5 * s, 1.5 * s, '#e05060');
      break;
    case 'yawn':
      g.oval(cx, my + 1 * s, 4.5 * s, 6 * s, '#3a0a0a');
      g.ellipse(cx, my + 4.5 * s, 3 * s, 2 * s, '#e05060');
      break;
    case 'ouch':
      g.oval(cx, my + 1 * s, 3.5 * s, 2 * s, '#3a0a0a');
      g.rect(cx - 3 * s, my + 0.5 * s, 6 * s, Math.max(1, s * 0.6), '#fff');
      break;
    case 'o':
      g.oval(cx, my + 1 * s, 2 * s, 2.5 * s, '#3a0a0a');
      break;
    case 'smirk':
      g.line(cx - 4 * s, my + 1 * s, cx + 4 * s, my - 1 * s, lip);
      g.rect(cx + 4 * s, my - 2 * s, Math.max(1, s), Math.max(1, s), lip);
      break;
    case 'kiss':
      g.oval(cx, my, 2 * s, 2 * s, look.lips || '#d0306a');
      break;
    case 'tongue':
      g.oval(cx, my + 1 * s, 4 * s, 2.5 * s, '#3a0a0a');
      g.oval(cx, my + 4 * s, 2.6 * s, 3 * s, '#ff7a9a', '#000', 1);
      g.rect(cx - 0.5 * s, my + 2.5 * s, Math.max(1, s * 0.6), 3 * s, '#d04a6a');
      break;
    default:
      g.rect(cx - 3.5 * s, my, 7 * s, Math.max(1, s), lip);
  }
}

// Hair & head shapes -------------------------------------------------
function hairBack(g, look, cx, cy, s, t) {
  const hc = look.hair, hd = look.hairDark || shade(look.hair, -45);
  switch (look.hairStyle) {
    case 'long':
      g.oval(cx, cy + 10 * s, 17 * s, 24 * s, hd);
      g.ellipse(cx, cy + 8 * s, 16 * s, 22 * s, hc);
      break;
    case 'ponytail': {
      const sw = Math.sin(t / 300) * 2 * s;
      g.ocapsule(cx + 12 * s, cy - 10 * s, cx + 18 * s + sw, cy + 14 * s, 4.5 * s, hc);
      g.ocapsule(cx + 18 * s + sw, cy + 14 * s, cx + 16 * s + sw, cy + 24 * s, 3 * s, hc);
      break;
    }
    case 'ponytailHigh': {
      const sw = Math.sin(t / 260) * 3 * s;
      g.ocapsule(cx + 2 * s, cy - 20 * s, cx + 14 * s + sw, cy - 26 * s, 5 * s, hc);
      g.ocapsule(cx + 14 * s + sw, cy - 26 * s, cx + 22 * s + sw, cy - 4 * s, 5.5 * s, hc);
      g.ocapsule(cx + 22 * s + sw, cy - 4 * s, cx + 20 * s + sw * 1.4, cy + 12 * s, 4 * s, hc);
      g.capsule(cx + 20 * s + sw, cy - 6 * s, cx + 19 * s + sw * 1.3, cy + 8 * s, 1.2 * s, shade(hc, 60));
      break;
    }
    case 'braids':
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) g.oval(cx + d * 14 * s, cy + (2 + i * 5) * s, 3.4 * s, 3.2 * s, hc);
      break;
  }
}

function hairFront(g, look, cx, cy, s, t, rx, ry) {
  const hc = look.hair, hd = look.hairDark || shade(look.hair, -45);
  switch (look.hairStyle) {
    case 'mop': {
      const bumps = [[-12, -10, 7], [-6, -15, 8], [2, -16, 8], [9, -13, 7], [13, -7, 6], [-14, -3, 5]];
      for (const [x, y, r] of bumps) g.oval(cx + x * s, cy + y * s, r * s, r * s * 0.85, hc);
      for (const [x, y, r] of bumps) g.ellipse(cx + x * s - 1, cy + y * s - 1, r * s * 0.5, r * s * 0.35, shade(hc, 40));
      // bangs
      g.poly([cx - 11 * s, cy - 9 * s, cx + 11 * s, cy - 9 * s, cx + 8 * s, cy - 4 * s, cx + 4 * s, cy - 7 * s, cx, cy - 3 * s, cx - 4 * s, cy - 7 * s, cx - 8 * s, cy - 3 * s], hc);
      break;
    }
    case 'ponytailHigh': case 'ponytail': case 'long': case 'short': case 'bun': case 'braids': case 'buns': {
      const top = cy - ry * 0.55;
      g.oval(cx, top, rx + 1 * s, ry * 0.55, hc);
      g.poly([cx - rx - 1 * s, top, cx + rx + 1 * s, top, cx + rx, cy - 4 * s, cx + 5 * s, cy - 10 * s, cx - 2 * s, cy - 8 * s, cx - 7 * s, cy - 10 * s, cx - rx, cy - 4 * s], hc);
      g.rect(cx - rx - 1 * s, top, 3 * s, ry * 0.9, hc);
      g.rect(cx + rx - 2 * s, top, 3 * s, ry * 0.8, hc);
      g.ellipse(cx - 4 * s, top - 2 * s, rx * 0.45, ry * 0.18, shade(hc, 45));
      if (look.streak) g.poly([cx + 2 * s, top - ry * 0.5, cx + 6 * s, top - ry * 0.5, cx + 1 * s, cy - 7 * s, cx - 2 * s, cy - 7 * s], look.streak);
      if (look.curly) for (const d of [-1, 1]) for (let k = 0; k < 4; k++) g.oval(cx + d * (rx + 1 * s), top + (2 + k * 5) * s, 3 * s, 2.8 * s, hc);
      if (look.hairStyle === 'bun') { g.oval(cx, top - ry * 0.55, 7 * s, 6 * s, hc); g.ellipse(cx - 2 * s, top - ry * 0.65, 3 * s, 2 * s, shade(hc, 45)); }
      if (look.hairStyle === 'buns') {
        for (const d of [-1, 1]) { g.oval(cx + d * 11 * s, top - ry * 0.45, 7 * s, 6.5 * s, hc); g.ellipse(cx + d * 11 * s - 2 * s, top - ry * 0.55, 3 * s, 2 * s, shade(hc, 45)); }
      }
      break;
    }
  }
  if (look.headband) {
    g.rect(cx - rx - 1 * s, cy - 10 * s, (rx + 1) * 2, 4 * s, look.headband);
    g.rect(cx - rx - 1 * s, cy - 10 * s, (rx + 1) * 2, Math.max(1, s), shade(look.headband, 50));
  }
  if (look.bow) {
    const bx = cx + 6 * s, by = cy - ry - 1 * s;
    g.poly([bx, by, bx - 7 * s, by - 5 * s, bx - 7 * s, by + 5 * s], '#000');
    g.poly([bx, by, bx + 7 * s, by - 5 * s, bx + 7 * s, by + 5 * s], '#000');
    g.poly([bx, by, bx - 6 * s, by - 4 * s, bx - 6 * s, by + 4 * s], look.bow);
    g.poly([bx, by, bx + 6 * s, by - 4 * s, bx + 6 * s, by + 4 * s], look.bow);
    g.oval(bx, by, 1.8 * s, 1.8 * s, shade(look.bow, -30));
  }
  if (look.sunglasses) {
    const y = cy - ry + 3 * s;
    g.rect(cx - 10 * s, y, 20 * s, Math.max(1, s), '#000');
    g.oval(cx - 5 * s, y + 1 * s, 4 * s, 2.5 * s, look.sunglasses);
    g.oval(cx + 5 * s, y + 1 * s, 4 * s, 2.5 * s, look.sunglasses);
    g.rect(cx - 6 * s, y, 2 * s, Math.max(1, s), '#fff');
  }
}

function drawHat(g, look, cx, cy, s, ry) {
  const y = cy - ry + 2 * s;
  // tricorn hat
  g.poly([cx - 22 * s, y + 2 * s, cx - 12 * s, y - 13 * s, cx + 12 * s, y - 13 * s, cx + 22 * s, y + 2 * s, cx, y - 2 * s], '#000');
  g.poly([cx - 20 * s, y + 1 * s, cx - 11 * s, y - 12 * s, cx + 11 * s, y - 12 * s, cx + 20 * s, y + 1 * s, cx, y - 3 * s], '#23233a');
  g.poly([cx - 20 * s, y + 1 * s, cx, y - 3 * s, cx + 20 * s, y + 1 * s, cx, y - 1 * s], '#e8c040');
  // anchor emblem
  const ax = cx, ay = y - 8 * s;
  g.rect(ax - 0.5 * s, ay - 3 * s, Math.max(1, s), 6 * s, '#e8c040');
  g.rect(ax - 2.5 * s, ay - 2 * s, 5 * s, Math.max(1, s), '#e8c040');
  g.rect(ax - 3 * s, ay + 2 * s, 6 * s, Math.max(1, s), '#e8c040');
}

function drawRobotHead(g, look, pose, cx, cy, s, t) {
  const w = 30 * s, h = 30 * s;
  // antenna
  const spin = pose.antennaSpin ? Math.sin(t / 50) * 5 * s : 0;
  g.rect(cx - 0.5 * s - 0.5, cy - h / 2 - 9 * s, 2 * s, 9 * s, '#000');
  g.rect(cx - 0.5 * s, cy - h / 2 - 8 * s, Math.max(1, s), 8 * s, '#b8c4cc');
  const lit = pose.eyes === 'glow' || pose.antennaSpin ? '#ff3a3a' : (Math.floor(t / 600) % 2 ? '#7dfcff' : '#3ab8c0');
  g.oval(cx + spin, cy - h / 2 - 10 * s, 3 * s, 3 * s, lit);
  // head box
  g.orect(cx - w / 2, cy - h / 2, w, h, look.metal || '#9aa7b0', '#000', Math.max(1, s));
  g.rect(cx - w / 2, cy - h / 2, w, 3 * s, shade(look.metal || '#9aa7b0', 45));
  g.rect(cx - w / 2, cy + h / 2 - 3 * s, w, 3 * s, shade(look.metal || '#9aa7b0', -35));
  // rust spots
  g.rect(cx + 8 * s, cy + 7 * s, 4 * s, 2 * s, '#b0602a'); g.rect(cx - 12 * s, cy - 11 * s, 3 * s, 2 * s, '#b0602a');
  // ears / bolts
  for (const d of [-1, 1]) {
    g.orect(cx + d * (w / 2 + 2 * s) - 2 * s, cy - 4 * s, 4 * s, 8 * s, '#6d7a82');
    g.rect(cx + d * (w / 2 + 2 * s) - 1 * s, cy - 1 * s, 2 * s, 2 * s, '#d0d8de');
  }
  // visor
  g.orect(cx - 12 * s, cy - 8 * s, 24 * s, 9 * s, '#141a22');
  const k = pose.eyes;
  const ec = k === 'glow' ? '#ff3030' : (pose.panel === 'ERR' ? '#ffb000' : '#5ef0ff');
  for (const d of [-1, 1]) {
    const ex = cx + d * 6 * s, ey = cy - 3.5 * s;
    if (pose.panel === 'ERR') { g.text('X', ex, ey - 3, ec, 1, 'center'); continue; }
    if (k === 'hurt') { g.line(ex - 3 * s * d, ey - 3 * s, ex + 2 * s * d, ey, ec); g.line(ex + 2 * s * d, ey, ex - 3 * s * d, ey + 2 * s, ec); }
    else if (k === 'dizzy') { g.frame(ex - 2.5 * s, ey - 2.5 * s, 5 * s, 5 * s, ec); g.rect(ex - 0.5, ey - 0.5, 1, 1, ec); }
    else if (k === 'happy' || k === 'closed') { g.rect(ex - 3 * s, ey, 6 * s, Math.max(1, s), ec); }
    else { g.rect(ex - 3 * s, ey - 2 * s, 6 * s, 4 * s, ec); g.rect(ex - 2 * s, ey - 1 * s, 2 * s, Math.max(1, s), '#fff'); }
  }
  // mouth grille
  const open = pose.mouth === 'open' || pose.mouth === 'ouch' || pose.mouth === 'yawn';
  g.orect(cx - 7 * s, cy + 5 * s, 14 * s, (open ? 7 : 5) * s, '#2a3038');
  for (let i = 1; i < 5; i++) g.rect(cx - 7 * s + i * 2.8 * s, cy + 5 * s, Math.max(1, s * 0.7), (open ? 7 : 5) * s, '#6d7a82');
  if (pose.steam) {
    for (let i = 0; i < 3; i++) {
      const ph = ((t / 400) + i / 3) % 1;
      for (const d of [-1, 1]) g.oval(cx + d * (w / 2 + 4 * s + ph * 6 * s), cy - 6 * s - ph * 14 * s, (2 + ph * 3) * s, (2 + ph * 3) * s, 'rgba(235,240,245,' + (0.85 - ph * 0.8).toFixed(2) + ')', 'rgba(0,0,0,0)', 0);
    }
  }
}

// Camouflage blotches inside a rectangle (fixed pattern, so it doesn't flicker).
function camo(g, cols, x, y, w, h, s, seed) {
  const r = seeded(seed * 7919 + 13);
  const n = Math.round(w * h / (s * s * 34));
  for (let i = 0; i < n; i++) {
    const rx = (2 + r() * 2.5) * s, ry = (1.5 + r() * 2) * s;
    const cx = x + rx + r() * Math.max(1, w - rx * 2), cy = y + ry + r() * Math.max(1, h - ry * 2);
    g.ellipse(cx, cy, rx, ry, cols[i % cols.length]);
  }
}

// Big glasses. pose.glint makes the lenses flash.
function drawGlasses(g, look, pose, cx, cy, s, rx) {
  const ey = cy - 2 * s, w = Math.round(10 * s), h = Math.round(8 * s), th = Math.max(1, Math.round(s * 1.2));
  for (const d of [-1, 1]) {
    const x = Math.round(cx + d * 5.8 * s - w / 2), y = Math.round(ey - h / 2);
    g.frame(x, y, w, h, look.glasses, th);
    if (pose.glint) { g.alpha(0.75, () => g.rect(x + th, y + th, w - th * 2, h - th * 2, '#ffffff')); }
    else g.rect(x + th + 1, y + th, Math.max(1, s), Math.max(1, s), 'rgba(255,255,255,0.8)');
    g.rect(cx + d * (5.8 * s + w / 2), ey - 1.5 * s, (rx - 5.8 * s - w / 2) * d, th, look.glasses);
  }
  g.rect(cx - 1.5 * s, ey - 2 * s, 3 * s, th, look.glasses);
}

// A cap worn backwards: the snap strap shows over the forehead.
function drawCapBackwards(g, look, cx, cy, s, rx, ry) {
  const c = look.cap, base = cy - 9 * s, R = rx + 1.5 * s, Ry = ry - 6 * s;
  const pts = [], out = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + Math.PI * i / 12;
    pts.push(cx + R * Math.cos(a), base + Ry * Math.sin(a));
    out.push(cx + (R + 1) * Math.cos(a), base + (Ry + 1) * Math.sin(a));
  }
  out.push(cx + R + 1, base + 1, cx - R - 1, base + 1);
  g.poly(out, '#000');
  g.poly(pts, c);
  g.ellipse(cx - 5 * s, base - Ry * 0.6, R * 0.35, Ry * 0.2, shade(c, 35));
  g.rect(cx - R, base - 3 * s, R * 2, 3 * s, shade(c, -25));
  // the snap-back opening, with a little hair showing
  g.oval(cx, base - 2 * s, 4 * s, 3 * s, look.hair, '#000', 1);
  g.rect(cx - 4 * s, base - 1 * s, 8 * s, Math.max(1, s), '#1a1a1a');
  g.rect(cx - 0.5 * s, base - Ry, Math.max(1, s), Ry - 3 * s, shade(c, -30));
  g.oval(cx, base - Ry - 0.5 * s, 1.6 * s, 1.2 * s, shade(c, -35), '#000', 0);
}

// A cigar in the corner of the mouth, with smoke curling up.
function drawCigar(g, cx, cy, s, t, mouth) {
  const my = cy + 8 * s, x0 = cx + 3 * s, x1 = cx + 13 * s;
  g.ocapsule(x0, my, x1, my + 2 * s, 1.6 * s, '#6a3a1a');
  g.rect(x0 + 2 * s, my - 1 * s, 2 * s, 3 * s, '#d0a030');
  g.oval(x1 + 0.5 * s, my + 2 * s, 1.3 * s, 1.3 * s, Math.floor(t / 300) % 2 ? '#ff5a1a' : '#ffa030', '#555', 1);
  for (let i = 0; i < 3; i++) {
    const ph = ((t / 1400) + i / 3) % 1;
    const sx = x1 + 1 * s + Math.sin(ph * 7 + i) * 3 * s, sy = my - 1 * s - ph * 22 * s;
    g.alpha(0.7 * (1 - ph), () => g.ellipse(sx, sy, (1.5 + ph * 2.5) * s, (1.2 + ph * 2) * s, '#d8d8d8'));
  }
}

// A hand holding a glass of bourbon on the rocks (instead of a glove).
function drawDrink(g, gx, gy, gs, s, skin, t) {
  const k = s * gs;
  const w = 13 * k, h = 14 * k, x = gx - w / 2, y = gy - h - 1 * k;
  g.orect(x, y, w, h, 'rgba(225,240,255,0.55)', '#000', Math.max(1, Math.round(k)));
  g.rect(x, y + h * 0.4, w, h * 0.6, '#c8781a');
  g.rect(x, y + h * 0.4, w, Math.max(1, k * 0.8), '#e8a040');
  g.orect(x + 2 * k, y + h * 0.3, 4 * k, 4 * k, '#eef8ff', '#9ab', 1);
  g.rect(x + 1 * k, y + 1 * k, Math.max(1, k * 0.8), h - 2 * k, 'rgba(255,255,255,0.75)');
  g.rect(x - 1 * k, y + h - 1 * k, w + 2 * k, 2 * k, '#d8e8f0');
  // fingers wrapped around the glass
  g.oval(gx, gy + 1 * k, 7 * k, 5 * k, skin, '#000', Math.max(1, Math.round(k)));
  for (let i = -1; i <= 1; i++) g.rect(gx + i * 3.5 * k - 0.5 * k, gy - 2 * k, Math.max(1, k * 0.7), 5 * k, shade(skin, -40));
}

export function drawBoxer(g, look, pose, x, y, s = 1, t = 0) {
  const bx = x + pose.bx * s, by = y + pose.by * s;
  const skin = look.skin;
  const robot = look.hairStyle === 'robot';
  const ol = Math.max(1, Math.round(s));

  // legs + trunks (or long pants)
  for (const d of [-1, 1]) {
    const lx = bx + d * 12 * s - 8 * s;
    g.orect(lx, by + 66 * s, 16 * s, 70 * s, look.pants || (robot ? '#7d8a93' : skin), '#000', ol);
    if (look.camo) camo(g, look.camo, lx, by + 66 * s, 16 * s, 70 * s, s, d + 3);
    if (look.pants) g.rect(lx + (d < 0 ? 12 : 2) * s, by + 70 * s, Math.max(1, s), 62 * s, shade(look.pants, -30));
    const foot = look.boots || look.shoes;
    if (foot) {
      const fh = (look.boots ? 18 : 8) * s;
      g.orect(lx - 1 * s, by + 136 * s - fh, 18 * s, fh, foot, '#000', ol);
      if (look.boots) {
        for (let k = 0; k < 4; k++) g.rect(lx + 5 * s, by + 136 * s - fh + (3 + k * 3) * s, 6 * s, Math.max(1, s * 0.7), shade(foot, 60));
        g.rect(lx - 1 * s, by + 136 * s - 3 * s, 18 * s, 3 * s, '#111');
      } else g.rect(lx - 1 * s, by + 136 * s - 2 * s, 18 * s, 2 * s, shade(foot, -50));
    }
  }
  if (look.pants) {
    g.orect(bx - 24 * s, by + 50 * s, 48 * s, 22 * s, look.pants, '#000', ol);
    if (look.camo) camo(g, look.camo, bx - 24 * s, by + 50 * s, 48 * s, 22 * s, s, 9);
    g.rect(bx - 24 * s, by + 50 * s, 48 * s, 3 * s, shade(look.pants, -35));
    g.rect(bx - 0.5 * s, by + 56 * s, Math.max(1, s), 16 * s, shade(look.pants, -35));
  } else {
    g.orect(bx - 26 * s, by + 50 * s, 52 * s, 24 * s, look.trunks, '#000', ol);
    g.rect(bx - 26 * s, by + 50 * s, 52 * s, 5 * s, look.trunks2 || shade(look.trunks, 50));
    g.rect(bx - 1 * s, by + 56 * s, 2 * s, 18 * s, shade(look.trunks, -40));
  }
  if (look.tutu) {
    const T = [-20, 48, 20, 48, 36, 70, 30, 66, 24, 72, 16, 67, 8, 73, 0, 68, -8, 73, -16, 67, -24, 72, -30, 66, -36, 70];
    g.poly(outlinePts(T, bx, by, s, ol), '#000');
    g.poly(T.map((v, i) => i % 2 ? by + v * s : bx + v * s), look.tutu);
    for (let k = -3; k <= 3; k++) g.line(bx + k * 4 * s, by + 52 * s, bx + k * 8 * s, by + 66 * s, shade(look.tutu, 35));
  }
  if (look.belt) {
    g.orect(bx - 27 * s, by + 49 * s, 54 * s, 8 * s, look.belt, '#000', ol);
    g.oval(bx, by + 53 * s, 8 * s, 6 * s, '#ffe680');
    g.oval(bx, by + 53 * s, 5 * s, 3.5 * s, '#d0a020');
  }

  // torso
  const tc = robot ? (look.metal || '#9aa7b0') : skin;
  if (robot) g.oval(bx, by + 28 * s, 27 * s, 30 * s, tc, '#000', ol);
  else {
    const T = look.slim ? TORSO_SLIM : TORSO;
    g.poly(outlinePts(T, bx, by, s, ol), '#000');
    g.poly(T.map((v, i) => i % 2 ? by + v * s : bx + v * s), tc);
  }
  if (robot) {
    for (const [rx_, ry_] of [[-18, 14], [18, 14], [-20, 34], [20, 34], [0, 48]]) g.rect(bx + rx_ * s - 1, by + ry_ * s, 2 * s, 2 * s, '#5b666d');
    g.orect(bx - 9 * s, by + 18 * s, 18 * s, 13 * s, '#141a22');
    const ptxt = pose.panel || 'RB-7';
    g.text(ptxt, bx, by + 21 * s, pose.panel ? '#ff5050' : '#5ef0ff', 1, 'center');
    g.ellipse(bx - 10 * s, by + 8 * s, 10 * s, 4 * s, shade(tc, 40));
  } else {
    g.ellipse(bx - 10 * s, by + 12 * s, 8 * s, 4 * s, shade(skin, 22));
    if (look.pecs) {
      g.ellipse(bx + 9 * s, by + 14 * s, 8 * s, 5 * s, shade(skin, 12));
      g.rect(bx - 0.5 * s, by + 22 * s, Math.max(1, s), 18 * s, shade(skin, -30));
    }
    if (look.top === 'tank' || look.top === 'sports' || look.top === 'stripes') {
      const T = (look.top === 'sports' ? TOP_SPORTS : TOP_TANK).map((v, i) => i % 2 ? v : v * (look.slim ? 0.88 : 1));
      g.poly(outlinePts(T, bx, by, s, ol), '#000');
      g.poly(T.map((v, i) => i % 2 ? by + v * s : bx + v * s), look.topColor);
      const bottom = by + (look.top === 'sports' ? 30 : 52) * s;
      if (look.top === 'stripes') for (let yy = by + 16 * s; yy < bottom - 2 * s; yy += 7 * s) g.rect(bx - 20 * s, yy, 40 * s, 3 * s, look.topColor2 || '#fff');
      if (look.topColor2 && look.top !== 'stripes') g.rect(bx - 20 * s, bottom - 4 * s, 40 * s, 2 * s, look.topColor2);
      g.rect(bx - 14 * s, by + 12 * s, 6 * s, Math.max(1, s), shade(look.topColor, 45));
      if (look.topText) g.text(look.topText, bx, by + 20 * s, look.topColor2 || '#fff', 1, 'center');
    }
    if (look.top === 'hoodie' || look.top === 'raincoat') {
      const T = look.slim ? TORSO_SLIM : TORSO;
      const c = look.topColor;
      g.poly(outlinePts(T, bx, by, s, ol), '#000');
      g.poly(T.map((v, i) => i % 2 ? by + v * s : bx + v * s), c);
      g.ellipse(bx - 10 * s, by + 12 * s, 8 * s, 4 * s, shade(c, 25));
      g.rect(bx - 22 * s, by + 50 * s, 44 * s, 4 * s, shade(c, -30));
      if (look.top === 'hoodie') {
        g.poly([bx - 12 * s, by + 34 * s, bx + 12 * s, by + 34 * s, bx + 15 * s, by + 48 * s, bx - 15 * s, by + 48 * s], shade(c, -22));
        g.rect(bx - 12 * s, by + 34 * s, 24 * s, Math.max(1, s), shade(c, -45));
        for (const d of [-1, 1]) { g.rect(bx + d * 3 * s - 0.5 * s, by + 4 * s, Math.max(1, s), 13 * s, '#f4f4f4'); g.rect(bx + d * 3 * s - 1 * s, by + 16 * s, 2 * s, 2 * s, '#f4f4f4'); }
        if (look.emblem) drawStar(g, bx - 10 * s, by + 22 * s, look.emblem, s >= 0.9);
      } else {
        for (const [dx, dy] of [[-15, 14], [9, 9], [16, 26], [-8, 32], [3, 44], [-17, 44], [14, 42], [-2, 20]]) g.oval(bx + dx * s, by + dy * s, 2.6 * s, 2.6 * s, look.dots || '#111', look.dots || '#111', 0);
        g.rect(bx - 0.5 * s, by + 4 * s, Math.max(1, s), 46 * s, shade(c, -45));
        for (let k = 0; k < 4; k++) g.oval(bx + 2.5 * s, by + (12 + k * 10) * s, 1.4 * s, 1.4 * s, '#1a1a1a', '#1a1a1a', 0);
        for (const d of [-1, 1]) g.poly([bx, by + 2 * s, bx + d * 12 * s, by - 1 * s, bx + d * 9 * s, by + 8 * s], shade(c, -25));
      }
    }
    if (look.dogtags) {
      for (const d of [-1, 1]) g.line(bx + d * 6 * s, by + 1 * s, bx + d * 1 * s, by + 18 * s, '#c8ccd0');
      g.orect(bx - 2.5 * s, by + 18 * s, 5 * s, 7 * s, '#d8dce0', '#555', Math.max(1, Math.round(s * 0.7)));
      g.orect(bx - 0.5 * s, by + 19 * s, 5 * s, 7 * s, '#b8bcc0', '#555', Math.max(1, Math.round(s * 0.7)));
    }
    if (look.top === 'coat') {
      for (const d of [-1, 1]) {
        g.poly([bx + d * 6 * s, by + 4 * s, bx + d * 27 * s, by + 10 * s, bx + d * 27 * s, by + 54 * s, bx + d * 13 * s, by + 54 * s, bx + d * 8 * s, by + 20 * s], '#000');
        g.poly([bx + d * 7 * s, by + 5 * s, bx + d * 26 * s, by + 11 * s, bx + d * 26 * s, by + 53 * s, bx + d * 14 * s, by + 53 * s, bx + d * 9 * s, by + 20 * s], look.topColor);
        g.rect(bx + d * 10 * s - (d < 0 ? 2 * s : 0), by + 26 * s, 2 * s, 2 * s, '#e8c040');
        g.rect(bx + d * 11 * s - (d < 0 ? 2 * s : 0), by + 36 * s, 2 * s, 2 * s, '#e8c040');
      }
      // striped shirt in the middle
      for (let yy = by + 8 * s; yy < by + 50 * s; yy += 6 * s) g.rect(bx - 7 * s, yy, 14 * s, 3 * s, '#e9eef5');
    }
  }

  // neck + head
  const hx = bx + pose.hx * s, hy = by - 16 * s + pose.hy * s;
  const rx = (look.headRx || 14) * s, ry = (look.headRy || 16) * s;
  if (robot) {
    g.orect(bx - 5 * s, by - 4 * s, 10 * s, 8 * s, '#5b666d');
    drawRobotHead(g, look, pose, hx, hy, s, t);
  } else {
    if (look.top === 'hoodie') g.oval(bx, by + 1 * s, 15 * s, 6 * s, shade(look.topColor, -25), '#000', ol);
    g.orect(bx - 6 * s, by - 6 * s, 12 * s, 10 * s, shade(skin, -20), '#000', ol);
    hairBack(g, look, hx, hy, s, t);
    // ears
    for (const d of [-1, 1]) { g.oval(hx + d * rx, hy + 1 * s, 3 * s, 4 * s, skin); g.ellipse(hx + d * rx, hy + 1 * s, 1.2 * s, 2 * s, shade(skin, -35)); }
    g.oval(hx, hy, rx, ry, skin, '#000', ol);
    if (look.stubble) g.alpha(0.32, () => { g.ellipse(hx, hy + 7 * s, rx - 1.5 * s, ry * 0.5, look.stubble); g.ellipse(hx, hy + 6 * s, 5 * s, 2 * s, look.stubble); });
    if (look.hairStyle === 'bald') { g.ellipse(hx - 5 * s, hy - 10 * s, 4.5 * s, 2.2 * s, shade(skin, 40)); g.rect(hx - 7 * s, hy - 11 * s, 2 * s, Math.max(1, s), '#fff'); }
    if (look.beard) {
      g.oval(hx, hy + 8 * s, rx + 3 * s, ry * 0.75, look.beard);
      for (const [bx_, by_] of [[-12, 4], [12, 4], [-8, 14], [8, 14], [0, 18], [-14, -2], [14, -2]]) g.oval(hx + bx_ * s, hy + by_ * s, 4 * s, 4 * s, look.beard);
      g.ellipse(hx, hy + 1 * s, rx - 3 * s, ry * 0.55, skin);
    }
    hairFront(g, look, hx, hy, s, t, rx, ry);
    if (look.cap) drawCapBackwards(g, look, hx, hy, s, rx, ry);
    drawEyes(g, look, pose, hx, hy, s, t);
    if (look.glasses) drawGlasses(g, look, pose, hx, hy, s, rx);
    if (look.eyepatch) {
      g.line(hx - rx, hy - 9 * s, hx + rx, hy + 2 * s, '#000');
      g.oval(hx + 5.5 * s, hy - 2 * s, 4 * s, 4 * s, '#111');
    }
    if (look.freckles) for (const [fx, fy] of [[-8, 3], [-6, 5], [-9, 6], [8, 3], [6, 5], [9, 6]]) g.rect(hx + fx * s, hy + fy * s, Math.max(1, s), Math.max(1, s), '#b5653a');
    // nose
    if (look.bigNose) { g.oval(hx, hy + 4 * s, 3.5 * s, 3 * s, shade(skin, -15)); g.ellipse(hx - 1 * s, hy + 3 * s, 1.2 * s, 1 * s, shade(skin, 30)); }
    else g.rect(hx - 1 * s, hy + 3 * s, 2 * s, 2 * s, shade(skin, -35));
    if (look.mustache) { g.oval(hx - 3.5 * s, hy + 6.5 * s, 4 * s, 1.8 * s, look.mustache); g.oval(hx + 3.5 * s, hy + 6.5 * s, 4 * s, 1.8 * s, look.mustache); }
    if (look.blush) for (const d of [-1, 1]) g.ellipse(hx + d * 8 * s, hy + 5 * s, 2.5 * s, 1.3 * s, look.blush);
    drawMouth(g, look, pose.mouth, hx, hy, s);
    if (look.cigar) drawCigar(g, hx, hy, s, t, pose.mouth);
    if (look.hoops) for (const d of [-1, 1]) { g.oval(hx + d * rx, hy + 8 * s, 2.6 * s, 3.2 * s, look.hoops, '#000', 1); g.ellipse(hx + d * rx, hy + 8 * s, 1.4 * s, 2 * s, skin); }
    if (look.earrings) for (const d of [-1, 1]) g.poly([hx + d * rx - 1 * s, hy + 4 * s, hx + d * rx + 2 * s, hy + 4 * s, hx + d * rx, hy + 8 * s, hx + d * rx + 2 * s, hy + 8 * s, hx + d * rx - 1 * s, hy + 13 * s, hx + d * rx, hy + 9 * s, hx + d * rx - 2 * s, hy + 9 * s], look.earrings);
    if (look.hat) drawHat(g, look, hx, hy, s, ry);
  }

  // arms + gloves (in front)
  for (const side of ['L', 'R']) {
    const gp = side === 'L' ? pose.gl : pose.gr;
    const d = side === 'L' ? -1 : 1;
    const sx = bx + d * 22 * s, sy = by + 10 * s;
    const gx = bx + gp.x * s, gy = by + gp.y * s;
    const armC = robot ? '#7d8a93' : (look.sleeves || skin);
    g.ocapsule(sx, sy, gx, gy, 5 * s * (0.85 + 0.15 * gp.s), armC);
    if (robot) g.rect((sx + gx) / 2 - 2 * s, (sy + gy) / 2 - 2 * s, 4 * s, 4 * s, '#4b555c');
    if (look.drinkHand === side) drawDrink(g, gx, gy, gp.s, s, skin, t);
    else drawGlove(g, gx, gy, sx, sy, gp.s, s, look, pose.flash === side);
  }
}

// Just one glove (used to draw an incoming punch on top of the player).
export function drawGloveOnly(g, look, pose, x, y, s, side) {
  const bx = x + pose.bx * s, by = y + pose.by * s;
  const gp = side === 'L' ? pose.gl : pose.gr;
  const d = side === 'L' ? -1 : 1;
  drawGlove(g, bx + gp.x * s, by + gp.y * s, bx + d * 22 * s, by + 10 * s, gp.s, s, look, pose.flash === side);
}

// Opponent lying on the mat after a knockdown.
export function drawBoxerDown(g, look, x, y, s, t) {
  const robot = look.hairStyle === 'robot';
  const skin = robot ? (look.metal || '#9aa7b0') : look.skin;
  g.oval(x + 30 * s, y + 4 * s, 22 * s, 6 * s, look.pants || (robot ? '#7d8a93' : look.skin));
  if (look.boots || look.shoes) g.oval(x + 52 * s, y + 3 * s, 5 * s, 6 * s, look.boots || look.shoes);
  g.orect(x + 2 * s, y - 6 * s, 22 * s, 16 * s, look.pants || look.trunks);
  if (look.tutu) g.oval(x + 4 * s, y + 2 * s, 9 * s, 13 * s, look.tutu);
  g.oval(x - 16 * s, y, 24 * s, 11 * s, look.top === 'hoodie' || look.top === 'raincoat' ? look.topColor : skin);
  g.oval(x - 8 * s, y - 9 * s, 7 * s, 7 * s, look.gloves);
  g.oval(x - 22 * s, y - 8 * s, 7 * s, 7 * s, look.gloves);
  const p = basePose(); p.eyes = 'dizzy'; p.mouth = 'o';
  // head resting on the mat
  const headY = y - 10 * s;
  if (robot) drawRobotHead(g, look, p, x - 48 * s, headY, s * 0.85, t);
  else {
    const hx = x - 48 * s;
    hairBack(g, look, hx, headY, s * 0.85, t);
    g.oval(hx, headY, 12 * s, 14 * s, look.skin);
    if (look.beard) { g.oval(hx, headY + 7 * s, 14 * s, 9 * s, look.beard); g.ellipse(hx, headY + 1 * s, 9 * s, 8 * s, look.skin); }
    hairFront(g, look, hx, headY, s * 0.85, t, 12 * s, 14 * s);
    if (look.cap) drawCapBackwards(g, look, hx, headY, s * 0.85, 12 * s, 14 * s);
    drawEyes(g, look, p, hx, headY, s * 0.85, t);
    if (look.glasses) drawGlasses(g, look, p, hx, headY, s * 0.85, 12 * s);
    drawMouth(g, look, 'o', hx, headY, s * 0.85);
    if (look.hat) drawHat(g, look, hx, headY, s * 0.85, 14 * s);
  }
}

// ---------------------------------------------------------------- the player, seen from behind
export function playerPose() {
  return { x: 0, y: 0, tilt: 0, gl: { x: -19, y: -80, s: 1 }, gr: { x: 19, y: -80, s: 1 }, hurt: 0 };
}

export function drawPlayerBack(g, look, pose, name, t, alpha = 1) {
  const bx = g.W / 2 + pose.x, by = g.H + 4 + pose.y;
  const skin = look.skin, hair = look.hair, outfit = look.outfit;
  const hurt = pose.hurt > 0 && Math.floor(t / 60) % 2 === 0;
  const S = hurt ? '#ffffff' : skin;
  const shx = 25, shy = -47;

  // arms + gloves (behind the body from this view)
  for (const side of ['L', 'R']) {
    const gp = side === 'L' ? pose.gl : pose.gr;
    const d = side === 'L' ? -1 : 1;
    const sx = bx + d * shx + pose.tilt * 0.3, sy = by + shy;
    const gx = bx + gp.x, gy = by + gp.y;
    g.ocapsule(sx, sy, gx, gy + 6 * gp.s, 6.5 * Math.min(1, gp.s + 0.1), S);
    if (look.sleeves && !hurt) g.capsule(sx, sy, sx + (gx - sx) * 0.55, sy + (gy + 6 * gp.s - sy) * 0.55, 7 * Math.min(1, gp.s + 0.1), look.sleeves);
    const r = 10 * gp.s;
    g.oval(gx, gy + r * 0.8, r * 0.6, r * 0.5, '#f4f4f4');
    g.oval(gx, gy, r, r, hurt ? '#fff' : look.gloves, '#000', 1);
    g.ellipse(gx + d * r * 0.3, gy + r * 0.3, r * 0.5, r * 0.45, shade(look.gloves, -40));
    g.ellipse(gx - r * 0.3, gy - r * 0.35, r * 0.3, r * 0.22, shade(look.gloves, 70));
  }

  // torso (back)
  g.oval(bx, by - 12, 32, 38, S, '#000', 1);
  g.ellipse(bx - 14, by - 38, 9, 5, shade(skin, 20));
  g.ellipse(bx + 14, by - 38, 9, 5, shade(skin, 20));
  // tank top
  g.poly([bx - 27, by - 26, bx - 17, by - 46, bx - 11, by - 46, bx - 6, by - 36, bx + 6, by - 36, bx + 11, by - 46, bx + 17, by - 46, bx + 27, by - 26, bx + 31, by + 4, bx - 31, by + 4], '#000');
  g.poly([bx - 26, by - 26, bx - 16, by - 45, bx - 12, by - 45, bx - 7, by - 35, bx + 7, by - 35, bx + 12, by - 45, bx + 16, by - 45, bx + 26, by - 26, bx + 30, by + 4, bx - 30, by + 4], hurt ? '#fff' : outfit);
  g.rect(bx - 28, by - 27, 56, 2, shade(outfit, 50));
  if (look.top === 'hoodie' || look.top === 'raincoat') {
    // sleeves over the shoulders, and the hood hanging down the back
    for (const d of [-1, 1]) g.oval(bx + d * 24, by - 36, 9, 9, hurt ? '#fff' : outfit, '#000', 1);
    if (look.top === 'hoodie') { g.oval(bx, by - 44, 15, 9, hurt ? '#fff' : shade(outfit, -22), '#000', 1); g.ellipse(bx, by - 46, 9, 5, shade(outfit, -45)); }
    if (look.dots) for (const [dx, dy] of [[-18, -20], [14, -14], [-6, -8], [20, -2], [-22, -4]]) g.ellipse(bx + dx, by + dy, 2.5, 2.5, look.dots);
  }
  if (look.dogtags) g.rect(bx - 6, by - 48, 12, 1, '#c8ccd0');
  // name on her back
  const nm = String(look.short || name || '').toUpperCase().slice(0, 9);
  g.text(nm, bx + 1, by - 35, '#000', 1, 'center');
  g.text(nm, bx, by - 36, look.nameColor || '#ffffff', 1, 'center');

  // neck + head
  g.orect(bx - 6, by - 64, 12, 14, shade(skin, -15));
  const hx = bx + pose.tilt, hy = by - 72;
  for (const d of [-1, 1]) g.oval(hx + d * 13, hy + 2, 3, 4, skin);
  const hd = shade(hair, -45);
  const sway = Math.sin(t / 220) * 3 + pose.tilt * -0.6;
  if (look.glasses) for (const d of [-1, 1]) g.rect(hx + d * 12 - (d < 0 ? 3 : 0), hy - 2, 4, 1, look.glasses);
  if (look.hoops || look.earrings) for (const d of [-1, 1]) g.oval(hx + d * 13, hy + 7, 1.6, 2.2, look.hoops || look.earrings, '#000', 1);
  if (look.hairStyle === 'long') {
    g.oval(hx, hy + 12, 16, 24, hair, '#000', 1);
    g.ellipse(hx + 4, hy + 18, 3, 14, hd);
    g.ellipse(hx - 6, hy + 16, 2, 13, hd);
  }
  if (look.hairStyle === 'braids') {
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) g.oval(hx + d * 8 + sway * i * 0.15, hy + 8 + i * 6, 3.8, 3.5, hair);
  }
  if (look.hairStyle === 'bald') {
    g.oval(hx, hy, 13, 15, S, '#000', 1);
    g.ellipse(hx - 4, hy - 8, 5, 3, shade(skin, 40));
    g.rect(hx - 12, hy + 6, 24, 2, shade(skin, -18));
  } else {
    g.oval(hx, hy, 13, 15, hair, '#000', 1);
    g.ellipse(hx - 4, hy - 7, 5, 3, shade(hair, 40));
    g.rect(hx - 1, hy - 12, 1, 22, hd);
    g.rect(hx - 6, hy - 10, 1, 18, hd);
    g.rect(hx + 5, hy - 10, 1, 18, hd);
  }
  if (look.curly) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) g.oval(hx + d * 12, hy - 6 + i * 5, 3, 2.8, hair);
  if (look.cap) {
    // worn backwards: from behind we see the bill
    g.oval(hx, hy - 4, 14, 11, look.cap, '#000', 1);
    g.ellipse(hx - 4, hy - 9, 5, 3, shade(look.cap, 35));
    g.oval(hx, hy + 6, 12, 5, shade(look.cap, -30), '#000', 1);
    g.ellipse(hx, hy + 5, 9, 3, shade(look.cap, -10));
  }
  if (look.cigar) {
    for (let i = 0; i < 3; i++) {
      const ph = ((t / 1400) + i / 3) % 1;
      g.alpha(0.6 * (1 - ph), () => g.ellipse(hx + 9 + Math.sin(ph * 7 + i) * 4, hy - 14 - ph * 26, 2 + ph * 3, 1.6 + ph * 2.4, '#d8d8d8'));
    }
  }
  if (look.hairStyle === 'ponytail' || look.hairStyle === 'ponytailHigh') {
    const tx = hx, ty = hy - 6;
    g.ocapsule(tx, ty, tx + sway * 0.6, ty + 16, 5, hair);
    g.ocapsule(tx + sway * 0.6, ty + 16, tx + sway * 1.3, ty + 30, 4, hair);
    g.capsule(tx + sway * 1.3, ty + 30, tx + sway * 1.7, ty + 36, 2.5, hair);
    g.rect(tx + sway * 0.5 - 1, ty + 4, 2, 20, hd);
    g.orect(tx - 4, ty - 2, 8, 4, look.tie || outfit);
  } else if (look.hairStyle === 'bun') {
    g.oval(hx, hy - 15, 8, 7, hair, '#000', 1);
    g.ellipse(hx - 2, hy - 17, 3, 2, shade(hair, 40));
    g.orect(hx - 5, hy - 9, 10, 3, look.tie || outfit);
  } else if (look.hairStyle === 'short') {
    g.rect(hx - 10, hy + 10, 20, 3, hair);
  }
  if (look.headband) g.rect(hx - 13, hy - 4, 26, 4, look.headband);
}

// ---------------------------------------------------------------- arena
const bgCache = new Map();
function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function drawArena(g, arena, t, excite = 0) {
  const key = arena.id + ':' + g.W;
  let frames = bgCache.get(key);
  if (!frames) {
    frames = [0, 1].map(f => {
      const c = document.createElement('canvas');
      c.width = g.W; c.height = g.H;
      const saved = g.b; g.b = c.getContext('2d');
      paintArena(g, arena, f);
      g.b = saved;
      return c;
    });
    bgCache.set(key, frames);
  }
  const f = excite > 0 ? Math.floor(t / 140) % 2 : 0;
  g.b.drawImage(frames[f], 0, 0);
  // camera flashes in the crowd
  const flashes = 2 + Math.floor(excite * 8);
  const r = seeded(Math.floor(t / 90) + 7);
  for (let i = 0; i < flashes; i++) {
    if (r() < 0.75) continue;
    const x = Math.floor(r() * g.W), y = 30 + Math.floor(r() * 40);
    g.rect(x - 1, y, 3, 1, '#fff'); g.rect(x, y - 1, 1, 3, '#fff');
  }
}

function paintArena(g, a, frame) {
  const W = g.W, Hh = g.H;
  // back wall gradient with dithered bands
  const bands = a.wall;
  const bh = 112 / bands.length;
  bands.forEach((c, i) => g.rect(0, i * bh, W, bh + 1, c));
  for (let i = 1; i < bands.length; i++) {
    const y = Math.round(i * bh);
    for (let x = 0; x < W; x += 2) { g.rect(x + (y % 2), y - 1, 1, 1, bands[i]); g.rect(x + ((y + 1) % 2), y, 1, 1, bands[i - 1]); }
  }
  // spotlights
  for (let i = 0; i < 6; i++) {
    const x = Math.round(W * (i + 0.5) / 6);
    g.rect(x - 4, 2, 8, 3, '#333'); g.rect(x - 3, 3, 6, 2, a.lights || '#fff6c0');
  }
  // crowd
  const r = seeded(a.seed || 99);
  for (let row = 0; row < 4; row++) {
    const y0 = 34 + row * 10;
    for (let x = -4 + (row % 2) * 5; x < W + 6; x += 10) {
      const c = a.crowd[Math.floor(r() * a.crowd.length)];
      const skinC = ['#f1c7a0', '#d9a074', '#a8704a', '#6e4428', '#e8b890'][Math.floor(r() * 5)];
      const bob = frame && ((x / 10 + row) % 2 < 1) ? -2 : 0;
      const shade_ = row * 14;
      g.rect(x - 4, y0 + 5 + bob, 9, 8, shade(c, -shade_));
      g.oval(x, y0 + 2 + bob, 3, 3.5, shade(skinC, -shade_ - 10), shade('#000000', 0), 0);
      if (frame && r() < 0.25) g.rect(x - 5, y0 - 5 + bob, 2, 7, shade(skinC, -shade_ - 10));
    }
  }
  // crowd barrier / far ring apron
  g.rect(0, 74, W, 4, '#000');
  g.rect(0, 76, W, 38, a.apron || '#202a4a');
  g.rect(0, 76, W, 2, shade(a.apron || '#202a4a', 40));
  if (a.banner) {
    const tw = g.textWidth(a.banner);
    for (let x = W / 2 - tw / 2 - 3 * (tw + 40); x < W + 10; x += tw + 40) g.text(a.banner, x, 96, shade(a.apron || '#202a4a', 30));
  }
  // ring floor
  g.rect(0, 110, W, Hh - 110, a.floor);
  g.rect(0, 110, W, 2, shade(a.floor, -50));
  g.ellipse(W / 2, 158, 80, 22, shade(a.floor, -14));
  g.ellipse(W / 2, 158, 74, 19, a.floor);
  // posts
  for (const px of [10, W - 16]) {
    g.orect(px, 52, 6, 62, a.post || '#c8c8c8');
    g.rect(px + 1, 52, 1, 62, '#fff');
  }
  // ropes
  a.ropes.forEach((c, i) => {
    const y = 60 + i * 15;
    for (let x = 16; x < W - 16; x++) {
      const u = (x - W / 2) / (W / 2 - 16);
      const sag = Math.round(3 * (1 - u * u));
      g.rect(x, y + sag - 1, 1, 1, '#000');
      g.rect(x, y + sag, 1, 2, c);
      g.rect(x, y + sag + 2, 1, 1, '#000');
    }
    for (const px of [8, W - 18]) g.orect(px, y - 2, 10, 6, a.pad || c);
  });
}

// ---------------------------------------------------------------- effects
export class Effects {
  constructor() { this.parts = []; this.texts = []; this.shakeA = 0; this.flashA = 0; this.flashC = '#fff'; }
  burst(x, y, n, colors, speed = 1.6, life = 380) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * speed;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.4, life, max: life, c: colors[i % colors.length], sz: Math.random() < 0.3 ? 2 : 1 });
    }
  }
  confetti(W, n = 60) {
    const colors = ['#ff4f9a', '#ffd84a', '#5ef0ff', '#8dff6a', '#ffffff', '#b77dff'];
    for (let i = 0; i < n; i++) this.parts.push({ x: Math.random() * W, y: -10 - Math.random() * 60, vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.8, life: 4000, max: 4000, c: colors[i % colors.length], sz: 2, conf: true });
  }
  pop(text, x, y, c = '#ffd84a', scale = 1, life = 800) { this.texts.push({ text, x, y, c, scale, life, max: life }); }
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }
  flash(c, a = 0.8) { this.flashC = c; this.flashA = Math.max(this.flashA, a); }
  update(dt) {
    const k = dt / 16.67;
    for (const p of this.parts) {
      p.x += p.vx * k; p.y += p.vy * k;
      if (!p.conf) p.vy += 0.08 * k; else p.vx += Math.sin((p.y + p.x) / 20) * 0.02;
      p.life -= dt;
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const tx of this.texts) { tx.y -= 0.35 * k; tx.life -= dt; }
    this.texts = this.texts.filter(tx => tx.life > 0);
    this.shakeA *= Math.pow(0.86, k);
    if (this.shakeA < 0.3) this.shakeA = 0;
    this.flashA = Math.max(0, this.flashA - dt / 220);
  }
  offset() { return this.shakeA ? { x: Math.round((Math.random() - 0.5) * this.shakeA * 2), y: Math.round((Math.random() - 0.5) * this.shakeA * 2) } : { x: 0, y: 0 }; }
  drawParts(g) {
    for (const p of this.parts) g.rect(p.x, p.y, p.sz, p.sz, p.c);
  }
  drawTexts(g) {
    for (const tx of this.texts) {
      const a = Math.min(1, tx.life / 250);
      g.alpha(a, () => g.otext(tx.text, tx.x, tx.y, tx.c, tx.scale, 'center'));
    }
  }
  drawFlash(g) {
    if (this.flashA > 0) g.alpha(Math.min(1, this.flashA), () => g.rect(0, 0, g.W, g.H, this.flashC));
  }
}

export function drawStar(g, x, y, c = '#ffd84a', big = false) {
  if (big) {
    g.poly([x, y - 7, x + 2, y - 2, x + 7, y - 2, x + 3, y + 1, x + 5, y + 7, x, y + 3, x - 5, y + 7, x - 3, y + 1, x - 7, y - 2, x - 2, y - 2], '#000');
    g.poly([x, y - 5, x + 1.5, y - 1, x + 5, y - 1, x + 2, y + 1, x + 3.5, y + 5, x, y + 2.5, x - 3.5, y + 5, x - 2, y + 1, x - 5, y - 1, x - 1.5, y - 1], c);
  } else {
    g.rect(x - 1, y - 3, 2, 6, c); g.rect(x - 3, y - 1, 6, 2, c); g.rect(x - 2, y - 2, 4, 4, c);
  }
}

// Dizzy stars orbiting a point.
export function drawDizzy(g, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t / 180 + i * Math.PI * 2 / 3;
    drawStar(g, x + Math.cos(a) * 16, y + Math.sin(a) * 4, i % 2 ? '#ffffff' : '#ffd84a');
  }
}

// Little championship belt picture.
export function drawBelt(g, x, y, s = 1) {
  g.orect(x - 44 * s, y - 6 * s, 88 * s, 12 * s, '#2a1a0a');
  g.rect(x - 44 * s, y - 3 * s, 88 * s, 2 * s, '#e8c040');
  g.rect(x - 44 * s, y + 1 * s, 88 * s, 2 * s, '#e8c040');
  g.oval(x, y, 20 * s, 15 * s, '#ffe066', '#000', Math.max(1, s));
  g.oval(x, y, 15 * s, 11 * s, '#d4a017');
  g.oval(x, y, 11 * s, 8 * s, '#ffe680');
  drawStar(g, x, y, '#ff4f9a', true);
  for (const d of [-1, 1]) { g.oval(x + d * 30 * s, y, 7 * s, 7 * s, '#ffe066'); g.ellipse(x + d * 30 * s, y, 4 * s, 4 * s, '#5ef0ff'); }
}
