// Çevrim içi oda: yalnızca "presence" kullanır. Taşıma katmanı: kendi sunucumuz (ws.js), claude.ai odası ya da aynı tarayıcıda BroadcastChannel.
// Başkasından gelen her alan güvenilmezdir: sayılar aralık, metinler karakter denetiminden geçer. Metinler yine de HTML'e kaçışla girmeli.
import { CARS, newBuild, pack, unpack } from './data.js';
import { LOTS, W, D, bridge } from './map.js';
import { ROUTES, spots } from './track.js';
import { Bots } from './bots.js';
import { server } from './ws.js';

export const PLACES = Object.fromEntries(LOTS.map(l => [l.id, l.name]));
export const COUNT = 3600, CAP = 8;                                             // geri sayım (ms), oda üst sınırı
const AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', GONE = 4000, STEP = 1000 / 18;     // kod harfleri, kopma süresi, gönderim aralığı
const now = () => performance.now(), sleep = ms => new Promise(r => setTimeout(r, ms)), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, obj = v => v && typeof v === 'object' && !Array.isArray(v);
const wrap = a => a - Math.PI * 2 * Math.round(a / Math.PI / 2);
// görünmez, yön değiştiren ve üst üste binen karakterleri atar
export const text = (t, n) => typeof t !== 'string' ? '' : [...t.slice(0, 200).normalize('NFC').replace(/\s+/g, ' ').replace(/[\p{C}\p{Zl}\p{Zp}\p{Variation_Selector}\u034f\u115f\u1160\u2800\u3164\uffa0]/gu, '').replace(/(\p{M})\p{M}+/gu, '$1').trim()].slice(0, n).join('').trim();
const build = c => { const u = typeof c === 'string' ? unpack(c) : null; return u && own(CARS, String(u.id)) ? { id: String(u.id), b: u.b } : { id: 'volken', b: newBuild('volken') }; };

// --- durum dizisi: [sayaç, t, ...KEYS]. Her alanın alt ve üst sınırı, basamağı ---
const KEYS = ['x', 'y', 'z', 'h', 'p', 'q', 'vx', 'vz', 'r', 'steer', 'rpm', 'nl', 'st', 'spin', 'flags'], F = KEYS.length + 1;
const LIM = [[-600, 1600, 100], [-10, 90, 100], [-300, 1700, 100], [-3.15, 3.15, 1e3], [-1, 1, 1e3], [-1, 1, 1e3], [-119, 119, 100], [-119, 119, 100], [-12, 12, 100], [-1.5, 1.5, 100], [0, 15000, .1], [0, 1, 100], [-100, 100, 100], [-1e4, 1e4, 100], [0, 127, 1]];
const inMap = (x, z) => { if (x > -20 && z > -20 && x < W + 20 && z < D + 20) return true; const a = x - bridge.x, b = z - bridge.z, u = a * bridge.dx + b * bridge.dz; return u > -20 && u < bridge.len + 20 && Math.abs(b * bridge.dx - a * bridge.dz) < 25; };
const encode = s => KEYS.map((k, i) => { let v = Number.isFinite(s[k]) ? s[k] : 0; const [a, b, r] = LIM[i]; if (k === 'h') v = wrap(v); return Math.round(clamp(v, a, b) * r) / r; });
export const validState = s => Array.isArray(s) && s.length === F + 1 && s.every(Number.isFinite) && int(s[0], 0, 1e9) && s[1] >= 0 && s[1] < 1e11 && LIM.every(([a, b], i) => s[i + 2] >= a && s[i + 2] <= b) && int(s[F], 0, 127) && Math.hypot(s[8], s[9]) < 120 && inMap(s[2], s[4]);

