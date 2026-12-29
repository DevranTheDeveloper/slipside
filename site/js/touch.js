// Dokunmatik sürüş: sol başparmak direksiyon, sağ başparmak pedallar. input.js'e bir kaynak ekler, tuşları tap ve hold ile çalıştırır.
// Dokunmatik arayüz ilk dokunuşta açılır, klavye ya da oyun kolu kullanılınca kapanır (html.touch sınıfı).
import { sources, tap, hold } from './input.js';

const html = document.documentElement, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const alone = () => navigator.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
export const isTouch = () => html.classList.contains('touch');
const setTouch = v => { if (isTouch() !== v) { html.classList.toggle('touch', v); dispatchEvent(new Event('resize')); } };
if (matchMedia('(any-pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) html.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); }, true);
addEventListener('keydown', e => { if (e.isTrusted && e.code && e.target.tagName !== 'INPUT') setTouch(false); }, true);

const P = (d, o = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" ${o}/></svg>`;
const IC = {
  pause: P('M8 5v14M16 5v14', 'stroke-width="3.500"'), cam: P('M3 7.500h11v9H3zM14 11l7-3.500v9L14 13'), reset: P('M4 12a8 8 0 1 0 2.700-6M4 4v5h5'), horn: P('M4 10v4h3l8 4V6l-8 4ZM18.500 9.500a4 4 0 0 1 0 5'), look: P('M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z M12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600Z'), chat: P('M4 5h16v11H11l-5 4v-4H4z'),
  l: P('M15 4l-8 8 8 8', 'stroke-width="3"'), r: P('M9 4l8 8-8 8', 'stroke-width="3"'), up: P('M5 15l7-7 7 7', 'stroke-width="3"'), down: P('M5 9l7 7 7-7', 'stroke-width="3"')
};
const btn = (k, cls, body, label) => `<div class="tb ${cls}" data-b="${k}" role="button" aria-label="${label}">${body}</div>`, util = (attr, ic, label, cls = '') => `<div class="tu ${cls}" ${attr} role="button" aria-label="${label}">${IC[ic]}</div>`;

// o: { $, sv, save, snd, toast, mode(), race(), ui(), pause(), pinch(oran), resize() }
export function createTouch(o) {
  const { $, sv, save, snd } = o, S = sv.touch = { steer: 'pad', sens: 50, auto: false, buzz: true, ...sv.touch };
  const root = document.createElement('section'); root.id = 'touch'; root.className = 'ui'; root.hidden = true; root.setAttribute('aria-label', 'Dokunmatik kontroller');
  root.innerHTML = `<div id="tpad"><i class="halka"><i class="topuz"></i></i><span>Sürükle, dön</span></div>
    <div id="tyon">${btn('l', 'yon', IC.l, 'Sola')}${btn('r', 'yon', IC.r, 'Sağa')}</div>
    <div id="tsag">${btn('el', 'el', '<b>Drift</b>', 'El freni, drift')}${btn('n', 'n', '<u></u><b>Nitro</b>', 'Nitro')}${btn('fren', 'fren', '<b>Fren</b>', 'Fren')}${btn('gaz', 'gaz', '<b>Gaz</b>', 'Gaz')}</div>
    <div id="tvites">${util('data-t="KeyE"', 'up', 'Vites artır')}${util('data-t="KeyQ"', 'down', 'Vites düşür')}</div>
    <div id="tust"><div>${util('data-a="pause"', 'pause', 'Menü')}${util('data-t="KeyC"', 'cam', 'Kamera')}${util('data-t="KeyR"', 'reset', 'Yola dön')}</div><div class="gez">${util('data-h="KeyH"', 'horn', 'Korna')}${util('data-t="KeyV"', 'look', 'Yandaki araca bak')}${util('data-a="chat"', 'chat', 'Mesaj', 'oda')}</div></div>`;
  $('hud').after(root); const pad = $('tpad'), ring = pad.firstElementChild, knob = ring.firstElementChild, btns = [...root.querySelectorAll('.tb')], nb = root.querySelector('.tb.n'), rot = document.createElement('div');
  rot.id = 'dik'; rot.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 8h20v36H22zM29 39h6"/><path class="ok" d="M8 40c2 9 9 15 18 16M26 56l-6-5M26 56l-7 3"/></svg><h2>Telefonu yan çevir</h2><p>Dönmüyorsa ekran döndürme kilidini kapat.</p>'; document.body.append(rot);
  const buzz = ms => { if (S.buzz) try { navigator.vibrate?.(ms); } catch { } };

  // --- parmaklar --- kimlik → { k: 'yon' | düğme adı | 'tus', … }. Yakalama sayesinde parmak düğmeden taşsa da takip edilir.
  const fing = new Map(), down = k => { for (const f of fing.values()) if (f.k === k) return true; return false; };
  const range = () => 92 - S.sens * .64;                                      // tam direksiyon için gereken piksel: 92 (sakin) - 28 (keskin)
  const paint = () => { for (const b of btns) b.classList.toggle('bas', down(b.dataset.b)); };
  function knobAt(f) { ring.style.transform = f ? `translate(${f.x0}px,${f.y0}px)` : ''; knob.style.transform = f ? `translateX(${clamp((f.x - f.x0) / range(), -1, 1) * 34}px)` : ''; pad.classList.toggle('bas', !!f); }
  // Parmak pedallar arasında kayabilir: en son üstünde olduğu düğme geçerli kalır.
  const at = (x, y, set) => set.find(b => { const r = b.getBoundingClientRect(); return r.width && x > r.left - 5 && x < r.right + 5 && y > r.top - 5 && y < r.bottom + 5; });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); snd.start(); const u = e.target.closest('.tu'), b = e.target.closest('.tb');
    try { e.target.setPointerCapture(e.pointerId); } catch { }
    if (u) { const d = u.dataset; buzz(8); u.classList.add('bas'); fing.set(e.pointerId, { k: 'tus', u }); if (d.t) tap(d.t); else if (d.h) hold(d.h, true); return; }
    if (b) { buzz(8); fing.set(e.pointerId, { k: b.dataset.b, set: btns.filter(q => q.parentNode === b.parentNode) }); return paint(); }
    if (e.target.closest('#tpad') && !down('yon')) { const q = pad.getBoundingClientRect(), f = { k: 'yon', x0: e.clientX - q.left, y0: e.clientY - q.top, x: e.clientX - q.left, ox: q.left }; fing.set(e.pointerId, f); knobAt(f); }
  });
  root.addEventListener('pointermove', e => {
    const f = fing.get(e.pointerId); if (!f) return;
    if (f.k === 'yon') { const R = range(); f.x = e.clientX - f.ox; if (f.x - f.x0 > R) f.x0 = f.x - R; else if (f.x0 - f.x > R) f.x0 = f.x + R; knobAt(f); } // merkez parmağı izler: ters yöne dönüş gecikmez
    else if (f.set) { const b = at(e.clientX, e.clientY, f.set); if (b && b.dataset.b !== f.k) { f.k = b.dataset.b; buzz(6); paint(); } }
  });
  function lift(id, ok) {
    const f = fing.get(id); if (!f) return; fing.delete(id); if (f.k === 'yon') return knobAt(null); if (!f.u) return paint();
    f.u.classList.remove('bas'); const d = f.u.dataset; if (d.h) hold(d.h, false); if (ok && d.a === 'pause') o.pause(); if (ok && d.a === 'chat') o.ui()?.toggleWheel();
  }
  root.addEventListener('pointerup', e => lift(e.pointerId, true)); for (const n of ['pointercancel', 'lostpointercapture']) root.addEventListener(n, e => lift(e.pointerId, false));
  const release = () => { for (const id of [...fing.keys()]) lift(id, false); }; addEventListener('blur', release);
  root.addEventListener('touchstart', e => e.preventDefault(), { passive: false });       // uzun basma menüsü ve çift dokunma yakınlaştırması
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault()); document.addEventListener('contextmenu', e => { if (isTouch() && e.target.tagName !== 'INPUT') e.preventDefault(); });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); $('park').addEventListener('pointerdown', e => { if (!isTouch()) return; e.preventDefault(); buzz(12); tap('KeyP'); });

  // --- iki parmakla yakınlaştırma (garaj ve araca bakış) ---
  let gap = 0; const G = $('gl'), dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  G.addEventListener('touchstart', e => { if (e.touches.length === 2) gap = dist(e.touches); }, { passive: true }); G.addEventListener('touchmove', e => { if (e.touches.length !== 2 || !gap) return; const d = dist(e.touches); o.pinch(gap / d); gap = d; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) G.addEventListener(n, e => { if (e.touches.length < 2) gap = 0; });

  // --- telefonu eğerek yön verme --- yerçekiminin ekrandaki yanal payı, telefonun yüzü ne kadar yatık olursa olsun aynı kalır
  let roll = null, granted = false; const rad = Math.PI / 180, listen = () => { if (!granted) { granted = true; addEventListener('deviceorientation', e => { if (e.gamma === null) return; const b = e.beta * rad, g = e.gamma * rad, a = (screen.orientation?.angle ?? window.orientation ?? 0) * rad, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b); roll = Math.asin(clamp(-(x * Math.cos(a) - y * Math.sin(a)), -1, 1)) / rad; }); } };
  async function tilt() { // iOS izni yalnızca dokunuşun içinde verir
    const D = window.DeviceOrientationEvent; if (!D) return false; try { if (D.requestPermission && !granted && await D.requestPermission() !== 'granted') return false; } catch { return false; } listen(); return true;
  }
  const noTilt = () => { S.steer = 'pad'; save(); draw(); o.toast('Hareket algılayıcısına izin verilmedi. Sürükleyerek yön verebilirsin'); };

  // --- girdi kaynağı ---
  sources.push(i => {
    if (!isTouch() || root.hidden) return; const r = o.race(), sp = r?.me.car.speed || 0; let x = 0;
    if (S.steer === 'pad') { for (const f of fing.values()) if (f.k === 'yon') { const v = clamp((f.x - f.x0) / range(), -1, 1), a = Math.max(0, Math.abs(v) - .05) / .95; x = Math.sign(v) * a ** 1.25; } }
    else if (S.steer === 'tilt') { const v = clamp((roll || 0) / (34 - S.sens * .2), -1, 1), a = Math.max(0, Math.abs(v) - .06) / .94; x = Math.sign(v) * a ** 1.2; }
    else x = (down('r') ? 1 : 0) - (down('l') ? 1 : 0);
    if (S.steer !== 'btn') { i.direct = true; i.steer = x; } else if (x) i.steer = x;
    const br = down('fren'), hb = down('el'), n = down('n'); // tek başparmak yeter: nitro ve hareket halindeki drift gazı kesmez
    if (br) i.brake = 1; if (hb) i.hand = true; if (n) i.nitro = true; if (!br && (down('gaz') || n || hb && sp > 3 || S.auto && r && !r.free)) i.throttle = 1;
  });

  // --- ayarlar (duraklatma menüsü) ---
  const set = $('tset'), seg = (k, l) => `<div class="seg" data-k="${k}" role="group">${l.map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
  const canFull = !IOS && !!html.requestFullscreen;
  set.innerHTML = `<h3>Dokunmatik</h3><div><span class="lb">Direksiyon</span>${seg('steer', [['pad', 'Sürükle'], ['btn', 'Düğme'], ['tilt', 'Eğ']])}</div><div id="tsens" class="vol tek"><span class="lb">Hassasiyet</span><input type="range" min="0" max="100" step="5" aria-label="Direksiyon hassasiyeti"><output class="num"></output></div>
    <div><span class="lb">Gaz</span>${seg('auto', [['0', 'Ben basarım'], ['1', 'Otomatik']])}</div><div><span class="lb">Vites</span>${seg('man', [['0', 'Otomatik'], ['1', 'Manuel']])}</div>${navigator.vibrate ? `<div><span class="lb">Titreşim</span>${seg('buzz', [['1', 'Açık'], ['0', 'Kapalı']])}</div>` : ''}${canFull ? '<button type="button" id="tfull">Tam ekran</button>' : ''}`;
  const sens = set.querySelector('input'), val = { steer: () => S.steer, auto: () => +S.auto + '', man: () => +!!sv.manual + '', buzz: () => +S.buzz + '' };
  function draw() { for (const g of set.querySelectorAll('.seg')) for (const b of g.children) b.setAttribute('aria-pressed', b.dataset.v === val[g.dataset.k]()); sens.value = S.sens; sens.style.setProperty('--v', S.sens + '%'); sens.nextElementSibling.textContent = S.sens; $('tsens').hidden = S.steer === 'btn'; root.dataset.steer = S.steer; }
  sens.oninput = () => { S.sens = +sens.value; draw(); }; sens.onchange = save;
  set.onclick = async e => {
    if (e.target.id === 'tfull') { snd.ui(); return document.fullscreenElement ? document.exitFullscreen() : full(); } const b = e.target.closest('[data-v]'); if (!b) return; const k = b.parentNode.dataset.k, v = b.dataset.v; snd.ui();
    if (k === 'steer') { S.steer = v; if (v === 'tilt' && !await tilt()) return noTilt(); } else if (k === 'man') { sv.manual = v === '1'; const r = o.race(); if (r) r.me.car.manual = sv.manual; } else S[k] = v === '1'; save(); draw();
  };

  // --- tam ekran, ses, ekran kilidi, ana ekran ipucu ---
  async function full() { try { await html.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { } }
  let asked = false, wake = null; const awake = async on => { try { if (on && !wake) { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => wake = null); } else if (!on) await wake?.release(); } catch { } };
  addEventListener('click', e => {
    if (!isTouch()) return; if (snd.c && snd.c.state !== 'running') snd.c.resume().catch(() => { }); // iOS arama ya da kilitten sonra sesi "interrupted" bırakır
    if (S.steer === 'tilt' && !granted) tilt().then(ok => ok || noTilt());
    if (canFull && !alone() && !asked && e.target.closest?.('#tonline,#start,#dgir')) { asked = true; full(); }
  }, true);
  document.addEventListener('visibilitychange', () => { release(); if (document.hidden) { if (o.mode() === 'race' && !o.race()?.online) o.pause(); if (isTouch() && snd.c) snd.c.suspend().catch(() => { }); } else if (snd.c) snd.c.resume().catch(() => { }); });
  addEventListener('orientationchange', () => { release(); for (const t of [120, 400, 900]) setTimeout(o.resize, t); }); // iOS yeni ölçüyü geç bildirir
  const tip = $('tipucu'); if (IOS && !alone() && !S.tip && isTouch()) { tip.hidden = false; tip.querySelector('button').onclick = () => { S.tip = 1; save(); tip.hidden = true; }; }
  if (window.__SITE && 'serviceWorker' in navigator) setTimeout(() => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => { if (!navigator.connection?.saveData) r.active.postMessage('hepsi'); }).catch(() => { }), 4000);

  draw(); let cls = '', nf = -1, hit = 0, was = false;
  return {
    root, release, get pinching() { return gap > 0; }, settings: draw,
    tick(dt) {
      const m = o.mode(), r = o.race(), race = m === 'race', on = race && isTouch(); if (html.dataset.ekran !== m) html.dataset.ekran = m; if (root.hidden === on) { root.hidden = !on; if (!on) release(); } if (race !== was) { was = race; awake(race); }
      if (race) { const g = navigator.getGamepads?.()[0]; if (g && isTouch() && g.buttons.some(b => b.pressed)) setTouch(false); } if (!on || !r) return;
      if (innerWidth < innerHeight && innerWidth < 600 && !r.online) return o.pause();
      const c = r.me.car, k = `ui${r.free ? ' gezi' : ''}${r.online ? ' online' : ''}${c.manual ? ' manuel' : ''}${S.auto && !r.free ? ' oto' : ''}`; if (k !== cls) { root.className = cls = k; }
      const f = Math.round(c.nitro * 40); if (f !== nf) { nf = f; nb.style.setProperty('--f', f / 40); nb.classList.toggle('bos', f < 1); }
      hit -= dt; if (c.hit > 4 && hit <= 0) { hit = .25; buzz(Math.min(60, 15 + c.hit * 4)); }
    }
  };
}
