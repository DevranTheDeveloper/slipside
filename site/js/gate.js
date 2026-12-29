// Oyundan önce çalışan kapı: yükleme çubuğu, WebGL2 denetimi, görüntü kaybı bildirimi.
// main.js bunu ilk sırada içe aktarır; buradaki bekleme bitmeden ağır kısım (çizici, şehir) başlamaz.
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
if (!gl2()) {
  stop('Tarayıcın 3B çizimi açamadı', 'Oyun WebGL2 istiyor. Tarayıcını güncelle, ayarlardan donanım hızlandırmayı aç, sonra sayfayı yenile.'); $('lagain').hidden = false; await new Promise(() => { });
}
// Telefon arkadayken tarayıcı ekran kartı belleğini geri alabilir; o zaman çizim durur.
$('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); $('load').hidden = false; stop('Görüntü durdu', 'Cihaz oyunun belleğini geri aldı. Kaydın duruyor, sayfayı yenileyip devam edebilirsin.'); $('lagain').hidden = false; });
stage('oyun');