// --- aradeğerleme: gönderenin saatine göre tampon, gecikme ağa göre 100-220 ms ---
const NB = 24;
class Track {
  constructor() { this.a = new Float64Array(NB * F); this.n = 0; this.m0 = this.m1 = 1e15; this.bt = 0; this.pk = 40; this.delay = 120; this.last = 0; this.ex = this.ez = 0; this.over = false; this.o = Object.fromEntries(KEYS.map(k => [k, 0])); }
  push(s, ta) {
    const ts = s[1], pt = this.n ? this.a[(this.n - 1) % NB * F] : -1; if (this.n && ts <= pt) { if (pt - ts < 5000) return; this.n = 0; this.m0 = this.m1 = 1e15; this.last = 0; }
    const lat = ta - ts; if (ta - this.bt > 8000) { this.m0 = this.m1; this.m1 = lat; this.bt = ta; } else this.m1 = Math.min(this.m1, lat);
    this.pk = Math.max(Math.min(400, lat - Math.min(this.m0, this.m1)), this.pk * .985);   // en küçük gecikme saat farkıdır, fazlası dalgalanma
    const o = this.n++ % NB * F; for (let i = 0; i < F; i++) this.a[o + i] = s[i + 1];
  }
  sample(t) {
    if (!this.n) return null; const a = this.a, o = this.o, aim = clamp(70 + this.pk, 100, 220), off = Math.min(this.m0, this.m1);
    const dt = this.last ? t - this.last : 1e9; this.last = t; this.delay += clamp(aim - this.delay, -dt * .1, dt * .1); this.head += dt;
    const e = t - off - this.delay - this.head; this.head = !(Math.abs(e) < 400) ? t - off - this.delay : this.head + clamp(e, -dt * .15, dt * .15);
    let i = this.n - 1; const lo = Math.max(0, this.n - NB); while (i > lo && a[i % NB * F] > this.head) i--;
    const A = i % NB * F, B = i < this.n - 1 ? (i + 1) % NB * F : -1, d = (this.head - a[A]) / 1000; let x, z, over = false;
    for (let k = 0; k < KEYS.length; k++) o[KEYS[k]] = a[A + k + 1];
    if (B < 0) {                                                                 // yeni paket yok: en çok 250 ms ileri sürdür, sonra dur
      const q = clamp(d, 0, .25), g = q * q / 2; over = d > 0; x = o.x + o.vx * q - o.vz * o.r * g; z = o.z + o.vz * q + o.vx * o.r * g; o.h = wrap(o.h + o.r * q); if (d > .25) o.vx = o.vz = o.r = 0;
    } else {
      const T = (a[B] - a[A]) / 1000, u = clamp(d / T, 0, 1), x0 = o.x, z0 = o.z, x1 = a[B + 1], z1 = a[B + 3], jump = Math.hypot(x1 - x0, z1 - z0) > 25 + Math.hypot(o.vx, o.vz) * T; x = x0; z = z0;
      if (!jump) {
        if (T < .4) { const u2 = u * u, u3 = u2 * u, p = 3 * u2 - 2 * u3, m = (u3 - 2 * u2 + u) * T, n = (u3 - u2) * T; x = x0 + (x1 - x0) * p + m * o.vx + n * a[B + 7]; z = z0 + (z1 - z0) * p + m * o.vz + n * a[B + 8]; } else { x += (x1 - x0) * u; z += (z1 - z0) * u; }
        for (let k = 1; k < KEYS.length - 1; k++) { if (k === 2) continue; const f = a[B + k + 1] - a[A + k + 1]; o[KEYS[k]] += (k === 3 ? wrap(f) : f) * u; } o.h = wrap(o.h);
      }
    }
    // tahminden gerçeğe dönerken fark 100 ms içinde eritilir
    if (this.over && !over) { this.ex = this.sx - x; this.ez = this.sz - z; if (Math.hypot(this.ex, this.ez) > 6) this.ex = this.ez = 0; } this.over = over; const f = Math.exp(-dt / 100); this.ex *= f; this.ez *= f;
    this.sx = o.x = x + this.ex; this.sz = o.z = z + this.ez; return o;
  }
}

// --- aynı tarayıcıda sekmeler arası taşıma; claude odasıyla aynı arayüz ---
function local() {
  const bc = new BroadcastChannel('gece-hatti'), me = 'y' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36), R = new Map(); bc.unref?.();
  const post = (r, bye) => { r.sent = now(); bc.postMessage({ r: r.name, p: me, d: r.mine, bye }); };
  const open = name => {
    if (R.has(name)) return R.get(name).api;
    const r = { name, mine: {}, ps: new Map(), fns: new Set(), q: 0 }, snap = () => [{ peer: me, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: r.mine }, ...r.ps.values()];
    r.fire = () => { for (const f of r.fns) f({ peers: snap() }); };
    r.api = { presence: async p => { r.mine = { ...r.mine, ...p }; for (const k in r.mine) if (r.mine[k] === null) delete r.mine[k]; if (!r.q) { r.q = 1; queueMicrotask(() => { r.q = 0; if (R.has(name)) { post(r); r.fire(); } }); } }, peers: snap, onPeers: f => { r.fns.add(f); queueMicrotask(r.fire); return () => r.fns.delete(f); }, connected: () => R.has(name), leave: async () => { if (R.delete(name)) post(r, 1); } };
    R.set(name, r); post(r); return r.api;
  };
  bc.onmessage = ({ data: m }) => {
    const r = obj(m) && R.get(m.r); if (!r || typeof m.p !== 'string' || m.p.length > 40 || !obj(m.d)) return; const old = r.ps.get(m.p);
    if (m.bye) { if (r.ps.delete(m.p)) r.fire(); return; } if (!old && r.ps.size > 63) return;
    r.ps.set(m.p, { peer: m.p, sameTab: false, isMe: true, kind: 'viewer', guest: false, presence: m.d, t: now() }); if (!old || now() - r.sent > 1500) post(r); r.fire();   // arka plandaki sekme zamanlayıcısız da yanıt verir
  };
  const beat = setInterval(() => { for (const r of R.values()) { if (now() - r.sent > 900) post(r); let c = 0; for (const [k, p] of r.ps) if (now() - p.t > 5000) c = r.ps.delete(k); if (c) r.fire(); } }, 1000); beat.unref?.();
  const bye = () => { for (const r of R.values()) post(r, 1); }, back = () => { for (const r of R.values()) post(r); }; globalThis.addEventListener?.('pagehide', bye); globalThis.addEventListener?.('pageshow', back);
  return { ...open('lobi'), join: async n => open(n), close() { bye(); clearInterval(beat); globalThis.removeEventListener?.('pagehide', bye); globalThis.removeEventListener?.('pageshow', back); bc.close(); R.clear(); } };
}

