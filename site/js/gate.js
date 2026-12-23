// Oyundan önce çalışan kapı: yükleme çubuğu, WebGL2 denetimi, dokunmatik cihaz uyarısı.
// main.js bunu ilk sırada içe aktarır; buradaki bekleme bitmeden ağır kısım (çizici, şehir) başlamaz.
import { link, copyText } from './link.js';
const $ = i => document.getElementById(i), root = document.documentElement;
root.classList.toggle('davet', !!window.__ODA);
// Aşamalar: gerçek adımlar; sıradaki adım sürerken şerit o adımın sonuna doğru akar.
const STEP = { oyun: ['Oyun yükleniyor', 45, 6], garaj: ['Garaj açılıyor', 62, 1.2], sehir: ['Şehir kuruluyor', 94, 5], son: ['Hazır', 100, .2] };
let timer = 0;
export function stage(k) {
  const [t, p, s] = STEP[k], l = $('load'); l.style.setProperty('--sure', s + 's'); l.style.setProperty('--p', p); $('lt').textContent = t; $('lbar').setAttribute('aria-valuenow', p);
  clearTimeout(timer); $('lagain').hidden = true; $('lp').textContent = ''; if (k !== 'son') timer = setTimeout(() => { $('lp').textContent = 'Beklenenden uzun sürdü. Bekleyebilir ya da sayfayı yenileyebilirsin.'; $('lagain').hidden = false; }, 25000);
}
function stop(title, body) { clearTimeout(timer); $('lt').textContent = title; $('lp').textContent = body; $('lbar').hidden = true; }

const gl2 = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } };
const touchOnly = () => (navigator.maxTouchPoints || 0) > 0 && matchMedia('(any-pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;

if (touchOnly()) {
  stop('Şimdilik bilgisayarda oynanıyor', 'Bağlantıyı bilgisayarında aç. Oyun klavye ya da oyun kolu istiyor.');
  const c = $('lcopy'), url = window.__SITE ? link(window.__ODA) || location.origin : ''; c.hidden = !url; $('lany').hidden = false; if (url) { $('lurl').textContent = url.replace(/^https?:\/\//, ''); c.onclick = async () => { c.textContent = await copyText(url) ? 'Kopyalandı' : 'Kopyalanamadı'; setTimeout(() => c.textContent = 'Bağlantıyı kopyala', 1800); }; }
  await new Promise(r => $('lany').onclick = r); c.hidden = $('lany').hidden = true; $('lurl').textContent = ''; $('lbar').hidden = false;
}
if (!gl2()) {
  stop('Tarayıcın 3B çizimi açamadı', 'Oyun WebGL2 istiyor. Tarayıcını güncelle, ayarlardan donanım hızlandırmayı aç, sonra sayfayı yenile.'); $('lagain').hidden = false; await new Promise(() => { });
}
stage('oyun');
