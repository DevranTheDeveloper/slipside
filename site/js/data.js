// Araçlar, parçalar, uyumluluk kuralları ve toplam özellik hesabı. Denge ayarı burada yapılır.
// a / b: ağırlık merkezinden ön / arka aksa mesafe (m). Tüm araçlar kurgusaldır.
import taviro from './cars/taviro.js';
import tenkai from './cars/tenkai.js';
import sorano from './cars/sorano.js';
import kavela from './cars/kavela.js';
import grantor from './cars/grantor.js';
import piko from './cars/piko.js';
import bastion from './cars/bastion.js';
export const CARS = {
  volken: {
    name: 'Volken 23 Kompakt', year: 1988, tag: 'Köşeli kupe', drive: 'RWD',
    desc: 'Hafif kuyruk, arkadan itiş. Drift için doğuştan hazır.',
    a: 1.24, b: 1.27, mass: 1210, torque: 235, redline: 7000, final: 3.9, engine: '2.3 atmosferik',
    defaults: { paint: '#9aa3a8', rim: 0 }, spoilers: [0, 1, 2, 3],
    body: { era: 0, boot: 1, hoodEnd: .10, plates: [.40, .066, .70], crease: .15, smooth: .04, W: .865, front: 2.05, rear: -2.12, sill: .165, r: .028, bulgeF: .045, bulgeR: .03,
      top: [[-2.12,.885],[-2.07,.925],[-1.30,.945],[.72,.895],[1.96,.765],[2.05,.725]],
      half: [[-2.12,.79],[-2.0,.845],[-1.2,.865],[1.15,.865],[1.9,.835],[2.05,.785]],
      roof: [[-1.54,.938],[-1.02,1.235],[-.90,1.265],[-.18,1.285],[.04,1.27],[.14,1.24],[.80,.89]],
      roofHalf: .595, glassX: [-1.16,.54], pillars: [-.46], doors: [.72,-.56], nose: [[.16,-.04],[.32,.015],[.5,.015],[.74,-.05]], wheelR: .325 }
  },
  miravel: {
    name: 'Miravel H4', year: 2012, tag: 'Yuvarlak hat, 3 kapı', drive: 'FWD',
    desc: 'Dengeli ve affedici. El freniyle uzun drift atar.',
    a: 1.25, b: 1.31, mass: 1270, torque: 245, redline: 6500, final: 3.75, engine: '1.6 turbo beslemeli',
    defaults: { paint: '#b3122a', rim: 1 }, spoilers: [0, 4, 5, 3],
    body: { era: 1, plates: [.350, .046, .60], crease: .95, smooth: 1, W: .90, front: 2.02, rear: -1.91, sill: .16, r: .125, bulgeF: .16, bulgeR: .20,
      top: [[-1.91,.84],[-1.77,.965],[-1.1,1.0],[0,.945],[.86,.90],[1.38,.845],[1.74,.788],[1.92,.738],[2.02,.695]],
      half: [[-1.91,.64],[-1.72,.82],[-1.28,.90],[0,.878],[1.22,.90],[1.64,.852],[1.88,.775],[2.02,.680]],
      roof: [[-1.83,.955],[-1.64,1.14],[-1.32,1.305],[-.66,1.385],[-.10,1.375],[.36,1.235],[1.02,.89]],
      roofHalf: .55, glassX: [-1.24,.72], pillars: [-.48], doors: [.76,-.58], nose: [[.16,-.06],[.32,.03],[.46,.045],[.62,-.03]], wheelR: .345 }
  },
  ardeno: {
    name: 'Ardeno GT5', year: 2017, tag: 'Keskin kupe-hatchback', drive: 'FWD',
    desc: 'En hafif ve en çevik. Virajda hızını korur.',
    a: 1.27, b: 1.33, grip: 1.04, mass: 1190, torque: 255, redline: 6700, final: 3.8, engine: '1.6 turbo beslemeli',
    defaults: { paint: '#0f4fa8', rim: 4 }, spoilers: [0, 4, 5, 3],
    body: { era: 2, plates: [.30, .044, .56], crease: .28, smooth: .8, W: .92, front: 2.04, rear: -1.97, sill: .155, r: .06, bulgeF: .13, bulgeR: .13,
      top: [[-1.97,.92],[-1.87,.985],[-1.15,.985],[0,.925],[.76,.88],[1.42,.838],[1.80,.786],[1.96,.744],[2.04,.712]],
      half: [[-1.97,.74],[-1.80,.86],[-1.32,.92],[0,.895],[1.24,.92],[1.68,.880],[1.90,.810],[2.04,.710]],
      roof: [[-1.85,.975],[-1.52,1.145],[-1.12,1.27],[-.48,1.325],[.0,1.312],[.28,1.23],[.86,.875]],
      roofHalf: .56, glassX: [-1.18,.56], pillars: [-.50], doors: [.74,-.60], nose: [[.16,-.03],[.32,.025],[.52,.045],[.70,-.02]], wheelR: .355 }
  },
  // yeni araçların her biri kendi dosyasında: veri + yüz çizimi
  tenkai, sorano, kavela, grantor, piko, bastion, taviro
};
export const DRIVE = { RWD: 'Arkadan itiş', FWD: 'Önden çekiş', AWD: 'Dört çeker' };

