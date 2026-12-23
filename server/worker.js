// Slipside sunucusu: dosyaları sunar, odadaki oyuncuların durumunu birbirine iletir. Oyun kuralı bilmez, hiçbir şey saklamaz.
import { DurableObject } from 'cloudflare:workers';

const NAME = /^\/ws\/(lobi|gh-[a-z2-9]{5})$/, KEY = /^[a-z0-9]{16,40}$/;
const KEYS = { lobi: ['card'], oda: ['i', 's', 'o', 'h', 'f', 'k', 'bye'] }, ROOM = { lobi: 300, oda: 12 };
const MSG = 4096, TOTAL = 6144, RATE = 45, BURST = 120, DEAD = 75000, SAME = 40;            // ileti ve durum boyutu (karakter), saniyede ileti, ölü bağlantı süresi, aynı ağdan bağlantı

export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (!u.pathname.startsWith('/ws/')) {                // dosya değilse: davet adresi ya da yok. Eksik dosya önbelleğe girmesin.
      if (/^\/[A-Z2-9]{5}\/?$/i.test(u.pathname)) return env.ASSETS.fetch(new Request(new URL('/', u), req));
      return new Response('Böyle bir sayfa yok', { status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    const m = NAME.exec(u.pathname), o = req.headers.get('Origin'); if (!m) return new Response('Yok', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket gerekli', { status: 426 });
    let same = false; try { same = new URL(o).host === u.host; } catch { } if (!same) return new Response('İzin yok', { status: 403 });
    if (!KEY.test(u.searchParams.get('k') || '')) return new Response('Hatalı istek', { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
  }
};

const obj = v => v && typeof v === 'object' && !Array.isArray(v);
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'q')); this.C = new Map();   // id → { ws, d, n, at, j }
    const l = ctx.getWebSockets(); for (const ws of l) { const a = ws.deserializeAttachment(); if (a) this.C.set(a.id, { ws, d: {}, n: BURST, at: 0, j: a.j, ip: a.ip }); }
    if (l.length) this.all('{"t":"sync"}');                                       // uykudan uyandı: herkes durumunu yeniden yollar
  }
  async fetch(req) {
    const u = new URL(req.url), kind = u.pathname.endsWith('/lobi') ? 'lobi' : 'oda', k = u.searchParams.get('k'), ip = req.headers.get('CF-Connecting-IP') || '';
    // görünen kimlik gizli anahtarın özetidir: kimse başkasının kimliğiyle giremez. Sıra (j) da sunucudan gelir.
    const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)))].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join(''), [client, ws] = Object.values(new WebSocketPair()); this.sweep(true);
    const no = (c, r) => { ws.accept(); ws.close(c, r); return new Response(null, { status: 101, webSocket: client }); }, old = this.C.get(id);
    if (!old && (this.C.size >= ROOM[kind] || ip && [...this.C.values()].filter(c => c.ip === ip).length >= SAME)) return no(4003, 'dolu');
    if (old) try { old.ws.serializeAttachment(null); old.ws.close(4001, 'yenilendi'); } catch { }
    this.ctx.acceptWebSocket(ws); const t = Date.now(), j = old?.j ?? (this.last = Math.max(t, (this.last || 0) + 1, ...[...this.C.values()].map(c => c.j + 1))); ws.serializeAttachment({ id, kind, t, j, ip }); this.C.set(id, { ws, d: old?.d || {}, n: BURST, at: t, j, ip });
    ws.send(JSON.stringify({ t: 'hi', me: id, j, p: [...this.C].filter(([i]) => i !== id).map(([i, c]) => [i, c.d, c.j]) })); return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(), c = a && this.C.get(a.id); if (!c || c.ws !== ws) return; const t = Date.now(); c.n = Math.min(BURST, c.n + (t - c.at) / 1000 * RATE) - 1; c.at = t;
    if (c.n < 0 || typeof raw !== 'string' || raw.length > MSG) return this.kick(a.id, 1008); let m; try { m = JSON.parse(raw); } catch { return this.kick(a.id, 1008); } if (!obj(m) || !obj(m.d)) return;
    const p = {}, d = m.f ? {} : { ...c.d }; for (const k of KEYS[a.kind]) if (Object.hasOwn(m.d, k)) { p[k] = m.d[k]; if (p[k] === null) delete d[k]; else d[k] = p[k]; }
    if (JSON.stringify(d).length > TOTAL) return this.kick(a.id, 1008); c.d = d; this.all(JSON.stringify({ t: 'u', p: a.id, j: c.j, d: m.f ? d : p, ...(m.f ? { f: 1 } : {}) }), a.id); this.sweep();
  }
  webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { } }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) { const a = ws.deserializeAttachment(); if (a && this.C.get(a.id)?.ws === ws) { this.C.delete(a.id); this.all(JSON.stringify({ t: 'x', p: a.id })); } }
  kick(id, code) { const c = this.C.get(id); if (!c) return; this.C.delete(id); try { c.ws.serializeAttachment(null); c.ws.close(code); } catch { } this.all(JSON.stringify({ t: 'x', p: id })); }
  all(s, not) { for (const [i, c] of this.C) if (i !== not) try { c.ws.send(s); } catch { } }
  // ağı kopmuş ama kapanmamış bağlantılar: istemci 10 saniyede bir yoklar
  sweep(now) { const t = Date.now(); if (!now && t - (this.sw || 0) < 10000) return; this.sw = t; for (const [id, c] of [...this.C]) { const a = c.ws.deserializeAttachment(), p = +(this.ctx.getWebSocketAutoResponseTimestamp(c.ws) || 0); if (t - Math.max(p, c.at, a?.t || 0) > DEAD) this.kick(id, 1001); } }
}
