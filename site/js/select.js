// Garaj arayüzü: araç seçme ekranı ve modifiye ekranı. Sahne, kamera ve 3B araç main.js'te kalır.
import { CARS, PERF, LOOK, COLORS, PALETTE, DRIVE, newBuild, spec, why, style } from './data.js';
import { measure } from './physics.js';

const ALL = { ...PERF, ...LOOK }, IDS = Object.keys(CARS), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const calm = matchMedia('(prefers-reduced-motion:reduce)');

// --- modifiye grupları; burada adı geçmeyen yeni parça kendiliğinden ilk gruplara eklenir ---
const GROUPS = {
  perf:  { label: 'Performans', keys: ['engine', 'turbo', 'nitro', 'gearbox', 'ratio', 'drive', 'susp', 'brakes', 'weight'] },
  body:  { label: 'Gövde', keys: ['front', 'rear', 'skirt', 'wide', 'hood', 'spoiler', 'exhaust'] },
  wheel: { label: 'Jant ve lastik', keys: ['rim', 'rimSize', 'rimColor', 'tires', 'caliper', 'camber'] },
  skin:  { label: 'Boya ve kaplama', keys: ['paint', 'finish', 'vinyl', 'vinylColor', 'tint'] },
  glow:  { label: 'Işık ve efekt', keys: ['light', 'neon', 'neonColor', 'smoke', 'nitroColor'] },
  plate: { label: 'Plaka', keys: ['plate'] }
};
{ const seen = new Set(Object.values(GROUPS).flatMap(g => g.keys)); for (const [src, g] of [[PERF, 'perf'], [LOOK, 'body'], [COLORS, 'skin']]) for (const k in src) if (!seen.has(k)) GROUPS[g].keys.push(k); }
const G = Object.keys(GROUPS), groupOf = k => G.find(g => GROUPS[g].keys.includes(k)), label = k => ALL[k]?.label || COLORS[k] || 'Plaka';