// --- oda ayarları: dışarıdan gelen ya da arayüzden verilen her şey buradan geçer ---
const ST = ['countdown', 'run', 'done'];
const settings = (s, d = {}) => ({ name: text(s.name, 24) || d.name || 'Oda', open: typeof s.open === 'boolean' ? s.open : d.open ?? true, collide: typeof s.collide === 'boolean' ? s.collide : d.collide ?? true, max: int(s.max, 2, CAP) ? s.max : d.max || CAP, place: own(PLACES, s.place) ? s.place : d.place || 'sahil', mode: d.mode || 'meet', race: d.race || null, e: d.e || 0, r: d.r || 0 });
const wire = S => ({ e: S.e, r: S.r, n: S.name, o: S.open, c: S.collide, x: S.max, p: S.place, m: S.mode, ...(S.race ? { g: [S.race.n, S.race.route, S.race.laps, ST.indexOf(S.race.state), S.race.grid] } : {}) });
function parse(o) {
  if (!obj(o) || !int(o.e, 0, 1e6) || !int(o.r, 0, 1e6) || !int(o.x, 2, CAP) || !own(PLACES, o.p) || typeof o.o !== 'boolean' || typeof o.c !== 'boolean') return null;
  const S = settings({ name: o.n, open: o.o, collide: o.c, max: o.x, place: o.p }), g = o.g; S.e = o.e; S.r = o.r;
  if (Array.isArray(g) && int(g[0], 1, 1e6) && own(ROUTES, g[1]) && int(g[2], 1, 20) && int(g[3], 0, 2) && Array.isArray(g[4]) && g[4].length <= CAP && g[4].every(p => typeof p === 'string' && p.length < 65)) S.race = { n: g[0], route: g[1], laps: g[2], state: ST[g[3]], grid: [...new Set(g[4])], at: 0 };
  S.mode = o.m === 'race' && S.race && S.race.state !== 'done' ? 'race' : 'meet'; return S;
}
const key = S => S.e * 1e7 + S.r;

// Yarış dizilişi: herkes aynı sırayı görür (kurucu yayınlar). Yarış yokken oda sırası.
export const gridOrder = room => room.race && room.race.state !== 'done' ? room.race.grid.slice() : room.players.map(p => p.peer);
export function gridPos(rt, slot) { const row = slot >> 1, lane = slot % 2 ? 2.8 : -2.8, i = Math.max(0, rt.start - row * 4 - slot % 2), p = rt.pts[i]; return { x: p.x - p.tz * lane, z: p.z + p.tx * lane, h: Math.atan2(p.tz, p.tx), i, lane }; }
// Buluşma yerindeki boş park yerleri, ortadan kenara doğru; burun dışarı bakar
export const parking = place => spots.filter(s => s.lot === place && !s.full && !s.kat).sort((a, b) => Math.abs(a.u) + (a.v < 0) * 1.3 - Math.abs(b.u) - (b.v < 0) * 1.3).map(s => ({ x: s.x, y: s.y, z: s.z, h: wrap(s.h + Math.PI) }));

