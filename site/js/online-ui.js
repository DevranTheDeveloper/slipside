// Online arayüzü: oda listesi, oda kurma, oda paneli, buluşma göstergeleri ve yarış sonucu.
// Oyunculardan gelen her metin textContent ile yazılır; innerHTML yalnızca buradaki sabit çizimler ve doğrulanmış renkler için kullanılır.
import { CARS, LOOK, style } from './data.js';
import { LOTS, streets, coast } from './map.js';
import { ROUTES, buildRoute } from './track.js';
import { link, copyText } from './link.js';

// --- hazır mesajlar --- d: 24x24 kutuda, yalnızca çizgi (canvas'ta new Path2D(d) ile de çizilir)
export const EMOTES = [
  ['Selam', 'M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15'],
  ['Güzel araba', 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.400l6.6-.9Z'],
  ['Yan yana çek', 'M4 5.500a2.500 2.500 0 0 1 5 0v13a2.500 2.500 0 0 1-5 0ZM15 5.500a2.500 2.500 0 0 1 5 0v13a2.500 2.500 0 0 1-5 0ZM4 9.500h5M4 16h5M15 9.500h5M15 16h5'],
  ['Yarışalım mı?', 'M4 22V3M4 4h16v11H4M9.300 4v11M14.700 4v11M4 9.500h16'],
  ['Takip et', 'M5 12l7-7 7 7M5 19l7-7 7 7'],
  ['Bekle', 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM9.500 8.500v7M14.500 8.500v7'],
  ['Eyvallah', 'M7 10v12M15 5.880 14 10h5.830a2 2 0 0 1 1.920 2.560l-2.330 8A2 2 0 0 1 17.500 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.760a2 2 0 0 0 1.790-1.110L12 2a3.130 3.130 0 0 1 3 3.880Z'],
  ['Görüşürüz', 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9']
].map(([text, d], id) => ({ id, text, d }));

const STATUS = { baglaniyor: 'Bağlanıyor', canli: 'Bağlı', yerel: 'Yalnızca bu cihazdaki sekmeler', yok: 'Bağlantı yok' };
const RACES = ['merkez', 'halic', 'liman']; export const PLACE = Object.fromEntries(LOTS.map(l => [l.id, l.name])); const SHORT = Object.fromEntries(LOTS.map(l => [l.id, l.name.split(' ')[0]]));
const ORDER = ['tepe', 'antrepo', 'katli', 'iskele', 'sahil'];
const NICK_BAD = /[^\p{L}\p{N} ._-]/gu, cut = (t, n) => String(t ?? '').slice(0, n), int = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || 0));

export const cleanNick = (v, raw) => { v = String(v ?? '').replace(NICK_BAD, ''); return raw ? v : v.trim(); };
const SITE = !!window.__SITE, KOD = SITE ? 'Davetle girilir' : 'Kodla girilir';

// --- küçük DOM yardımcıları ---
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
const text = (e, v) => { v = String(v ?? ''); if (e.textContent !== v) e.textContent = v; };
const attr = (e, k, v) => { v = String(v); if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
const hide = (e, v) => { if (e.hidden !== !!v) e.hidden = !!v; };
const svg = (cls, box, body) => { const e = h('span', { class: cls, 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="${box}" fill="none" focusable="false">${body}</svg>`; return e; };
const icon = d => svg('on-i', '0 0 24 24', `<path d="${d}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
const CHECK = 'M4 12.500l5.500 5.500L20 6.500', WHEEL = 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM2.800 10l6.900.900M21.200 10l-6.900.900M12 14.500v7';

// --- haritalar ---
const line = (pts, step = 6, close) => pts.filter((p, i) => i % step === 0 || i === pts.length - 1).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(0)} ${p.z.toFixed(0)}`).join('') + (close ? 'Z' : '');
const MW = 988, MH = 720, leftSide = l => l.id === 'tepe' || l.x > MW * .7; // yazısı solda duranlar
let baseArt; const mapArt = () => baseArt ||= `<path d="M${coast.map(p => p.map(v => v.toFixed(0)).join(' ')).join('L')}L1200 ${coast.at(-1)[1].toFixed(0)}L1200 1500L-200 1500L-200 ${coast[0][1].toFixed(0)}Z" class="sea"/>` + ['sokak', 'cadde', 'ana'].map(c => `<path class="${c}" d="${streets.filter(s => s.cls === c && !s.link).map(s => line(s.pts)).join('')}"/>`).join('');
const lotArt = l => `<rect data-lot="${l.id}" x="${-l.hw}" y="${-l.hd}" width="${l.hw * 2}" height="${l.hd * 2}" transform="translate(${l.x} ${l.z}) rotate(${(l.a * 180 / Math.PI).toFixed(1)})"/>`;
const cityMap = () => svg('on-map', `0 0 ${MW} ${MH}`, mapArt() + LOTS.map(lotArt).join(''));
const routeArt = id => svg('on-route', '-20 -20 1028 740', `<path class="cadde" d="${streets.filter(s => !s.link && s.id !== 'kopru').map(s => line(s.pts, 8)).join('')}"/><path class="yol" d="${line(buildRoute(id).pts, 5, true)}"/>`);

// --- araç silueti: gövde verisinden yan görünüş, burun sağda ---
const mix = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const a = pts[i - 1], b = pts[i], t = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
const SX = Math.max(...Object.values(CARS).flatMap(c => [c.body.front, -c.body.rear])) + .06, SH = Math.max(...Object.values(CARS).flatMap(c => c.body.roof.map(p => p[1]))) + .06;
export function carArt(id, paint) {
  const c = Object.hasOwn(CARS, id) ? CARS[id] : null; if (!c) return svg('on-car', '0 0 4 1.500', '');
  const q = c.body, col = /^#[0-9a-f]{6}$/i.test(paint) ? paint : '#9aa3a8', P = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${(SH - y).toFixed(3)}`).join('') + 'Z';
  const [g0, g1] = q.glassX, xs = [g0, ...q.roof.map(p => p[0]).filter(x => x > g0 && x < g1), g1];
  const body = [[q.rear + .05, q.sill], ...q.top, [q.front - .05, q.sill]], glass = [...xs.map(x => [x, Math.max(mix(q.roof, x) - .07, mix(q.top, x) + .03)]), [g1, mix(q.top, g1) + .02], [g0, mix(q.top, g0) + .02]];
  return svg('on-car', `${-SX} 0 ${2 * SX} ${SH}`, `<g fill="${col}" stroke="#a3afb6" stroke-width=".035" stroke-linejoin="round"><path d="${P(q.roof)}"/><path d="${P(body)}"/></g><path d="${P(glass)}" fill="#0b0f12"/>` + (q.pillars || []).map(x => `<path d="M${x} ${SH - mix(q.roof, x)}V${SH - mix(q.top, x)}" stroke="${col}" stroke-width=".07"/>`).join('') + [c.a, -c.b].map(x => `<circle cx="${x}" cy="${SH - q.wheelR}" r="${q.wheelR}" fill="#0b0d0f" stroke="#a3afb6" stroke-width=".03"/><circle cx="${x}" cy="${SH - q.wheelR}" r="${q.wheelR * .55}" fill="#a3afb6"/>`).join(''));
}
export const carName = id => Object.hasOwn(CARS, id) ? CARS[id].name : 'Bilinmeyen araç';
const time = ms => { const t = ms / 1000; return `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ',')}`; };

// Tek seçimlik düğme grubu
function seg(label, opts, value, pick) {
  const el = h('div', { class: 'on-seg', role: 'group', 'aria-label': label }, opts.map(([v, t]) => { const b = h('button', { type: 'button', onclick: () => pick(v) }, t); b.val = v; return b; }));
  el.put = v => { for (const b of el.children) attr(b, 'aria-pressed', b.val === v); }; el.put(value); return el;
}
function placePicker(value, pick) { // haritanın üstünde beş otopark
  const map = cityMap(), box = h('div', { class: 'on-pick', role: 'group', 'aria-label': 'Buluşma yeri' }, map), btn = {};
  for (const id of ORDER) { const l = LOTS.find(q => q.id === id), b = btn[id] = h('button', { type: 'button', class: 'on-lot' + (leftSide(l) ? ' sol' : ''), style: `left:${(l.x / MW * 100).toFixed(2)}%;top:${(l.z / MH * 100).toFixed(2)}%`, onclick: () => { box.put(id); pick(id); } }, l.name); box.append(b); map.querySelector(`[data-lot=${id}]`).onclick = () => b.click(); }
  box.put = v => { for (const id in btn) { attr(btn[id], 'aria-pressed', id === v); map.querySelector(`[data-lot=${id}]`).classList.toggle('on', id === v); } }; box.put(value); return box;
}

export function createOnlineUi({ net, toast = () => { }, sound, getProfile, setNick = () => { }, onEnterRoom = () => { }, onLeaveRoom = () => { }, onStartRace = () => { }, onClose = () => { }, onSolo, onGarage = () => { } }) {
  const sfx = k => { try { sound?.ui?.(k); } catch { } }, me = () => getProfile?.() || {};
  const root = h('div', { id: 'online' }); root.style.visibility = 'hidden';
  document.body.insertBefore(root, document.getElementById('toast')); // toast ve yükleme ekranı üstte kalsın
  { // Biçem dosyası metin olarak alınır: sayfa güvenlik kuralı dış <link> biçemini engelleyebiliyor, satır içi biçeme izin veriyor.
    const url = new URL('../css/online.css', import.meta.url).href, done = () => root.style.visibility = '';
    fetch(url).then(r => r.ok ? r.text() : Promise.reject()).then(t => { document.head.append(h('style', { 'data-online': true }, t)); done(); }).catch(() => document.head.append(h('link', { rel: 'stylesheet', href: url, onload: done, onerror: done })));
  }

  // ---------- 1. online menüsü ----------
  let screen = null, busy = false;          // screen: null | 'menu' | 'kur'
  const dot = h('i'), stat = h('span'), statBox = h('p', { class: 'on-stat', role: 'status' }, dot, stat);
  const nick = h('input', { type: 'text', id: 'on-nick', maxlength: 14, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'on-nick-e' }), nickE = h('p', { class: 'on-err', id: 'on-nick-e', role: 'alert' });
  const myCar = h('div', { class: 'on-mycar' }), myName = h('b');
  const count = h('span', { class: 'num' }), list = h('ul', { class: 'on-rooms' }), empty = h('div', { class: 'on-empty' }, h('b'), h('p'));
  const code = h('input', { type: 'text', id: 'on-code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'K7M2P', 'aria-describedby': 'on-err' }), codeB = h('button', { type: 'button', onclick: () => join(code.value, codeB) }, 'Katıl');
  const err = h('p', { class: 'on-err', id: 'on-err', role: 'alert' });
  const soloB = h('button', { type: 'button', class: 'on-solo', onclick: solo }, h('b', null, 'Tek başına dene'), h('span', null, 'Beş yapay oyuncuyla')), newB = h('button', { type: 'button', class: 'main', onclick: () => kurAt() }, 'Oda kur');
  const kurAt = place => { if (!readNick()) return; if (place) { F.place = place; fPlace.put(place); } sfx(); go('kur'); };
  const map = cityMap(), pins = h('div', { class: 'on-pins' }), pin = {}, eMap = placePicker(null, id => kurAt(id)); attr(eMap, 'aria-label', 'Odayı kuracağın otopark');
  for (const l of LOTS) pins.append(pin[l.id] = h('span', { class: leftSide(l) ? 'sol' : '', style: `left:${(l.x / MW * 100).toFixed(2)}%;top:${(l.z / MH * 100).toFixed(2)}%`, hidden: true }));
  const menu = h('div', { class: 'on-menu' },
    h('header', null, h('h2', { id: 'on-t' }, 'Online'), statBox, h('button', { type: 'button', onclick: leaveMenu }, 'Garaj')),
    h('section', { class: 'on-me', 'aria-label': 'Sen ve odan' }, h('div', { class: 'on-kim' }, myCar, myName), h('label', { for: 'on-nick' }, 'Takma adın'), nick, nickE,
      h('div', { class: 'on-yap' }, newB, h('div', { class: 'on-join' }, h('label', { for: 'on-code' }, 'Arkadaşının oda kodu'), code, codeB, err), soloB)),
    h('section', { class: 'on-open', 'aria-label': 'Açık odalar' }, h('h3', null, 'Açık odalar', count), list, h('div', { class: 'on-bos' }, empty, eMap)),
    h('section', { class: 'on-where', 'aria-hidden': 'true' }, h('div', { class: 'on-pick' }, map, pins)));

  // ---------- 2. oda kur ----------
  const FK = 'gece-hatti-oda', F = { place: 'sahil', max: 8, open: true, collide: false }; try { const v = JSON.parse(localStorage.getItem(FK)) || {}; if (Object.hasOwn(PLACE, v.place)) F.place = v.place; if (v.max >= 2 && v.max <= 8) F.max = v.max | 0; F.open = v.open !== false; F.collide = v.collide === true; } catch { } let nameTouched = false;
  const fName = h('input', { type: 'text', id: 'on-name', maxlength: 24, autocomplete: 'off', spellcheck: 'false', oninput: () => { nameTouched = !!fName.value.trim(); } }), fErr = h('p', { class: 'on-err', role: 'alert' });
  const fPlace = placePicker(F.place, v => { F.place = v; sfx(); });
  const fMax = seg('En fazla oyuncu', [2, 3, 4, 5, 6, 7, 8].map(n => [n, String(n)]), F.max, v => { F.max = v; fMax.put(v); sfx(); });
  const fOpen = seg('Kimler girebilir', [[true, 'Herkese açık'], [false, KOD]], F.open, v => { F.open = v; fOpen.put(v); openNote(); sfx(); }), fOpenN = h('small');
  const openNote = () => text(fOpenN, F.open ? 'Oda listede görünür.' : SITE ? 'Listede görünmez, daveti olan girer.' : 'Listede görünmez, girmek için kod gerekir.');
  const fCol = seg('Çarpışma', [[false, 'Kapalı'], [true, 'Açık']], F.collide, v => { F.collide = v; fCol.put(v); colNote(fColN, v); sfx(); }), fColN = h('small');
  const colNote = (e, v) => text(e, v ? 'Arabalar birbirine vurur.' : 'Arabalar birbirinin içinden geçer.');
  const kurB = h('button', { type: 'submit', class: 'main' }, 'Kur');
  const kur = h('form', { class: 'on-kur', novalidate: true, onsubmit: e => { e.preventDefault(); create(); } },
    h('header', null, h('h2', { id: 'on-t2' }, 'Oda kur'), h('button', { type: 'button', onclick: () => { sfx(); go('menu'); } }, 'Geri')),
    h('div', { class: 'on-kmap' }, fPlace),
    h('div', { class: 'on-kf' }, h('div', null, h('label', { for: 'on-name' }, 'Oda adı'), fName), h('div', null, h('span', { class: 'lb' }, 'En fazla oyuncu'), fMax), h('div', null, h('span', { class: 'lb' }, 'Kimler girebilir'), fOpen, fOpenN), h('div', null, h('span', { class: 'lb' }, 'Çarpışma'), fCol, fColN), h('div', { class: 'on-kb' }, fErr, kurB)));
  openNote(); colNote(fColN, F.collide);
  const full = h('section', { class: 'ui on-full', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Online', hidden: true }, menu, kur);

  // ---------- 3. oda paneli ----------
  let panelOn = false, inGame = false, tab = 'kisi', route = 'merkez', laps = 2;
  const pName = h('h2'), pCode = h('b', { class: 'on-code num' }), COPY = SITE ? 'Daveti kopyala' : 'Kodu kopyala', copyB = h('button', { type: 'button', onclick: () => copy(copyB, pCode) }, COPY), canShare = SITE && !!navigator.share, shareB = canShare && h('button', { type: 'button', onclick: share }, 'Paylaş'), pInfo = h('p', { class: 'on-info' }), pHost = h('p', { class: 'on-info' });
  const pTabs = h('div', { class: 'on-tabs', role: 'group', 'aria-label': 'Oda bölümleri' }, [['kisi', 'Oyuncular'], ['yaris', 'Yarış'], ['ayar', 'Ayarlar']].map(([v, t]) => { const b = h('button', { type: 'button', onclick: () => { tab = v; sfx(); panel(); } }, t); b.val = v; return b; }));
  const pList = h('ul', { class: 'on-pl' });
  const pRoutes = h('div', { class: 'on-routes', role: 'group', 'aria-label': 'Parkur' }), pLaps = seg('Tur sayısı', [[1, '1 tur'], [2, '2 tur'], [3, '3 tur']], laps, v => { laps = v; pLaps.put(v); sfx(); }), pReady = h('p', { class: 'on-info' }), raceB = h('button', { type: 'button', class: 'main', onclick: race }, 'Yarışı başlat'), endB = h('button', { type: 'button', onclick: () => { sfx(); net.endRace(); } }, 'Yarışı bitir');
  const pRace = h('div', { class: 'on-prace' }, pRoutes, pLaps, pReady, raceB, endB);
  const pPlace = h('div', { class: 'on-places', role: 'group', 'aria-label': 'Buluşma yeri' }, ORDER.map(id => { const b = h('button', { type: 'button', onclick: () => { sfx(); net.set({ place: id }); } }, SHORT[id]); b.val = id; return b; }));
  const pCol = seg('Çarpışma', [[false, 'Kapalı'], [true, 'Açık']], false, v => { sfx(); net.set({ collide: v }); }), pColN = h('small'), pOpen = seg('Kimler girebilir', [[true, 'Herkese açık'], [false, KOD]], true, v => { sfx(); net.set({ open: v }); });
  const pSet = h('div', { class: 'on-pset' }, h('div', null, h('span', { class: 'lb' }, 'Buluşma yeri'), pPlace), h('div', null, h('span', { class: 'lb' }, 'Çarpışma'), pCol, pColN), h('div', null, h('span', { class: 'lb' }, 'Kimler girebilir'), pOpen));
  const readyB = h('button', { type: 'button', class: 'on-ready', onclick: () => { const r = net.room; if (!r) return; const v = !mine(r)?.ready; sfx(v ? 'go' : undefined); net.ready(v); panel(); } }, icon(CHECK), h('span', null, 'Hazırım'));
  const pan = h('aside', { class: 'ui on-panel', tabindex: '-1', role: 'region', 'aria-label': 'Oda', hidden: true },
    h('header', null, h('div', { class: 'on-ph' }, pName, h('button', { type: 'button', class: 'on-x', onclick: () => showRoomPanel(false) }, 'Kapat')), h('div', { class: 'on-cr' }, pCode, h('div', null, copyB, shareB)), pInfo, pHost), pTabs,
    h('div', { class: 'on-pb' }, pList, pRace, pSet),
    h('footer', null, readyB, h('div', { class: 'on-two' }, h('button', { type: 'button', onclick: () => { sfx(); showRoomPanel(false); inGame = false; hud(); onGarage(); } }, 'Garajda arabamı değiştir'), h('button', { type: 'button', onclick: exit }, 'Odadan çık')), h('small', null, 'Yukarı ve aşağı ok: gez, Enter: seç, Tab: kapat')));

  // ---------- 4. oyun içi göstergeler ----------
  const sCode = h('b', { class: 'num' }), sN = h('span', { class: 'num' }), strip = h('button', { type: 'button', class: 'on-strip', 'aria-label': 'Oda paneli', onclick: e => { showRoomPanel(!panelOn); if (e.detail && !panelOn) strip.blur(); } }, sCode, sN, h('u', null, 'Oda'));
  const feedB = h('div', { class: 'on-feed', role: 'log', 'aria-live': 'polite' }), ban = h('p', { class: 'on-ban', role: 'status', hidden: true });
  const nN = h('b'), nC = h('span'), nS = h('b', { class: 'num' }), nP = h('ul'), nearB = h('div', { class: 'on-near', hidden: true }, h('div', null, h('div', null, nN, nC), h('div', { class: 'on-ns' }, nS, h('span', null, 'tarz puanı'))), nP);
  const legend = h('p', { class: 'on-leg' }, [['H', 'korna'], ['F', 'selektör'], ['T', 'mesaj'], ['V', 'araca bak'], ['P', 'park et'], ['Tab', 'oda']].map(([k, t]) => h('span', null, h('b', null, k), ' ' + t)));
  const wheel = h('div', { class: 'on-wheel', role: 'group', 'aria-label': 'Hazır mesajlar', hidden: true }, h('p', null, h('span', { class: 'tusla' }, '1–8 veya tıkla'), h('span', { class: 'dokun' }, 'Mesaj seç')), EMOTES.map((e, i) => { const a = i / 8 * Math.PI * 2 - Math.PI / 2; return h('button', { type: 'button', style: `--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}`, onclick: () => say(i), onpointerenter: () => { over = i; }, onpointerleave: () => { if (over === i) over = -1; } }, h('kbd', null, String(i + 1)), icon(e.d), h('span', null, e.text)); }));
  const cCode = h('b', { class: 'on-code num' }), cLink = h('span', { class: 'on-link' }), cCopy = h('button', { type: 'button', class: 'main', onclick: e => { copy(cCopy, SITE ? cLink : cCode); if (e.detail) cCopy.blur(); } }, COPY);
  const card = h('div', { class: 'on-cagir', role: 'group', 'aria-label': 'Davet', hidden: true }, h('div', { class: 'on-ch' }, h('h3', null, 'Arkadaşlarını çağır'), h('button', { type: 'button', 'aria-label': 'Daveti kapat', onclick: () => { sfx(); invite(false); } }, icon('M5 5l14 14M19 5 5 19'))), cCode, SITE ? cLink : h('p', null, 'Online ekranında bu kodu yazan odana girer.'), h('div', { class: 'on-cb' }, cCopy, canShare && h('button', { type: 'button', onclick: share }, 'Paylaş')));
  function invite(v) { const r = net.room; v = !!v && !!r; if (v) { text(cCode, r.code); text(cLink, link(r.code).replace(/^https?:\/\//, '')); } if (!v && card.contains(document.activeElement)) document.activeElement.blur(); hide(card, !v); }
  const hudB = h('section', { class: 'ui on-hud', 'aria-label': 'Oda bilgisi', hidden: true }, strip, feedB, nearB, legend, ban, card, wheel);

  // ---------- yarış sonucu ----------
  const rT = h('h2'), rB = h('tbody'), rW = h('p', { class: 'on-info' }), rBack = h('button', { type: 'button', class: 'main' }, 'Buluşmaya dön'), rAgain = h('button', { type: 'button' }, 'Tekrar yarış'); let resCb = {}, resN = 0;
  const res = h('section', { class: 'ui on-res', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Yarış sonucu', hidden: true }, h('div', null, rT, h('table', null, rB), rW, h('div', { class: 'on-rr' }, rBack, rAgain)));
  rBack.onclick = () => { const f = resCb.onBack; sfx(); endRes(); f?.(); }; rAgain.onclick = () => { const f = resCb.onAgain; sfx('go'); endRes(); f?.(); };
  function endRes() { if (res.hidden) return; res.hidden = true; if (res.contains(document.activeElement)) document.activeElement.blur(); hud(); }
  root.append(hudB, pan, res, full);

  // ---------- davranış ----------
  const mine = r => r.me && typeof r.me === 'object' ? r.me : r.players.find(p => p.me);
  const msg = e => cut(e?.message || 'Bağlantı kurulamadı', 90);
  const fail = (box, e) => { text(box, msg(e)); sfx('no'); };
  function readNick() {
    const v = nick.value.replace(NICK_BAD, '').trim(), ok = v.length >= 2; text(nickE, ok ? '' : 'En az 2 harflik bir takma ad yaz'); attr(nick, 'aria-invalid', !ok);
    if (!ok) { sfx('no'); if (screen !== 'menu') go('menu'); nick.focus(); return null; } nick.value = v; if (v !== me().nick) setNick(v); net.profile({ ...me(), nick: v }); return v;
  }
  async function work(btn, label, box, fn) { // aynı anda tek istek; düğme beklerken ne olduğunu yazar
    if (busy) return; busy = true; const old = btn.cloneNode(true).childNodes; btn.replaceChildren(label); btn.disabled = true; full.classList.add('busy'); text(box, '');
    try { return await fn(); } catch (e) { fail(box, e); return false; } finally { busy = false; full.classList.remove('busy'); btn.replaceChildren(...old); btn.disabled = false; sync(); }
  }
  function entered() { close(); resetHud(); inGame = true; hud(); sfx('go'); onEnterRoom(); }
  async function join(c, btn, row) {
    if (busy || !readNick()) return; c = cleanCode(c); if (c.length !== 5) { text(err, 'Kod 5 karakter olmalı'); sfx('no'); return code.focus(); }
    if (await work(btn, 'Giriliyor', err, async () => { await net.join(c); return true; }) && screen) entered(); else if (!row && screen) code.focus();
  }
  async function create() {
    const n = readNick(); if (busy || !n) return; try { localStorage.setItem(FK, JSON.stringify(F)); } catch { } const name = fName.value.replace(/\s+/g, ' ').trim().slice(0, 24) || `${n} buluşması`;
    if (await work(kurB, 'Kuruluyor', fErr, async () => { await net.create({ name, open: F.open, max: F.max, place: F.place, collide: F.collide }); return true; }) && screen) { entered(); invite(true); }
  }
  async function solo() { // onSolo verilirse odayı o kurar ve oyunu o başlatır
    if (busy || !readNick()) return;
    const ok = await work(soloB, 'Hazırlanıyor', err, async () => { if (onSolo) await onSolo(); else await net.create({ name: 'Deneme odası', open: false, max: 6, place: 'sahil', collide: false, test: true }); return true; }); if (!ok) return;
    if (onSolo) { close(); resetHud(); if (net.room) { inGame = true; hud(); } } else if (screen) entered();
  }
  function race() { const r = net.room; if (!r?.isHost) return; const o = { route, laps }; sfx('go'); net.startRace(o); showRoomPanel(false); onStartRace(o); }
  function exit() { sfx(); showRoomPanel(false); inGame = false; hud(); net.leave(); endRes(); banner(null); onLeaveRoom(); }
  async function copy(btn, box) { // sitede davet bağlantısı, başka yerde yalnızca kod
    const c = net.room?.code; if (!c) return; sfx();
    if (await copyText(link(c) || c)) { text(btn, 'Kopyalandı'); setTimeout(() => text(btn, COPY), 1800); }
    else { const g = getSelection(), q = document.createRange(); q.selectNodeContents(box); g.removeAllRanges(); g.addRange(q); toast('Seçtim, Ctrl+C ile kopyala'); }
  }
  async function share() { const c = net.room?.code; if (!c) return; sfx(); try { await navigator.share({ title: 'Slipside', text: 'Odama gel, birlikte sürelim.', url: link(c) }); } catch { } }
  const cleanCode = v => String(v).toUpperCase().replace(/İ/g, 'I').replace(/[^A-Z0-9]/g, '').slice(0, 5);
  code.addEventListener('input', () => { const at = code.selectionStart, v = cleanCode(code.value); if (v !== code.value) { code.value = v; code.setSelectionRange(at, at); } text(err, ''); });
  code.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData?.getData('text') || '').toUpperCase().replace(/İ/g, 'I'); code.value = (t.match(/(?<![\p{L}\p{N}])[A-Z0-9]{5}(?![\p{L}\p{N}])/gu) || []).at(-1) || cleanCode(t); text(err, ''); });
  code.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); join(code.value, codeB); } });
  nick.addEventListener('input', e => { if (e.isComposing) return; const v = nick.value.replace(NICK_BAD, ''); if (v !== nick.value) nick.value = v; if (v.trim().length >= 2) { text(nickE, ''); nick.removeAttribute('aria-invalid'); } });
  nick.addEventListener('change', () => { const v = nick.value.trim(); if (v.length >= 2) readNick(); }); nick.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (readNick()) newB.focus(); } });

  // menü çizimi: yalnızca değişen kısım yazılır
  let roomSig = '', carSig = '';
  function rooms() {
    const st = net.status, rs = (net.rooms() || []).slice(0, 40), sig = JSON.stringify([st, rs]); if (sig === roomSig) return; roomSig = sig;
    const at = document.activeElement, keep = list.contains(at) ? at.dataset.code : null, top = list.scrollTop;
    list.replaceChildren(...rs.map(r => {
      const n = int(r.n, 0, 99), max = int(r.max, 0, 99), fullUp = n >= max, inRace = r.mode === 'race', c = cut(r.code, 5), b = h('button', { type: 'button', 'data-code': c, disabled: fullUp, 'aria-label': `${fullUp ? 'Dolu' : 'Katıl'}: ${cut(r.name, 24)}`, onclick: () => join(c, b, 1) }, fullUp ? 'Dolu' : 'Katıl');
      const li = h('li', { onpointerenter: () => mark(r.place), onpointerleave: () => mark(null), onfocusin: () => mark(r.place), onfocusout: () => mark(null) }, h('div', null, h('b', null, cut(r.name, 24) || 'Adsız oda'), h('span', null, `${cut(r.host, 14) || 'Misafir'} kurdu, ${PLACE[r.place] || 'yeri belirsiz'}`)), h('span', { class: 'num on-n' }, `${n}/${max}`), h('span', { class: inRace ? 'on-mode yar' : 'on-mode' }, inRace ? 'Yarışta' : 'Buluşma'), b); return li;
    })); list.scrollTop = top; if (keep) (list.querySelector(`[data-code="${CSS.escape(keep)}"]:not(:disabled)`) || newB).focus();
    text(count, rs.length || ''); hide(list, !rs.length); hide(empty.parentNode, rs.length); const E = { baglaniyor: ['Odalar aranıyor', 'Bağlantı kuruluyor. Beklerken tek başına deneyebilirsin.'], yok: ['Bağlantı yok', 'Sayfayı yenile ya da tek başına dene.'] }[st] || ['Şu an açık oda yok', 'Haritadan bir otopark seç, odanı orada kur. Kurunca arkadaşlarını çağırırsın.']; hide(eMap, st === 'baglaniyor' || st === 'yok'); menu.classList.toggle('bos', !rs.length); text(empty.children[0], E[0]); text(empty.children[1], E[1]);
    for (const id in pin) { const n = rs.filter(r => r.place === id).length; hide(pin[id], !n); text(pin[id], `${SHORT[id]}, ${n} oda`); map.querySelector(`[data-lot=${id}]`).classList.toggle('var', !!n); }
  }
  const mark = p => { for (const l of LOTS) { map.querySelector(`[data-lot=${l.id}]`).classList.toggle('on', l.id === p); pin[l.id].classList.toggle('on', l.id === p); } };
  function sync() {
    const st = STATUS[net.status] ? net.status : 'yok', off = st === 'yok'; text(stat, STATUS[st]); attr(statBox, 'data-s', st); if (!busy) { newB.disabled = codeB.disabled = kurB.disabled = off; }
    if (!screen) return; rooms(); const p = me(), sig = p.id + p.b?.paint; if (sig !== carSig) { carSig = sig; myCar.replaceChildren(carArt(p.id, p.b?.paint)); text(myName, carName(p.id)); }
  }
  function go(s) {
    screen = s; hide(full, !s); hide(menu, s !== 'menu'); hide(kur, s !== 'kur'); if (!s) return; text(err, ''); text(fErr, ''); sync();
    if (s === 'kur') { if (!nameTouched) fName.value = `${nick.value.trim()} buluşması`.slice(0, 24); kurB.focus({ preventScroll: true }); } else (nick.value.trim().length < 2 ? nick : newB.disabled ? soloB : newB).focus({ preventScroll: true });
  }
  function open(s) { const p = me(); if (document.activeElement !== nick) nick.value = cut(p.nick, 14); if (p.nick?.length >= 2) net.profile(p); text(nickE, ''); nick.removeAttribute('aria-invalid'); showRoomPanel(false); go(s === 'kur' && net.status !== 'yok' && cleanNick(p.nick).length >= 2 ? 'kur' : 'menu'); hud(); }
  function close() { if (!screen) return; go(null); if (root.contains(document.activeElement)) document.activeElement.blur(); hud(); }
  function leaveMenu() { if (busy) net.leave(); sfx(); close(); onClose(); }

  // oda paneli
  let plSig = '';
  for (const id of RACES) { const b = h('button', { type: 'button', onclick: () => { route = id; sfx(); panel(); } }, routeArt(id), h('b', null, ROUTES[id].name)); b.val = id; pRoutes.append(b); }
  function panel() {
    const r = net.room; if (!panelOn || !r) return; const ps = r.players, m = mine(r), host = ps.find(p => p.host), inRace = r.mode === 'race', t = r.isHost ? tab : 'kisi';
    text(pName, cut(r.name, 24)); text(pCode, r.code); text(pInfo, `${PLACE[r.place] || ''}. ${r.open ? 'Herkese açık' : KOD}, çarpışma ${r.collide ? 'açık' : 'kapalı'}.`);
    hide(pHost, r.isHost); text(pHost, `Oda sahibi ${cut(host?.nick, 14) || 'belli değil'}. Yarışı ve yeri o seçer.`); hide(pTabs, !r.isHost); for (const b of pTabs.children) { attr(b, 'aria-pressed', b.val === t); if (b.val === 'kisi') text(b, `Oyuncular ${ps.length}/${r.max}`); }
    hide(pList, t !== 'kisi'); hide(pRace, t !== 'yaris'); hide(pSet, t !== 'ayar');
    const sig = JSON.stringify([r.mode, r.race?.n, ps.map(p => [p.peer, p.nick, p.id, p.b?.paint, p.me, p.host, p.ready, p.fin, p.stale])]);
    if (sig !== plSig) { plSig = sig; pList.replaceChildren(...ps.map(p => { const fin = inRace && p.fin && p.fin.n === r.race?.n ? p.fin : null, st = p.stale ? ['kop', 'Bağlantı koptu'] : fin ? ['haz', fin.ms == null ? 'Bitiremedi' : time(fin.ms)] : inRace ? ['', ''] : p.ready ? ['haz', 'Hazır'] : ['', '']; return h('li', { class: p.stale ? 'kop' : '' }, carArt(p.id, p.b?.paint), h('div', null, h('div', { class: 'on-nk' }, h('b', null, cut(p.nick, 14) || 'Misafir'), p.me && h('em', null, 'sen')), h('span', null, carName(p.id))), h('div', { class: 'on-mk' }, p.host && h('span', { class: 'on-hm' }, icon(WHEEL), 'Oda sahibi'), st[1] && h('span', { class: 'on-' + st[0] }, st[0] === 'haz' && !fin && icon(CHECK), st[1]))); })); }
    for (const b of pRoutes.children) { attr(b, 'aria-pressed', b.val === route); b.disabled = inRace; } for (const b of pLaps.children) b.disabled = inRace;
    text(pReady, inRace ? 'Yarış sürüyor. Bitirirsen herkes buluşmaya döner.' : `${ps.filter(p => p.ready).length}/${ps.length} oyuncu hazır. Hazır olmayanlar da yarışa girer.`); hide(raceB, inRace); hide(endB, !inRace);
    for (const b of pPlace.children) { attr(b, 'aria-pressed', b.val === r.place); b.disabled = inRace; } pCol.put(!!r.collide); colNote(pColN, r.collide); pOpen.put(!!r.open);
    attr(readyB, 'aria-pressed', !!m?.ready); text(readyB.lastChild, m?.ready ? 'Hazırsın, geri al' : 'Hazırım'); hide(readyB, inRace);
  }
  function showRoomPanel(v) {
    v = !!v && !!net.room && !screen && res.hidden; if (v === panelOn) return; panelOn = v; closeWheel(); hide(pan, !v); attr(strip, 'aria-expanded', v); hudB.classList.toggle('pan', v);
    if (v) { panel(); pan.focus({ preventScroll: true }); } else if (pan.contains(document.activeElement) || document.activeElement === strip) document.activeElement.blur();
  }

  // göstergeler
  let nearSig = '';
  function hud() {
    const r = net.room, on = !!r && inGame && !screen && res.hidden; hide(hudB, !on); if (!on) { if (panelOn) showRoomPanel(false); closeWheel(); return; }
    if (inGame && !card.hidden && (r.players.length > 1 || r.mode === 'race')) invite(false); text(sCode, r.code); text(sN, `${r.players.length}/${r.max}`); const inRace = r.mode === 'race'; hide(legend, inRace); if (inRace) { nearSig = ''; hide(nearB, true); }
  }
  function hudUpdate({ near } = {}) {
    if (!inGame && net.room && !screen) inGame = true; hud(); if (hudB.hidden || net.room.mode === 'race') return;
    if (!near || !near.b) { if (nearSig) { nearSig = ''; hide(nearB, true); } return; }
    const sig = near.peer + near.nick + near.id + JSON.stringify(near.b); if (sig === nearSig) return; nearSig = sig; const b = near.b;
    text(nN, cut(near.nick, 14) || 'Misafir'); text(nC, carName(near.id)); text(nS, int(near.style ?? style(b), 0, 99999));
    const parts = Object.keys(LOOK).filter(k => b[k] > 0 && LOOK[k].opts[b[k]]).sort((x, y) => LOOK[y].opts[b[y]].price - LOOK[x].opts[b[x]].price).slice(0, 5); nP.replaceChildren(...(parts.length ? parts.map(k => h('li', null, `${LOOK[k].label}: ${LOOK[k].opts[b[k]].name}`)) : [h('li', null, 'Fabrika çıkışı')])); hide(nearB, false);
  }
  function resetHud() { feedB.replaceChildren(); nearSig = ''; hide(nearB, true); banner(null); invite(false); plSig = ''; tab = 'kisi'; }
  function feed(t) { const p = h('p', null, cut(t, 80)); feedB.append(p); while (feedB.children.length > 3) feedB.firstChild.remove(); setTimeout(() => p.classList.add('git'), 5000); setTimeout(() => p.remove(), 5400); }
  function banner(t) { hide(ban, !t); if (t) text(ban, t); }

  // mesaj çarkı: T basılı tut, üstüne gel, bırak; ya da T'ye bas ve seç; ya da doğrudan 1–8
  let over = -1, tDown = 0, lastSay = 0;
  function closeWheel() { if (wheel.hidden) return; wheel.hidden = true; over = -1; if (wheel.contains(document.activeElement)) document.activeElement.blur(); }
  function say(i) { closeWheel(); const t = performance.now(); if (t - lastSay < 700) return; lastSay = t; net.emote(i); }

  // ---------- klavye ----------
  const typing = t => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable), inUi = t => t instanceof Node && root.contains(t);
  const eat = e => { e.preventDefault(); e.stopPropagation(); };
  addEventListener('keydown', e => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, modal = screen || !res.hidden;
    if (modal) { // tam ekran: oyun hiçbir tuş görmez
      if (c === 'Escape') { eat(e); if (e.repeat || busy) return; if (!screen) rBack.click(); else if (screen === 'kur') { sfx(); go('menu'); } else leaveMenu(); }
      else if (c === 'Tab') { const box = screen ? full : res, f = [...box.querySelectorAll('button,input')].filter(q => !q.disabled && q.offsetParent), i = f.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? f.length - 1 : -1) : i < 0 || i === f.length - 1 ? 0 : -1; if (n >= 0) { e.preventDefault(); f[n]?.focus(); } e.stopPropagation(); }
      else if (!inUi(e.target)) e.stopPropagation(); return;
    }
    if (!inGame || hudB.hidden || (typing(e.target) && !inUi(e.target))) return;
    if (c === 'Tab') { eat(e); if (!e.repeat) { sfx(); showRoomPanel(!panelOn); } return; }
    if (c === 'Escape' && (panelOn || !wheel.hidden)) { eat(e); if (!wheel.hidden) closeWheel(); else showRoomPanel(false); return; }
    if (c === 'KeyT') { eat(e); if (e.repeat) return; if (wheel.hidden) { wheel.hidden = false; tDown = performance.now(); } else { closeWheel(); tDown = 0; } return; }
    const d = /^(?:Digit|Numpad)([1-8])$/.exec(c); if (d) { eat(e); if (!e.repeat) say(d[1] - 1); return; }
    if (panelOn && inUi(e.target)) {
      if (c === 'Space') return e.preventDefault(); // el freni odadaki düğmeye basmasın; sürüş girdisine geçer
      const v = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[c]; if (!v) return; eat(e); const f = [...pan.querySelectorAll('button')].filter(q => !q.disabled && q.offsetParent), i = f.indexOf(document.activeElement); f[i < 0 ? (v > 0 ? 0 : f.length - 1) : (i + v + f.length) % f.length]?.focus();
    }
  }, true);
  full.addEventListener('keydown', e => e.stopPropagation()); res.addEventListener('keydown', e => e.stopPropagation());
  pan.addEventListener('keyup', e => { if (e.code === 'Space') e.preventDefault(); });
  addEventListener('keyup', e => { if (e.code !== 'KeyT' || !tDown) return; const held = performance.now() - tDown > 300; tDown = 0; if (held && !wheel.hidden) over >= 0 ? say(over) : closeWheel(); }, true);
  addEventListener('blur', () => { tDown = 0; closeWheel(); }); addEventListener('pointerdown', e => { if (!wheel.hidden && e.pointerType === 'touch' && !wheel.contains(e.target)) closeWheel(); });

  // ---------- yarış sonucu ----------
  // rows: [{ nick, id, ms, me }]. ms sayı: bitirdi, null: bitiremedi, undefined: hâlâ yolda. rows null ise kapanır; tekrar çağrılırsa tablo tazelenir.
  function results(rows, o = {}) {
    if (!rows) return endRes(); const first = res.hidden; if (first) showRoomPanel(false); resCb = o; resN = net.room?.race?.n || 0; const k = r => Number.isFinite(r.ms) ? r.ms : r.ms === undefined ? 1e12 : 1e13, l = [...rows].sort((a, b) => k(a) - k(b)), i = l.findIndex(r => r.me), m = l[i];
    text(rT, !m ? 'Yarış sonucu' : m.ms == null ? 'Bitiremedin' : i ? `${i + 1}. oldun` : 'Kazandın');
    rB.replaceChildren(...l.map((r, j) => h('tr', { class: r.me ? 'me' : '' }, h('td', { class: 'num' }, Number.isFinite(r.ms) ? `${j + 1}` : ''), h('td', null, cut(r.nick, 14) || 'Misafir'), h('td', null, r.id ? carName(r.id) : ''), h('td', { class: 'num' }, Number.isFinite(r.ms) ? time(r.ms) : r.ms === undefined ? 'Yolda' : 'Bitiremedi'))));
    const host = net.room?.players.find(p => p.host); hide(rAgain, !o.isHost); rAgain.disabled = !!o.wait; rAgain.title = o.wait ? 'Herkes bitirince açılır' : ''; hide(rW, o.isHost); text(rW, host ? `Yeni yarışı ${cut(host.nick, 14)} başlatır.` : 'Yeni yarışı oda sahibi başlatır.'); hide(res, false); hud(); if (first) rBack.focus({ preventScroll: true });
  }

  // ---------- ağ olayları ----------
  net.on('status', sync); net.on('rooms', () => { if (screen) sync(); });
  net.on('room', () => { const r = net.room; if (!r) { inGame = false; endRes(); banner(null); invite(false); } else if (!res.hidden && r.race && r.race.n > resN && r.mode === 'race') endRes(); hud(); panel(); });
  if (SITE) net.on('room', () => { const r = net.room, want = r && !r.test ? link(r.code) : location.origin + '/'; if (want && location.origin + location.pathname !== want) try { history.replaceState(null, '', want + location.search); } catch { } }); // yenileyince aynı odanın daveti açılır
  net.on('joined', p => { if (net.room && inGame) feed(`${cut(p?.nick, 14) || 'Misafir'} geldi`); }); net.on('left', p => { if (net.room && inGame) feed(`${cut(p?.nick, 14) || 'Misafir'} ayrıldı`); });
  sync();
  return { open, close, get isOpen() { return !!screen; }, get panelOpen() { return panelOn; }, showRoomPanel, toggleWheel() { if (hudB.hidden) return; sfx(); tDown = 0; if (wheel.hidden) wheel.hidden = false; else closeWheel(); }, hudUpdate, setInGame(v) { inGame = !!v; hud(); }, results, banner, feed, el: root };
}