// --- çizgi simgeler: gövde parçalarında araç soluk, parça parlak ---
const W1 = '<circle cx="12" cy="20" r="3.6"/><circle cx="36" cy="20" r="3.6"/>', CAR = `<path d="M8.4 20H3v-5l2-2.500 8-1.500 6-5.500h9l7 5.500 8 2 2 3v4h-5.400M15.600 20h16.800"/>${W1}`;
const on = (d, extra = '') => `<g opacity=".45">${CAR}</g><path class="hi" d="${d}"${extra}/>`, disc = '<circle cx="24" cy="14" r="11"/>';
const ICON = {
  perf: '<path d="M14 23a12.500 12.500 0 1 1 20 0M24 16l6-7M14.500 15h2M24 5v2M31.500 15h2"/><circle cx="24" cy="16" r="1.600"/>', body: CAR, wheel: disc + '<circle cx="24" cy="14" r="2.500"/><path d="M24 11.500V3M26.400 13.200l8-2.600M25.500 16l5 7M22.500 16l-5 7M21.600 13.200l-8-2.600"/>',
  skin: '<path d="M18 11h12v14H18zM20 11V8h8v3M22.500 8V5h3v3M18 16h12M31 4h3M31 7h5M35 1.500h3"/>', glow: '<path d="M22 5h-4a9 9 0 0 0 0 18h4zM27 8l11-3M27 14h12M27 20l11 3"/>', plate: '<path d="M5 7.500h38v13H5zM10.500 7.500v13M15 11.500v5M18 11.500v5M23 11.500h3.500v5H23zM31 11.500v5M34 11.500v5M37.500 11.500v5"/>',
  engine: '<path d="M14 11h5V8h10v3h4l3 4v7h-5l-2 2.500H18L15 21h-1zM14 16h-4M10 12v8M24 8V4M20 4h8"/>', turbo: '<circle cx="21" cy="16" r="8"/><circle cx="21" cy="16" r="2.500"/><path d="M21 8h15v6h-7.300M21 13.500l2-3.500M23.200 17.200l3.800 1M19 17.500l-2.500 3"/>', nitro: '<path d="M14 8h14c4 0 5 3 5 6s-1 6-5 6H14c-3 0-4-3-4-6s1-6 4-6zM33 14h4M37 10.500v7M17 8v12M21 8v12"/>',
  gearbox: '<path d="M14 7v14M24 7v14M34 7v14M14 14h20"/><circle cx="14" cy="6" r="2.400" class="hi"/>', ratio: '<circle cx="17" cy="14" r="9" stroke-dasharray="3 1.700"/><circle cx="17" cy="14" r="3"/><circle cx="33" cy="14" r="5.500" stroke-dasharray="2.600 1.700"/><circle cx="33" cy="14" r="1.500"/>', drive: '<path d="M14 5v18M34 5v18M14 14h20"/><path class="hi" d="M10 5h8M10 23h8M30 5h8M30 23h8" stroke-width="4"/>',
  susp: '<path d="M24 1.500V5M17 6l14 3.200-14 3.200 14 3.200-14 3.200L31 22M24 22.500v4M18 5h12M18 23h12"/>', brakes: disc + '<circle cx="24" cy="14" r="3"/><path class="hi" d="M32 6.500a11 11 0 0 1 2.600 10" stroke-width="4.500"/>', weight: '<circle cx="24" cy="6.500" r="3.500"/><path d="M19 10h10l4 14H15zM21 17.500h6"/>',
  front: on('M39.600 20H45v-4l-2-3'), rear: on('M8.400 20H3v-5l2-2.500'), skirt: on('M15.600 21h16.800'), wide: on('M6.500 20a5.500 5.500 0 0 1 11 0M30.500 20a5.500 5.500 0 0 1 11 0'), hood: on('M35 11l8 2M37 11l1.500-2.500H41l1 4'), spoiler: on('M1.500 7.500H10M6.500 7.500v4.500'), exhaust: on('M8.500 23.500H4M1.500 21.500v0M1 24.500v0', ' stroke-width="2.600"'),
  rim: '<circle cx="24" cy="14" r="11"/><circle cx="24" cy="14" r="8"/><path d="M24 14V6M24 14l7.600-2.500M24 14l4.700 6.500M24 14l-4.700 6.500M24 14l-7.600-2.500"/>', rimSize: disc + '<path class="hi" d="M17 14h14M19.500 11.500L17 14l2.500 2.500M28.500 11.500L31 14l-2.500 2.500"/>', tires: '<circle cx="24" cy="14" r="11.500" stroke-width="3.600" stroke-dasharray="2.600 1.400"/><circle cx="24" cy="14" r="6.500"/>', camber: '<path d="M11 4h5l-4 20H7zM37 4h-5l4 20h5zM14 14h20"/>',
  finish: on('M30 1v7M26.500 4.500h7M38 5v4M36 7h4'), vinyl: on('M5 16l12-1 25 1.500M9 18l10-.5'), tint: on('M16 11l4.500-4H27l5 4z', ' style="fill:currentColor"'), neon: on('M7 26.500h34', ' stroke-width="2.600"')
};
const icon = k => `<svg class="ic" viewBox="0 0 48 28" aria-hidden="true">${ICON[k] || ICON.body}</svg>`;

