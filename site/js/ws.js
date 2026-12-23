// Kendi sitemizin oda bağlantısı (server/worker.js). Claude odasıyla aynı arayüz: presence, peers, onPeers, connected, join, leave.
const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join(''), obj = v => v && typeof v === 'object' && !Array.isArray(v), STEP = 45;
export function server(base) {
  const k = rid(32), R = new Map(); let id = '';                                 // kimliği sunucu k'dan türetir: kopup dönünce aynı kalır
  const open = name => {
    if (R.has(name)) return R.get(name); let ws = null, up = false, dead = false, tries = 0, timer = 0, mine = {}, wait = null, sentAt = 0, ft = 0, q = 0, snap = null, said = 0, j, upAt = 0; const ps = new Map(), fns = new Set(), first = [];
    const self = () => ({ peer: id, j, by: null, sameTab: true, isMe: true, kind: 'viewer', guest: false, presence: mine }), fire = () => { snap = null; if (!q) { q = 1; queueMicrotask(() => { q = 0; for (const f of [...fns]) f.fn({ peers: api.peers() }); }); } };
    const put = (i, d, j) => ps.set(i, { peer: i, j, by: null, sameTab: false, isMe: false, kind: 'viewer', guest: false, presence: d }), send = m => { try { ws.send(JSON.stringify(m)); sentAt = performance.now(); } catch { } };
    const flush = () => { ft = 0; if (!up || !wait) return; send({ d: wait }); wait = null; }, all = () => { wait = null; send({ d: mine, f: 1 }); };
    const end = code => { dead = true; for (const f of fns) f.err?.({ code }); for (const [, no] of first.splice(0)) no({ code }); };
    function dial() {
      if (dead) return; clearTimeout(timer); const w = ws = new WebSocket(`${base}/ws/${name}?k=${k}`); said = performance.now();
      w.onmessage = e => {
        if (w !== ws || dead) return; said = performance.now(); if (e.data === 'q') return; let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'hi') { id = m.me; j = m.j; up = true; upAt = said; ps.clear(); for (const [i, d, j] of m.p) if (typeof i === 'string' && obj(d)) put(i, d, j); if (Object.keys(mine).length) all(); fire(); for (const [ok] of first.splice(0)) ok(api); }
        else if (m.t === 'u' && typeof m.p === 'string' && obj(m.d)) { const d = m.f ? m.d : { ...ps.get(m.p)?.presence, ...m.d }; for (const x in d) if (d[x] === null) delete d[x]; put(m.p, d, m.j); fire(); }
        else if (m.t === 'x') { if (ps.delete(m.p)) fire(); } else if (m.t === 'sync') all();
      };
      w.onclose = e => { if (w !== ws || dead) return; if (up && performance.now() - upAt > 10000) tries = 0; const had = up; up = false; if (had) fire(); if (e.code === 4003 && name !== 'lobi') { R.delete(name); return end('limit_reached'); } timer = setTimeout(dial, Math.max(e.code === 4003 || e.code === 1008 ? 30000 : 0, Math.min(60000, 400 * 2 ** tries++)) * (.7 + Math.random() * .6)); };
    }
    // yoklama: 10 sn'de bir; yanıt gelmezse bağlantı ölü sayılır ve yeniden kurulur
    const beat = setInterval(() => { if (!up && ws?.readyState !== 0) return; const t = performance.now(); if (t - said > 24000 && !document.hidden) { up = false; const w = ws; ws = null; try { w.close(); } catch { } return dial(); } if (up) try { ws.send('p'); } catch { } }, 10000), wake = () => { if (!up && ws?.readyState !== 0) { tries = 0; dial(); } }; addEventListener('online', wake);
    const api = {
      peers: () => snap ||= [self(), ...ps.values()], connected: () => up && !dead, onPeers(fn, err) { const f = { fn, err }; fns.add(f); fire(); return () => fns.delete(f); },
      async presence(p) { if (dead) throw { code: 'revoked' }; mine = { ...mine, ...p }; for (const x in mine) if (mine[x] === null) delete mine[x]; wait = { ...wait, ...p }; if (!ft) ft = setTimeout(flush, Math.max(0, STEP - (performance.now() - sentAt))); fire(); },
      async leave() { flush(); dead = true; up = false; R.delete(name); clearInterval(beat); clearTimeout(timer); clearTimeout(ft); removeEventListener('online', wake); fns.clear(); try { ws.close(1000); } catch { } },
      ready: () => up ? Promise.resolve(api) : new Promise((ok, no) => first.push([ok, no]))
    };
    R.set(name, api); dial(); return api;
  };
  const lobby = open('lobi');
  addEventListener('pagehide', () => { for (const r of [...R.values()]) { if (r !== lobby) r.presence({ bye: 1 }).catch(() => { }); r.leave(); } }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  return { ...lobby, own: true, async join(n) { const r = open(n); let t; try { return await Promise.race([r.ready(), new Promise((_, no) => { t = setTimeout(() => { r.leave(); no({ code: 'upstream_error' }); }, 9000); })]); } finally { clearTimeout(t); } }, close() { for (const r of [...R.values()]) r.leave(); } };
}
