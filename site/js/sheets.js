// Yarış seçimi, duraklatma ve ayarlar, yarış sonucu.
import { streets, coast } from './map.js';
import { ROUTES, buildRoute } from './track.js';
import { CARS } from './data.js';
import { time, order } from './hud.js';

const tr = n => Math.round(n).toLocaleString('tr-TR'), one = v => v.toFixed(1).replace('.', ',');
const line = (pts, n, close) => pts.filter((p, i) => i % n === 0 || i === pts.length - 1).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.z.toFixed(0)}`).join('') + (close ? 'Z' : '');
const ROAD = { kemeralti: 'Kemeraltı', tersane: 'Tersane', yolcuzade: 'Yolcuzade', rihtim: 'Rıhtım', bankalar: 'Bankalar', kumbaraci: 'Kumbaracı', kopru: 'Köprü' };

export function createSheets({ $, sv, save, snd, calm, money, EV, DIFF, st, mode, start, resize, resume }) {
  // --- yarış seçimi ---
  const ids = Object.keys(EV), rid = k => EV[k].route || k; let art, evb, dfb;
  const box = k => { const p = buildRoute(rid(k)).pts, X = p.map(q => q.x), Z = p.map(q => q.z), a = Math.min(...X), b = Math.min(...Z); return [a, b, Math.max(...X) - a, Math.max(...Z) - b]; };
  const view = (k, m) => { const [a, b, w, h] = box(k); return `${a - m} ${b - m} ${w + m * 2} ${h + m * 2}`; };
  function mapSvg(k) {
    const rt = buildRoute(rid(k)), [, , w, h] = box(k), u = Math.max(w / 620, h / 400) * 1.1, s = rt.pts[rt.start], e = 13 * u; art ||= `<path class="sea" d="M${coast.map(p => p.join(' ')).join('L')}L2400 ${coast.at(-1)[1]}L2400 2400L-1500 2400L-1500 ${coast[0][1]}Z"/>` + ['sokak', 'cadde', 'ana'].map(c => `<path class="${c}" d="${streets.filter(q => q.cls === c && !q.link).map(q => line(q.pts, 5)).join('')}"/>`).join('');
    const names = [...new Set(ROUTES[rid(k)].via)].map(id => { const q = streets.find(q => q.id === id), on = q.pts.filter(p => rt.pts.some(r => (r.x - p.x) ** 2 + (r.z - p.z) ** 2 < 9)), p = on[on.length * (id === 'kopru' ? .4 : .5) | 0]; if (!p) return ''; let a = Math.atan2(p.tz, p.tx) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180; return `<text transform="translate(${p.x.toFixed(0)} ${p.z.toFixed(0)}) rotate(${a.toFixed(0)})" y="${-13 * u}" font-size="${23 * u}" stroke-width="${7 * u}">${ROAD[id]}</text>`; }).join('');
    const d = line(rt.pts, 3, !rt.open);
    return `<svg viewBox="${view(k, 46 * u)}" fill="none" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="${EV[k].n} haritası">${art}<path class="r0" d="${d}" stroke-width="${13 * u}"/><path class="r1" d="${d}" stroke-width="${6.5 * u}"/>${names}<path class="bas0" stroke-width="${9 * u}" d="M${s.x - s.tz * e} ${s.z + s.tx * e}L${s.x + s.tz * e} ${s.z - s.tx * e}"/><path class="bas1" stroke-width="${4.5 * u}" d="M${s.x - s.tz * e} ${s.z + s.tx * e}L${s.x + s.tz * e} ${s.z - s.tx * e}"/></svg>`;
  }
  function facts(k) {
    const rt = buildRoute(rid(k)), Y = rt.pts.map(p => p.y), up = Math.max(...Y) - Math.min(...Y), km = m => `${(m / 1000).toFixed(1).replace('.', ',')} km`, b = sv.best, f = [];
    if (k === 'drag') f.push(['Mesafe', '400 metre'], ['Rakip', '1'], ['En iyi süren', b.dragK ? time(b.dragK) : 'Henüz yok']);
    else if (k === 'drift') f.push(['Süre', '75 saniye'], ['Rakip', 'Yok'], ['Rekorun', b.drift ? `${tr(b.drift)} puan` : 'Henüz yok']);
    else f.push(['Mesafe', `2 tur, ${km(rt.len * 2)}`], ['Rakip', '3'], ['Yükseklik farkı', up > 2 ? `${Math.round(up)} metre` : 'Düz'], ['En iyi süren', b[k + 'K'] ? time(b[k + 'K']) : 'Henüz yok'], ['En iyi turun', b[k + 'L'] ? time(b[k + 'L']) : 'Henüz yok']);
    return f.map(([a, c]) => `<div><dt>${a}</dt><dd class="num">${c}</dd></div>`).join('');
  }
  function events(first) {
    if (!evb) {
      $('evs').innerHTML = ids.map(k => `<button class="ev" data-e="${k}"><svg viewBox="${view(k, 40)}" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${line(buildRoute(rid(k)).pts, 5, !buildRoute(rid(k)).open)}" stroke="currentColor" stroke-width="${Math.max(box(k)[2] / 72, box(k)[3] / 46) * 5}"/></svg><span><b>${EV[k].n}</b>${EV[k].d}</span></button>`).join(''); evb = [...$('evs').children];
      $('diff').innerHTML = DIFF.map((d, i) => `<button data-d="${i}">${d[0]}</button>`).join(''); dfb = [...$('diff').children];
    }
    const k = st.ev, drift = k === 'drift', p = EV[k].prize; for (const b of evb) b.setAttribute('aria-pressed', b.dataset.e === k); dfb.forEach((b, i) => { b.setAttribute('aria-pressed', i === st.df); b.disabled = drift; });
    $('evmap').innerHTML = mapSvg(k); $('evf').innerHTML = facts(k); $('evcash').textContent = money(sv.cash);
    $('evp').innerHTML = drift ? `<dt>Ödül</dt><b class="num">En çok ${money(9000)}</b><span>Puanın arttıkça artar</span>` : `<dt>Birincilik ödülü</dt><b class="num">${money(p[0] * DIFF[st.df][1])}</b><span class="num">${p.slice(1).map((v, i) => `${i + 2}. ${money(v * DIFF[st.df][1])}`).join('   ')}</span>`; $('evdn').textContent = drift ? 'Bu yarışta rakip yok.' : ['Rakipler yavaş, ödül az.', 'Rakipler hızlı, ödül iki katına yakın.', 'Rakipler çok hızlı, ödül üç kat.'][st.df];
    if (first) evb[ids.indexOf(k)].focus({ preventScroll: true });
  }
  const pick = (k, f) => { if (k === st.ev) return; st.ev = k; snd.ui(); events(); if (f) evb[ids.indexOf(k)].focus({ preventScroll: true }); }, level = i => { if (st.ev === 'drift' || i < 0 || i > 2 || i === st.df) return; st.df = i; snd.ui(); events(); };
  $('evs').onclick = e => { const t = e.target.closest('button'); if (t) pick(t.dataset.e); }; $('evs').ondblclick = e => e.target.closest('button') && $('go').click(); $('diff').onclick = e => { const t = e.target.closest('button'); if (t) level(+t.dataset.d); };
  $('go').onclick = () => { snd.start(); snd.ui('go'); start(st.ev); };
  const STEP = { ArrowDown: ['e', 1], KeyS: ['e', 1], ArrowUp: ['e', -1], KeyW: ['e', -1], ArrowRight: ['d', 1], KeyD: ['d', 1], ArrowLeft: ['d', -1], KeyA: ['d', -1] };
  $('events').addEventListener('keydown', e => {
    const v = STEP[e.code]; if (v) { e.preventDefault(); if (v[0] === 'e') pick(ids[(ids.indexOf(st.ev) + v[1] + ids.length) % ids.length], 1); else level(st.df + v[1]); }
    else if (/Enter$/.test(e.code) && e.target.classList.contains('ev')) { e.preventDefault(); if (!e.repeat) { if (e.target.dataset.e !== st.ev) pick(e.target.dataset.e); $('go').click(); } }
  });
  addEventListener('keydown', e => { if (mode() !== 'events' || e.defaultPrevented || $('events').contains(e.target) || !(STEP[e.code] || e.code === 'Enter')) return; e.preventDefault(); if (!e.repeat) evb?.[ids.indexOf(st.ev)].focus({ preventScroll: true }); }, true);

  // --- duraklatma ve ayarlar ---
  const seg = (el, l, k) => { el.innerHTML = l.map(([v, t]) => `<button data-${k}="${v}">${t}</button>`).join(''); }; seg($('qual'), [['auto', 'Otomatik'], ['low', 'Düşük'], ['mid', 'Orta'], ['high', 'Yüksek']], 'q'); seg($('dirtq'), [[0, 'Temiz'], [1, 'Kirli'], [2, 'Çok kirli']], 'k');
  const VOL = [['snd', 'sndv', 'on', 'vol'], ['mus', 'musv', 'music', 'mvol']];
  function settings() {
    for (const b of $('qual').children) b.setAttribute('aria-pressed', b.dataset.q === sv.q); for (const b of $('dirtq').children) b.setAttribute('aria-pressed', +b.dataset.k === sv.dirt);
    for (const [b, r, on, v] of VOL) { $(b).setAttribute('aria-checked', !!sv[on]); $(b).lastElementChild.textContent = sv[on] ? 'Açık' : 'Kapalı'; const n = Math.round(sv[v] * 100); $(r).value = n; $(r).style.setProperty('--v', n + '%'); $(r).disabled = !sv[on]; $(r).nextElementSibling.textContent = n; }
  }
  $('qual').onclick = e => { const q = e.target.dataset.q; if (q) { sv.q = q; snd.ui(); save(); resize(); settings(); } }; $('dirtq').onclick = e => { const k = e.target.dataset.k; if (k) { sv.dirt = +k; snd.ui(); save(); resize(); settings(); } };
  for (const [b, r, on, v] of VOL) { $(b).onclick = () => { sv[on] = !sv[on]; snd.start(); snd.set(on, sv[on]); snd.ui(); save(); settings(); }; $(r).oninput = () => { sv[v] = clamp(+$(r).value / 100); snd.set(v, sv[v]); settings(); }; $(r).onchange = () => { if (b === 'snd') snd.ui(); save(); }; }
  const clamp = v => Math.max(0, Math.min(1, v));
  function pause(online) { $('pause').querySelector('h2').textContent = online ? 'Menü' : 'Durduruldu'; $('again').hidden = online; $('pnote').hidden = !online; $('konl').hidden = !online; settings(); }
  // basılı tutulan boşluk odaktaki düğmeye basmasın; kaydırıcıdayken de Esc çalışsın
  $('pause').addEventListener('keydown', e => { if (e.code === 'Space' && e.repeat) e.preventDefault(); if (e.code === 'Escape' && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) resume(); return; } const v = { ArrowDown: 1, ArrowUp: -1 }[e.code]; if (!v) return; e.preventDefault(); const l = [...$('pause').querySelectorAll('button,input')].filter(q => !q.disabled && q.offsetParent), i = l.indexOf(document.activeElement); l[(i + v + l.length) % l.length].focus(); });

  // --- sonuç ---
  let res = null;
  function table() {
    const r = res.r, m = r.me, l = order(r), head = '<thead><tr><th></th><th>Sürücü</th><th>Araç</th><th>Süre</th></tr></thead>', h = head + '<tbody>' + l.map((c, i) => `<tr class="${c === m ? 'me' : ''}"><td class="num">${i + 1}</td><td>${c.name}</td><td>${CARS[c.cid]?.name || ''}</td><td class="num">${!c.fin ? 'Yolda' : c === l[0] || c === m ? time(c.fin) : `+${one(c.fin - l[0].fin)} sn`}</td></tr>`).join('') + '</tbody>'; if (h !== res.h) $('rb').innerHTML = res.h = h;
  }
  // o: { r, title, big, small, win, rows:[[ad, değer, iyi]], prize }
  function result(o) {
    res = { ...o, t: 0, h: '', shown: -1 }; $('rt').textContent = o.title; $('rn').innerHTML = `${o.big}<small>${o.small || ''}</small>`; $('rn').className = 'num' + (o.win ? ' win' : '') + (o.r.solo ? ' puan' : '');
    if (o.r.solo) $('rb').innerHTML = o.rows.map(([a, b, ok]) => `<tr class="${ok ? 'me' : ''}"><td>${a}</td><td class="num">${b}</td></tr>`).join(''); else table(); $('rb').className = o.r.solo ? 'tek' : ''; $('rf').innerHTML = o.r.solo ? '' : o.rows.map(([a, b, ok]) => `<div class="${ok ? 'iyi' : ''}"><dt>${a}</dt><dd class="num">${b}</dd></div>`).join(''); tick(0); $('rg').focus({ preventScroll: true });
  }
  function tick(dt) { if (!res) return; res.t += dt; const f = calm.matches ? 1 : Math.min(1, Math.max(0, res.t - .25) / .9), v = Math.round(res.prize * (1 - (1 - f) ** 3) / 10) * 10, n = f < 1 ? v : res.prize; if (n !== res.shown) { res.shown = n; $('rp').textContent = money(n); $('rc').textContent = money(sv.cash - res.prize + n); } if (!res.r.solo && (res.u = (res.u || 0) + dt) > .5) { res.u = 0; table(); } }
  return { events, pause, settings, result, tick, end() { res = null; } };
}