const T = (name, price, info) => ({ name, price, info });
export const PERF = {
  engine:  { label: 'Motor', opts: [T('Fabrika', 0, 'Orijinal ayar'), T('Sokak yazılımı', 1800, 'Tork +%18, +10 kg'), T('Dövme piston', 4200, 'Tork +%38, +18 kg'), T('Yarış bloğu', 9000, 'Tork +%62, +28 kg')] },
  turbo:   { label: 'Turbo', opts: [T('Yok', 0, 'Ek basınç yok'), T('Küçük turbo', 2200, 'Güç +%22, az gecikme'), T('Orta turbo', 4800, 'Güç +%42, belirgin gecikme'), T('Büyük turbo', 8500, 'Güç +%70, uzun gecikme')] },
  gearbox: { label: 'Şanzıman', opts: [T('Fabrika', 0, 'Vites 0,30 sn'), T('Kısa kollu', 1200, 'Vites 0,20 sn'), T('Yarış dişlisi', 3200, 'Vites 0,12 sn'), T('Sıralı', 6500, 'Vites 0,07 sn')] },
  ratio:   { label: 'Dişli oranı', opts: [T('Dengeli', 0, 'Standart oran'), T('Kısa', 600, 'Kalkış hızlı, son hız düşük'), T('Uzun', 600, 'Kalkış yavaş, son hız yüksek')] },
  tires:   { label: 'Lastik', opts: [T('Yol', 0, 'Kolay kayar'), T('Spor', 1000, 'Tutuş +%8'), T('Yarı slick', 2800, 'Tutuş +%18'), T('Slick', 5600, 'Tutuş +%30, drift zorlaşır')] },
  susp:    { label: 'Süspansiyon', opts: [T('Fabrika', 0, 'Yumuşak, yüksek'), T('Spor yay', 900, '3 cm alçak'), T('Coilover', 2600, '5,5 cm alçak, daha dengeli'), T('Yarış', 5200, '8 cm alçak, çok sert')] },
  brakes:  { label: 'Fren', opts: [T('Fabrika', 0, 'Standart'), T('Spor balata', 800, 'Fren +%15'), T('Kanallı disk', 2100, 'Fren +%30'), T('6 piston', 4600, 'Fren +%50')] },
  weight:  { label: 'Hafifletme', opts: [T('Tam donanım', 0, 'Orijinal ağırlık'), T('Arka koltuk yok', 900, 'Ağırlık -%5'), T('Karbon kaput', 3000, 'Ağırlık -%10'), T('Yarış kabuğu', 7000, 'Ağırlık -%16')] },
  nitro:   { label: 'Nitro', opts: [T('Küçük şişe', 0, '1,5 sn'), T('Sokak kiti', 1100, '2,5 sn'), T('Çift şişe', 2900, '3,5 sn, daha güçlü'), T('Direkt enjeksiyon', 6000, '5 sn, en güçlü')] },
  drive:   { label: 'Çekiş', opts: [T('Fabrika', 0, 'Orijinal çekiş düzeni'), T('Arkadan itiş dönüşümü', 5500, 'Önden ve dört çekişliler için')] }
};
export const LOOK = {
  front:   { label: 'Ön tampon', opts: [T('Fabrika', 0, ''), T('Sokak', 700, 'Alt dudak ve yan hava girişi'), T('Pist', 1900, 'Büyük ağız, splitter, kanatçık')] },
  rear:    { label: 'Arka tampon', opts: [T('Fabrika', 0, ''), T('Sokak', 650, 'Alt etek'), T('Pist', 1700, 'Kanatlı difüzör')] },
  skirt:   { label: 'Marşpiyel', opts: [T('Fabrika', 0, ''), T('Sokak', 400, 'İnce etek'), T('Pist', 900, 'Geniş bıçak etek')] },
  wide:    { label: 'Çamurluk', opts: [T('Fabrika', 0, ''), T('Dodik', 800, 'Siyah çamurluk eki'), T('Geniş gövde', 4200, 'Her yandan 6 cm genişler')] },
  spoiler: { label: 'Spoyler', opts: [T('Yok', 0, ''), T('Bagaj dudağı', 450, 'Bagajlı araçlar için'), T('Ördek kuyruğu', 900, 'Bagajlı araçlar için'), T('GT kanat', 2200, 'Araca göre ayaklı'), T('Tavan spoyleri', 550, 'Hatchback ve SUV tavanı için'), T('Çift kat tavan', 1200, 'Hatchback ve SUV tavanı için')] },
  hood:    { label: 'Kaput', opts: [T('Fabrika', 0, ''), T('Hava kepçesi', 700, 'Gövde rengi'), T('Karbon, çift çıkış', 1800, 'Karbon görünüm')] },
  exhaust: { label: 'Egzoz', opts: [T('Tekli', 0, ''), T('Çift çıkış', 500, ''), T('Orta, büyük çap', 900, '')] },
  rim:     { label: 'Jant', opts: [T('Klasik 15 delik', 0, ''), T('Beş kol', 900, ''), T('Örgü', 1400, ''), T('Derin tabak', 1800, ''), T('Çift beş kol', 1500, ''), T('Türbin', 1700, '')] },
  rimSize: { label: 'Jant boyu', opts: [T('15 inç', 0, ''), T('17 inç', 600, ''), T('19 inç', 1500, '')] },
  finish:  { label: 'Boya türü', opts: [T('Parlak', 0, ''), T('Metalik', 400, ''), T('Mat', 700, ''), T('Sedefli', 1600, 'Açıya göre renk değiştirir'), T('Krom', 3000, '')] },
  vinyl:   { label: 'Kaplama', opts: [T('Yok', 0, ''), T('Çift şerit', 300, ''), T('Yan bant', 300, ''), T('Kırık cam', 700, ''), T('Alev', 700, ''), T('Dama', 500, ''), T('Fırça', 600, '')] },
  tint:    { label: 'Cam filmi', opts: [T('Açık', 0, ''), T('Koyu', 250, ''), T('Aynalı', 600, '')] },
  neon:    { label: 'Alt neon', opts: [T('Yok', 0, ''), T('Sabit', 600, ''), T('Nabız', 900, 'Yanıp söner')] },
  camber:  { label: 'Kamber', opts: [T('Düz', 0, ''), T('Hafif', 200, ''), T('Yatık', 400, 'Yalnızca görünüm')] }
};
export const COLORS = { paint: 'Gövde rengi', vinylColor: 'Kaplama rengi', rimColor: 'Jant rengi', caliper: 'Kaliper rengi', neonColor: 'Neon rengi', light: 'Far rengi', smoke: 'Duman rengi', nitroColor: 'Nitro ve kanat rengi' };
export const PALETTE = ['#0b0d0f', '#f2f4f3', '#9aa3a8', '#b3122a', '#ff4d12', '#ffb400', '#c6ff3d', '#0e8f5b', '#00d2c6', '#0f4fa8', '#5b2bd6', '#ff3fa4'];