export class Net {
  status = 'baglaniyor'; room = null; P = new Map(); L = new Map(); m = {}; me = { nick: 'Misafir', id: 'volken', b: newBuild('volken') }; op = 0; seq = 0; sentAt = -1e9;
  on(ev, fn) { let s = this.L.get(ev); if (!s) this.L.set(ev, s = new Set()); s.add(fn); return () => s.delete(fn); }
  emit(ev, a) { for (const f of [...this.L.get(ev) || []]) try { f(a); } catch (e) { console.error(e); } }

  // --- bağlantı ---
  init(opts = {}) {
    if (this.started) return; this.started = true; const cl = opts.claude ?? globalThis.window?.claude;
    if (opts.server) { this.web = now(); this.adopt(server(opts.server), 'canli'); } else if (opts.local || !cl?.use) this.useLocal();
    else {
      const no = () => { this.want = null; if (!this.T || this.kind === 'canli') this.useLocal(); };
      try { Promise.resolve(cl.use('room')).then(r => { if (!r) return no(); this.want = r; r.onConnection?.(() => this.slow(), no); this.slow(); }, no); } catch { no(); }
      setTimeout(() => { if (!this.T) this.useLocal(); }, 4000);
    }
    const t = setInterval(() => this.slow(), 250); t.unref?.();
  }
  useLocal() { if (this.kind === 'canli') this.close('Bağlantı koptu'); if (this.kind === 'yerel') return; try { this.adopt(local(), 'yerel'); } catch { this.T = null; this.kind = 'yok'; } this.state(); }
  adopt(T, kind) { this.off?.(); this.T?.close?.(); this.T = T; this.kind = kind; this.card = ''; this.off = T.onPeers(() => this.lobby(), () => {}); this.state(); this.lobby(); }
  state() { const up = this.T?.connected(); if (up) this.upAt = now(); const s = this.kind === 'yok' ? 'yok' : up || this.T && now() - this.upAt < 2500 ? this.kind : this.web && now() - Math.max(this.web, this.upAt || 0) > 9000 ? 'yok' : 'baglaniyor'; if (s !== this.status) { this.status = s; this.emit('status', s); } }

  // --- lobi: herkese açık odalar ---
  lobby() {
    const best = new Map(); for (const p of this.T?.peers() || []) {
      const c = p.presence?.card; if (p.kind === 'agent' || p.sameTab || !obj(c) || typeof c.c !== 'string' || !/^[A-Z2-9]{5}$/.test(c.c) || !int(c.x, 2, CAP) || !int(c.k, 1, c.x) || !own(PLACES, c.p)) continue;
      const r = { code: c.c, name: text(c.n, 24) || 'Oda', host: text(c.h, 14) || 'Misafir', n: c.k, max: c.x, mode: c.m === 'race' ? 'race' : 'meet', place: c.p, t: Number.isFinite(c.t) ? Math.min(c.t, Date.now()) : 0 }, o = best.get(r.code); if (!o || r.n > o.n) best.set(r.code, r);
    }
    const l = [...best.values()].sort((a, b) => b.t - a.t || (a.code < b.code ? -1 : 1)).slice(0, 50).map(({ t, ...r }) => r), s = JSON.stringify(l); this.list = l; if (s !== this.ls) { this.ls = s; this.emit('rooms', l); }
  }
  rooms() { return this.list || []; }
  publishCard() {
    const r = this.room, c = r && r.isHost && r.open && this.H ? { c: r.code, n: r.name, h: this.me.nick, k: r.players.length, x: r.max, m: r.mode, p: r.place, t: this.born } : null, s = JSON.stringify(c); if (s === (this.card || 'null') || !this.T || c && now() - this.cardAt < 700) return;
    this.card = s; this.cardAt = now(); this.T.presence({ card: c })?.catch?.(() => { this.card = ''; });
  }

  // --- kendi bilgim ---
  profile({ nick, id, b } = {}) { const m = this.me; if (nick !== undefined) m.nick = text(nick, 14) || 'Misafir'; if (own(CARS, id)) m.id = id; if (b) m.b = { ...b }; m.code = pack(m.id, m.b, m.nick); this.dirty = true; if (!this.H) this.sync(); }
  pub(patch) { Object.assign(this.m, patch); for (const k in patch) if (patch[k] === null) delete this.m[k]; this.H?.presence(patch)?.catch?.(() => {}); }
  card1() { if (!this.me.code) this.profile(); this.dirty = false; return { i: { n: this.me.nick, b: this.me.code, j: this.j }, bye: null }; }

