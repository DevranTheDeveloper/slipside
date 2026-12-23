// Parkurlar, bariyerler, sabit engeller ve rakip yapay zekâsı.
import { streets, wallD, kerbD, ground, wallN, hill, cobble, LOTS, lotXZ, FH, STRIP, RU } from './map.js';
// Parkur: kavşak listesi (harita.js içindeki kontrol noktaları). start: başlangıç çizgisinin metresi
export const ROUTES = {
  merkez: { name: 'Galata turu', start: 60, nodes: ['490,492', '680,310', '500,150', '440,186', '345,228'], via: ['kemeralti', 'kumbaraci', 'kumbaraci', 'bankalar', 'bankalar'] },
  halic: { name: 'Haliç turu', start: 70, nodes: ['482,538', '195,335', '345,228', '490,492'], via: ['tersane', 'yolcuzade', 'bankalar', 'kemeralti'] },
  liman: { name: 'Rıhtım turu', start: 150, nodes: ['482,538', '868,236'], via: ['rihtim', 'kemeralti'] },
  drag: { name: 'Köprü', open: true, start: 40, nodes: ['482,538', 'son'], via: ['kopru'] }
};
const slice = (id, a, b) => { const s = streets.find(q => q.id === id), i = s.at[s.keys.indexOf(a)], j = s.at[s.keys.indexOf(b)]; return (i < j ? s.pts.slice(i, j + 1) : s.pts.slice(j, i + 1).reverse()).map(p => [p.x, p.z, s.rh]); };
const memo = {};
export function buildRoute(id) {
  if (memo[id]) return memo[id]; const { nodes, via, open, start } = ROUTES[id], n = nodes.length, legs = via.map((s, q) => slice(s, nodes[q], nodes[(q + 1) % n])), L = legs.length;
  // köşeleri yuvarla: iki koldan kesip eğriyle bağla
  const out = []; for (let q = 0; q < L; q++) { const a = legs[q], b = legs[(q + 1) % L], len = a.length; let lo = a.lo || 0, hi = len; if (!(open && q === L - 1)) { const e = a[len - 1], p = a[len - 6], f = b[5], d = [e[0] - p[0], e[1] - p[1]], g = [f[0] - b[0][0], f[1] - b[0][1]], cs = (d[0] * g[0] + d[1] * g[1]) / Math.hypot(...d) / Math.hypot(...g); if (cs < .97) { const cut = Math.min(12, Math.round(6 + (1 - cs) * 4)); a.cut = cut; hi = len - cut; b.lo = cut; } else hi = len - 1; } a.hi = hi; }
  for (let q = 0; q < L; q++) { const a = legs[q], b = legs[(q + 1) % L]; for (let i = a.lo || 0; i < a.hi; i++) out.push(a[i]); if (a.cut) { const p = a[a.hi], c = b[0], e = b[a.cut], k = a.cut * 2; for (let i = 0; i < k; i++) { const t = i / k, u = 1 - t, h = .5519; const c1 = [p[0] + (c[0] - p[0]) * h, p[1] + (c[1] - p[1]) * h], c2 = [e[0] + (c[0] - e[0]) * h, e[1] + (c[1] - e[1]) * h]; out.push([0, 1].map(j => u * u * u * p[j] + 3 * u * u * t * c1[j] + 3 * u * t * t * c2[j] + t * t * t * e[j]).concat(Math.min(p[2], e[2]))); } } }
  let P = out; for (let k = 0; k < 6; k++) P = P.map((p, i) => { const N = P.length; if (open && (!i || i === N - 1)) return p; const a = P[(i + N - 1) % N], b = P[(i + 1) % N]; return [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4, p[2]]; });
  // eşit 2 m aralık
  if (!open) P.push(P[0]); const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const tot = cum.at(-1), N = Math.round(tot / 2), pts = []; let j = 0; for (let i = 0; i < N + (open ? 1 : 0); i++) { const s = i / N * tot; while (j < P.length - 2 && cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1), a = P[j], b = P[j + 1]; pts.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, w: a[2], s }); }
  const M = pts.length, at = i => pts[open ? Math.max(0, Math.min(M - 1, i)) : (i + M) % M]; pts.forEach((p, i) => { const a = at(i - 1), b = at(i + 1), d = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; p.y = hill(p.x, p.z); }); pts.forEach((p, i) => { const a = at(i - 2), b = at(i + 2), q = at(i + 4), r = at(i); p.k = Math.abs(a.tx * b.tz - a.tz * b.tx) / 8; const u = at(i - 5), v = at(i + 5); p.kv = Math.max(0, (2 * p.y - u.y - v.y) / 100); });
  const rt = { id, pts, len: tot, open: !!open, start: Math.round(start / 2) }; rt.bars = barriers(rt); rt.caps = rt.bars.map(b => ({ x0: b.x - b.nz * b.w, z0: b.z + b.nx * b.w, x1: b.x + b.nz * b.w, z1: b.z - b.nx * b.w, r: .55 })); return memo[id] = rt;
}
// Parkurdan ayrılan her sokak ağzına bariyer
function barriers(rt) {
  const near = (x, z) => { let d = 1e9, w = 8; for (const p of rt.pts) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; w = p.w; } } return Math.sqrt(d) - w; }, r = [];
  for (const s of streets) { let was = null; for (let i = 0; i < s.pts.length; i++) { const p = s.pts[i], inn = near(p.x, p.z) < 4.6 + s.hw * .35; if (was !== null && was !== inn) { const o = inn ? -1 : 1; r.push({ x: p.x, z: p.z, nx: p.tx * o, nz: p.tz * o, w: s.hw + 2 }); } was = inn; } }
  return r;
}
// Sabit engeller kapsül olarak: { x0,z0,x1,z1,r }. Hızlı arama için 16 m'lik kareler
export class Caps { constructor(l = []) { this.m = new Map(); l.forEach(c => this.add(c)); } add(c) { const R = c.r + 3.2; for (let i = Math.floor((Math.min(c.x0, c.x1) - R) / 16); i <= Math.floor((Math.max(c.x0, c.x1) + R) / 16); i++) for (let j = Math.floor((Math.min(c.z0, c.z1) - R) / 16); j <= Math.floor((Math.max(c.z0, c.z1) + R) / 16); j++) { const k = i * 4096 + j; let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(c); } } at(x, z) { return this.m.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)); } }
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(991);
// yol kenarına yarım çıkmış park halindeki arabalar, duvar dibinde insan grupları
export const parked = [], groups = [], fixed = []; const free = (x, z, d) => [...parked, ...groups].every(p => Math.hypot(p.x - x, p.z - z) > d);
export const junction = (s, i, m = 8) => { const p = s.pts[i]; return streets.some(o => o !== s && Math.abs(o.pts[0].x - p.x) < 600 && o.pts.some(q => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (o.hw + m) ** 2)); };
const side = (s, i, sd, o) => { const p = s.pts[i]; return [p.x - p.tz * sd * o, p.z + p.tx * sd * o]; };
for (const s of streets) if (s.id !== 'kopru') { const jn = s.pts.map((_, i) => junction(s, i, 7)); s.jn = jn; if (!s.link) for (const sd of [-1, 1]) for (let i = 4; i < s.pts.length - 4; i++) { if (jn[i]) continue; const p = s.pts[i], q = rnd();
  if (q < (s.cls === 'sokak' ? .07 : .15)) { const o = s.rh + (s.cls === 'sokak' ? .75 : 1.05), [x, z] = side(s, i, sd, o); if (free(x, z, 5.4) && wallD(x, z) < -1.05) { const h = Math.atan2(p.tz, p.tx) + (rnd() < .5 ? Math.PI : 0) + (rnd() - .5) * .08; parked.push({ x, z, h, k: rnd() * 1e6 | 0, y: hill(x, z) }); } }
  else if (q < .163) { const [x, z] = side(s, i, sd, s.hw - .1); if (free(x, z, 6) && Math.abs(wallD(x, z)) < .8) groups.push({ x, z, nx: p.tz * sd, nz: -p.tx * sd, n: 2 + (rnd() * 3 | 0) }); } } }
