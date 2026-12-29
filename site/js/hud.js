// Sürüş göstergeleri: devir ve hız kümesi, konum ve sıralama, küçük harita, drift, geri sayım, tur bildirimi, ilk sürüş yardımı.
// DOM'a yalnızca değer değişince yazılır; tuvallerin durağan kısmı bir kez çizilip kopyalanır.
import { streets, coast, LOTS } from './map.js';
import { held } from './input.js';

const FT = '"Barlow Condensed","Arial Narrow",sans-serif', INK = '#eef3f4', DIM = '#a3afb6', GO = '#c6ff3d', HOT = '#ff8a1f', BAD = '#ff5146', N2O = '#35d0ff', OFF = '#39434b', PANEL = 'rgba(7,9,11,.78)';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, tr = n => Math.round(n).toLocaleString('tr-TR'), one = v => v.toFixed(1).replace('.', ',');
export const time = t => `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`;
// yarış sırası: bitirenler süreye, yoldakiler ilerlemeye göre, bırakanlar sonda
const key = o => o.fin >= 1e6 ? 2e9 : o.fin || 1e9 - o.prog;
export const order = r => r.cars.filter(o => o.me || !r.race || r.race.grid.includes(o.net)).sort((a, b) => key(a) - key(b));

const POOL = ['#ff8a1f', '#4fbfff', '#ff62a8', '#ffd84a', '#b592ff', '#ff5146', '#5fe0b8', '#eef3f4'], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// aracın boyası, koyu zeminde okunacak kadar açılmış; başkasınınkine benziyorsa sıradaki hazır renk
function pickColor(paint, used) {
  let c = null; if (/^#[0-9a-f]{6}$/i.test(paint || '')) { c = rgb(paint); const m = Math.max(...c, 1), lift = Math.max(1, 215 / m); c = c.map(v => Math.min(255, v * lift + (lift > 3 ? 60 : 0))); }
  const ok = q => used.every(u => far(rgb(u), q) > 70); if (!c || !ok(c)) c = rgb(POOL.find(p => ok(rgb(p))) || POOL[used.length % POOL.length]);
  return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
const DRIFT = [[6000, 'Kusursuz'], [3000, 'Usta işi'], [1200, 'Çok iyi'], [400, 'İyi']], tier = v => { const i = DRIFT.findIndex(d => v >= d[0]); return i < 0 ? 0 : 4 - i; };
const HELP = [['gaz', 'W A S D', 'sür'], ['el', 'Boşluk', 'drift'], ['n', 'Shift', 'nitro'], ['r', 'R', 'yola dön'], ['esc', 'Esc', 'menü']];
const HELPT = [['yon', 'Sol', 'sürükle, dön'], ['gaz', 'Sağ', 'gaz, fren'], ['el', 'Drift', 'basılı tut'], ['n', 'Nitro', 'hızlan']], onTouch = () => document.documentElement.classList.contains('touch');
const legend = l => l.map(([k, t]) => `<span><b>${k}</b> ${t}</span>`).join('');

export function createHud({ $, sv, save, snd, calm, net }) {
  const E = {}; for (const i of ['pos', 'lap', 'map', 'gauge', 'msg', 'dr', 'hint', 'stand', 'hflash', 'hhelp', 'hbox', 'park']) E[i] = $(i);
  const txt = new Map(), text = (e, v) => { if (txt.get(e) !== v) { txt.set(e, v); e.textContent = v; } }, html = (e, v) => { if (txt.get(e) !== v) { txt.set(e, v); e.innerHTML = v; } }, cls = (e, v) => { if (e.className !== v) e.className = v; }, hide = (e, v) => { if (e.hidden !== v) e.hidden = v; };
  E.stand.innerHTML = '<li hidden><i></i><span></span><b></b><u></u></li>'.repeat(8); const rows = [...E.stand.children].map(li => ({ li, c: li.children[0], n: li.children[1], w: li.children[2], g: li.children[3], col: '' }));
  E.lap.innerHTML = '<div><span></span><b></b></div>'.repeat(3); const facts = [...E.lap.children].map(d => [d, d.children[0], d.children[1]]);
  E.dr.innerHTML = '<div><b class="num"></b><span class="num"></span></div><i></i><small></small>'; const D = { n: E.dr.querySelector('b'), m: E.dr.querySelector('span'), bar: E.dr.querySelector('i'), w: E.dr.querySelector('small') };
  let helpKind; const helpRow = () => { if (helpKind === onTouch()) return; helpKind = onTouch(); E.hhelp.innerHTML = (helpKind ? HELPT : HELP).map(([id, k, t]) => `<span data-k="${id}"><b>${k}</b>${t}</span>`).join(''); };
  let r = null, slow = 0, flip = 0, tT = 0, flashT = 0, bar = -1, helpT = 0, helpEnd = 0, cols = new Map(), gs = [], hintOn = null;

  // --- devir, hız, vites, nitro, turbo: 330 birimlik çizim alanı ---
  const G = { c: E.gauge, x: E.gauge.getContext('2d'), base: document.createElement('canvas'), k: '', W: 330, H: 206 }, M = { c: E.map, x: E.map.getContext('2d'), base: document.createElement('canvas') };
  const slat = (g, x, y, w, h) => { const s = h * .24; g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + s, y - h); g.lineTo(x + s, y - h); g.closePath(); };
  const bars = (g, y, h, f) => { const L = 74, W = 236; g.beginPath(); slat(g, L, y, Math.max(0, W * f), h); g.fill(); };
  function fit(o) { const d = Math.min(2, devicePixelRatio || 1), w = o.c.clientWidth, h = o.c.clientHeight; o.d = d; o.w = w; o.h = h; o.c.width = o.base.width = Math.round(w * d); o.c.height = o.base.height = Math.round(h * d); return w > 0; }
  const slats = c => { const K = Math.ceil(c.sp.redline / 1000), n = K * 4, max = c.sp.redline, p = 292 / n; return { K, n, max, at: i => { const u = (i + .5) / n; return [14 + i * p, 82, p - 3.2, 15 + 44 * u ** 1.5]; }, red: Math.floor(max * .9 / 250) }; };
  function gaugeBase(c) {
    if (!fit(G)) return; const g = G.base.getContext('2d'), k = G.d * G.w / G.W, S = G.s = slats(c), boost = G.boost = !!c.sp.boost, top = G.top = boost ? 0 : 18; g.setTransform(k, 0, 0, k, 0, top * k); g.clearRect(0, -top, G.W, G.H + top); const H = G.H - top;
    g.fillStyle = PANEL; g.beginPath(); g.moveTo(22, 14); g.lineTo(G.W, 14); g.lineTo(G.W, H - 14); g.lineTo(G.W - 14, H); g.lineTo(0, H); g.lineTo(0, 62); g.closePath(); g.fill();
    for (const [col, a, b] of [[OFF, 0, S.red], ['#6b2a27', S.red, Math.ceil(S.max / 250)]]) { g.fillStyle = col; g.beginPath(); for (let i = a; i < b; i++) slat(g, ...S.at(i)); g.fill(); }
    g.font = '600 15px ' + FT; g.textAlign = 'center'; g.fillStyle = DIM; for (let i = 1; i < S.K; i++) g.fillText(i, S.at(i * 4)[0], 97);
    g.fillStyle = OFF; bars(g, 180, 9, 1); if (boost) bars(g, 197, 6, 1);
    g.textAlign = 'left'; g.fillStyle = INK; g.font = '600 16px ' + FT; g.fillText('Nitro', 16, 181); if (boost) g.fillText('Turbo', 16, 198); g.fillStyle = DIM; g.font = '600 18px ' + FT; g.fillText('km/sa', 268, 160); G.k = '';
  }
  function gauge(c) {
    if (!G.w || G.boost !== !!c.sp.boost) return; const S = G.s, rp = clamp(c.rpm, 0, S.max * 1.01) / 250, v = Math.round(Math.abs(c.u) * 3.6), gear = c.u < -.5 ? 'G' : String(c.gear), hot = c.rpm > S.max * .9, k = `${(rp * 6 | 0)}|${v}|${gear}|${(c.nitro * 118 | 0)}|${c.nitroOn ? 1 : 0}|${G.boost ? c.boost * 60 | 0 : 0}|${c.manual ? 1 : 0}`; if (k === G.k) return; G.k = k;
    const g = G.x, q = G.d * G.w / G.W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, G.c.width, G.c.height); g.drawImage(G.base, 0, 0); g.setTransform(q, 0, 0, q, 0, G.top * q);
    const full = Math.min(Math.floor(rp), Math.ceil(S.max / 250)); g.fillStyle = hot ? BAD : INK; g.beginPath(); for (let i = 0; i < full; i++) slat(g, ...S.at(i)); g.fill(); if (full < Math.ceil(S.max / 250)) { g.globalAlpha = rp - full; g.beginPath(); slat(g, ...S.at(full)); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = hot ? BAD : GO; g.beginPath(); slat(g, 14, 163, 46, 50); g.fill(); g.fillStyle = hot ? '#fff' : '#0b1000'; g.textAlign = 'center'; g.font = 'italic 700 50px ' + FT; g.fillText(gear, 42, 156);
    g.fillStyle = INK; g.textAlign = 'right'; g.font = 'italic 700 80px ' + FT; g.fillText(v, 259, 163); if (c.manual) { g.textAlign = 'left'; g.font = '600 15px ' + FT; g.fillText('manuel', 268, 138); }
    g.fillStyle = c.nitroOn ? '#fff' : N2O; bars(g, 180, 9, c.nitro); if (G.boost) { g.fillStyle = HOT; bars(g, 197, 6, clamp(c.boost, 0, 1)); }
  }

  // --- küçük harita: kuzey yukarıda. Yarışta parkurun tamamı, serbest sürüşte arabanın çevresi ---
  const sea = [...coast, [1300, coast.at(-1)[1]], [1300, 1600], [-300, 1600], [-300, coast[0][1]]], WIDTH = { ana: 7, cadde: 5, sokak: 3 };
  function poly(g, pts, step, close) { g.beginPath(); for (let i = 0; i < pts.length; i += step) { const p = pts[i]; i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z); } const e = pts.at(-1); g.lineTo(e.x, e.z); if (close) g.closePath(); }
  function mapBase() {
    if (!fit(M)) return; const g = M.base.getContext('2d'); M.follow = r.free;
    if (r.free) { M.z = M.w / 400; M.ox = 260; M.oz = 200; M.base.width = Math.ceil((988 + 520) * M.z * M.d); M.base.height = Math.ceil((1230 + 400) * M.z * M.d); }
    else { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of r.rt.pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.z); d = Math.max(d, p.z); } const z = M.z = Math.min((M.w - 34) / (b - a), (M.h - 34) / (d - c)); M.ox = (M.w / z - (b - a)) / 2 - a; M.oz = (M.h / z - (d - c)) / 2 - c; }
    const k = M.z * M.d, px = 1 / M.z; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b1013'; g.fillRect(0, 0, M.base.width, M.base.height); g.setTransform(k, 0, 0, k, M.ox * k, M.oz * k); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#12303d'; g.beginPath(); sea.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
    for (const s of streets) { g.strokeStyle = r.free ? '#8b979e' : '#3e4a52'; g.lineWidth = r.free ? WIDTH[s.cls] * px * .55 : 1.4 * px; poly(g, s.pts, 5); g.stroke(); }
    if (r.free) { for (const l of LOTS) { g.save(); g.translate(l.x, l.z); g.rotate(l.a); g.fillStyle = '#2f6fd0'; g.fillRect(-l.hw, -l.hd, l.hw * 2, l.hd * 2); g.restore(); } }
    else { for (const [c, w] of [['#07090b', 8], [INK, 4]]) { g.strokeStyle = c; g.lineWidth = w * px; poly(g, r.rt.pts, 3, !r.rt.open); g.stroke(); } const p = r.rt.pts[r.rt.start], h = 7 * px; for (const [c, w] of [['#07090b', 6], [HOT, 3]]) { g.strokeStyle = c; g.lineWidth = w * px; g.beginPath(); g.moveTo(p.x - p.tz * h, p.z + p.tx * h); g.lineTo(p.x + p.tz * h, p.z - p.tx * h); g.stroke(); } }
  }
  function map() {
    if (!M.w) return; const g = M.x, c = r.me.car, z = M.z, d = M.d; g.setTransform(1, 0, 0, 1, 0, 0); let ox = M.ox * z, oy = M.oz * z;
    if (M.follow) { const sx = clamp((c.x + M.ox) * z - M.w / 2, 0, M.base.width / d - M.w), sy = clamp((c.z + M.oz) * z - M.h / 2, 0, M.base.height / d - M.h); ox -= sx; oy -= sy; g.drawImage(M.base, -Math.round(sx * d), -Math.round(sy * d)); } else g.drawImage(M.base, 0, 0);
    g.setTransform(d, 0, 0, d, 0, 0); const X = x => ox + x * z, Y = y => oy + y * z;
    if (r.free) { g.font = '700 14px ' + FT; g.textAlign = 'center'; g.textBaseline = 'middle'; const near = LOTS.map(l => Math.hypot(l.x - c.x, l.z - c.z)).sort((a, b) => a - b)[2]; for (const l of LOTS) { const x = X(l.x), y = Y(l.z), u = clamp(x, 11, M.w - 11), v = clamp(y, 11, M.h - 11), out = u !== x || v !== y; if (out && (Math.hypot(l.x - c.x, l.z - c.z) > near || u > M.w - 24 && v > M.h - 24)) continue; g.fillStyle = '#2f6fd0'; g.globalAlpha = out ? .75 : 1; g.fillRect(u - 8, v - 8, 16, 16); g.fillStyle = '#fff'; g.fillText('P', u, v + 1); g.globalAlpha = 1; } }
    for (const o of r.cars) { if (o.me || o.net && !o.live) continue; const x = X(o.car.x), y = Y(o.car.z); if (x < -6 || y < -6 || x > M.w + 6 || y > M.h + 6) continue; g.fillStyle = '#07090b'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = cols.get(o.key || o.name) || HOT; g.beginPath(); g.arc(x, y, 4.4, 0, 7); g.fill(); }
    g.translate(X(c.x), Y(c.z)); g.rotate(c.h); g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, 7); g.lineTo(-3.5, 0); g.lineTo(-7, -7); g.closePath(); g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#07090b'; g.stroke(); g.fillStyle = GO; g.fill();
  }

  // --- sıralama ---
  function colors() { for (const o of r.cars) { const k = o.key || o.name; if (cols.has(k)) continue; cols.set(k, o.me ? GO : pickColor(o.net && net.room?.players.find(p => p.peer === o.net)?.b?.paint, [GO, ...cols.values()])); } }
  // geçilen her 4 metrede saat tutulur: fark, öndekinin aynı noktadan ne kadar önce geçtiğidir
  function trace() { for (const o of r.cars) { const k = Math.floor(o.prog / 2); if (o.tk === undefined || k > o.tk + 40) { o.tk = k; o.tp ||= []; continue; } while (o.tk < k) o.tp[++o.tk] = r.t; } }
  function gap(a, b) { if (a.fin && b.fin) return b.fin - a.fin; const t = a.tp?.[Math.floor(b.prog / 2)]; return t === undefined ? null : Math.max(0, (b.fin || r.t) - t); }
  function standings() {
    const l = order(r), m = r.me, me = l.indexOf(m), n = r.race ? r.race.grid.length : l.length; colors(); html(E.pos, `${me + 1}<small>/${n}</small>`);
    rows.forEach((w, i) => { const o = l[i]; hide(w.li, !o); if (!o) return; cls(w.li, o.me ? 'me' : ''); const c = cols.get(o.key || o.name); if (w.col !== c) w.c.style.background = w.col = c; text(w.n, String(i + 1)); text(w.w, o.me && r.online ? net.room?.players.find(p => p.me)?.nick || 'Sen' : o.name);
      let g = ''; if (o.fin >= 1e6) g = 'Çıktı'; else if (!o.me && r.t > 0) { const s = i < me ? gap(o, m) : gap(m, o); g = s === null || s > 99 ? `${Math.min(9999, Math.round(Math.abs(o.prog - m.prog) * 2))} m` : `${one(s)} sn`; } text(w.g, g); });
  }
  function laps() {
    if (r.rt.open || r.solo) return; const N = r.rt.pts.length, m = r.me, k = Math.floor(m.prog / N); if (k <= (r.lapN ?? 0) || m.fin >= 1e6) return; const now = m.fin || r.t, t = now - (r.lapT || 0), id = r.rt.id + 'L', old = sv.best[id]; r.lapN = k; r.lapT = now;
    const rec = !old || t < old - .005; if (rec) { sv.best[id] = t; save(); } const next = k === r.laps - 1 ? 'Son tur' : ''; flash(`${k}. tur <b class="num">${time(t)}</b>`, [rec ? 'En iyi turun' : `En iyinden ${one(t - old)} sn geride`, next].filter(Boolean).join('. '), rec); if (!m.fin) snd.blip('triangle', rec ? 988 : 660, .2, .10);
  }
  function flash(a, b, good) { E.hflash.innerHTML = `<div>${a}</div><small>${b}</small>`; E.hflash.className = good ? 'iyi' : ''; E.hflash.hidden = false; flashT = 3; }

  // --- ilk sürüş ---
  function help(dt) {
    if (sv.help || r.t < 0) return hint(false); helpRow(); if (!helpT) for (const e of E.hhelp.children) e.className = ''; hide(E.hhelp, false); helpT += dt; const i = r.me.inp, on = { yon: Math.abs(i.steer) > .3, gaz: i.throttle > 0, el: i.hand, n: i.nitro, r: held('KeyR'), esc: false }; let left = 0;
    for (const e of E.hhelp.children) { if (on[e.dataset.k]) cls(e, 'ok'); if (!e.className && ['yon', 'gaz', 'el', 'n'].includes(e.dataset.k)) left++; } if (!left) helpEnd += dt; if (helpT > 14 || helpEnd > 1) helped();
  }
  function helped() { sv.help = 1; save(); hide(E.hhelp, true); hint(true); }
  function hint(force) { const on = r && r.kind === 'free'; if (on === hintOn && !force) return; hintOn = on; html(E.hint, on ? legend([['P', 'park et'], ['V', 'araca bak'], ['H', 'korna'], ['C', 'kamera'], ['Esc', 'menü']]) : ''); }

  const layout = () => { if (!r) return; gaugeBase(r.me.car); mapBase(); };
  addEventListener('resize', () => { if (r && !$('hud').hidden) { layout(); gauge(r.me.car); map(); } });
  return {
    start(R) {
      r = R; txt.clear(); cols = new Map(); slow = tT = flashT = helpEnd = 0; helpT = 0; bar = -1; $('hud').hidden = false; hide(E.hbox, r.free); hide(E.pos, r.solo); hide(E.stand, r.solo); hide(E.hflash, true); hide(E.hhelp, true); hide(E.dr, true); html(E.msg, ''); cls(E.msg, ''); hintOn = null; html(E.hint, '');
      const L = r.kind === 'drift' ? ['Süre', 'Puan', 'Rekorun'] : r.kind === 'drag' ? ['Kalan', 'Süre', 'En iyi'] : ['Tur', 'Süre', 'En iyi tur'], best = r.kind === 'drift' ? sv.best.drift && tr(sv.best.drift) : r.kind === 'drag' ? sv.best.dragK && time(sv.best.dragK) : sv.best[r.rt.id + 'L'] && time(sv.best[r.rt.id + 'L']); facts.forEach((f, i) => { text(f[1], L[i]); cls(f[0], ''); }); hide(facts[2][0], !best); if (best) text(facts[2][2], best);
      cls(E.hbox, r.kind === 'drift' ? 'drift' : ''); layout();
    },
    stop() { r = null; }, flash, clear() { html(E.msg, ''); hide(E.dr, true); hide(E.hflash, true); hide(E.hhelp, true); }, helped() { if (!sv.help && helpT > 2) helped(); },
    tick(R, dt) {
      if (r !== R) return; const m = r.me, c = m.car; flip ^= 1; const both = dt > 1 / 45; if (both || flip) gauge(c); if (both || !flip) map();
      if ((slow -= dt) <= 0) { slow = .2; if (!r.solo) { standings(); } else if (r.free) colors(); }
      if (!r.solo) { trace(); laps(); }
      if (!r.free && (tT -= dt) <= 0) {
        tT = .045; const t = Math.max(0, m.fin && m.fin < 1e6 ? m.fin : r.t);
        if (r.kind === 'drift') { text(facts[0][2], one(Math.max(0, r.limit - Math.max(0, r.t)))); cls(facts[0][0], r.limit - r.t < 10 ? 'az' : ''); text(facts[1][2], tr(r.score)); } else if (r.kind === 'drag') { text(facts[0][2], `${Math.max(0, 402 - m.prog * 2)} m`); text(facts[1][2], time(t)); } else { text(facts[0][2], `${clamp(1 + Math.floor(m.prog / r.rt.pts.length), 1, r.laps)}/${r.laps}`); text(facts[1][2], time(t)); }
      }
      // geri sayım, bitiş, ters yön
      let a = '', k = ''; if (r.t < -.05) { const n = Math.ceil(-r.t / 1.05); if (n <= 3) { if (r.cd !== n) snd.blip('square', 440, .16, .12); r.cd = n; a = `<span class="isik n${n}"><i></i><i></i><i></i></span>${n}`; k = 'say'; } else if (r.race) { a = 'Hazırlan'; k = 'kucuk'; } } else if (r.t < 1 && !r.free) { if (r.cd !== 0) { snd.blip('square', 880, .5, .14); r.cd = 0; } a = '<span class="isik bas"><i></i><i></i><i></i></span>BAS'; k = 'bas'; } else if (m.fin) { if (m.fin < 1e6) { a = 'Bitiş'; k = 'bas'; } } else if (r.wrong > .8) { a = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V10a5.500 5.500 0 0 1 11 0v7M11.500 13.500 16 18l4.500-4.500"/></svg><span>Ters yön<small>${onTouch() ? 'Üstteki ok yola döndürür' : 'R ile yola dön'}</small></span>`; k = 'ters'; } html(E.msg, a); cls(E.msg, k);
      // drift serisi
      if (r.last && (r.last[1] -= dt) <= 0) r.last = null; const live = r.chain > 20, on = (live || !!r.last) && k !== 'ters'; hide(E.dr, !on);
      if (on) { const v = live ? r.chain : r.last[0], bad = v < 0, q = tier(v); text(D.n, bad ? 'Seri bozuldu' : (live ? '' : '+') + tr(v)); text(D.m, live ? '×' + one(r.mult) : ''); text(D.w, bad ? 'Çarptın' : q ? DRIFT[4 - q][1] : ''); cls(E.dr, `${bad ? 'bad' : live ? 'k' + q : 'son'}`); const b = live ? clamp(r.chainT / 1.1, 0, 1) * 50 | 0 : 0; if (b !== bar) { bar = b; D.bar.style.transform = `scaleX(${b / 50})`; } }
      if (flashT > 0 && (flashT -= dt) <= 0) hide(E.hflash, true); help(dt);
    }
  };
}