  // --- odaya giriş ---
  async open(code) {
    if (this.room || this.H) this.leave(); const op = ++this.op; await this.bye; const T = this.T; if (!T || !T.own && !T.connected()) throw new Error('Bağlantı yok');
    let H; try { H = await Promise.race([T.join('gh-' + code.toLowerCase()), sleep(11000).then(() => { throw 0; })]); } catch (e) { throw new Error({ limit_reached: 'Şu an yeni oda açılamıyor, biraz sonra dene', not_permitted: 'Bu hesapla odaya girilemiyor' }[e?.code] || 'Bağlantı yok'); }
    if (op !== this.op) { H.leave(); throw new Error('Vazgeçildi'); }
    this.reset(); this.code = code; this.attach(H);
    const t0 = now(), self = () => H.peers().find(p => p.sameTab)?.peer; while (!self()) { if (op !== this.op) throw new Error('Vazgeçildi'); if (now() - t0 > 4000) { this.leave(); throw new Error('Bağlantı yok'); } await sleep(50); } this.id = self(); return op;
  }
  reset() { this.P = new Map(); this.byes = new Map(); this.m = {}; this.S = null; this.host = null; this.tookAt = -1e9; this.down = false; this.hostAt = now(); this.lostAt = 0; this.sentAt = this.nextAt = -1e9; this.ff = 0; this.sig = ''; this.raw = null; this.bots = null; this.linkAt = now(); this.ready1 = 0; this.fin1 = null; this.dirty = false; }
  link() { return !this.down && this.H.connected(); }
  attach(H) { this.H = H; this.down = false; this.stop = H.onPeers(() => { if (this.H === H) this.sync(true); }, e => { if (this.H === H) this.lost(e?.code); }); }
  // Oda bağlantısı düştü: aynı odaya yeniden gir, kendi bilgini yeniden yayınla
  async lost(code) {
    this.down = true; if (code === 'not_permitted') return this.close('Bağlantı koptu'); const op = this.op, name = 'gh-' + this.code.toLowerCase();
    for (let i = 0; i < 6 && op === this.op; i++) { await sleep(500 + i * 1000); if (op !== this.op) return; try { const H = await this.T.join(name); if (op !== this.op) return H.leave(); this.linkAt = now(); this.attach(H); this.pub({ ...this.m }); return; } catch { /* yeniden dene */ } }
    if (op === this.op) this.close('Bağlantı koptu');
  }
  async create({ name, open = true, max = CAP, place = 'sahil', collide = true, test = false } = {}) {
    const code = Array.from({ length: 5 }, () => AB[(globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? Math.random() * 4e9) % AB.length | 0]).join('');
    if (test) { this.leave(); this.op++; this.reset(); this.H = null; this.code = code; this.id = 'ben'; } else await this.open(code);
    this.born = this.j = Date.now(); this.S = settings({ name: name || this.me.nick + ' odası', open: open && !test, max, place, collide }); this.host = this.id; this.test = test; this.enter();
    if (test) { this.bots = new Bots(this); this.sync(); } return code;
  }
  async join(code) {
    code = String(code ?? '').toUpperCase().replace(/[\s-]/g, ''); if (!/^[A-Z2-9]{5}$/.test(code)) throw new Error('Oda kodu 5 karakter olmalı'); if (this.room?.code === code) return true;
    const op = await this.open(code), t0 = now(), bad = m => { if (op === this.op) this.leave(); throw new Error(m); }, alone = () => { if (op !== this.op) throw new Error('Vazgeçildi'); }; this.test = false; this.j = Infinity;
    while (!this.S || now() - t0 < 600) { if (now() - t0 > 3500) bad('Oda bulunamadı'); await sleep(50); alone(); }
    if (this.order().length >= this.S.max) bad('Oda dolu');
    this.j = Math.max(Date.now(), ...this.order().map(q => q.j + 1)); this.pub({ ...this.card1(), h: this.host }); this.self();   // saat farkı sırayı bozmasın
    await sleep(800); alone(); this.sync(); if (this.order().findIndex(q => q.id === this.id) >= this.S.max) bad('Oda dolu');
    this.enter(); return true;
  }
  self() { const q = { id: this.id, j: this.j, me: true, pl: { peer: this.id, me: true, stale: false } }; this.P.set(this.id, q); return q; }
  enter() {
    this.self(); for (const q of this.P.values()) q.seen = true; this.room = { code: this.code, me: this.id, test: !!this.test, players: [] };
    this.pub({ ...this.card1(), h: this.host, ...(this.host === this.id ? { o: wire(this.S) } : {}) }); this.sync();
  }
  leave() {
    this.op++; const H = this.H, was = this.room; this.stop?.(); this.stop = null; this.H = null; this.room = null; this.bots = null; this.P = new Map(); this.S = null;
    if (H) { H.presence({ bye: 1 })?.catch?.(() => {}); this.bye = sleep(200).then(() => H.leave()).catch(() => {}); } this.publishCard(); if (was) this.emit('room', null);
  }
  close(reason) { const was = this.room; this.leave(); if (was) this.emit('closed', { reason }); }

