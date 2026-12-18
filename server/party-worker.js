/* ===================== VOIDCREW ROYALE — Cloudflare party server =====================
   A Cloudflare Worker + Durable Object that keeps each party in sync over WebSockets.
   One Durable Object per party code. Up to 4 members (quads). The first member is the leader.
   Deploy:  cd server && npx wrangler deploy
   Then set PARTY_SERVER in public/js/party.js to  wss://<your-worker>.workers.dev                       */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/party\/([A-Z0-9]{4,8})$/);
    if (!m) return new Response('VOIDCREW party server is running.', { headers: { 'content-type': 'text/plain' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
    const id = env.PARTY.idFromName(m[1]);
    return env.PARTY.get(id).fetch(req);
  }
};

const MAX = 4;
export class PartyRoom {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch(req) {
    const pair = new WebSocketPair(); const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ joined: Date.now(), me: null });
    return new Response(null, { status: 101, webSocket: client });
  }
  sockets() { return this.state.getWebSockets().filter(ws => { const a = ws.deserializeAttachment(); return a && a.me; }); }
  async broadcast(msg) { const s = JSON.stringify(msg); for (const ws of this.state.getWebSockets()) { try { ws.send(s); } catch (e) { } } }
  async sendState() {
    const list = this.sockets().map(ws => ws.deserializeAttachment()).sort((a, b) => a.joined - b.joined);
    const mode = (await this.state.storage.get('mode')) || 'duos';
    await this.broadcast({ t: 'state', members: list.map(a => a.me), leader: list[0] ? list[0].me.id : null, mode });
  }
  leaderId() { const list = this.sockets().map(ws => ws.deserializeAttachment()).sort((a, b) => a.joined - b.joined); return list[0] ? list[0].me.id : null; }
  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    if (m.t === 'hello' && m.me && typeof m.me.id === 'string') {
      if (!a.me && this.sockets().length >= MAX) { ws.send(JSON.stringify({ t: 'full' })); ws.close(1000, 'full'); return; }
      a.me = { id: String(m.me.id).slice(0, 16), name: String(m.me.name || 'Player').slice(0, 20), eq: m.me.eq || {}, level: m.me.level | 0, rp: m.me.rp | 0 };
      ws.serializeAttachment(a); await this.sendState(); return;
    }
    if (!a.me) return;
    const isLeader = this.leaderId() === a.me.id;
    if (m.t === 'mode' && isLeader && ['solos', 'duos', 'trios', 'quads'].includes(m.mode)) { await this.state.storage.put('mode', m.mode); await this.sendState(); }
    else if (m.t === 'start' && isLeader) await this.broadcast({ t: 'start', mode: m.mode, seed: m.seed | 0, ranked: !!m.ranked });
    else if (m.t === 'chat' && typeof m.text === 'string') await this.broadcast({ t: 'chat', from: a.me.name, text: m.text.slice(0, 120) });
  }
  async webSocketClose(ws) { try { ws.close(); } catch (e) { } await this.sendState(); }
  async webSocketError(ws) { await this.sendState(); }
}
