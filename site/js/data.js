// Araçlar, parçalar, uyumluluk kuralları ve toplam özellik hesabı. Denge ayarı burada yapılır.
// a / b: ağırlık merkezinden ön / arka aksa mesafe (m). Tüm araçlar kurgusaldır.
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
      top: [[-1.91,.80],[-1.80,.96],[-1.6,.985],[-.8,.970],[.5,.955],[1.05,.925],[1.45,.865],[1.78,.775],[2.02,.665]],
      half: [[-1.91,.64],[-1.72,.82],[-1.28,.90],[0,.878],[1.22,.90],[1.64,.852],[1.88,.775],[2.02,.680]],
      roof: [[-1.74,.98],[-1.65,1.10],[-1.42,1.36],[-1.0,1.436],[-.55,1.466],[-.20,1.464],[.05,1.436],[.28,1.345],[1.06,.935]],
      roofHalf: .55, glassX: [-1.24,.72], pillars: [-.48], doors: [.76,-.58], nose: [[.16,-.06],[.32,.03],[.46,.045],[.62,-.03]], wheelR: .345 }
  },
  ardeno: {
    name: 'Ardeno GT5', year: 2017, tag: 'Keskin kupe-hatchback', drive: 'FWD',
    desc: 'En hafif ve en çevik. Virajda hızını korur.',
    a: 1.27, b: 1.33, grip: 1.04, mass: 1190, torque: 255, redline: 6700, final: 3.8, engine: '1.6 turbo beslemeli',
    defaults: { paint: '#0f4fa8', rim: 4 }, spoilers: [0, 4, 5, 3],
    body: { era: 2, plates: [.30, .044, .56], crease: .28, smooth: .8, W: .92, front: 2.04, rear: -1.97, sill: .155, r: .06, bulgeF: .13, bulgeR: .13,
      top: [[-1.97,.90],[-1.88,.985],[-1.75,1.0],[-1.0,.985],[.4,.945],[.95,.905],[1.5,.835],[1.9,.745],[2.04,.70]],
      half: [[-1.97,.74],[-1.80,.86],[-1.32,.92],[0,.895],[1.24,.92],[1.68,.880],[1.90,.810],[2.04,.710]],
      roof: [[-1.78,.99],[-1.40,1.17],[-1.15,1.265],[-.80,1.332],[-.45,1.364],[-.12,1.356],[.06,1.318],[.42,1.18],[1.02,.91]],
      roofHalf: .56, glassX: [-1.18,.56], pillars: [-.50], doors: [.74,-.60], nose: [[.16,-.03],[.32,.025],[.52,.045],[.70,-.02]], wheelR: .355 }
  },
  tenkai: {
  name: 'Tenkai RS', year: 1998, tag: 'Uzun burunlu 2+2 kupe', drive: 'RWD', desc: 'Ağır ama güçlü. Uzun düzlükte arayı açar.',
    a: 1.27, b: 1.28, mass: 1420, torque: 312, redline: 7300, final: 3.55, hcg: .40, engine: '2.7 altı silindir, turbo',
    defaults: { paint: '#07595c', finish: 1, rim: 1, rimSize: 1, rimColor: '#c3c8cb' }, spoilers: [0, 1, 2, 3],
    body: { era: 1, boot: 1, plates: [.450, .018, .640, .02], crease: .9, smooth: 1, hoodEnd: .24, W: .915, front: 2.06, rear: -2.18, sill: .155, r: .115, bulgeF: .15, bulgeR: .22,
      top: [[-2.18,.885],[-2.05,.885],[-1.6,.893],[-1.0,.890],[0,.870],[.8,.862],[1.3,.828],[1.7,.752],[1.95,.672],[2.06,.630]],
      half: [[-2.18,.64],[-2.11,.735],[-1.98,.815],[-1.72,.875],[-1.28,.915],[-.55,.880],[.15,.865],[1.27,.905],[1.68,.862],[1.92,.790],[2.06,.700]],
      roof: [[-1.84,.89],[-1.55,.95],[-1.24,1.07],[-.93,1.20],[-.40,1.262],[.10,1.21],[.47,1.08],[1.02,.86]],
      roofHalf: .54, glassX: [-1.18,.46], pillars: [-.62], doors: [.68,-.74], seat: -.16,
      nose: [[.155,-.05],[.28,.02],[.42,.035],[.54,.015],[.62,-.05]], wheelR: .34 }
  },
  sorano: {
  name: 'Sorano R4', year: 2002, tag: 'Dört kapılı sedan', drive: 'AWD', desc: 'Dört çeker. Kalkışı en hızlı, son hızı orta.',
    a: 1.22, b: 1.31, mass: 1410, torque: 350, grip: 1.02, redline: 6700, final: 4.35, engine: '2.0 turbo beslemeli',
    defaults: { paint: '#12452f', rim: 4, rimColor: '#c3c8ca', spoiler: 1, finish: 1 }, spoilers: [0, 1, 2, 3],
    body: { era: 2, boot: 1, hoodEnd: .15, plates: [.415, .048, .700, .014], crease: .28, smooth: .45, W: .895, front: 2.05, rear: -2.20, sill: .165, r: .050, bulgeF: .12, bulgeR: .095,
      top: [[-2.20,1.000],[-2.08,1.002],[-1.5,.995],[0,.945],[.88,.925],[1.4,.888],[1.8,.826],[2.05,.765]],
      half: [[-2.20,.775],[-2.14,.818],[-2.0,.862],[-1.31,.895],[0,.872],[1.22,.895],[1.74,.870],[1.92,.838],[2.01,.796],[2.05,.760]],
      roof: [[-1.62,.998],[-1.46,1.10],[-1.24,1.26],[-1.04,1.41],[-.40,1.450],[.24,1.42],[.505,1.24],[1.03,.92]],
      roofHalf: .610, glassX: [-1.27,.66], pillars: [-1.00,-.24], doors: [.76,-.27,-1.02], nose: [[.16,-.03],[.32,.02],[.5,.03],[.79,-.03]], wheelR: .335 }
  },
  kavela: {
  name: 'Kavela S2', year: 2003, tag: 'İki kişilik spor kupe', drive: 'RWD', desc: 'Kısa ve dengeli. Virajda hızını en iyi korur.',
    a: 1.21, b: 1.24, mass: 1290, torque: 264, grip: 1.07, redline: 7600, final: 3.8, engine: '3.2 atmosferik V6', hcg: .38,
    defaults: { paint: '#7d421e', finish: 1, rim: 4, rimSize: 1, rimColor: '#8b9196' }, spoilers: [0, 1, 2, 3],
    body: { era: 2, boot: 1, two: 1, plates: [.512, .016, .610, .02], crease: .42, smooth: .9, hoodEnd: .26, W: .93, front: 1.93, rear: -1.86, sill: .145, r: .075, bulgeF: .15, bulgeR: .235,
      top: [[-1.86,.862],[-1.72,.872],[-1.3,.880],[-.6,.868],[0,.848],[.8,.838],[1.2,.812],[1.6,.738],[1.82,.672],[1.93,.628]],
      half: [[-1.86,.70],[-1.80,.780],[-1.72,.842],[-1.62,.888],[-1.22,.93],[-.4,.880],[.3,.868],[1.23,.915],[1.60,.864],[1.81,.790],[1.93,.700]],
      roof: [[-1.66,.875],[-1.35,.96],[-1.00,1.06],[-.62,1.17],[-.21,1.232],[.15,1.18],[.44,1.06],[1.02,.835]],
      roofHalf: .52, glassX: [-.86,.62], pillars: [], doors: [.66,-.50], seat: -.02,
      nose: [[.145,-.05],[.26,.015],[.42,.030],[.56,.012],[.64,-.045]], wheelR: .35 }
  },
  grantor: {
  name: 'Grantor V8', year: 2004, tag: 'Büyük V8 kupe', drive: 'RWD',
    desc: 'Çok güçlü, ağır burun. Gazla arkası kolay kayar.',
    a: 1.32, b: 1.40, mass: 1620, torque: 440, grip: .96, redline: 6200, final: 3.3, engine: '5.0 V8 atmosferik',
    defaults: { paint: '#4a0914', finish: 1, rim: 4, rimSize: 1, rimColor: '#7d8489' }, spoilers: [0, 1, 2, 3],
    body: { era: 2, boot: 1, hoodEnd: .13, plates: [.475, .070, .50, .062], crease: .24, smooth: .45, W: .968, front: 2.27, rear: -2.27, sill: .16, r: .05, bulgeF: .085, bulgeR: .05,
      top: [[-2.27,.955],[-2.2,.995],[-1.5,1.025],[-.6,.985],[.5,.975],[1.3,.965],[2.1,.905],[2.27,.850]],
      half: [[-2.27,.845],[-2.05,.905],[-1.42,.968],[-.85,.905],[0,.878],[.75,.890],[1.32,.930],[1.95,.895],[2.27,.835]],
      roof: [[-1.93,1.0],[-1.32,1.19],[-.93,1.330],[-.46,1.366],[-.045,1.330],[.19,1.18],[.70,.965]],
      roofHalf: .555, glassX: [-1.10,.30], pillars: [-.72], doors: [.46,-.80], nose: [[.16,-.05],[.36,.01],[.52,.02],[.66,.015],[.84,.045]], wheelR: .345, seat: -.36, two: 1 }
  },
  piko: {
  name: 'Piko 16', year: 1986, tag: 'Küçük kutu hatchback', drive: 'FWD', desc: 'En hafifi. Dar sokakta çevik, düz yolda yavaş.',
    a: 1.10, b: 1.21, mass: 860, torque: 150, grip: 1.05, redline: 7000, final: 4.3, engine: '1.6 atmosferik', hcg: .50,
    defaults: { paint: '#f0b71e', rim: 0, rimColor: '#c9ced0' }, spoilers: [0, 4, 5, 3],
    body: { era: 0, hoodEnd: .09, plates: [.425, .064, .625, .012], crease: .15, smooth: .06, W: .80, front: 1.82, rear: -1.81, sill: .185, r: .028, bulgeF: .040, bulgeR: .028,
      top: [[-1.81,.880],[-1.77,.915],[-1.2,.932],[.7,.900],[1.35,.850],[1.76,.785],[1.80,.750]],
      half: [[-1.81,.745],[-1.70,.785],[-1.21,.80],[1.10,.80],[1.65,.780],[1.82,.735]],
      roof: [[-1.742,.905],[-1.69,1.10],[-1.555,1.40],[-.68,1.440],[.165,1.400],[.395,1.22],[.86,.885]],
      roofHalf: .595, glassX: [-1.42,.54], pillars: [-.54], doors: [.585,-.58], nose: [[.18,-.03],[.34,.01],[.5,.012],[.77,-.035]], wheelR: .30 }
  },
  bastion: {
  name: 'Bastion XL', year: 2005, tag: 'Büyük lüks SUV', drive: 'AWD',
    desc: 'Ağır ama güçlü. Dört çeker, düz yolda hız kaybetmez.',
    a: 1.43, b: 1.46, mass: 2150, torque: 490, grip: .93, redline: 6000, final: 3.5, hcg: .62, engine: '5.6 V8 atmosferik',
    defaults: { paint: '#15181c', rim: 1, rimSize: 1, rimColor: '#6f767b', finish: 1 }, spoilers: [0, 4, 5],
    body: { era: 0, hoodEnd: .10, plates: [.575, .062, .755, .02], crease: .42, smooth: .35, W: .97, front: 2.26, rear: -2.36, sill: .24, r: .05, bulgeF: .07, bulgeR: .04,
      top: [[-2.33,1.05],[-2.28,1.09],[-1.4,1.118],[0,1.108],[1.0,1.10],[1.75,1.07],[2.19,1.01],[2.25,.95]],
      half: [[-2.36,.875],[-2.15,.930],[-1.45,.965],[0,.950],[1.40,.965],[2.0,.930],[2.26,.865]],
      roof: [[-2.285,1.09],[-2.225,1.40],[-2.085,1.735],[-.85,1.790],[.325,1.735],[.53,1.50],[1.03,1.08]],
      roofHalf: .71, glassX: [-1.76,.80], pillars: [-.14,-1.18], doors: [.92,-.14,-1.14], nose: [[.24,-.05],[.45,.01],[.65,.02],[.85,.01],[.97,-.02]], wheelR: .40, seat: .06 }
  },
  taviro: {
  name: 'Taviro 20T', year: 2013, tag: 'Beş kapılı hatchback', drive: 'FWD', desc: 'Çevik ve affedici. Viraj çıkışında çabuk toparlar.',
    a: 1.22, b: 1.36, mass: 1210, torque: 268, grip: 1.05, redline: 6800, final: 3.95, engine: '1.6 turbo beslemeli', hcg: .48,
    defaults: { paint: '#86a10a', finish: 1, rim: 5, rimSize: 1, rimColor: '#7f8688', spoiler: 4 }, spoilers: [0, 4, 5, 3],
    body: { era: 2, hoodEnd: .13, plates: [.505, .018, .618, .02], crease: .42, smooth: .9, W: .90, front: 1.84, rear: -1.83, sill: .165, r: .078, bulgeF: .16, bulgeR: .175,
      top: [[-1.83,.94],[-1.74,1.015],[-1.5,1.030],[-.6,1.010],[.5,.985],[.95,.955],[1.35,.885],[1.65,.805],[1.84,.730]],
      half: [[-1.83,.715],[-1.77,.795],[-1.64,.868],[-1.36,.900],[-1.0,.858],[-.4,.815],[.3,.812],[.85,.856],[1.22,.895],[1.50,.868],[1.68,.818],[1.78,.760],[1.84,.695]],
      roof: [[-1.70,1.02],[-1.57,1.30],[-1.42,1.43],[-1.0,1.488],[-.55,1.508],[-.15,1.50],[.18,1.412],[.51,1.24],[.98,.96]],
      roofHalf: .55, glassX: [-1.27,.74], pillars: [-1.02,-.27], doors: [.76,-.30,-1.04],
      nose: [[.165,-.05],[.27,.012],[.44,.030],[.60,.008],[.75,-.05]], wheelR: .345 }
  }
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