  // --- odadakiler ---
  order() { return [...this.P.values()].sort((a, b) => (b.id === this.host) - (a.id === this.host) || a.j - b.j || (a.id < b.id ? -1 : 1)); }
  read(t) {                                                                      // komşuların yayınını doğrula ve kayda geçir
    const here = new Set(); for (const p of this.H.peers()) {
      if (p.sameTab && p.j !== undefined) { this.j = p.j; const v = this.P.get(this.id); if (v) v.j = p.j; }               // sırayı kendi sunucumuz verir
      const d = p.presence; if (p.sameTab || p.kind === 'agent' || !obj(d)) continue; let q = this.P.get(p.peer); if (d.bye) { if (q) { q.gone = -1e9; this.byes.set(p.peer, q.j); } continue; }
      const i = d.i; if (!obj(i) || !Number.isFinite(i.j) || i.j < 0 || i.j > 1e14 || this.byes.get(p.peer) === i.j) continue; if (!q) { if (this.P.size > 40) continue; this.P.set(p.peer, q = { id: p.peer, tr: new Track(), pl: { peer: p.peer, me: false }, k: d.k?.k, kAt: -1e9 }); }
      here.add(q); q.gone = t; if (d === q.d) continue; q.d = d; if (p.j !== undefined) q.j = p.j; else q.j ??= i.j;
      if (i.n !== q.rn) { q.rn = i.n; q.nick = text(i.n, 14) || 'Misafir'; } if (i.b !== q.rb || !q.b) { q.rb = i.b; const u = build(i.b); q.car = u.id; q.b = u.b; }
      const f = d.f; q.ready = obj(f) && f.r === 1; q.fin = obj(f) && int(f.n, 1, 1e6) && (f.t === -1 || int(f.t, 1000, 36e5)) ? (q.fin?.n === f.n && q.fin.w === f.t ? q.fin : { n: f.n, ms: f.t < 0 ? null : f.t, w: f.t }) : null;
      q.set = d.o; q.vote = typeof d.h === 'string' ? d.h : null;
      if (Array.isArray(d.s) && d.s[0] !== q.c && validState(d.s)) { q.c = d.s[0]; q.chg = t; q.tr.push(d.s, t); }
      const k = d.k; if (obj(k) && int(k.i, 0, 7) && int(k.k, 1, 1e9) && !(k.k <= q.k)) { q.k = k.k; if (this.room && t - q.kAt > 300) { q.kAt = t; q.em = k.i; } }
    }
    const up = this.link(); if (up && !this.up) this.linkAt = t; this.up = up;
    for (const q of this.P.values()) if (!q.me) { const away = !here.has(q); q.pl.stale = (away || !up) && t - (q.chg ?? q.gone) > 3000 || !!q.chg && t - q.chg > 15000; if (away && (q.gone < 0 || up && t - Math.max(q.gone, this.linkAt) > GONE)) this.drop(q); }
  }
  drop(q) { this.P.delete(q.id); if (q.seen && this.room) this.emit('left', { nick: q.pl.nick, peer: q.id }); }
  // Kurucu: yayındaki kurucu kalıcıdır; 4 sn yoksa en eski oyuncu son ayarlarla devralır (dönem numarası bir artar)
  elect(t) {
    const cl = []; for (const q of this.P.values()) if (!q.me && q.set) { const S = parse(q.set); if (S) cl.push([q, S]); }
    const votes = id => { let n = 0; for (const q of this.P.values()) if (!q.me && q.id !== id && q.vote === id) n++; return n; }, rank = q => this.order().indexOf(q);
    // Kendi sunucumuzda sıra taklit edilemez: söz sahibi hep en eski kurucudur. Claude odasında oy ve dönem numarasına bakılır.
    const web = this.T?.own, best = cl.sort((a, b) => web ? a[0].j - b[0].j : votes(b[0].id) - votes(a[0].id) || b[1].e - a[1].e || rank(a[0]) - rank(b[0]))[0], mine = this.P.get(this.id);
    if (this.host === this.id) { if (web ? best && best[0].j < mine.j : best && (best[1].e > this.S.e || best[1].e === this.S.e && (best[0].j - mine.j || (best[0].id < mine.id ? -1 : 1)) < 0) && (t - this.tookAt < 15000 || votes(best[0].id) * 2 >= this.P.size - 2)) { this.take(best, t); this.pub({ o: null }); } return; }
    if (!this.host) { if (best) this.take(best, t); return; }
    const c = cl.find(x => x[0].id === this.host); if (c) { this.hostAt = t; if (key(c[1]) > key(this.S)) this.take(c, t); return; }
    if (!mine || !this.up || this.P.has(this.host) && t - Math.max(this.hostAt, this.linkAt) < GONE) return;
    if (!web && best && best[1].e > this.S.e) return this.take(best, t);
    const old = this.host, q = this.order().filter(q => q.id !== old || !this.P.has(old))[0] || mine; this.host = q.id; this.hostAt = t; if (q === mine) { this.tookAt = t; this.S = { ...this.S, e: this.S.e + 1, r: 0 }; this.pub({ o: wire(this.S) }); } else this.S = { ...this.S, r: -1 };
  }
  take([q, S], t) { const o = this.S?.race, r = S.race; if (r) { const same = o && o.n === r.n; r.at = same ? o.at : t; if (same && r.state === 'countdown' && o.state === 'run') r.state = 'run'; if (!same) this.newRace(); } this.host = q.id; this.hostAt = t; this.S = S; }
  newRace() { this.ff = 0; this.ready1 = 0; if (this.m.f?.r) this.flags(); }
  sync(peers) {
    if (this.busy) return; this.busy = true; const t = now(); try {
      if (this.H) { this.read(t); this.elect(t); const v = this.P.get(this.id); if (v && this.m.h !== this.host) this.pub({ h: this.host }); }
      const R = this.room, S = this.S; if (!R || !S) return; const all = this.order(), at = all.findIndex(q => q.me); if (at >= S.max) { this.busy = false; return this.close('Oda dolu'); }
      const names = new Map(), ev = []; let sig = [S.e, S.r, S.race?.state, this.host].join(); R.players = all.slice(0, S.max).map(q => {
        if (q.me) Object.assign(q, { nick: this.me.nick, car: this.me.id, b: this.me.b, ready: !!this.ready1, fin: this.fin1 });
        const nk = q.nick.toLocaleLowerCase('tr'), n = (names.get(nk) || 0) + 1; names.set(nk, n); const p = q.pl; p.nick = n > 1 ? `${q.nick} (${n})` : q.nick; p.id = q.car; p.b = q.b; p.host = q.id === this.host; p.ready = q.ready; p.fin = q.fin && { n: q.fin.n, ms: q.fin.ms }; p.racing = !!S.race && S.race.state !== 'done' && S.race.grid.includes(q.id); if (q.bot) p.bot = true;
        if (!q.bid || q.bb !== q.b) { q.bb = q.b; q.bid = (this.bn = (this.bn || 0) + 1); } sig += `|${q.id},${p.nick},${q.bid},${+q.ready},${q.fin?.n},${q.fin?.ms},${+p.stale}`;
        if (!q.seen) { q.seen = true; if (q.j > this.j) ev.push(['joined', { nick: p.nick, peer: q.id }]); } if (q.em !== undefined) { ev.push(['emote', { peer: q.id, id: q.em }]); q.em = undefined; } return p;
      });
      Object.assign(R, { name: S.name, open: S.open, max: S.max, collide: S.collide, mode: S.mode, place: S.place, race: S.race, isHost: this.host === this.id }); if (sig !== this.sig) { this.sig = sig; ev.push(['room', R]); }
      this.busy = false; for (const [e, a] of ev) if (this.room === R) this.emit(e, a);
    } finally { this.busy = false; }
  }
  // 4 Hz bakım işleri; sekme arka plandayken de sürer
  slow() {
    const t = now(); this.slowAt = t; if (this.want?.connected() && this.kind !== 'canli' && !this.room && !this.H) this.adopt(this.want, 'canli'); this.state(); this.sync(); const R = this.room;
    if (R) {
      if (this.H) { if (this.link()) this.lostAt = 0; else if (!(this.lostAt ||= t) || t - this.lostAt > 30000) return this.close('Bağlantı koptu'); }
      if (this.dirty) { this.pub(this.card1()); this.sync(); } if (!globalThis.document?.hidden) this.seenAt = t; else if (t - (this.seenAt ??= t) > 6e5) return this.close('Uzun süre ayrı kaldığın için odadan çıkıldı'); if (this.raw && this.P.size > 1 && t - this.sentAt > 1900) { if (t - this.callAt > 1000) Object.assign(this.raw, { vx: 0, vz: 0, r: 0, flags: 0, nl: 0, spin: 0 }); this.put(t); }
      const r = this.S.race; if (r && r.state !== 'done') {
        if (r.state === 'countdown' && t - r.at > COUNT) { r.state = 'run'; if (R.isHost) this.push(); else this.sync(); }
        const run = this.order().filter(q => r.grid.includes(q.id)), end = q => q.fin?.n === r.n; if (!this.ff && run.some(q => end(q) && q.fin.ms !== null)) this.ff = t;
        if (R.isHost && (run.every(end) || this.ff && t - this.ff > 60000 || t - r.at > 9e5)) this.endRace();
      }
    }
    this.publishCard();
  }
  tick(dt) { if (now() - (this.slowAt || 0) > 250) this.slow(); this.bots?.tick(dt); }

