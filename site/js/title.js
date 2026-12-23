// Açılış ekranı ve davet. Sahne main.js'te; burada yalnızca #title içi ve odaya giriş akışı var.
// Başkalarından gelen metin (oda adı, takma ad) yalnızca textContent ile yazılır.
import { CARS } from './data.js';
import { carArt, carName, cleanNick, PLACE } from './online-ui.js';

const $ = i => document.getElementById(i), IDS = Object.keys(CARS);
// me(): {nick,id,b}; onJoined(): odaya girildi; onOnline('kur'|undefined): online menüsü; onGarage(); sound: {on, toggle()}
export function createTitle({ net, me, setNick, pickCar, sfx, sound, onJoined, onOnline, onGarage }) {
  const root = $('title'), form = $('tdavet'), nick = $('dnick'), go = $('dgir'), err = $('derr'), care = $('dcare'), room = $('doda'); let code = '', busy = false, run = 0;
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  const snd = () => { $('tsnd').setAttribute('aria-pressed', sound.on); put($('tsnd').lastElementChild, sound.on ? 'Ses açık' : 'Ses kapalı'); };
  $('tsnd').onclick = () => { sound.toggle(); snd(); sfx(); };
  $('tonline').onclick = () => { sfx('go'); onOnline(); }; $('start').onclick = () => { sfx('go'); onGarage(); };

  // --- davet ---
  function car() { const p = me(); $('dcar').replaceChildren(carArt(p.id, p.b?.paint), carName(p.id)); }
  const turn = d => { if (busy) return; sfx(); pickCar(IDS[(IDS.indexOf(me().id) + d + IDS.length) % IDS.length]); car(); }; $('dprev').onclick = () => turn(-1); $('dnext').onclick = () => turn(1);
  function info() { if (!code) return; const r = (net.rooms() || []).find(q => q.code === code); put(room, r ? `${String(r.name).slice(0, 24)}. ${PLACE[r.place] || 'Otopark'}, ${Math.max(0, r.n | 0)}/${Math.max(0, r.max | 0)} oyuncu${r.mode === 'race' ? ', yarıştalar' : ''}.` : ''); }
  function fail(m) {
    const none = m === 'Oda bulunamadı', full = m === 'Oda dolu', off = m === 'Bağlantı yok'; sfx('no'); care.hidden = !(none || full || off); $('dyeni').hidden = off; $('dyenile').hidden = !off; go.classList.toggle('main', !(none || full)); $('dyeni').classList.toggle('main', none || full);
    put(err, none ? 'Oda bulunamadı. Kapanmış olabilir ya da bağlantı eksik kopyalandı.' : full ? 'Oda dolu. Biri çıkınca tekrar deneyebilirsin.' : off ? 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.' : String(m || 'Odaya girilemedi').slice(0, 90)); put(go, 'Tekrar dene');
  }
  // Bağlantı henüz kurulmadıysa bekler, kurulunca kendiliğinden girer.
  const linked = () => new Promise((ok, no) => { let off, t; const done = f => { off?.(); clearTimeout(t); f(); }, look = () => { if (net.status === 'canli' || net.status === 'yerel') done(ok); else if (net.status === 'yok') done(() => no(new Error('Bağlantı yok'))); }; t = setTimeout(() => done(() => no(new Error('Bağlantı yok'))), 25000); off = net.on('status', look); look(); });
  const lock = v => { busy = v; go.disabled = v; nick.disabled = v; form.setAttribute('aria-busy', v); for (const i of ['dprev', 'dnext', 'dyeni']) $(i).disabled = v; };
  function readNick() { const v = cleanNick(nick.value), ok = v.length >= 2; nick.setAttribute('aria-invalid', !ok); if (!ok) { put(err, 'En az 2 harflik bir takma ad yaz.'); sfx('no'); nick.focus(); return ''; } nick.value = v; setNick(v); return v; }
  form.onsubmit = async e => {
    e.preventDefault(); if (busy || !readNick()) return; sfx('go'); put(err, ''); care.hidden = true; go.classList.add('main'); lock(true); const my = ++run; put(go, net.status === 'baglaniyor' ? 'Bağlanıyor, birazdan içerdesin' : 'Odaya giriliyor');
    try { await linked(); if (my !== run) return; put(go, 'Odaya giriliyor'); await net.join(code); if (my !== run) return; lock(false); put(go, 'Odaya katıl'); onJoined(); } catch (x) { if (my !== run) return; lock(false); fail(x?.message); go.focus({ preventScroll: true }); }
  };
  nick.addEventListener('input', e => { if (e.isComposing) return; const v = cleanNick(nick.value, 1); if (v !== nick.value) nick.value = v; if (v.trim().length >= 2 && nick.getAttribute('aria-invalid') === 'true') { nick.setAttribute('aria-invalid', false); put(err, ''); } });
  root.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });
  $('dyeni').onclick = () => { if (nick.value.trim() && !readNick()) return; onOnline('kur'); }; $('dgaraj').onclick = () => { if (nick.value.trim().length >= 2) readNick(); sfx('go'); onGarage(); }; $('dyenile').onclick = () => location.reload();
  const drop = () => { run++; if (busy) { net.leave(); lock(false); put(go, 'Odaya katıl'); } };
  $('dana').onclick = () => { sfx(); drop(); if (nick.value.trim().length >= 2) readNick(); open(''); };
  net.on('rooms', info); net.on('status', info);

  function open(c = window.__ODA) {
    code = /^[A-Z2-9]{5}$/.test(c || '') ? c : ''; const p = me(); document.documentElement.classList.toggle('davet', !!code); form.hidden = !code; $('tana').hidden = !!code; snd();
    if (code) { put($('dkod'), code); nick.value = String(p.nick || '').slice(0, 14); car(); info(); (nick.value ? go : nick).focus({ preventScroll: true }); }
    else { put($('tben'), p.nick ? `${String(p.nick).slice(0, 14)}, ${carName(p.id)}` : ''); $('tonline').focus({ preventScroll: true }); }
  }
  // aracın sığacağı boş alan (piksel): kamera burayı ortalar
  function free() { const w = innerWidth, h = innerHeight; if (w < h) return { x0: 0, x1: w, y0: h * .30, y1: h * .62 }; const r = code ? form.getBoundingClientRect().right : w * (w < 900 ? .42 : .28); return { x0: r, x1: w * (code ? 1 : 1.04), y0: h * (code ? .24 : .33), y1: h }; }
  return { open, close: drop, free };
}
