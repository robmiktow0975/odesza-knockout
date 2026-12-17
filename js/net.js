// Connection to the other player through the match relay (see relay/).
// Only small move messages travel: never video or pictures.
import { RELAY_URL } from './config.js';

const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L, O: easy to read out loud

export function makeCode() {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return s;
}

export function cleanCode(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
}

function relayBase() {
  // ?relay=ws://localhost:8787 in the page address uses a local relay (for testing).
  const q = new URLSearchParams(location.search).get('relay');
  return q || RELAY_URL;
}

export class Net {
  constructor() {
    this.ws = null;
    this.code = null;
    this.role = null;      // 'host' | 'guest'
    this.status = 'idle';  // idle | connecting | open | lost | closed | error
    this.error = null;
    this.peer = false;     // is the other player connected?
    this.inbox = [];
    this.rtt = 0;
    this.retries = 0;
    this.everOpen = false;
    this.closedByMe = false;
    this.lostAt = 0;
    this.pingTimer = null;
  }

  get letter() { return this.role === 'host' ? 'h' : 'g'; }
  get other() { return this.role === 'host' ? 'g' : 'h'; }
  get latency() { return Math.round(this.rtt / 2); }

  open(code, role) {
    this.code = code;
    this.role = role;
    this.closedByMe = false;
    this.error = null;
    this.connect(false);
  }

  connect(rejoin) {
    this.status = 'connecting';
    let ws;
    try {
      ws = new WebSocket(`${relayBase()}/room/${this.code}?role=${this.role}${rejoin ? '&re=1' : ''}`);
    } catch (e) { this.status = 'error'; this.error = 'nolink'; return; }
    this.ws = ws;
    ws.onopen = () => {
      if (ws !== this.ws) return;
      this.status = 'open';
      this.retries = 0;
      this.everOpen = true;
      clearInterval(this.pingTimer);
      this.ping();
      this.pingTimer = setInterval(() => this.ping(), 2000);
    };
    ws.onmessage = ev => {
      if (ws !== this.ws) return;
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.t === 'pong') { const r = performance.now() - m.c; this.rtt = this.rtt ? this.rtt * 0.7 + r * 0.3 : r; return; }
      if (m.t === 'hello') { this.peer = !!m.peer; this.inbox.push({ t: 'peer', on: this.peer }); return; }
      if (m.t === 'peer') this.peer = !!m.on;
      if (m.t === 'err') { this.error = m.why; this.status = 'error'; this.closedByMe = true; }
      this.inbox.push(m);
    };
    ws.onclose = () => {
      if (ws !== this.ws) return;
      clearInterval(this.pingTimer);
      if (this.closedByMe) { if (this.status !== 'error') this.status = 'closed'; return; }
      // Dropped: try again a few times (phones switch between Wi-Fi and cellular).
      if (this.status !== 'lost') this.lostAt = performance.now();
      this.status = 'lost';
      this.peer = false;
      if (this.retries < 12) {
        this.retries++;
        setTimeout(() => { if (!this.closedByMe) this.connect(true); }, Math.min(4000, 400 * this.retries));
      } else { this.status = 'error'; this.error = 'lost'; }
    };
    ws.onerror = () => { /* onclose follows */ };
  }

  ping() { this.raw({ t: 'ping', c: performance.now() }); }
  raw(obj) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); }
  send(obj) { this.raw(obj); }

  take() { const m = this.inbox; this.inbox = []; return m; }

  close() {
    this.closedByMe = true;
    clearInterval(this.pingTimer);
    try { if (this.ws) this.ws.close(1000, 'bye'); } catch (e) { }
    this.ws = null;
    this.status = 'closed';
    this.peer = false;
  }
}