export function newBuild(id) {
  const b = {}; for (const k in PERF) b[k] = 0; for (const k in LOOK) b[k] = 0;
  return Object.assign(b, { vinylColor: '#f2f4f3', rimColor: '#9aa3a8', caliper: '#b3122a', neonColor: '#00d2c6', light: '#e8f1ff', smoke: '#c9ccca', nitroColor: '#ff7a18', plate: '34 GECE 34' }, CARS[id].defaults);
}
// Uyumluluk: takılamıyorsa sebebini, takılabiliyorsa null döndürür.
export function why(id, b, cat, i) {
  const c = CARS[id];
  if (cat === 'spoiler' && !c.spoilers.includes(i)) return c.body.boot ? 'Bagajlı gövdeye uymaz' : 'Bu gövdeye uymaz';
  if (cat === 'drive' && i && c.drive === 'RWD') return 'Zaten arkadan itişli';
  if (cat === 'turbo' && i === 3 && b.engine < 2) return 'Önce dövme piston gerekir';
  if (cat === 'engine' && i < 2 && b.turbo === 3) return 'Büyük turbo bu motora fazla';
  if (cat === 'ratio' && i && b.gearbox < 1) return 'Önce kısa kollu şanzıman gerekir';
  if (cat === 'gearbox' && i < 1 && b.ratio) return 'Özel dişli oranı takılı';
  if (cat === 'tires' && i === 3 && b.rimSize < 1) return 'En az 17 inç jant gerekir';
  if (cat === 'rimSize' && i < 1 && b.tires === 3) return 'Slick lastik 15 inç janta uymaz';
  if (cat === 'rimSize' && i < 1 && b.brakes === 3) return '6 piston kaliper sığmaz';
  if (cat === 'brakes' && i === 3 && b.rimSize < 1) return 'En az 17 inç jant gerekir';
  return null;
}
export const drop = b => [0, .03, .055, .08][b.susp];
export function spec(id, b) {
  const c = CARS[id], fwd = c.drive === 'FWD' && !b.drive, awd = c.drive === 'AWD' && !b.drive;
  return {
    id, a: c.a, b: c.b, rwd: !fwd && !awd, awd, hcg: c.hcg,
    mass: c.mass * [1, .95, .9, .84][b.weight] + [0, 10, 18, 28][b.engine],
    torque: c.torque * [1, 1.18, 1.38, 1.62][b.engine], redline: c.redline,
    boost: [0, .22, .42, .70][b.turbo], lag: [.1, .22, .45, .8][b.turbo],
    shift: [.30, .20, .12, .07][b.gearbox], final: c.final * [1, 1.13, .9][b.ratio],
    grip: [1.0, 1.08, 1.18, 1.30][b.tires] * (c.grip || 1), stiff: [1, 1.08, 1.17, 1.26][b.susp], brake: [1, 1.15, 1.3, 1.5][b.brakes],
    nitroTime: [1.5, 2.5, 3.5, 5][b.nitro], nitroPow: [3400, 4000, 5000, 6200][b.nitro]
  };
}

