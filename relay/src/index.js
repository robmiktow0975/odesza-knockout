// Match relay: one small "room" per 4-letter match code. The host opens the
// room, the guest joins it, and every message one sends is passed to the other.
// Nothing is stored. Rooms disappear when both players leave.
import { DurableObject } from 'cloudflare:workers';

const ALLOWED_ORIGINS = [
  /^https:\/\/(www\.)?odeszaknockout\.com$/,
  /^https:\/\/robmiktow0975\.github\.io$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/') return new Response('Odesza Knockout match relay is running.\n');
    const m = url.pathname.match(/^\/room\/([A-Z]{4})$/);
    if (!m) return new Response('Not found', { status: 404 });
    const origin = req.headers.get('Origin') || '';
    if (!ALLOWED_ORIGINS.some(r => r.test(origin))) return new Response('Forbidden', { status: 403 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const role = url.searchParams.get('role') === 'host' ? 'host' : 'guest';
    const re = url.searchParams.get('re') === '1' ? '1' : '0';
    const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
    return stub.fetch(new Request(`https://room/connect?role=${role}&re=${re}`, req));
  },
};

export class Room extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams;
    const role = q.get('role') === 'host' ? 'host' : 'guest';
    const rejoin = q.get('re') === '1';
    const other = role === 'host' ? 'guest' : 'host';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const mine = this.ctx.getWebSockets(role);
    const theirs = this.ctx.getWebSockets(other);

    let why = null;
    if (role === 'guest' && !theirs.length && !rejoin) why = 'nohost';
    if (role === 'host' && mine.length && !rejoin) why = 'taken';
    if (why) {
      server.accept();
      server.send(JSON.stringify({ t: 'err', why }));
      server.close(4000, why);
      return new Response(null, { status: 101, webSocket: client });
    }
    // A player who reconnects (or a new guest) replaces the old connection for that seat.
    for (const ws of mine) { try { ws.close(4001, 'replaced'); } catch (e) { } }
    this.ctx.acceptWebSocket(server, [role]);
    server.send(JSON.stringify({ t: 'hello', role, peer: theirs.length > 0 }));
    for (const ws of theirs) { try { ws.send(JSON.stringify({ t: 'peer', on: true })); } catch (e) { } }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 4096) return;
    if (msg.startsWith('{"t":"ping"')) { try { ws.send(msg.replace('"ping"', '"pong"')); } catch (e) { } return; }
    const role = this.ctx.getTags(ws)[0];
    const other = role === 'host' ? 'guest' : 'host';
    for (const peer of this.ctx.getWebSockets(other)) { try { peer.send(msg); } catch (e) { } }
  }

  webSocketClose(ws, code) { this.left(ws); try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch (e) { } }
  webSocketError(ws) { this.left(ws); }

  left(ws) {
    const role = this.ctx.getTags(ws)[0];
    const other = role === 'host' ? 'guest' : 'host';
    for (const peer of this.ctx.getWebSockets(other)) { try { peer.send(JSON.stringify({ t: 'peer', on: false })); } catch (e) { } }
  }
}