// --- araç yan görünüşü: doğrudan gövde verisinden, hepsi aynı ölçekte, burun sağda ---
const SX = Math.max(...IDS.flatMap(i => [CARS[i].body.front, -CARS[i].body.rear])) + .06, SH = Math.max(...IDS.flatMap(i => CARS[i].body.roof.map(p => p[1]))) + .06;
const lerpY = (pts, x) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < x) i++; const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1); };
function side(id, paint) {
  const c = CARS[id], q = c.body, P = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${(SH - y).toFixed(3)}`).join('') + 'Z', [g0, g1] = q.glassX, xs = [g0, ...q.roof.map(p => p[0]).filter(x => x > g0 && x < g1), g1], wr = q.wheelR, y = SH - wr;
  const body = [[q.rear + .05, q.sill], ...q.top, [q.front - .05, q.sill]], glass = [...xs.map(x => [x, Math.max(lerpY(q.roof, x) - .07, lerpY(q.top, x) + .03)]), [g1, lerpY(q.top, g1) + .02], [g0, lerpY(q.top, g0) + .02]];
  return `<svg viewBox="${-SX} 0 ${2 * SX} ${SH}" aria-hidden="true"><g fill="${paint}" stroke="#a3afb6" stroke-width=".03" stroke-linejoin="round"><path d="${P(q.roof)}"/><path d="${P(body)}"/></g><path d="${P(glass)}" fill="#0b0f12"/>${(q.pillars || []).map(x => `<path d="M${x} ${SH - lerpY(q.roof, x)}V${SH - lerpY(q.top, x)}" stroke="${paint}" stroke-width=".07"/>`).join('')}${[c.a, -c.b].map(x => `<circle cx="${x}" cy="${y}" r="${wr * 1.12}" fill="#0b0f12"/><circle cx="${x}" cy="${y}" r="${wr * .62}" fill="#a3afb6"/><circle cx="${x}" cy="${y}" r="${wr * .2}" fill="#0b0f12"/>`).join('')}</svg>`;
}

// st: { car, cat, pick } main.js'teki değişkenlere bağlı; build(): 3B aracı yeniler; look(): kamerayı ui.view()'a gönderir
export function createGarageUi({ $, sv, st, save, toast, snd, money, esc, B, preview, owns, build, paintLive, look, setCar, flash, active }) {
  const root = $('garage'); let step = 'select', lv = 0, grp = 'perf', from = null, ret = null;
  const memo = new Map(), meas = b => { const s = spec(st.car, b), k = JSON.stringify(s); if (!memo.has(k)) memo.set(k, measure(s)); return memo.get(k); };
  const drv = b => { const s = spec(st.car, b); return DRIVE[s.rwd ? 'RWD' : s.awd ? 'AWD' : 'FWD']; }, dec = (v, n) => v.toFixed(n).replace('.', ',');
  const ROWS = [['Son hız', m => m.top, 150, 290, v => `${v.toFixed(0)} km/sa`, 1], ['0-100', m => m.t100, 9, 2, v => `${dec(v, 1)} sn`, -1], ['Tutuş', m => m.grip, .8, 1.7, v => `${dec(v, 2)} g`, 1], ['Drift', m => m.drift, .55, 1.65, v => (v * 60).toFixed(0), 1], ['Ağırlık', (m, b) => spec(st.car, b).mass, 2300, 700, v => `${v.toFixed(0)} kg`, -1]];

  function stats() {
    const b0 = B(), b1 = preview(), a = meas(b0), b = meas(b1);
    $('stats').innerHTML = ROWS.slice(0, step === 'select' ? 4 : 5).map(([n, get, lo, hi, f, d]) => { const x = get(a, b0), y = get(b, b1), p = v => clamp((v - lo) / (hi - lo), .03, 1) * 100, df = f(x) !== f(y), c = (y - x) * d > 0 ? 'up' : 'dn'; return `<div class="st"><span>${n}</span><b class="num">${df ? `<s>${f(x)}</s><em class="${c}">${f(y)}</em>` : f(y)}</b><div>${df ? `<i class="${c}" style="width:${Math.max(p(x), p(y))}%"></i>` : ''}<i style="width:${Math.min(p(x), p(y))}%"></i></div></div>`; }).join('');
    const s0 = style(b0), s1 = style(b1); $('gstyle').innerHTML = `Tarz <b>${s1}</b>${s1 !== s0 ? `<em class="${s1 > s0 ? 'up' : 'dn'}">${s1 > s0 ? '+' : '−'}${Math.abs(s1 - s0)}</em>` : ''}`;
  }
  function head() {
    const c = CARS[st.car]; $('cname').textContent = c.name; $('cdesc').textContent = c.desc; $('cash').textContent = money(sv.cash);
    $('cfacts').innerHTML = (step === 'select' ? [['Sınıf', c.tag], ['Çekiş', drv(B())], ['Motor', c.engine], ['Yıl', c.year]] : [['Sınıf', c.tag], ['Çekiş', drv(preview())]]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  }
  function strip() {
    const l = $('lane'); if (!l.children.length) l.innerHTML = IDS.map(id => `<button class="bay" data-id="${id}" aria-label="${esc(CARS[id].name)}"><span></span><b>${esc(CARS[id].name.split(' ')[0])}</b></button>`).join('');
    for (const e of l.children) { const id = e.dataset.id, p = sv.builds[id].paint, is = id === st.car; if (e.paint !== p) { e.paint = p; e.firstChild.innerHTML = side(id, esc(p)); } e.setAttribute('aria-pressed', is); if (is) l.scrollLeft = e.offsetLeft - (l.clientWidth - e.offsetWidth) / 2; }
  }
  function options() {
    const o = $('opts'), b = B(), cat = st.cat, pick = st.pick; let h = '';
    if (COLORS[cat]) h = PALETTE.map(p => `<button class="sw" data-p="${p}" style="background:${p}" aria-label="Renk ${p}" aria-pressed="${b[cat] === p}"></button>`).join('') + `<label class="hit own">Özel renk<input type="color" id="cp" value="${esc(b[cat])}"></label>`;
    else if (cat === 'plate') h = `<label class="hit own">Plaka yazısı<input type="text" id="pl" maxlength="10" value="${esc(b.plate)}" autocomplete="off" spellcheck="false"></label>`;
    else h = ALL[cat].opts.map((q, i) => { const w = why(st.car, b, cat, i), is = b[cat] === i; return `<button class="o ${w ? 'no' : ''}" data-i="${i}" aria-pressed="${(pick ?? b[cat]) === i}"><b>${q.name}</b><span>${w || q.info}</span><u class="${is || owns(cat, i) ? 'ok' : ''}">${is ? 'Takılı' : w ? '' : owns(cat, i) ? 'Sende var' : money(q.price)}</u></button>`; }).join('');
    o.innerHTML = h; const cp = $('cp'), pl = $('pl');
    if (cp) { cp.oninput = () => { b[cat] = cp.value; paintLive(); }; cp.onchange = () => { build(); save(); options(); }; }
    if (pl) pl.onchange = () => { b.plate = pl.value.trim().toLocaleUpperCase('tr-TR') || '34 GECE 34'; pl.value = b.plate; build(); save(); };
    buyBtn();
  }
  function buyBtn() {
    const bb = $('buy'), i = st.pick, b = B(), w = i !== null && why(st.car, b, st.cat, i); bb.hidden = i === null || i === b[st.cat]; if (bb.hidden) return;
    const pr = owns(st.cat, i) ? 0 : ALL[st.cat].opts[i].price; bb.disabled = !!w || pr > sv.cash; bb.textContent = w ? 'Uyumsuz parça' : pr > sv.cash ? `${money(pr - sv.cash)} eksik` : pr ? `Satın al, ${money(pr)}` : 'Tak';
  }
  const val = k => { const b = B(); return ALL[k] ? ALL[k].opts[b[k]].name : k === 'plate' ? b.plate : ''; }, chip = k => `<i class="chip" style="background:${esc(B()[k])}"></i>`;
  const fitted = g => { const n = GROUPS[g].keys.filter(k => ALL[k] && B()[k]).length; return g === 'plate' ? B().plate : n ? `${n} parça takılı` : GROUPS[g].keys.some(k => COLORS[k] && B()[k] !== newBuild(st.car)[k]) ? 'Renk değişti' : 'Fabrika çıkışı'; };
  function tiles() {
    const c = $('cats'), ks = lv ? GROUPS[grp].keys : G; c.hidden = lv === 2; c.dataset.lv = lv; $('opts').hidden = lv < 2; if (lv === 2) return;
    c.innerHTML = ks.map(k => `<button class="tile" data-${lv ? 'c' : 'g'}="${k}">${lv && COLORS[k] ? chip(k) : icon(k)}<b>${lv ? label(k) : GROUPS[k].label}</b><span>${esc(lv ? val(k) : fitted(k))}</span></button>`).join('');
  }
  function crumb() {
    const g = GROUPS[grp], solo = g.keys.length === 1; $('gup').hidden = !lv; $('gwhere').innerHTML = !lv ? 'Modifiye' : lv === 1 || solo ? g.label : `<button data-lv="1">${g.label}</button><i>/</i>${label(st.cat)}`;
    $('ghint').hidden = !!lv; $('gtabs').hidden = !lv; $('gtabs').innerHTML = !lv ? '' : G.map(k => `<button data-g="${k}" aria-label="${GROUPS[k].label}" title="${GROUPS[k].label}" aria-pressed="${k === grp}">${icon(k)}</button>`).join('');
  }
  function acts() { for (const i of ['race', 'onlineb', 'test']) $(i).hidden = !!ret; $('gret').hidden = !ret; if (ret) $('gret').textContent = ret[0]; }
  function render() { root.dataset.step = step; root.dataset.lv = lv; acts(); head(); stats(); if (step === 'select') { $('buy').hidden = true; strip(); } else { crumb(); tiles(); if (lv === 2) options(); else $('buy').hidden = true; } }

  // --- gezinme ---
  const drop = () => { if (st.pick !== null) { st.pick = null; build(); } }, items = () => [...(step === 'select' ? $('lane') : lv === 2 ? $('opts') : $('cats')).querySelectorAll(step === 'select' ? '.bay' : 'button,input')];
  const current = l => l.find(e => step === 'select' ? e.dataset.id === st.car : lv === 2 ? e.getAttribute('aria-pressed') === 'true' : (e.dataset.c || e.dataset.g) === (lv ? st.cat : grp)) || l[0];
  const focus = () => { const e = current(items()); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  function level(n) { drop(); lv = n; if (n === 2) grp = groupOf(st.cat); render(); look(); focus(); }
  function group(g) { grp = g; const k = GROUPS[g].keys; if (!k.includes(st.cat)) st.cat = k[0]; level(k.length === 1 ? 2 : 1); }
  function open(s) { drop(); if (s === 'select' && step === 'mod') from = st.car; else from = null; step = s; lv = 0; render(); look(); }
  function choose() { snd.start(); snd.ui('go'); open('mod'); flash(); focus(); }
  function up() {
    snd.ui(); if (step === 'select') { if (!from) return; const id = from; if (id !== st.car) setCar(id, 1); open('mod'); return focus(); }
    if (!lv) { open('select'); return focus(); } level(lv === 2 && GROUPS[grp].keys.length > 1 ? 1 : 0);
  }
  const swap = d => { const i = IDS.indexOf(st.car); setCar(IDS[(i + d + IDS.length) % IDS.length], d); if ($('lane').contains(document.activeElement)) focus(); };
  function sibling(d) { snd.ui(); if (lv === 1) { const i = G.indexOf(grp) + d; return group(G[(i + G.length) % G.length]); } const k = GROUPS[grp].keys; st.cat = k[(k.indexOf(st.cat) + d + k.length) % k.length]; level(2); }
  function choice(i) {
    const cat = st.cat, w = why(st.car, B(), cat, i); snd.ui(w ? 'no' : ''); st.pick = i === B()[cat] ? null : i;
    if ((LOOK[cat] || ['tires', 'susp', 'brakes'].includes(cat)) && !(w && cat === 'spoiler')) build();
    for (const e of $('opts').children) e.setAttribute('aria-pressed', +e.dataset.i === i); buyBtn(); stats(); head();
  }
  function install() {
    const i = st.pick, b = B(), cat = st.cat; if (i === null || why(st.car, b, cat, i)) return snd.ui('no');
    if (!owns(cat, i)) { const p = ALL[cat].opts[i].price; if (p > sv.cash) return snd.ui('no'); sv.cash -= p; }
    const o = sv.own[st.car][cat] ||= []; for (const q of [i, b[cat]]) if (q && !o.includes(q)) o.push(q); b[cat] = i; st.pick = null; snd.ui('buy'); save(); build(); render(); focus();
  }
  function color(p) {
    const cat = st.cat, b = B(); b[cat] = p; snd.ui(); build(); save(); const f = $('opts').contains(document.activeElement); options(); if (f) focus();
    if (cat === 'vinylColor' && !b.vinyl) toast('Önce bir kaplama seç'); if (cat === 'neonColor' && !b.neon) toast('Önce alt neon tak'); if (cat === 'smoke') toast('Drift dumanın bu renk olacak'); if (cat === 'nitroColor') toast('Nitro alevin ve kanatların bu renk olacak');
  }
  const hit = (id, f) => $(id).onclick = e => { const t = e.target.closest('button'); if (t) f(t, t.dataset); };
  hit('lane', (t, d) => { const i = IDS.indexOf(d.id) - IDS.indexOf(st.car); if (i) setCar(d.id, Math.sign(i)); }); $('lane').ondblclick = e => e.target.closest('.bay') && choose();
  hit('cats', (t, d) => { snd.ui(); if (d.g) group(d.g); else { st.cat = d.c; level(2); } }); hit('gtabs', (t, d) => { snd.ui(); group(d.g); }); hit('gwhere', () => { snd.ui(); level(1); }); hit('opts', (t, d) => d.p ? color(d.p) : choice(+d.i));
  $('buy').onclick = install; $('prev').onclick = () => swap(-1); $('nextc').onclick = () => swap(1); $('pickcar').onclick = choose; $('gup').onclick = up; $('gchange').onclick = () => { snd.ui(); open('select'); }; $('gret').onclick = () => { snd.ui('go'); drop(); ret?.[1](); };
  let wt = 0; const wheel = d => { const n = performance.now(); if (Math.abs(d) < 4 || n - wt < 200) return; wt = n; swap(Math.sign(d)); }; $('lane').addEventListener('wheel', e => { e.preventDefault(); wheel(e.deltaY || e.deltaX); }, { passive: false }); $('opts').addEventListener('wheel', e => { $('opts').scrollLeft += e.deltaY; }, { passive: true });

  // Garajda tuşlar burada kalır, sürüş girdisine geçmez (yakalama aşaması input.js'ten önce çalışır).
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Enter: 'ok', NumpadEnter: 'ok', Escape: 'up', Backspace: 'up' };
  addEventListener('keydown', e => {
    const t = e.target, own = t === window || t === document.body || root.contains(t); if (!active() || !own || e.ctrlKey || e.metaKey || e.altKey) return;
    const text = t.id === 'pl', k = KEYS[e.code]; if (text && k !== 'ok' && e.code !== 'Escape') return; if (!k) return; e.stopPropagation();
    if (k === 'up') { e.preventDefault(); if (text) t.blur(); if (!e.repeat) up(); return; }
    const l = items(), at = l.indexOf(t);
    if (k === 'ok') { if (text) return t.blur(); if (at < 0 && t.tagName === 'BUTTON' || t.id === 'cp') return; e.preventDefault(); if (e.repeat) return; if (step === 'select') choose(); else if (at < 0) focus(); else if (lv === 2 && t.dataset.i && st.pick === +t.dataset.i) install(); else t.click(); return; }
    e.preventDefault(); const v = k === 'l' || k === 'u' ? -1 : 1;
    if (step === 'select') { if (k === 'l' || k === 'r') { swap(v); focus(); } return; }
    if (k === 'u' || k === 'd') { if (lv) sibling(v); return; }
    const n = l[at < 0 ? l.indexOf(current(l)) : (at + v + l.length) % l.length]; if (!n) return; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (lv === 2 && n.dataset.i) choice(+n.dataset.i);
  }, true);

  // panellerin boş bıraktığı alan (piksel): kamera aracı buraya ortalar
  function free() { const r = $('gside').getBoundingClientRect(), d = $('dock').getBoundingClientRect(), h = $('ghead').getBoundingClientRect(); return { x0: 0, x1: r.left, y0: step === 'select' ? h.top + h.height * .72 : h.bottom, y1: d.top }; }
  return {
    render, open, up, swap, wheel, free, get step() { return step; }, get key() { return step === 'select' ? 'select' : lv === 2 ? st.cat : lv ? grp : ''; },
    part(k) { st.cat = k; step = 'mod'; lv = 2; grp = groupOf(k); },
    giveReturn(l, fn) { ret = l ? [l, fn] : null; acts(); },
    swapped() { if (!calm.matches) $('cname').animate([{ transform: 'translateX(-22px)', opacity: 0 }, {}], { duration: 170, easing: 'ease-out' }); }
  };
}