// --- paylaşım kodu: bir aracın görünümünü ve kurulumunu taşır. Online geldiğinde aynı biçim sunucudan gelir. ---
const OPT = [...Object.keys(PERF), ...Object.keys(LOOK)], COL = Object.keys(COLORS), clean = (t, n) => String(t ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, n);
const enc = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export const pack = (id, b, owner) => 'GH1.' + enc(JSON.stringify([id, clean(owner, 14), OPT.map(k => b[k]).join(''), COL.map(k => b[k].slice(1)).join(''), b.plate]));
export function unpack(code) { // geçersiz ya da uyumsuz veri kabul edilmez
  try {
    const m = /^GH1\.([\w-]{20,600})$/.exec(String(code).trim()); if (!m) return null; const [id, owner, o, c, plate] = JSON.parse(dec(m[1])); if (typeof id !== 'string' || !Object.hasOwn(CARS, id) || !/^\d+$/.test(o) || !/^[0-9a-f]+$/i.test(c) || c.length % 6 || c.length < 48 || c.length > COL.length * 6) return null;
    const b = newBuild(id), all = { ...PERF, ...LOOK }; OPT.forEach((k, i) => { const v = +o[i] || 0; b[k] = v < all[k].opts.length ? v : 0; }); COL.forEach((k, i) => { if (c.length >= i * 6 + 6) b[k] = '#' + c.slice(i * 6, i * 6 + 6).toLowerCase(); }); for (const k of OPT) if (b[k] && why(id, b, k, b[k])) b[k] = 0; b.plate = clean(plate, 10) || '34 GECE 34';
    return { id, owner: clean(owner, 14) || 'Misafir', b };
  } catch { return null; }
}
// Tarz puanı: yalnızca kozmetik parçalar; uyumlu bir set (tamponlar + marşpiyel) ek puan getirir.
export function style(b) { let p = 0; for (const k in LOOK) { const o = LOOK[k].opts[b[k]]; if (b[k]) p += 18 + o.price / 70; } if (b.front && b.front === b.rear && b.rear === b.skirt) p += 70; if (b.wide === 2 && b.rimSize === 2) p += 45; p += [0, 12, 26, 38][b.susp]; return Math.round(p); }
