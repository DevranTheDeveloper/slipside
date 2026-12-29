// Cihaz sınıfı: telefon mu? Başka modüller buradan okur. ?telefon=1 / ?telefon=0 elle zorlar (deneme için).
const nav = globalThis.navigator || {}, mm = q => !!globalThis.matchMedia?.(q).matches, force = /[?&]telefon=([01])/.exec(globalThis.location?.search || '')?.[1];
const small = Math.min(globalThis.screen?.width || 1e4, globalThis.screen?.height || 1e4) <= 600;
const tablet = (nav.maxTouchPoints || 0) > 1 && mm('(pointer:coarse)') && !mm('(any-pointer:fine)');
export const phone = force ? force === '1' : tablet || small && (nav.maxTouchPoints || 0) > 0;
// Üretilen dokuların kenar çarpanı: telefonda yarı ölçü, dörtte bir bellek.
export const scale = phone ? .5 : 1;
// Telefon kademeleri, 0 en iyi: tuval yoğunluğu, iç çözünürlük, kenar yumuşatma örneği, ışıma, duman ölçeği, bina ve eşya uzaklığı, garaj yansıması
export const LEVELS = [
  { pr: 1.75, s: 1, aa: 4, bloom: true, smoke: .4, lod: .62, pack: .58, mirror: .4 },
  { pr: 1.5, s: 1, aa: 2, bloom: true, smoke: .36, lod: .58, pack: .5, mirror: .35 },
  { pr: 1.5, s: .8, aa: 2, bloom: true, smoke: .36, lod: .56, pack: .44, mirror: .3 },
  { pr: 1.25, s: .74, aa: 0, bloom: false, smoke: .34, lod: .5, pack: .36, mirror: 0 }
];
if (globalThis.document) document.documentElement.classList.toggle('phone', phone);