  // --- kurucu işleri ---
  push() { this.S.r++; this.pub({ o: wire(this.S) }); this.sync(); this.publishCard(); }
  set(patch = {}) { if (!this.room?.isHost) return false; const n = this.room.players.length, S = settings({ ...patch, ...(patch.max !== undefined ? { max: Math.max(n, patch.max) } : {}) }, this.S); if (this.test) S.open = false; this.S = S; this.push(); if (patch.mode === 'meet' && S.mode === 'race') this.endRace(); return true; }
  startRace({ route, laps = 2 } = {}) {
    const R = this.room; if (!R?.isHost || R.mode === 'race' || !own(ROUTES, route)) return false; const n = (this.S.race?.n || 0) + 1, g = R.players.filter(p => !p.stale).map(p => p.peer), k = n % g.length;
    this.S = { ...this.S, mode: 'race', race: { n, route, laps: ROUTES[route].open ? 1 : clamp(Math.round(laps) || 1, 1, 20), state: 'countdown', grid: [...g.slice(k), ...g.slice(0, k)], at: now() } }; this.newRace(); this.push(); return true;   // ön sıra her yarışta döner
  }
  endRace() { if (!this.room?.isHost || this.S.mode !== 'race') return false; this.S = { ...this.S, mode: 'meet', race: { ...this.S.race, state: 'done' } }; this.push(); return true; }

