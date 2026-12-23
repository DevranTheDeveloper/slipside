// Şehir haritası: Karaköy, Galata ve Tophane çevresinin sokak düzeninden esinle elle çıkarılmış, küçültülmüş yol ağı.
// Yol ağı için referans: © OpenStreetMap katkıcıları. Three.js'e bağlı değildir.
const K = 1.25, OX = 150, OY = 90; export const W = 988, D = 690;
const w = ([x, y]) => [(x - OX) * K, (y - OY) * K];
export const CLASS = { ana: [8.6, 3.5], cadde: [6.8, 3], sokak: [4.9, 2.1] };   // yol yarı genişliği, kaldırım
const BR = [-82 / 199.6, 182 / 199.6], BL = 700, B0 = w([482, 538]);             // köprü yönü, boyu
const RAW = {
  kemeralti: ['ana', [482,538],[490,492],[520,452],[570,404],[620,354],[680,310],[738,284],[800,258],[868,236]],
  tersane: ['ana', [482,538],[410,532],[345,520],[300,500],[272,455],[240,402],[212,362],[195,335]],
  yolcuzade: ['ana', [195,335],[205,300],[250,268],[300,246],[345,228]],
  necatibey: ['cadde', [482,538],[530,508],[578,466],[612,412],[660,372],[704,330],[738,284]],
  rihtim: ['cadde', [482,538],[530,556],[590,540],[645,500],[675,476],[705,452],[735,431],[765,410],[822,362],[875,318],[902,272],[868,236]],
  iskele: ['cadde', [738,284],[782,322],[822,362]],
  bankalar: ['cadde', [490,492],[452,468],[400,446],[362,422],[345,392],[343,335],[353,282],[345,228],[395,196],[440,186]],
  kumbaraci: ['cadde', [440,186],[500,150],[560,180],[610,236],[650,282],[680,310]],
  bogazkesen: ['cadde', [738,284],[728,232],[700,180],[650,136],[580,122],[500,150]],
  yemeniciler: ['cadde', [212,362],[203,410],[222,460],[258,518],[305,550],[360,567],[430,570],[482,538]],
  yuksek: ['sokak', [490,492],[488,430],[476,372],[470,320],[462,250],[440,186]],
  mandira: ['sokak', [470,320],[530,316],[580,328],[620,354]],
  dik: ['sokak', [580,328],[602,285],[610,236]],
  mumhane: ['sokak', [612,412],[650,446],[675,476]],
  denizci: ['sokak', [660,372],[702,402],[735,431]],
  gecit: ['sokak', [570,404],[612,412]],
  persembe: ['sokak', [272,455],[312,442],[362,422]],
  samur: ['sokak', [345,520],[366,476],[400,446]],
  billur: ['sokak', [410,532],[428,500],[452,468]],
  bugulu: ['sokak', [240,402],[285,384],[345,392]],
  murver: ['sokak', [285,384],[284,318],[300,246]],
  kule: ['sokak', [343,335],[398,338],[440,362],[476,372]],
  serdar: ['sokak', [395,196],[404,262],[398,338]],
  hoca: ['sokak', [530,316],[532,240],[560,180]],
  defterdar: ['sokak', [700,180],[652,196],[610,236]],
  saat: ['sokak', [782,322],[812,296],[800,258]]
};
// Catmull-Rom ile ~2 m aralıklı orta çizgi; kontrol noktalarının yerini saklar
export const streets = Object.entries(RAW).map(([id, [cls, ...c]]) => {
  const V = c.map(w), pts = [], at = [], n = V.length;
  for (let i = 0; i < n - 1; i++) { const a = V[i - 1] || V[i], b = V[i], d = V[i + 1], e = V[i + 2] || d, L = Math.hypot(d[0] - b[0], d[1] - b[1]), k = Math.max(2, Math.round(L / 2)); at.push(pts.length); for (let q = 0; q < k; q++) { const t = q / k, f = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t); pts.push({ x: f(0), z: f(1) }); } }
  at.push(pts.length); pts.push({ x: V[n - 1][0], z: V[n - 1][1] }); return { id, cls, rh: CLASS[cls][0], hw: CLASS[cls][0] + CLASS[cls][1], pts, at, keys: c.map(String) };
});
const kp = []; for (let q = 0; q <= BL / 2; q++) kp.push({ x: B0[0] + BR[0] * q * 2, z: B0[1] + BR[1] * q * 2 });
streets.push({ id: 'kopru', cls: 'ana', rh: 8.6, hw: 12.1, pts: kp, at: [0, kp.length - 1], keys: ['482,538', 'son'] });
// --- otoparklar: dünya konumu, açı, yarı boyutlar; gates: [sokak, kenar(u|v), yön]. kat > 0 ise rampayla çıkılan yapı ---
export const LOTS = [
  { id: 'katli', name: 'Katlı otopark', x: 584, z: 479, a: 2.09, hw: 28, hd: 17, kat: 3, gates: [['necatibey', 'v', 1], ['rihtim', 'u', 1]] },
  { id: 'sahil', name: 'Sahil otoparkı', x: 92, z: 543, a: .79, hw: 25, hd: 13, kat: 0, gates: [['yemeniciler', 'v', -1]] },
  { id: 'iskele', name: 'İskele otoparkı', x: 530, z: 611, a: 2.88, hw: 24, hd: 10.5, kat: 0, gates: [['rihtim', 'v', 1]] },
  { id: 'antrepo', name: 'Antrepo otoparkı', x: 876, z: 252, a: 2.09, hw: 27, hd: 17, kat: 0, gates: [['rihtim', 'v', -1], ['rihtim', 'u', 1]] },
  { id: 'tepe', name: 'Tepe otoparkı', x: 434, z: 158, a: 1.83, hw: 23, hd: 13, kat: 0, gates: [['yuksek', 'v', 1]] }
];
export const FH = 3.7, STRIP = -9.2, RU = 17;                                    // kat yüksekliği, rampa şeridinin iç kenarı, rampa yarı boyu
for (const l of LOTS) { l.c = Math.cos(l.a); l.s = Math.sin(l.a); l.links = []; for (const [sid, ax, d] of l.gates) { const e = ax === 'u' ? [d * l.hw, 3] : [0, d * l.hd], P = (u, v) => [l.x + l.c * u - l.s * v, l.z + l.s * u + l.c * v], g = P(...e), i0 = ax === 'u' ? P(e[0] - d * 5, e[1]) : P(e[0], e[1] - d * 5), S0 = streets.find(q => q.id === sid); let b = 1e9, t; for (const p of S0.pts) { const q = (p.x - g[0]) ** 2 + (p.z - g[1]) ** 2 + 2 * Math.max(0, -((p.x - g[0]) * (g[0] - i0[0]) + (p.z - g[1]) * (g[1] - i0[1]))) * 40; if (q < b) { b = q; t = p; } } const A = i0, Bq = [t.x, t.z], G2 = [g[0] + (g[0] - i0[0]) / 5 * 4, g[1] + (g[1] - i0[1]) / 5 * 4], pts = []; for (const [a, c] of [[A, G2], [G2, Bq]]) { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 2)); for (let q = pts.length ? 1 : 0; q <= n; q++) pts.push({ x: a[0] + (c[0] - a[0]) * q / n, z: a[1] + (c[1] - a[1]) * q / n }); } const s = { id: 'giris-' + l.id + ax, cls: 'sokak', link: 1, rh: 4.9, hw: 6.2, pts, at: [0, pts.length - 1], keys: [l.id + ax, l.id + ax + 'b'] }; streets.push(s); l.links.push(s); } }
export const lotUV = (l, x, z) => { const dx = x - l.x, dz = z - l.z; return [dx * l.c + dz * l.s, -dx * l.s + dz * l.c]; };
export const lotXZ = (l, u, v) => [l.x + l.c * u - l.s * v, l.z + l.s * u + l.c * v];
export const lotD = (l, x, z) => { const [u, v] = lotUV(l, x, z), a = Math.abs(u) - l.hw, b = Math.abs(v) - l.hd; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); };
const KT = LOTS[0];
for (const s of streets) { let l = 0; s.pts.forEach((p, i) => { const a = s.pts[Math.max(0, i - 1)], b = s.pts[Math.min(s.pts.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; if (i) l += Math.hypot(p.x - a.x, p.z - a.z); p.s = l; }); s.len = l; }
export const bridge = { x: B0[0], z: B0[1], dx: BR[0], dz: BR[1], len: BL };
// kıyı çizgisi: x'e göre z; güneyi deniz
const CO = [[90,330],[110,380],[150,440],[180,505],[235,565],[330,594],[440,600],[560,598],[600,580],[645,547],[705,499],[765,457],[830,407],[890,364],[926,314],[960,240]].map(w);
export const coastZ = x => { let i = 0; while (i < CO.length - 2 && x > CO[i + 1][0]) i++; const a = CO[i], b = CO[i + 1]; return a[1] + (b[1] - a[1]) * Math.max(-.5, Math.min(1.5, (x - a[0]) / (b[0] - a[0]))); };
export const sea = (x, z) => z > coastZ(x); export const coast = CO;

// --- ızgaralar (1 m): S = duvara uzaklık (içeride eksi), E = bordüre uzaklık, Hg = yükseklik ---
const NX = W + 1, NZ = D + 1, FAR = 40, S = new Float32Array(NX * NZ).fill(FAR), E = new Float32Array(NX * NZ).fill(FAR), Hg = new Float32Array(NX * NZ), C = new Float32Array(NX * NZ);
const segd = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
{ const T = new Float32Array(NX * NZ);
  for (const s of streets) { T.fill(99); const M = 34; for (let q = 0; q < s.pts.length - 1; q += 3) { const a = s.pts[q], b = s.pts[Math.min(s.pts.length - 1, q + 3)], x0 = Math.max(0, Math.min(a.x, b.x) - M | 0), x1 = Math.min(W, Math.max(a.x, b.x) + M | 0), z0 = Math.max(0, Math.min(a.z, b.z) - M | 0), z1 = Math.min(D, Math.max(a.z, b.z) + M | 0); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const d = segd(i, j, a, b), k = j * NX + i; if (d < T[k]) T[k] = d; } }
    for (let k = 0; k < T.length; k++) if (T[k] < 90) { const e = T[k] - s.rh; if (s.cls === 'sokak' ? e < E[k] : 0) C[k] = 1; else if (e < E[k]) C[k] = 0; E[k] = smin(E[k], e, 9); S[k] = smin(S[k], T[k] - s.hw, 6); } }
  for (const l of LOTS) { const R = Math.hypot(l.hw, l.hd) + 40; for (let j = Math.max(0, l.z - R | 0); j <= Math.min(D, l.z + R); j++) for (let i = Math.max(0, l.x - R | 0); i <= Math.min(W, l.x + R); i++) { const d = lotD(l, i, j), k = j * NX + i; if (d < 38) { if (d < .5) C[k] = 0; E[k] = Math.min(E[k], d); S[k] = Math.min(S[k], d); } } }
  // yamaç: kıyı kuşağının kuzeyinde yükselir, sokak aralarında düzlükler
  const BE = [[60,300],[120,326],[212,362],[275,440],[345,498],[490,480],[570,404],[680,310],[738,284],[868,236],[960,196],[1050,150]].map(w).map(([x, z]) => ({ x, z }));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let d = 1e9, up = 1; for (let q = 0; q < BE.length - 1; q++) { const a = BE[q], b = BE[q + 1], v = segd(i, j, a, b); if (v < d) { d = v; up = (b.x - a.x) * (j - a.z) - (b.z - a.z) * (i - a.x) < 0 ? 1 : -1; } } d *= up; const t = Math.max(0, Math.min(1, d / 280)); Hg[j * NX + i] = d > 0 ? 23 * t * t * (3 - 2 * t) + .85 * Math.min(1, d / 50) * Math.sin(d / 10.5) : 0; }
  const R = 7; for (let p = 0; p < 2; p++) { for (let j = 0; j < NZ; j++) { let a = 0; const o = j * NX; for (let i = -R; i <= R; i++) a += Hg[o + Math.max(0, i)]; for (let i = 0; i < NX; i++) { T[o + i] = a / (2 * R + 1); a += Hg[o + Math.min(W, i + R + 1)] - Hg[o + Math.max(0, i - R)]; } } for (let i = 0; i < NX; i++) { let a = 0; for (let j = -R; j <= R; j++) a += T[Math.max(0, j) * NX + i]; for (let j = 0; j < NZ; j++) { Hg[j * NX + i] = a / (2 * R + 1); a += T[Math.min(D, j + R + 1) * NX + i] - T[Math.max(0, j - R) * NX + i]; } } }
}
// otopark zemini düzleştirilir, çevresine yumuşakça bağlanır
for (const l of LOTS) { const h0 = l.y = Hg[Math.round(l.z) * NX + Math.round(l.x)], R = Math.hypot(l.hw, l.hd) + 22; for (let j = Math.max(0, l.z - R | 0); j <= Math.min(D, l.z + R); j++) for (let i = Math.max(0, l.x - R | 0); i <= Math.min(W, l.x + R); i++) { let t = 1 - Math.max(0, Math.min(1, (lotD(l, i, j) - 1.5) / 18)); t = t * t * (3 - 2 * t); const k = j * NX + i; Hg[k] += (h0 - Hg[k]) * t; } }
const bi = (A, x, z) => { const i = x | 0, j = z | 0, u = x - i, v = z - j, o = j * NX + i; return (A[o] * (1 - u) + A[o + 1] * u) * (1 - v) + (A[o + NX] * (1 - u) + A[o + NX + 1] * u) * v; };
const inG = (x, z) => x >= 0 && z >= 0 && x < W && z < D, kend = kp[kp.length - 1];
// y verilirse üst katlar hesaba katılır: yukarıda yalnızca yapının korkuluğu sınırdır
export const wallD = (x, z, y) => { if (y > KT.y + 1.9) { const d = lotD(KT, x, z); if (d < 5) return d; } return wall0(x, z); };
const wall0 = (x, z) => inG(x, z) ? bi(S, x, z) : Math.min(FAR, segd(x, z, kp[0], kend) - 12.1);
export const kerbD = (x, z) => inG(x, z) ? bi(E, x, z) : Math.min(FAR, segd(x, z, kp[0], kend) - 8.6);
export const cobble = (x, z) => inG(x, z) ? bi(C, x, z) : 0;
export const hill = (x, z) => bi(Hg, Math.max(0, Math.min(W - .001, x)), Math.max(0, Math.min(D - .001, z)));
export const KERB = .13;
// tekerin bastığı yükseklik: yamaç + bordür rampası + parke taşı pürüzü
// y: aracın o anki yüksekliği. Katlı otoparkta altındaki en yüksek kat ya da rampa seçilir.
export const ground = (x, z, y) => { if (y > KT.y - 2 && Math.abs(x - KT.x) < 34 && Math.abs(z - KT.z) < 34) { const [u, v] = lotUV(KT, x, z); if (Math.abs(u) < KT.hw + .4 && Math.abs(v) < KT.hd + .4) { const ramp = v < STRIP && Math.abs(u) < RU, n = Math.max(0, Math.min(ramp ? 2 : KT.kat, Math.floor((y + .95 - KT.y - (ramp ? (u + RU) / RU / 2 * FH : 0)) / FH))); return KT.y + n * FH + (ramp ? (u + RU) / RU / 2 * FH : 0); } } return ground0(x, z); };
// bir noktanın üstündeki tavan (yoksa çok yüksek)
export const ceiling = (x, z, y) => { if (lotD(KT, x, z) > .5) return 1e3; const [u, v] = lotUV(KT, x, z), g = ground(x, z, y) + FH, ramp = v < STRIP && Math.abs(u) < RU; return g > KT.y + (ramp ? 2 * FH + (u + RU) / RU / 2 * FH : KT.kat * FH) + .1 ? 1e3 : g - .34; };
const ground0 = (x, z) => { const e = kerbD(x, z), k = e < -.12 ? 0 : e > .12 ? 1 : (e + .12) / .24; return hill(x, z) + KERB * k + (cobble(x, z) > .5 ? .007 * Math.sin(x * 9.1) * Math.sin(z * 8.3) : 0); };
export const wallN = (x, z, y) => { const e = .6, a = wallD(x + e, z, y) - wallD(x - e, z, y), b = wallD(x, z + e, y) - wallD(x, z - e, y), l = Math.hypot(a, b) || 1; return [-a / l, -b / l]; };
export const grid = { S, E, NX, NZ };