// park yerleri: buluşma ve ileride çevrim içi için hazır liste. Katlı otoparkta her kat ayrı.
export const spots = []; { const q = s => (s.length, rnd()); for (const l of LOTS) for (let k = 0; k <= l.kat; k++) { const y = l.y + k * FH, add = (u, v, d) => { const [x, z] = lotXZ(l, u, v), [ox, oz] = lotXZ(l, u, v + d * 5.5), [ex, ez] = lotXZ(l, u + Math.sign(u) * 4, v); if (!k && (Math.abs(v) > l.hd - 4 && wallD(ox, oz) < .6 || Math.abs(u) > l.hw - 3.4 && wallD(ex, ez) < .6)) return; spots.push({ lot: l.id, kat: k, u, v, d, x, z, y, h: l.a + d * Math.PI / 2 }); };
  const n = Math.floor((l.hw * 2 - 3) / 2.8); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.8; add(u, l.hd - 2.9, 1); if (l.kat) { if (Math.abs(u) < RU - 3) add(u, STRIP + 3.1, -1); } else { add(u, -l.hd + 2.9, -1); if (l.hd > 15 && Math.abs(u) < l.hw - 9) { add(u, 2.55, -1); add(u, -2.55, 1); } } } }
  const dol = { katli: .34, sahil: .16, iskele: .30, antrepo: .28, tepe: .30 }; for (const s of spots) if (q(s.lot) < dol[s.lot] * (s.kat === 3 ? .3 : 1)) { s.full = 1; parked.push({ x: s.x, z: s.z, h: s.h + (rnd() < .3 ? Math.PI : 0) + (rnd() - .5) * .05, k: rnd() * 1e6 | 0, y: s.y, lot: 1 }); } }
{ const l = LOTS[0], P = (u, v) => lotXZ(l, u, v), cap = (a, b, r, y0, y1) => { const [x0, z0] = P(...a), [x1, z1] = P(...b); fixed.push({ x0, z0, x1, z1, r, y0, y1 }); }; cap([-RU, STRIP], [RU, STRIP], .18); cap([RU, STRIP], [RU, -l.hd], .2, l.y - 2, l.y + 1.7); cap([-RU, STRIP], [-RU, -l.hd], .2, l.y + 3 * FH - 1.7, l.y + 3 * FH + 4); for (const u of [-26.4, -9.8, 9.8, 26.4]) cap([u, 11.2], [u, 11.2], .3); }
for (const p of parked) { const c = Math.cos(p.h) * 1.25, n = Math.sin(p.h) * 1.25; fixed.push({ x0: p.x - c, z0: p.z - n, x1: p.x + c, z1: p.z + n, r: .86, ...(p.lot ? { y0: p.y - 1.8, y1: p.y + 1.8 } : {}) }); }
for (const g of groups) fixed.push({ x0: g.x - g.nz * .8, z0: g.z + g.nx * .8, x1: g.x + g.nz * .8, z1: g.z - g.nx * .8, r: .95 });
export const statics = new Caps(fixed);
// Aracın içinde bulunduğu dünya: zemin, duvarlar, engeller. extra: yarış bariyerleri, live: hareketli engeller
export const world = (extra = []) => ({ ground, wallD, wallN, cobble, kerbD, statics, extra: new Caps(extra), live: [] });
export function locate(rt, x, z, hint = -1) {
  const N = rt.pts.length; let best = 1e9, bi = 0; const from = hint < 0 ? 0 : hint - 12, to = hint < 0 ? N : hint + 25;
  for (let q = from; q < to; q++) { const i = rt.open ? Math.max(0, Math.min(N - 1, q)) : (q + N * 2) % N, p = rt.pts[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; } }
  return { i: bi, d: Math.sqrt(best) };
}
// Rakip sürücü: oyuncuyla aynı fiziği kullanır.
export class Driver {
  constructor(rt, skill, lane) { this.rt = rt; this.skill = skill; this.lane = lane; this.stuck = 0; this.t = Math.random() * 9; this.i = -1; }
  think(car, inp, dt, others) {
    const rt = this.rt, N = rt.pts.length, l = locate(rt, car.x, car.z, this.i); this.i = l.i; this.t += dt;
    const at = k => rt.pts[rt.open ? Math.min(N - 1, l.i + k) : (l.i + k) % N], v = car.speed;
    let off = this.lane + Math.sin(this.t * .4 + this.lane) * .5;
    for (const o of others) if (o !== car) { const dx = o.x - car.x, dz = o.z - car.z, f = dx * Math.cos(car.h) + dz * Math.sin(car.h), s = -dx * Math.sin(car.h) + dz * Math.cos(car.h); if (f > 0 && f < 12 && Math.abs(s) < 2.2) off += s > 0 ? -2.6 : 2.6; }
    const lim = rt.pts[l.i].w - 2.4; off = Math.max(-lim, Math.min(lim, off));
    const p = at(Math.round(4 + v * .22)), tx = p.x - p.tz * off, tz = p.z + p.tx * off;
    let e = Math.atan2(tz - car.z, tx - car.x) - car.h; e = Math.atan2(Math.sin(e), Math.cos(e));
    let vmax = 99; for (let k = 0; k < 24 + v * 1.9; k += 2) { const q = at(k); if (q.k > .005 || q.kv > .008) { const vc = Math.min(Math.sqrt(car.sp.grip * 9.81 * (q.y > 2 ? .80 : .92) / Math.max(q.k, 1e-4)) * (1 - Math.min(.25, q.kv * 9)), Math.sqrt(9.81 * 1.25 / Math.max(q.kv, 1e-4))) * this.skill; vmax = Math.min(vmax, Math.sqrt(vc * vc + 2 * 6.4 * car.sp.brake ** .5 * Math.max(0, k * 2 - 3))); } }
    inp.steer = Math.max(-1, Math.min(1, e * 2.6)); inp.throttle = v < vmax ? 1 : 0; inp.brake = v > vmax + 1.5 ? 1 : 0; inp.hand = false;
    inp.nitro = vmax > 50 && v > 12 && Math.abs(e) < .08 && car.nitro > .3 && this.skill > .9;
    this.stuck = v < 1.5 ? this.stuck + dt : 0;
    if (this.stuck > 2.2) { const q = rt.pts[l.i]; car.reset(q.x, q.z, Math.atan2(q.tz, q.tx)); this.stuck = 0; }
  }
}