  // --- kendi bayraklarım ve durumum ---
  flags() { this.pub({ f: { r: this.ready1, ...(this.fin1 ? { n: this.fin1.n, t: this.fin1.ms ?? -1 } : {}) } }); }
  ready(v) { if (!this.room) return; this.ready1 = v ? 1 : 0; this.flags(); this.sync(); }
  finish(ms) { const r = this.S?.race; if (!this.room || !r) return; this.fin1 = { n: r.n, ms: Number.isFinite(ms) ? clamp(Math.round(ms), 1000, 36e5) : null }; this.flags(); this.sync(); }
  emote(id) { const t = now(); if (!this.room || !int(id, 0, 7) || t - (this.emAt ?? -1e9) < 400) return; this.emAt = t; this.pub({ k: { i: id, k: this.ek = (this.ek || 0) + 1 } }); this.emit('emote', { peer: this.id, id }); }
  put(t) { const s = this.last = encode(this.raw); this.sentAt = t; this.pub({ s: [this.seq = this.seq % 1e9 + 1, Math.round(t), ...s] }); }
  send(state) {
    if (!this.room) return; const t = this.callAt = now(); this.raw ||= {}; for (const k of KEYS) this.raw[k] = state[k]; if (!this.H || t < this.nextAt || this.P.size < 2) return;
    if (Math.hypot(state.vx, state.vz) < .3 && this.sentAt > 0 && state.flags === this.last[14]) { if (t - this.sentAt < 250) return; const s = encode(state); if (t - this.sentAt < 2000 && s.every((v, i) => Math.abs(v - this.last[i]) <= (i === 10 ? 50 : .011))) return; }
    this.nextAt = t - this.nextAt > 100 ? t + STEP : this.nextAt + STEP; this.put(t);
  }
  sample(peer) { if (this.bots) return this.bots.sample(peer); const q = this.P.get(peer); return q?.tr && this.room ? q.tr.sample(now()) : null; }
  // Odaya girince ya da yarıştan dönünce duracağım boş yer: sıradan başlar, dolu olanı atlar
  spot() { const R = this.room; if (!R) return null; const l = parking(R.place), k = Math.max(0, R.players.findIndex(p => p.me)), at = R.players.filter(p => !p.me).map(p => this.sample(p.peer)).filter(Boolean).map(s => [s.x, s.z]); for (let i = 0; i < l.length; i++) { const s = l[(k + i) % l.length]; if (at.every(([x, z]) => Math.hypot(x - s.x, z - s.z) > 2.4)) return s; } return l[0]; }
}
export const net = new Net();
