// Low-resolution pixel renderer. Everything is drawn into a small buffer
// (H = 192 pixels tall, width follows the screen's shape) and scaled up
// with nearest-neighbour filtering for a crisp 8-bit look.

export const H = 192;

// 5x7 pixel font. "X" = lit pixel.
const GLYPHS = {
  'A': ['.XXX.', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  'B': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  'C': ['.XXX.', 'X...X', 'X....', 'X....', 'X....', 'X...X', '.XXX.'],
  'D': ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  'E': ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  'F': ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'X....'],
  'G': ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXXX'],
  'H': ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  'I': ['.XXX.', '..X..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  'J': ['..XXX', '...X.', '...X.', '...X.', '...X.', 'X..X.', '.XX..'],
  'K': ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  'L': ['X....', 'X....', 'X....', 'X....', 'X....', 'X....', 'XXXXX'],
  'M': ['X...X', 'XX.XX', 'X.X.X', 'X.X.X', 'X...X', 'X...X', 'X...X'],
  'N': ['X...X', 'X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X'],
  'O': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  'P': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  'Q': ['.XXX.', 'X...X', 'X...X', 'X...X', 'X.X.X', 'X..X.', '.XX.X'],
  'R': ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  'S': ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  'T': ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  'U': ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  'V': ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.X.X.', '..X..'],
  'W': ['X...X', 'X...X', 'X...X', 'X.X.X', 'X.X.X', 'X.X.X', '.X.X.'],
  'X': ['X...X', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X', 'X...X'],
  'Y': ['X...X', 'X...X', '.X.X.', '..X..', '..X..', '..X..', '..X..'],
  'Z': ['XXXXX', '....X', '...X.', '..X..', '.X...', 'X....', 'XXXXX'],
  '0': ['.XXX.', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', '.XXX.'],
  '1': ['..X..', '.XX..', '..X..', '..X..', '..X..', '..X..', '.XXX.'],
  '2': ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.X...', 'XXXXX'],
  '3': ['XXXX.', '....X', '....X', '.XXX.', '....X', '....X', 'XXXX.'],
  '4': ['...X.', '..XX.', '.X.X.', 'X..X.', 'XXXXX', '...X.', '...X.'],
  '5': ['XXXXX', 'X....', 'XXXX.', '....X', '....X', 'X...X', '.XXX.'],
  '6': ['..XX.', '.X...', 'X....', 'XXXX.', 'X...X', 'X...X', '.XXX.'],
  '7': ['XXXXX', '....X', '...X.', '..X..', '.X...', '.X...', '.X...'],
  '8': ['.XXX.', 'X...X', 'X...X', '.XXX.', 'X...X', 'X...X', '.XXX.'],
  '9': ['.XXX.', 'X...X', 'X...X', '.XXXX', '....X', '...X.', '.XX..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '!': ['..X..', '..X..', '..X..', '..X..', '..X..', '.....', '..X..'],
  '?': ['.XXX.', 'X...X', '....X', '...X.', '..X..', '.....', '..X..'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.....', '..X..'],
  ',': ['.....', '.....', '.....', '.....', '.....', '..X..', '.X...'],
  ':': ['.....', '..X..', '.....', '.....', '.....', '..X..', '.....'],
  ';': ['.....', '..X..', '.....', '.....', '.....', '..X..', '.X...'],
  "'": ['..X..', '..X..', '.X...', '.....', '.....', '.....', '.....'],
  '"': ['.X.X.', '.X.X.', '.....', '.....', '.....', '.....', '.....'],
  '-': ['.....', '.....', '.....', '.XXX.', '.....', '.....', '.....'],
  '+': ['.....', '..X..', '..X..', 'XXXXX', '..X..', '..X..', '.....'],
  '/': ['....X', '....X', '...X.', '..X..', '.X...', 'X....', 'X....'],
  '(': ['...X.', '..X..', '.X...', '.X...', '.X...', '..X..', '...X.'],
  ')': ['.X...', '..X..', '...X.', '...X.', '...X.', '..X..', '.X...'],
  '%': ['XX..X', 'XX..X', '...X.', '..X..', '.X...', 'X..XX', 'X..XX'],
  '&': ['.XX..', 'X..X.', 'X.X..', '.X...', 'X.X.X', 'X..X.', '.XX.X'],
  '#': ['.X.X.', 'XXXXX', '.X.X.', '.X.X.', '.X.X.', 'XXXXX', '.X.X.'],
  '=': ['.....', '.....', 'XXXXX', '.....', 'XXXXX', '.....', '.....'],
  '<': ['...X.', '..X..', '.X...', 'X....', '.X...', '..X..', '...X.'],
  '>': ['.X...', '..X..', '...X.', '....X', '...X.', '..X..', '.X...'],
  '*': ['..X..', '..X..', 'XXXXX', '.XXX.', '.XXX.', '.X.X.', 'X...X'], // star
  '@': ['.....', '.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..', '.....'], // heart
  '[': ['.....', '..X..', '.X...', 'XXXXX', '.X...', '..X..', '.....'], // left arrow
  ']': ['.....', '..X..', '...X.', 'XXXXX', '...X.', '..X..', '.....'], // right arrow
  '^': ['..X..', '.XXX.', 'X.X.X', '..X..', '..X..', '..X..', '.....'], // up arrow
  '_': ['.....', '..X..', '..X..', '..X..', 'X.X.X', '.XXX.', '..X..'], // down arrow
};
const SUBST = { '★': '*', '♥': '@', '←': '[', '→': ']', '↑': '^', '↓': '_', '’': "'", '“': '"', '”': '"', '…': '...' };

// Pre-compute pixel runs for each glyph row so text draws quickly.
const RUNS = {};
for (const [ch, rows] of Object.entries(GLYPHS)) {
  const runs = [];
  rows.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= 5; x++) {
      const on = x < 5 && row[x] === 'X';
      if (on && start < 0) start = x;
      if (!on && start >= 0) { runs.push([start, y, x - start]); start = -1; }
    }
  });
  RUNS[ch] = runs;
}

export function normText(s) {
  s = String(s).toUpperCase();
  let out = '';
  for (const c of s) {
    const sub = SUBST[c];
    out += sub !== undefined ? sub : (RUNS[c] ? c : (c === '…' ? '...' : ' '));
  }
  return out;
}

export class Gfx {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.buf = document.createElement('canvas');
    this.b = this.buf.getContext('2d');
    this.W = 320;
    this.H = H;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, window.innerWidth), ch = Math.max(1, window.innerHeight);
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    const aspect = cw / ch;
    let W = Math.round(H * aspect);
    W = Math.max(256, Math.min(352, W));
    W -= W % 2;
    this.W = W;
    this.buf.width = W;
    this.buf.height = H;
    const s = Math.min(this.canvas.width / W, this.canvas.height / H);
    this.scale = s;
    this.ox = Math.round((this.canvas.width - W * s) / 2);
    this.oy = Math.round((this.canvas.height - H * s) / 2);
    this.dpr = dpr;
    this.portrait = ch > cw;
  }

  present() {
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#000';
    c.fillRect(0, 0, this.canvas.width, this.canvas.height);
    c.drawImage(this.buf, this.ox, this.oy, this.W * this.scale, H * this.scale);
  }

  // client (CSS pixel) coordinates -> buffer coordinates
  toBuf(clientX, clientY) {
    return { x: (clientX * this.dpr - this.ox) / this.scale, y: (clientY * this.dpr - this.oy) / this.scale };
  }
  // buffer coordinates -> device canvas coordinates (for hi-res overlays)
  toDev(x, y) { return { x: this.ox + x * this.scale, y: this.oy + y * this.scale }; }

  // ---------- primitives ----------
  clear(c) { this.b.fillStyle = c; this.b.fillRect(0, 0, this.W, H); }

  rect(x, y, w, h, c) {
    const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
    if (x1 <= x0 || y1 <= y0) return;
    this.b.fillStyle = c;
    this.b.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  orect(x, y, w, h, fill, ol = '#000', t = 1) {
    this.rect(x - t, y - t, w + 2 * t, h + 2 * t, ol);
    this.rect(x, y, w, h, fill);
  }
  frame(x, y, w, h, c, t = 1) {
    this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c);
  }
  // Rounded panel with border.
  panel(x, y, w, h, fill, border = '#fff', shadow = '#000') {
    if (shadow) { this.rect(x + 2, y + 2, w, h, shadow); }
    this.rect(x + 1, y, w - 2, h, border);
    this.rect(x, y + 1, w, h - 2, border);
    this.rect(x + 2, y + 1, w - 4, h - 2, fill);
    this.rect(x + 1, y + 2, w - 2, h - 4, fill);
  }

  ellipse(cx, cy, rx, ry, c) {
    if (rx <= 0.2 || ry <= 0.2) return;
    const b = this.b;
    b.fillStyle = c;
    const y0 = Math.round(cy - ry), y1 = Math.round(cy + ry);
    for (let y = y0; y < y1; y++) {
      const dy = (y + 0.5 - cy) / ry;
      const t = 1 - dy * dy;
      if (t <= 0) continue;
      const hw = rx * Math.sqrt(t);
      const xa = Math.round(cx - hw), xb = Math.round(cx + hw);
      if (xb > xa) b.fillRect(xa, y, xb - xa, 1);
    }
  }
  oval(cx, cy, rx, ry, fill, ol = '#000', t = 1) {
    this.ellipse(cx, cy, rx + t, ry + t, ol);
    this.ellipse(cx, cy, rx, ry, fill);
  }

  // Thick line with round ends.
  capsule(x1, y1, x2, y2, r, c) {
    if (r <= 0.2) return;
    const b = this.b;
    b.fillStyle = c;
    const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-6;
    const minY = Math.floor(Math.min(y1, y2) - r), maxY = Math.ceil(Math.max(y1, y2) + r);
    const minX = Math.floor(Math.min(x1, x2) - r), maxX = Math.ceil(Math.max(x1, x2) + r);
    const r2 = r * r;
    for (let y = minY; y < maxY; y++) {
      const py = y + 0.5;
      let start = -1;
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        let t = ((px - x1) * dx + (py - y1) * dy) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x1 + t * dx - px, ey = y1 + t * dy - py;
        const inside = ex * ex + ey * ey <= r2;
        if (inside && start < 0) start = x;
        else if (!inside && start >= 0) { b.fillRect(start, y, x - start, 1); start = -1; }
      }
      if (start >= 0) b.fillRect(start, y, maxX + 1 - start, 1);
    }
  }
  ocapsule(x1, y1, x2, y2, r, fill, ol = '#000') {
    this.capsule(x1, y1, x2, y2, r + 1, ol);
    this.capsule(x1, y1, x2, y2, r, fill);
  }

  // Crisp scanline polygon fill. pts = [x0,y0,x1,y1,...]
  poly(pts, c) {
    const n = pts.length / 2;
    if (n < 3) return;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 1; i < pts.length; i += 2) { minY = Math.min(minY, pts[i]); maxY = Math.max(maxY, pts[i]); }
    const b = this.b;
    b.fillStyle = c;
    const xs = [];
    for (let y = Math.round(minY); y < Math.round(maxY); y++) {
      const py = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2], ay = pts[i * 2 + 1];
        const j = (i + 1) % n;
        const bx = pts[j * 2], by = pts[j * 2 + 1];
        if ((ay <= py && by > py) || (by <= py && ay > py)) {
          xs.push(ax + (py - ay) / (by - ay) * (bx - ax));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]);
        if (xb > xa) b.fillRect(xa, y, xb - xa, 1);
      }
    }
  }

  line(x1, y1, x2, y2, c) {
    x1 = Math.round(x1); y1 = Math.round(y1); x2 = Math.round(x2); y2 = Math.round(y2);
    const b = this.b;
    b.fillStyle = c;
    const dx = Math.abs(x2 - x1), dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1, sy = y1 < y2 ? 1 : -1;
    let err = dx + dy, guard = 0;
    while (guard++ < 2000) {
      b.fillRect(x1, y1, 1, 1);
      if (x1 === x2 && y1 === y2) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x1 += sx; }
      if (e2 <= dx) { err += dx; y1 += sy; }
    }
  }

  // ---------- text ----------
  textWidth(s, scale = 1) {
    const t = normText(s);
    return t.length ? (t.length * 6 - 1) * scale : 0;
  }
  text(s, x, y, c = '#fff', scale = 1, align = 'left') {
    const t = normText(s);
    const w = t.length ? (t.length * 6 - 1) * scale : 0;
    let x0 = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const y0 = Math.round(y);
    const b = this.b;
    b.fillStyle = c;
    for (const ch of t) {
      const runs = RUNS[ch];
      if (runs) for (const [rx, ry, rw] of runs) b.fillRect(x0 + rx * scale, y0 + ry * scale, rw * scale, scale);
      x0 += 6 * scale;
    }
    return w;
  }
  // Text with a drop shadow.
  stext(s, x, y, c = '#fff', scale = 1, align = 'left', sh = '#000') {
    this.text(s, x + scale, y + scale, sh, scale, align);
    return this.text(s, x, y, c, scale, align);
  }
  // Text with a full outline.
  otext(s, x, y, c = '#fff', scale = 1, align = 'left', ol = '#000') {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      this.text(s, x + dx * scale, y + dy * scale, ol, scale, align);
    }
    this.text(s, x + scale, y + 2 * scale, ol, scale, align);
    return this.text(s, x, y, c, scale, align);
  }
  // Word-wrap text into lines that fit maxW pixels.
  wrap(s, maxW, scale = 1) {
    const words = String(s).split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (this.textWidth(test, scale) > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  paragraph(s, x, y, maxW, c = '#fff', scale = 1, align = 'left', lineH = 9) {
    const lines = this.wrap(s, maxW, scale);
    lines.forEach((ln, i) => this.text(ln, x, y + i * lineH * scale, c, scale, align));
    return lines.length * lineH * scale;
  }

  alpha(a, fn) {
    const prev = this.b.globalAlpha;
    this.b.globalAlpha = prev * a;
    fn();
    this.b.globalAlpha = prev;
  }
}

// Speech bubble pointing down at (tx, ty).
export function bubble(g, text, tx, ty, maxW = 120, opts = {}) {
  const lines = g.wrap(text, maxW - 8);
  const w = Math.min(maxW, Math.max(...lines.map(l => g.textWidth(l))) + 10);
  const h = lines.length * 9 + 6;
  let x = Math.round(tx - w / 2);
  x = Math.max(2, Math.min(g.W - w - 2, x));
  const y = Math.round(ty - h - 6);
  const fill = opts.fill || '#fff', ink = opts.ink || '#111';
  g.panel(x, y, w, h, fill, '#000', null);
  g.poly([tx - 4, y + h - 1, tx + 4, y + h - 1, tx + (opts.tail || 0), y + h + 6], '#000');
  g.poly([tx - 3, y + h - 2, tx + 3, y + h - 2, tx + (opts.tail || 0), y + h + 4], fill);
  lines.forEach((ln, i) => g.text(ln, x + w / 2, y + 4 + i * 9, ink, 1, 'center'));
}

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
