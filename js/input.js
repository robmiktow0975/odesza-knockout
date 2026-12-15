// Unifies body-tracking moves, keyboard (for testing / grown-ups) and touch.

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down',
  ArrowUp: 'up', KeyW: 'up',
};

export class Input {
  constructor(gfx) {
    this.gfx = gfx;
    this.held = new Set();
    this.queue = [];
    this.detector = null;
    this.touchButtons = [];     // [{id, x,y,w,h}] in buffer coords (touch-controls mode)
    this.touchHeld = new Map(); // pointerId -> button id
    this.state = { lean: 0, duck: false, block: false };
    this.lastActivity = performance.now();

    window.addEventListener('keydown', e => {
      if (e.repeat) { if (KEYMAP[e.code]) e.preventDefault(); return; }
      this.lastActivity = performance.now();
      const k = KEYMAP[e.code];
      if (k) { this.held.add(k); this.queue.push({ type: 'nav', dir: k }); e.preventDefault(); }
      switch (e.code) {
        case 'KeyZ': case 'KeyJ': this.queue.push({ type: 'punch', side: 'L', src: 'key' }); break;
        case 'KeyX': case 'KeyK': this.queue.push({ type: 'punch', side: 'R', src: 'key' }); break;
        case 'KeyC': case 'KeyL': case 'Space': this.queue.push({ type: 'star', src: 'key' }); e.preventDefault(); break;
        case 'Enter': case 'NumpadEnter': this.queue.push({ type: 'confirm' }); break;
        case 'Escape': case 'KeyP': case 'Backspace': this.queue.push({ type: 'back' }); break;
        case 'F2': this.queue.push({ type: 'debug' }); break;
      }
    });
    window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) this.held.delete(k); });
    window.addEventListener('blur', () => this.held.clear());

    const canvas = gfx.canvas;
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      this.lastActivity = performance.now();
      const p = gfx.toBuf(e.clientX, e.clientY);
      const btn = this.touchButtons.find(b => p.x >= b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h);
      if (btn) {
        this.touchHeld.set(e.pointerId, btn.id);
        if (btn.id === 'pl') this.queue.push({ type: 'punch', side: 'L', src: 'touch' });
        else if (btn.id === 'pr') this.queue.push({ type: 'punch', side: 'R', src: 'touch' });
        else if (btn.id === 'star') this.queue.push({ type: 'star', src: 'touch' });
        return;
      }
      this.queue.push({ type: 'tap', x: p.x, y: p.y });
    });
    const release = e => this.touchHeld.delete(e.pointerId);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  // Call once per frame. Returns this frame's events.
  poll() {
    const ev = this.queue;
    this.queue = [];
    if (this.detector) {
      for (const e of this.detector.takeEvents()) { ev.push(e); this.lastActivity = performance.now(); }
    }
    const th = new Set(this.touchHeld.values());
    const left = this.held.has('left') || th.has('dl');
    const right = this.held.has('right') || th.has('dr');
    const d = this.detector && this.detector.present ? this.detector : null;
    let lean = left && !right ? -1 : right && !left ? 1 : 0;
    if (!lean && d) lean = d.lean;
    this.state.lean = lean;
    this.state.duck = this.held.has('down') || th.has('duck') || (d ? d.duck : false);
    this.state.block = this.held.has('up') || th.has('block') || (d ? d.block : false);
    return ev;
  }

  clear() { this.queue = []; if (this.detector) this.detector.takeEvents(); }
}
