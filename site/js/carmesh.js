// Kodla üretilen araç gövdeleri. Her parça gövdenin kendi eğrilerinden türetilir, bu yüzden her araca oturur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARS, drop } from './data.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = t => t * t * (3 - 2 * t);
// Noktalardan eğri: s=0 köşeli, s=1 yumuşak (monoton kübik)
function curve(p, s) {
  const n = p.length, m = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], c = p[i]; if (i && i < n - 1 && (c[1] - a[1]) * (b[1] - c[1]) <= 0) return 0; return (b[1] - a[1]) / (b[0] - a[0]); });
  return x => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, L = lerp(p[i][1], p[i + 1][1], t), t2 = t * t, t3 = t2 * t;
    return lerp(L, (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1], s);
  };
}
function grid(nu, nv, fn) {
  const P = [], U = [], I = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv, i, j); P.push(q[0], q[1], q[2]); U.push(q[3] ?? i / nu, q[4] ?? j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const mirror = g => { const m = g.clone(), p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i)); if (m.index) { const a = m.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } m.computeVertexNormals(); return m; };
const box = (w, h, d, x, y, z, rz = 0, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const cyl = (r, l, x, y, z, ax = 'z', r2 = r, seg = 16) => { const g = new THREE.CylinderGeometry(r, r2, l, seg); ax === 'z' ? g.rotateX(Math.PI / 2) : ax === 'x' && g.rotateZ(Math.PI / 2); return g.translate(x, y, z); };

// Komşu yüzler belirli açıdan az kırılıyorsa yumuşat, fazlaysa keskin bırak.
function creased(g, ang) {
  const p = g.attributes.position.array, n = p.length / 9, fn = new Float32Array(n * 3), map = new Map(), key = new Int32Array(n * 3), acc = []; const q = v => Math.round(v * 2000);
  for (let t = 0; t < n; t++) { const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2]; fn[t * 3] = ay * bz - az * by; fn[t * 3 + 1] = az * bx - ax * bz; fn[t * 3 + 2] = ax * by - ay * bx;
    for (let k = 0; k < 3; k++) { const i = o + k * 3, h = (q(p[i]) + 8000) * 268435456 + (q(p[i + 1]) + 2000) * 16384 + q(p[i + 2]) + 8000; let e = map.get(h); if (e === undefined) { e = acc.length; map.set(h, e); acc.push([]); } acc[e].push(t); key[t * 3 + k] = e; } }
  const c = Math.cos(ang), N = g.attributes.normal.array, L = new Float32Array(n); for (let t = 0; t < n; t++) L[t] = Math.hypot(fn[t * 3], fn[t * 3 + 1], fn[t * 3 + 2]) || 1e-9;
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { let x = 0, y = 0, z = 0; const a = t * 3; for (const s of acc[key[a + k]]) { const b = s * 3; let d = (fn[a] * fn[b] + fn[a + 1] * fn[b + 1] + fn[a + 2] * fn[b + 2]) / (L[t] * L[s]); const f = d < 0 ? -1 : 1; if (Math.abs(d) >= c || s === t) { x += fn[b] * f; y += fn[b + 1] * f; z += fn[b + 2] * f; } } const l = Math.hypot(x, y, z) || 1, i = (a + k) * 3; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
}
class Bins {
  constructor() { this.m = {}; }
  add(k, ...gs) { for (let g of gs) { if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); (this.m[k] ||= []).push(g); } }
  both(k, ...gs) { for (const g of gs) this.add(k, g, mirror(g)); }
  build(mats, parent, crease) { for (const k in this.m) { const G = mergeGeometries(this.m[k]); if (crease && k === 'paint') creased(G, crease); const M = new THREE.Mesh(G, mats[k]); M.name = k === 'paintS' ? 'paint' : k; M.castShadow = k === 'paint' || k === 'glass'; parent.add(M); } }
}

// Gövde yüzeyi: diğer bütün parçalar bu fonksiyonları kullanır.
export function shell(id, b) {
  const c = CARS[id], B = c.body, wb = [0, .012, .06][b.wide], R = B.wheelR + .055, wy = B.wheelR, s = B.smooth;
  const top = curve(B.top, s), half0 = curve(B.half, Math.max(.4, s)), roof = curve(B.roof, s), nose = curve(B.nose, .8), xf = c.a, xr = -c.b, F = B.front, Rr = B.rear;
  const flare = x => Math.exp(-(((x - xf) / .40) ** 4)) + Math.exp(-(((x - xr) / .40) ** 4));
  const half = x => half0(x) + wb * flare(x) + .012 * flare(x);
  const bot = x => { for (const q of [xf, xr]) { const d = Math.abs(x - q); if (d < R) return B.era === 0 ? wy + R * (1 - (d / R) ** 2.9) ** (1 / 2.9) * .97 : wy + Math.sqrt(R * R - d * d); } return B.sill + (x > F - .35 ? .03 * (x - F + .35) / .35 : 0) + (x < Rr + .4 ? .10 * (Rr + .4 - x) / .4 : 0); };
  const deform = (x, y) => { if (x > F - .5) { const w = clamp((x - F + .5) / .5, 0, 1) ** 2; return x + nose(y) * w; } if (x < Rr + .4) { const w = clamp((Rr + .4 - x) / .4, 0, 1) ** 2; return x + (y > .62 ? (y - .62) * .22 : 0) * w - (y < .5 && y > .25 ? .02 : 0) * w; } return x; };
  // yan yüzey döneme göre: 0 düz ve kırık düzlemler, 1 akışkan omuz ve şişkin çamurluk, 2 gergin yüzey ve keskin karakter çizgisi
  const g2 = (v, c, w) => Math.exp(-(((v - c) / w) ** 2)), E = B.era, sw = B.sill;
  const bulge = (x, y) => {
    const yt = top(x), t = clamp((y - sw) / (yt - sw), 0, 1);
    if (E === 0) { const yc = .635, lo = y < yc ? 1 - .050 * ((yc - y) / (yc - sw)) : 1 - .060 * ((y - yc) / Math.max(.05, yt - yc)); return lo + (y < .34 ? -.012 * (.34 - y) / .14 : 0); }
    if (E === 1) { const yl = .70 + .050 * Math.cos((x + .5) * 1.1), hau = .030 * g2(x, xr, .55) * g2(y, .66, .22) + .026 * g2(x, xf, .5) * g2(y, .62, .22), arc = 1 - .075 * (1 - t) ** 2.6 - .12 * Math.max(0, t - .62) ** 1.5 * 2.2, mid = Math.exp(-(((x - .05) / .95) ** 4)); return arc + hau - .030 * mid * g2(y, yl - .20, .10) + .010 * g2(y, yl, .05); }
    const yl = .735 - .035 * x, y2 = .40 - .085 * x, mid = Math.exp(-(((x - .02) / .85) ** 6)), up = y > yl ? .085 * ((y - yl) / Math.max(.05, yt - yl)) : 0, dn = y <= yl ? .034 * clamp((yl - y) / .05, 0, 1) * (1 - .55 * clamp((yl - y - .05) / .25, 0, 1)) * (.35 + .65 * mid) : 0, sc = y < y2 ? -.020 * mid * clamp((y2 - y) / .03, 0, 1) : 0;
    return 1 - up - dn - sc * -1 * -1 - .06 * (1 - t) ** 4 + .018 * (g2(x, xr, .5) + g2(x, xf, .45)) * g2(y, .60, .2);
  };
  const lip = (x, y) => { let o = 0; for (const q of [xf, xr]) { const d = Math.hypot(x - q, y - wy) - R; if (d > .34 || d < -.12) continue; const c = Math.max(0, d); o += E === 0 ? .030 * sm(clamp((.17 - c) / .10, 0, 1)) : E === 1 ? .022 * Math.exp(-((c / .030) ** 2)) + .030 * Math.exp(-((c / .17) ** 2)) : .014 * Math.exp(-((c / .035) ** 2)) + .034 * sm(clamp((.24 - c) / .17, 0, 1)); } return o; };
  const side = (x, y) => half(x) * bulge(x, y) + lip(x, y);
  // ön/arka yüz: sg 0 orta, 1 köşe, >1 yana döner
  const plan = (f, a) => 1 - a ** (f ? B.noseP ?? 2.7 : 2);                       // önün üstten görünüşü: yüksek üs = daha küt burun
  const face = (f, sg, y, out = 0) => { const e = f ? F : Rr, d = f ? 1 : -1, k = f ? B.bulgeF : B.bulgeR, a = Math.abs(sg), q = Math.sign(sg) || 1; let x, z; if (a <= 1) { z = side(e, y) * a; x = e + d * k * plan(f, a); } else { x = e - d * (a - 1) * .9; z = side(x, y); } const n = a <= 1 ? .75 * a ** 3 : 1; return [deform(x, y) + d * out * (1 - n * .85), y, (z + out * n) * q]; };
  const shoulder = x => side(x, top(x)) - .03;
  const rh = B.roofHalf, y1 = Math.max(...B.roof.map(p => p[1])), cab = (x, y) => { const yb = top(x), t = clamp((y - yb) / (y1 - yb), 0, 1); return lerp(shoulder(x) - .035, rh, t ** 1.15); };
  const line = x => E === 0 ? .635 : E === 1 ? .70 + .050 * Math.cos((x + .5) * 1.1) : .735 - .035 * x;
  const crown = (x, z, zs) => { const q = Math.abs(z) / zs, h = x > .8 ? 1 : 0; return .024 * (1 - q * q) + h * (E === 0 ? (q < .56 ? .010 : .010 * Math.max(0, 1 - (q - .56) * 22)) : E === 1 ? .018 * g2(q, .62, .17) : (q > .30 && q < .60 ? .014 * (1 - Math.abs(q - .45) / .15) : 0)); };
  return { plan, crown, c, B, F, Rr, xf, xr, R, wy, line, top, half, roof, bot, deform, side, face, shoulder, cab, y1, wb, wheelZ: x => half(x) - .115 };
}

function body(S, bins) {
  const { B, F, Rr, xf, xr, R } = S, xs = new Set();
  for (let i = 0; i <= 56; i++) xs.add(+(Rr + (F - Rr) * i / 56).toFixed(4));
  for (const p of B.top) xs.add(p[0]);
  let X = [...xs].filter(x => Math.abs(x - xf) > R + .01 && Math.abs(x - xr) > R + .01);
  for (const q of [xf, xr]) { X.push(q - R - .0005, q + R + .0005); for (let i = 1; i <= 8; i++) for (const e of [-1, 1]) { const x = q + e * (R + i * .026); if (x > Rr + .02 && x < F - .02) X.push(x); } for (let i = 0; i <= 26; i++) X.push(q - (R - .0005) * Math.cos(i / 26 * Math.PI)); }
  X.sort((a, b) => a - b);
  const NS = 32, NC = B.era === 0 ? 2 : 7, NT = 9, L = F - Rr, r = B.r;
  const sect = (x, j) => {
    const yt = S.top(x), y0 = Math.min(S.bot(x), yt - .06), rr = Math.min(r, (yt - y0) * .5), zs = S.side(x, yt - rr);
    if (j <= NS) { const yk = clamp(S.line(x), y0 + .02, yt - rr - .01), jk = 21, y = j <= jk ? lerp(y0, yk, j / jk) : lerp(yk, yt - rr, (j - jk) / (NS - jk)); return [S.side(x, y), y, .60 * y / 1.5]; }
    if (j <= NS + NC) { const a = (j - NS) / NC * Math.PI / 2; return [zs - rr * 1.3 * (1 - Math.cos(a)), yt - rr + rr * Math.sin(a), .60 + .1 * (j - NS) / NC]; }
    const t = (j - NS - NC) / NT, z = (zs - rr * 1.3) * (1 - t), end = Math.min(1, (F - x) / .5, (x - Rr) / .3); return [z, yt + S.crown(x, z, zs) * Math.max(0, end), .70 + .30 * t];
  };
  const N = NS + NC + NT;
  bins.both('paint', grid(X.length - 1, N, (u, v, i, j) => { const x = X[i], [z, y, vv] = sect(x, j); return [S.deform(x, y), y, z, (x - Rr) / L, vv]; }));
  for (const f of [1, 0]) { const e = f ? F : Rr, k = f ? B.bulgeF : B.bulgeR, d = f ? 1 : -1; bins.both('paint', grid(10, N, (u, v, i, j) => { const [z, y, vv] = sect(e, j), a = 1 - u; return [S.deform(e + d * k * S.plan(f, a), y), y, z * a, f ? .995 : .005, vv]; })); }
  // çamurluk içi ve alt taban
  for (const q of [xf, xr]) { const n = 30, zi = S.half(q) - .37, P = i => { if (!i || i === n) return [q + (i ? 1 : -1) * R, B.sill + .02]; const x = q - Math.cos((i - 1) / (n - 2) * Math.PI) * (R - .0006); return [x, Math.max(S.bot(x), B.sill + .02)]; };
    bins.both('black', grid(n, 1, (u, v, i, j) => { const [x, y] = P(i); return [x, y + .002, j ? zi : S.side(x, y) - .003]; })); bins.both('black', grid(n, 1, (u, v, i, j) => { const [x, y] = P(i); return [j ? q : x, j ? S.wy : y + .002, zi]; })); }
  bins.add('black', box(F - Rr - .4, .10, B.W * 1.15, (F + Rr) / 2, B.sill + .06, 0));
}
function cabin(S, bins, opt) {
  const { B } = S, x0 = B.roof[0][0], x1 = B.roof.at(-1)[0], NS = 6, NT = 8, cr = z => .03 * (1 - (z / B.roofHalf) ** 2);
  const [ga, gb] = B.glassX, ymax = x => S.roof(x) - .062, ymin = x => S.top(x) + .028, open = x => ymax(x) - ymin(x);
  let fx = gb; while (open(fx) > .03 && fx < x1) fx += .01; let rx = ga; while (open(rx) > .03 && rx > x0) rx -= .01; rx = Math.max(rx, ga - .1); fx = Math.min(fx, gb + .24);
  const bounds = [rx, ...B.pillars.filter(p => p > rx + .1 && p < fx), fx], wins = bounds.slice(0, -1).map((a, i) => [a + (i ? .028 : 0), bounds[i + 1] - (i < bounds.length - 2 ? .028 : 0)]);
  const peak = B.roof.reduce((a, p, i) => p[1] > B.roof[a][1] ? i : a, 0), ws = [B.roof.find((p, i) => i > peak && p[1] < B.roof[peak][1] - .03)[0] - .02, x1 - .03], rs = [x0 + .03, [...B.roof].reverse().find((p, i, r) => r.length - 1 - i < peak && p[1] < B.roof[peak][1] - .03)[0] + .02];
  const rr = x => Math.min(.05, Math.max(.001, (S.roof(x) - S.top(x)) * .4)), scr = x => Math.max(.08, S.cab(x, S.roof(x) - rr(x)) - rr(x) - .022), topY = (x, z) => S.roof(x) + cr(z) * Math.min(1, Math.max(0, S.roof(x) - S.top(x)) * 6), IN = (x, w) => x > w[0] && x < w[1];
  let X = []; for (let i = 0; i <= 46; i++) X.push(lerp(x0, x1, i / 46)); X.push(...ws, ...rs, ...wins.flat()); X = [...new Set(X.map(v => +v.toFixed(4)))].sort((a, b) => a - b); X = X.filter((x, i) => !i || x - X[i - 1] > .0015);
  const sec = (x, j) => { const yb = S.top(x) - .012, yt = Math.max(S.roof(x), yb + .002), r = rr(x), lo = Math.min(Math.max(ymin(x), yb), yt - r), hi = Math.max(lo, Math.min(ymax(x), yt - r));
    if (j <= NS) { const y = [yb, lo, lerp(lo, hi, .33), lerp(lo, hi, .66), hi, lerp(hi, yt - r, .5), yt - r][j]; return [S.cab(x, y), y, .6 * y / 1.5]; }
    const k = j - NS, zm = S.cab(x, yt - r); if (k <= 3) { const a = k / 3 * Math.PI / 2; return [zm - r * (1 - Math.cos(a)), yt - r + r * Math.sin(a) * 1 + (k === 3 ? topY(x, zm - r) - yt : 0), .7 + .02 * k]; }
    const w = Math.min(scr(x), zm - r); const z = w * (1 - (k - 4) / (NT - 4)); return [z, topY(x, z), .78 + .22 * (k - 4) / (NT - 4)]; };
  const pos = [], uv = [], tri = (a, b, c) => { for (const q of [a, b, c]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } };
  for (let i = 0; i < X.length - 1; i++) { const m = (X[i] + X[i + 1]) / 2, inSide = wins.some(w => IN(m, w)), inTop = IN(m, ws) || IN(m, rs); for (let j = 0; j < NS + NT; j++) { if (inSide && j >= 1 && j < 4 || inTop && j >= NS + 4) continue; const P = (ii, jj) => { const [z, y, v] = sec(X[ii], jj); return [X[ii], y, z, (X[ii] - S.Rr) / (S.F - S.Rr), v]; }, a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); tri(a, b, d); tri(b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); bins.both('paint', g);
  const side = (a, b, f0, f1, out, key) => { const n = Math.max(2, Math.round((b - a) * 16)); bins.both(key, grid(n, 3, (u, v) => { const x = lerp(a, b, u), lo = f0(x), hi = Math.max(lo + .001, f1(x)), y = lerp(lo, hi, v); return [x, y, S.cab(x, y) + out]; })); };
  const belt = 'trim'; for (const w of wins) side(w[0], w[1], ymin, ymax, .002, 'glass'); side(rx - .02, fx + .02, x => ymin(x) - .016, x => ymin(x) + .006, .006, belt); side(rx - .02, fx + .02, x => ymax(x) - .006, x => ymax(x) + .012, .006, belt); for (let i = 1; i < bounds.length - 1; i++) side(bounds[i] - .032, bounds[i] + .032, x => ymin(x) - .01, x => ymax(x) + .01, .005, 'trim'); side(rx - .022, rx + .006, ymin, ymax, .006, 'trim');
  if (B.era === 0) side(x0 + .30, fx + .1, x => S.roof(x) - .030, x => S.roof(x) - .020, .012, 'trim');
  const front = (a, b, k0, k1, out, key, n = 14) => bins.add(key, grid(n, 16, (u, v) => { const x = lerp(a, b, u), w = scr(x), z = lerp(w * k0, w * k1, v), d = .02, sl = (S.roof(x + d) - S.roof(x - d)) / (2 * d), L = Math.hypot(1, sl); return [x - sl / L * out, topY(x, z) + out / L, z]; }));
  for (const [a, b] of [ws, rs]) { front(a, b, -1, 1, .001, 'glass'); front(a - .012, a + .03, -1, 1, .004, 'trim', 1); front(b - .035, b + .012, -1, 1, .004, 'trim', 1); front(a, b, -1.0, -.965, .004, 'trim'); front(a, b, .965, 1.0, .004, 'trim'); }
  // iç mekân
  const K = B.seat || 0, fl = B.sill + .085 + (S.y1 - 1.38) * .75, seat = (x, z) => { const rb = (w, h, d, X, Y, rz) => new THREE.BoxGeometry(w, h, d, 2, 2, 2).rotateZ(rz).translate(X, Y, z); bins.add(opt.kit === 2 ? 'caliper' : 'seat', rb(.46, .14, .44, x, fl + .20, .06), rb(.13, .56, .42, x - .27, fl + .47, .20)); bins.add('seat', new THREE.CapsuleGeometry(.062, .13, 4, 10).rotateX(Math.PI / 2).scale(.75, 1.15, 1).rotateZ(.16).translate(x - .36, fl + .84, z), box(.016, .10, .016, x - .345, fl + .74, z - .05), box(.016, .10, .016, x - .345, fl + .74, z + .05)); };
  for (const z of [-.36, .36]) { seat(.02 + K, z); if (opt.weight < 1 && !B.two) seat(-.80 + K, z); } bins.add('seat', box(1.9, .03, 1.3, -.25, fl, 0), box(.34, .22, 1.36, x1 - .40, S.top(x1) - .13, 0), box(.7, .16, .22, .15, fl + .10, 0), box(.05, .30, 1.3, x0 + .34, S.top(x0) - .18, 0)); bins.add('screen', box(.012, .09, .19, x1 - .585, S.top(x1) - .07, .0)); const sx = x1 - .66, sy = S.top(x1) - .06; bins.add('black', new THREE.TorusGeometry(.175, .017, 8, 24).rotateY(Math.PI / 2).rotateZ(-.35).translate(sx, sy, -.36), cyl(.018, .3, sx + .13, sy - .05, -.36, 'x'));
  if (opt.driver) { const sk = new THREE.SphereGeometry(.125, 14, 10).scale(1, 1.1, .95).translate(-.10 + K, fl + .92, -.36); bins.add('rim', sk); bins.add('black', new THREE.SphereGeometry(.112, 12, 8).scale(1, .55, .95).translate(-.07 + K, fl + .925, -.36)); bins.add('seat', new THREE.CapsuleGeometry(.17, .30, 4, 10).scale(.8, 1, 1.25).rotateZ(.18).translate(-.13 + K, fl + .53, -.36)); for (const z of [-.14, .14]) bins.add('seat', new THREE.CapsuleGeometry(.05, .44, 3, 8).rotateZ(1.25).translate(.16 + K, fl + .60, -.36 + z)); }
  if (opt.weight === 3) for (const z of [-.60, .60]) bins.add('chrome', cyl(.02, .95, -.55 + K, fl + .46, z * .93, 'y'), cyl(.02, .62, -.26 + K, S.roof(-.26 + K) - .13, z * .78, 'x')); if (opt.weight === 3) bins.add('chrome', cyl(.02, 1.0, -.55 + K, S.roof(-.55 + K) - .13, 0, 'z'), cyl(.018, 1.35, -.55 + K, fl + .5, 0, 'z').rotateX(0));
  // silecek, ayna, anten
  bins.add('black', box(.02, .012, .52, x1 - .02, S.top(x1) + .035, .25, 0, .12), box(.02, .012, .52, x1 - .02, S.top(x1) + .035, -.32, 0, .12));
  const mx = fx - .13, my = S.top(mx) + .09, mz = S.cab(mx, my), pw = [.42, .78, .60][B.era];   // ayna: döneme göre köşeli ya da yuvarlak gövde, içe gömülü cam, ince ayak
  { const g = new THREE.SphereGeometry(1, 28, 18), q = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** pw; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = f(q.getY(i)), Z = f(q.getZ(i)), l = Math.max(1, Math.hypot(Y, Z) / (B.era === 0 ? 1.28 : 1.12)); q.setXYZ(i, X < 0 ? -Math.min(.42, -X) : X * (1 - .12 * Z), Y / l, Z / l); } g.scale(.078, .060, .105).rotateY(-.10).translate(mx + .015, my + .025, mz + .155); g.computeVertexNormals(); bins.both('paintS', g);
    const c = new THREE.CircleGeometry(1, 28), k = c.attributes.position; for (let i = 0; i < k.count; i++) { const Y = f(k.getY(i)), Z = f(k.getX(i)), l = Math.max(1, Math.hypot(Y, Z) / (B.era === 0 ? 1.28 : 1.12)); k.setXYZ(i, 0, Y / l * .050, Z / l * .092); } c.rotateY(-.10).translate(mx - .0195, my + .025, mz + .155); c.computeVertexNormals(); bins.both('chrome', c); bins.both('black', box(.045, .022, .13, mx + .022, my - .022, mz + .055), box(.05, .035, .02, mx + .025, my - .02, mz + .005)); }
}
function details(S, bins, b) {
  const { B, F, Rr, xf, xr, R } = S, id = S.c === CARS.volken ? 0 : S.c === CARS.miravel ? 1 : S.c === CARS.ardeno ? 2 : 3, sharp = B.era === 0;
  // yüz üzerine dörtgen yama: köşeler [s,y]
  const patch = (f, key, q, out = .006, sym = true, n = 10, m = 5) => { const g = grid(n, m, (u, v) => { const s = lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), y = lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v); return S.face(f, s, y, out); }); sym ? bins.both(key, g) : bins.add(key, g); };
  const bar = (f, key, s0, s1, y0, y1, out, n = 26) => { const mx = 1 + ((f ? F - xf : xr - Rr) - R - .035) / .9; s0 = Math.max(s0, -mx); s1 = Math.min(s1, mx); // çıkıntılı bant
    const A = (s, y, o) => S.face(f, s, y, o); bins.add(key, grid(n, 3, (u, v, i, j) => { const s = lerp(s0, s1, u); return j === 0 ? A(s, y0, -.02) : j === 1 ? A(s, y0, out) : j === 2 ? A(s, y1, out) : A(s, y1, -.02); })); for (const s of [s0, s1]) bins.add(key, grid(1, 1, (u, v) => A(s, v ? y1 : y0, u ? out : -.02))); };
  // kapı hatları, kollar, kaput hattı
  const yv = (x, a, z, w = .004) => bins.both('line', grid(1, 14, (u, v) => { const y = lerp(a, z, v), X = x + (u - .5) * w * 2; return [S.deform(X, y), y, S.side(X, y) + .0025]; }));
  const xh = (y, a, z, w = .004) => bins.both('line', grid(24, 1, (u, v) => { const x = lerp(a, z, u), Y = (typeof y === 'function' ? y(x) : y) + (v - .5) * w * 2; return [S.deform(x, Y), Y, S.side(x, Y) + .0025]; }));
  const doorTop = x => S.top(x) - B.r * .6, dl = S.bot(B.doors[0]) > .4 ? B.sill + .10 : B.sill + .085;
  for (const q of B.doors) yv(q, Math.max(dl, S.bot(q) + .02), doorTop(q)); { const q = B.doors.at(-1), z = Math.max(q, xr + R + .03); xh(dl, z, B.doors[0]); }   // sedanda üçüncü kapı hattı
  for (const q of B.doors.slice(1)) { const x = q + .15, y = S.top(x) - (sharp ? .15 : .175); bins.both(sharp ? 'black' : 'paint', box(.19, .030, .036, x, y, S.side(x, y) + .012)); bins.both('black', box(.20, .055, .006, x, y - .002, S.side(x, y) + .001)); }
  const xt = (z, a, e) => bins.both('line', grid(18, 1, (u, v) => { const x = lerp(a, e, u), Z = z(x) + (v - .5) * .009, y = S.top(x) + S.crown(x, Z, S.shoulder(x)) + .003; return [S.deform(x, y), y, Z]; }));
  const hx = B.roof.at(-1)[0], hoodE = F - (B.hoodEnd ?? .22); { const w = x => S.shoulder(x) - B.r * 1.4 - .03, m = (hx + hoodE) / 2, z0 = w(hx), z2 = w(hoodE), z1 = Math.min(w(m), (z0 + z2) / 2 + .05); xt(x => { const t = clamp((x - hx) / (hoodE - hx), 0, 1); return z0 * (1 - t) * (1 - 2 * t) + 4 * z1 * t * (1 - t) + z2 * t * (2 * t - 1); }, hx, hoodE); } bins.add('line', grid(1, 20, (u, v) => { const w = S.shoulder(hoodE) - B.r * 1.4 - .03, z = lerp(-w, w, v), x = hoodE + (u - .5) * .010, y = S.top(x) + S.crown(x, z, S.shoulder(x)) + .003; return [S.deform(x, y), y, z]; }));
  // bagaj / arka kapak hattı, depo kapağı, yan sinyal, cam altı
  if (B.boot) xt(x => S.shoulder(x) - .08, Rr + .08, B.roof[0][0]); else patch(0, 'line', [[-.80, S.top(Rr) - .035], [.80, S.top(Rr) - .035], [.80, S.top(Rr) - .028], [-.80, S.top(Rr) - .028]], .004, false, 22, 1);
  bins.add('line', new THREE.TorusGeometry(.068, .003, 4, 20).translate(xr + R * .3, S.wy + R + .15, S.side(xr + R * .3, S.wy + R + .15) + .003)); { const x = xf - R - .09, y = .56; bins.both('amber', box(.075, .022, .008, x, y, S.side(x, y) + .003)); }
  // yüzeye dik yuvarlak far: reflektör, halka, ampul
  const round = (f, s0, y, r, key = 'lamp', out = .012, both = true) => { const P0 = S.face(f, s0, y, out), P1 = S.face(f, s0 + .03, y, out), P2 = S.face(f, s0, y + .03, out), n = new THREE.Vector3(...P1).sub(new THREE.Vector3(...P0)).cross(new THREE.Vector3(...P2).sub(new THREE.Vector3(...P0))).normalize(); if (n.x * (f ? 1 : -1) < 0) n.negate(); n.y *= .2; n.z *= .55; n.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), ad = (k, g, o) => { g.applyQuaternion(q).translate(P0[0] + n.x * o, P0[1] + n.y * o, P0[2] + n.z * o); both ? bins.both(k, g) : bins.add(k, g); };
    ad('chrome', new THREE.TorusGeometry(r, r * .10, 8, 26), .004); if (key === 'lamp') { ad('reflect', new THREE.CylinderGeometry(r, r * .42, r * .5, 24, 1, true).rotateX(Math.PI / 2), -r * .20); ad('lamp', new THREE.SphereGeometry(r * .46, 14, 8, 0, 7, 0, 1.5).rotateX(Math.PI / 2), -r * .30); } else { ad(key, new THREE.CircleGeometry(r, 24), .003); ad('tail', new THREE.TorusGeometry(r * .62, r * .10, 6, 24), .006); } };
  const slab = (f, y0, y1, out, s1 = 1.36, key = 'paint') => bar(f, key, -s1, s1, y0, y1, out, 34), lo = B.sill + .03;
  if (id === 0) { // Volken: yatık kama burun, dörtlü yuvarlak far bant içinde, kalın katmanlı tampon
    patch(1, 'black', [[-1.0, .535], [1.0, .535], [1.0, .665], [-1.0, .665]], .004, false, 26); round(1, .63, .600, .052); round(1, .83, .600, .052); for (let i = 0; i < 3; i++) bar(1, 'trim', -.50, .50, .556 + i * .034, .564 + i * .034, .016); bar(1, 'chrome', -.075, .075, .580, .622, .020, 6); patch(1, 'amber', [[1.02, .55], [1.18, .55], [1.18, .65], [1.02, .65]], .010);
    slab(1, .355, .500, .055); slab(1, .425, .445, .062, 1.35, 'black'); slab(0, .375, .530, .050); slab(0, .445, .465, .057, 1.35, 'black'); xh(.455, xr + R + .14, xf - R - .14, .016); if (!b.front) round(1, .70, lo + .115, .034, 'lamp', .012);
    patch(0, 'black', [[-1.0, .615], [1.0, .615], [1.0, .785], [-1.0, .785]], .005, false, 26); patch(0, 'tail', [[.44, .628], [1.12, .628], [1.12, .772], [.44, .772]], .010); for (const q of [.60, .78, .95]) patch(0, 'black', [[q, .628], [q + .018, .628], [q + .018, .772], [q, .772]], .013); patch(0, 'tailOn', [[.62, .715], [.94, .715], [.94, .755], [.62, .755]], .014); patch(0, 'rev', [[.46, .645], [.58, .645], [.58, .755], [.46, .755]], .014); patch(0, 'amber', [[.97, .645], [1.10, .645], [1.10, .755], [.97, .755]], .014);
  } else if (id === 1) { // Miravel: derin damla mercek, içinde iki yuvarlak projektör; gülen alt ağız
    patch(1, 'black', [[.46, .455], [1.06, .505], [1.50, .690], [.74, .600]], .006); patch(1, 'reflect', [[.52, .468], [1.03, .512], [1.40, .670], [.76, .590]], .010); round(1, .73, .528, .048, 'lamp', .018); round(1, .96, .562, .044, 'lamp', .018); patch(1, 'amber', [[1.12, .575], [1.27, .625], [1.33, .662], [1.17, .625]], .016);
    patch(1, 'mesh', [[-.36, .455], [.36, .455], [.46, .520], [-.46, .520]], .006, false, 18); bar(1, 'chrome', -.40, .40, .484, .492, .016); slab(1, .300, .425, .030, 1.30); if (!b.front) round(1, .80, lo + .10, .036, 'lamp', .012);
    slab(0, .330, .470, .035, 1.30); patch(0, 'black', [[.70, .545], [1.06, .545], [1.14, .890], [.88, .870]], .006, true, 8, 10); round(0, .885, .635, .056, 'tailOn', .010); round(0, .965, .775, .056, 'tailOn', .010); round(0, .80, .565, .022, 'rev', .010);
  } else if (S.c.face) S.c.face({ S, B, F, Rr, xf, xr, R, b, bins, patch, bar, round, slab, xh, yv, grid, box, cyl, lerp, clamp, lo, top: S.top, face: S.face });
  else { // Ardeno: ince bıçak far, köşeli dev ızgara çerçevesi, boydan boya ince stop
    patch(1, 'black', [[.44, .520], [1.10, .562], [1.40, .640], [.56, .598]], .006); patch(1, 'reflect', [[.50, .530], [1.08, .568], [1.32, .628], [.60, .590]], .010); round(1, .70, .562, .032, 'lamp', .016); round(1, .86, .574, .032, 'lamp', .016); round(1, 1.0, .588, .028, 'lamp', .016); patch(1, 'drl', [[.45, .506], [1.12, .548], [1.36, .604], [1.12, .560]], .016);
    patch(1, 'mesh', [[-.40, .345], [.40, .345], [.50, .565], [-.50, .565]], .006, false, 22); for (const [y0, y1] of [[.335, .347], [.563, .575]]) bar(1, 'trim', -.50, .50, y0, y1, .020); bar(1, 'chrome', -.06, .06, .44, .475, .020, 6); slab(1, .270, .325, .035, 1.32); patch(1, 'black', [[.62, .30], [1.02, .33], [1.06, .455], [.72, .425]], .010); patch(1, 'paint', [[.66, .372], [1.05, .398], [1.05, .410], [.67, .384]], .030);
    slab(0, .300, .420, .040, 1.32); patch(0, 'black', [[-1.04, .690], [1.04, .690], [1.04, .800], [-1.04, .800]], .006, false, 28); patch(0, 'tail', [[.40, .700], [1.16, .700], [1.22, .790], [.48, .790]], .012); patch(0, 'tailOn', [[-1.12, .772], [1.12, .772], [1.12, .784], [-1.12, .784]], .018, false, 34); patch(0, 'tailOn', [[.98, .705], [1.10, .705], [1.14, .775], [1.02, .775]], .018); patch(0, 'rev', [[.30, .702], [.38, .702], [.38, .755], [.30, .755]], .012);
  }
  // ön tampon kitleri
  const lit = b.front;
  if (lit === 0) { patch(1, 'black', [[-.62, lo + .05], [.62, lo + .05], [.55, lo + .16], [-.55, lo + .16]], .006, false, 20); if (id === 1 || id === 2) patch(1, 'black', [[.72, lo + .07], [.92, lo + .07], [.92, lo + .15], [.76, lo + .15]], .006); }
  if (lit === 1) { patch(1, 'mesh', [[-.66, lo + .04], [.66, lo + .04], [.56, lo + .20], [-.56, lo + .20]], .008, false, 20); patch(1, 'black', [[.74, lo + .03], [1.0, lo + .03], [.98, lo + .19], [.78, lo + .17]], .010); bar(1, 'paint', -1.28, 1.28, lo - .035, lo + .015, .05); for (const s of [.80, .88]) bins.both('paint', grid(1, 1, (u, v) => S.face(1, s + v * .02, lerp(lo + .03, lo + .18, v), .004 + u * .03))); }
  if (lit === 2) { patch(1, 'mesh', [[-.70, lo + .01], [.70, lo + .01], [.60, lo + .235], [-.60, lo + .235]], .010, false, 22); patch(1, 'black', [[.76, lo], [1.06, lo], [1.02, lo + .22], [.70, lo + .235]], .012); bar(1, 'carbon', -1.34, 1.34, lo - .05, lo - .032, .13); bar(1, 'paint', -1.30, 1.30, lo - .03, lo + .012, .045); bar(1, 'paint', -.70, .70, lo + .115, lo + .13, .02);
    for (const [y, s] of [[lo + .08, 1.16], [lo + .17, 1.20]]) bins.both('carbon', grid(5, 1, (u, v) => { const p = S.face(1, s + u * .24, y + u * .05, .002 + v * .085); return p; })); bins.both('chrome', cyl(.006, .13, F + B.bulgeF * .7 + .02, lo + .02, .28, 'y')); }
  // arka tampon kitleri
  const rl = B.sill + .11;
  if (b.rear === 0) patch(0, 'black', [[-.60, rl], [.60, rl], [.56, rl + .07], [-.56, rl + .07]], .006, false, 18);
  if (b.rear === 1) { patch(0, 'black', [[-.72, rl], [.72, rl], [.60, rl + .13], [-.60, rl + .13]], .008, false, 18); bar(0, 'paint', -1.28, 1.28, rl - .05, rl + .005, .045); }
  if (b.rear === 2) { patch(0, 'carbon', [[-.78, rl - .02], [.78, rl - .02], [.62, rl + .17], [-.62, rl + .17]], .010, false, 18); for (let i = -3; i <= 3; i++) bins.add('carbon', grid(1, 1, (u, v) => S.face(0, i * .17, lerp(rl - .06, rl + .15, v), .005 + u * lerp(.13, .03, v)))); bar(0, 'carbon', -1.30, 1.30, rl - .07, rl - .05, .10); }
  // egzoz
  const ex = S.face(0, 0, rl)[0] - .01, pipe = (z, r) => { bins.add('chrome', new THREE.CylinderGeometry(r, r, .13, 18, 1, true).rotateZ(Math.PI / 2).translate(ex + .055, rl - .005, z)); bins.add('black', new THREE.CircleGeometry(r * .92, 18).rotateY(-Math.PI / 2).translate(ex + .03, rl - .005, z)); };
  S.pipes = b.exhaust === 0 ? [-.42] : b.exhaust === 1 ? [-.48, .48] : [-.07, .07]; S.pipes.forEach(z => pipe(z, [.032, .042, .055][b.exhaust])); S.pipe = [ex - .06, rl, S.pipes[0]];
  // marşpiyel
  if (b.skirt) { const w = [0, .035, .075][b.skirt], y0 = B.sill - [0, .03, .045][b.skirt], y1 = B.sill + [0, .05, .015][b.skirt]; bins.both(b.skirt === 1 ? 'paint' : 'carbon', grid(20, 3, (u, v, i, j) => { const x = lerp(xr + R + .02, xf - R - .02, u), z = S.side(x, y1), o = w * (b.skirt === 2 ? lerp(1.25, .8, u) : 1); return j === 0 ? [x, y0, z - .05] : j === 1 ? [x, y0, z + o] : j === 2 ? [x, y1 - .012, z + o] : [x, y1, z - .01]; })); if (b.skirt === 2) bins.both('carbon', box(.02, .10, .06, xr + R + .05, B.sill, S.side(xr + R, B.sill) + .05)); }
  // çamurluk ekleri
  if (b.wide) for (const q of [xf, xr]) { const w = [0, .03, .035][b.wide], h = [0, .05, .07][b.wide], k = b.wide === 1 ? 'black' : 'paint'; bins.both(k, grid(24, 3, (u, v, i, j) => { const a = lerp(.02, .98, u) * Math.PI, r = [R - .004, R - .004, R + h * .75, R + h][j], x = q - Math.cos(a) * r, y = S.wy + Math.sin(a) * r, z = S.side(x, y); return [x, y, z + [-.03, w + .012, w, -.004][j]]; })); if (b.wide === 1) for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI, r = R + .03, x = q - Math.cos(a) * r, y = S.wy + Math.sin(a) * r; bins.both('chrome', cyl(.007, .012, x, y, S.side(x, y) + .036)); } }
  // kaput
  const hoodY = (x, z) => S.top(x) + S.crown(x, z, S.shoulder(x));
  if (b.hood === 1) { const a = xf - .42, e = xf + .08; bins.add('paint', grid(10, 12, (u, v) => { const x = lerp(a, e, u), z = lerp(-.24, .24, v), p = Math.min(1, u * 1.6) ** .7 * (1 - Math.abs(v * 2 - 1) ** 6); return [x, hoodY(x, z) + .004 + .075 * p, z]; })); bins.add('black', grid(1, 12, (u, v) => { const z = lerp(-.24, .24, v); return [e, hoodY(e, z) + u * .078 * (1 - Math.abs(v * 2 - 1) ** 6) + .003, z]; })); }
  if (b.hood === 2) { bins.add('carbon', grid(18, 14, (u, v) => { const x = lerp(hx + .03, F - .20, u), w = S.shoulder(x) - B.r * 1.4 - .04, z = lerp(-w, w, v); return [S.deform(x, hoodY(x, z)), hoodY(x, z) + .009, z]; })); for (let i = 0; i < 3; i++) bins.both('black', grid(1, 6, (u, v) => { const x = xf - .30 + i * .13 + u * .075, z = lerp(.18, .46, v); return [x + v * .03, hoodY(x, z) + .012 + (1 - u) * .018, z]; })); }
  // spoylerler
  const tx = Rr + .10, ty = S.top(tx), sw = S.shoulder(tx) - .04, foil = (x, y, w, ch, tk, k, tilt = -.14) => bins.add(k, box(ch, tk, w * 2, x, y, 0, tilt), ...[1, -1].map(q => box(ch * 1.25, ch * .62, .012, x, y - .02, q * w)));
  if (b.spoiler === 1) bins.add('paint', grid(4, 16, (u, v) => { const z = lerp(-sw, sw, v); return [tx - .06 - u * .05 * (1 - (z / sw) ** 4 * .5), S.top(tx) + .012 + u * .045, z]; }), grid(1, 16, (u, v) => { const z = lerp(-sw, sw, v); return [tx - .06 - .05 * (1 - (z / sw) ** 4 * .5), S.top(tx) + .057 - u * .06, z]; }));
  if (b.spoiler === 2) bins.add('paint', grid(8, 18, (u, v) => { const z = lerp(-sw, sw, v), e = 1 - (z / sw) ** 6 * .6; return [tx + .16 - u * .27, S.top(tx) + .015 + .15 * e * u * u, z]; }), grid(1, 18, (u, v) => { const z = lerp(-sw, sw, v), e = 1 - (z / sw) ** 6 * .6; return [tx - .11 + u * .05, S.top(tx) + (.015 + .15 * e) * (1 - u), z]; }));
  if (b.spoiler === 3) { const hatch = !B.boot, gx = hatch ? Rr + .30 : tx + .02, by = hatch ? S.roof(gx) : ty, gy = hatch ? S.y1 + .13 : by + .27; foil(gx - .10, gy, hatch ? .66 : .74, .24, .022, 'carbon', -.16); bins.both('black', box(.06, gy - by + .02, .016, gx - .06, (gy + by) / 2 - .01, .34, .22)); }
  if (b.spoiler === 4 || b.spoiler === 5) { const rx = B.roof[2][0] + .06, ry = S.roof(rx) + .02, w = B.roofHalf - .04; bins.add(b.spoiler === 5 ? 'carbon' : 'paint', grid(5, 14, (u, v) => { const z = lerp(-w, w, v); return [rx - u * .30, ry + .02 * (1 - (z / w) ** 2) - u * .02 + u * u * .02, z]; }), grid(1, 14, (u, v) => { const z = lerp(-w, w, v); return [rx - .30 + u * .03, ry + .02 * (1 - (z / w) ** 2) - u * .035, z]; })); if (b.spoiler === 5) { foil(rx - .30, ry + .11, w - .02, .16, .016, 'carbon', -.2); bins.both('black', box(.05, .12, .012, rx - .27, ry + .05, .3)); } }
  // plaka yerleri
  S.plates = [[S.face(1, 0, B.plates[0], B.plates[1]), 1], [S.face(0, 0, B.plates[2], B.plates[3] ?? .02), -1]];
}
function wheel(b, B) {
  const g = new THREE.Group(), R = B.wheelR, rr = R - [.108, .080, .052][b.rimSize], W = .215 + (b.wide === 2 ? .03 : 0), h = W / 2, bins = new Bins(), rim = new Bins(), out = h; // +z dış yüz
  const lathe = (p, s = 40) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), s).rotateX(Math.PI / 2);
  bins.add('tyre', lathe([[rr, -h], [rr + .02, -h - .006], [R - .02, -h], [R - .002, -h + .025], [R, -.02], [R - .004, -.018], [R - .004, .018], [R, .02], [R - .002, h - .025], [R - .02, h], [rr + .02, h + .006], [rr, h]]));
  rim.add('rim', lathe([[rr, -h], [rr - .012, -h + .02], [rr - .03, 0], [rr - .02, h - .03], [rr - .012, h - .008], [rr + .004, h + .004]]));
  const dish = [0, .015, .02, .07, .02, .03][b.rim], face = out - .02 - dish, L = rr - .02;
  const spoke = (n, w0, w1, dz, tk, twist = 0, off = 0) => { for (let i = 0; i < n; i++) { const g = grid(6, 3, (u, v, a, j) => { const r = lerp(.035, L, u), w = lerp(w0, w1, u) / 2, z = face + dz * (1 - u) * (1 - u) + (j === 0 || j === 3 ? -tk : 0), t = i / n * 6.2832 + off + twist * u, y = [-w, -w * .7, w * .7, w][j]; return [Math.cos(t) * r - Math.sin(t) * y, Math.sin(t) * r + Math.cos(t) * y, z]; }); rim.add('rim', g); } };
  if (b.rim === 0) { rim.add('rim', lathe([[.0, face + .012], [L * .5, face + .012], [L * .62, face - .004], [L * .9, face - .010], [L + .01, face]])); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283; rim.add('black', new THREE.CircleGeometry(.014, 12).translate(Math.cos(a) * L * .76, Math.sin(a) * L * .76, face + .001)); } }
  if (b.rim === 1) spoke(5, .085, .062, .02, .03);
  if (b.rim === 2) { for (let i = 0; i < 14; i++) { spoke(1, .016, .013, .012, .018, .40, i / 14 * 6.283); spoke(1, .016, .013, .012, .018, -.40, i / 14 * 6.283); } rim.add('chrome', new THREE.TorusGeometry(L + .005, .008, 8, 44).translate(0, 0, h)); }
  if (b.rim === 3) { spoke(5, .06, .10, 0, .025); rim.add('chrome', lathe([[L, face], [L + .012, face + .02], [L + .014, h - .006], [rr + .006, h + .006]])); }
  if (b.rim === 4) { spoke(5, .030, .026, .02, .03, 0, .13); spoke(5, .030, .026, .02, .03, 0, -.13); }
  if (b.rim === 5) spoke(9, .035, .075, .01, .018, .5);
  rim.add('rim', cyl(.042, .03, 0, 0, face + .012, 'z', .042, 20)); rim.add('chrome', cyl(.022, .012, 0, 0, face + .032)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; rim.add('chrome', cyl(.007, .014, Math.cos(a) * .031, Math.sin(a) * .031, face + .030, 'z', .007, 8)); }
  const bd = Math.max([.125, .135, .15, .17][b.brakes], L * [.60, .66, .74, .80][b.brakes]), fixed = new Bins(); rim.add('disc', cyl(Math.min(bd, L - .01), .02, 0, 0, face - .07, 'z', Math.min(bd, L - .01), 32));
  const ca = new THREE.TorusGeometry(Math.min(bd, L - .01) - .018, .026, 8, 10, .9 + b.brakes * .08).scale(1, 1, 1.4).translate(0, 0, face - .06).rotateZ(2.5); fixed.add('caliper', ca);
  return { spin: [bins, rim], fixed, out };
}

const tex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function vinylTexture(kind, base, col) {
  return tex(2048, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = col; const Y = v => h * (1 - v), sideY = m => Y(.6 * m / 1.5), rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77 + kind);
    // v: 0-.6 yan (0-1.5 m), .7-1 üst (kenar-orta)
    if (kind === 1) { g.fillRect(0, Y(.955), w, h * .115); }
    if (kind === 2) { g.beginPath(); g.moveTo(0, sideY(.40)); g.lineTo(w * .8, sideY(.33)); g.lineTo(w, sideY(.46)); g.lineTo(w * .8, sideY(.42)); g.lineTo(0, sideY(.62)); g.fill(); g.fillRect(0, sideY(.70), w * .7, 7); }
    if (kind === 3) for (let i = 0; i < 46; i++) { const x = rnd() * w * .72, y = rnd() * h, s = (1 - x / w) * 150 + 20; g.globalAlpha = .55 + rnd() * .45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * (1 + rnd()), y - s * .28 * rnd()); g.lineTo(x + s * .4, y + s * .35 * rnd()); g.fill(); }
    if (kind === 4) for (const [y0, dir, sc] of [[sideY(.52), 1, 1], [Y(.90), 1, .8]]) { g.beginPath(); g.moveTo(w, y0 - 80 * sc); let x = w; for (let i = 0; i < 5; i++) { const tip = w * (.62 - i * .02) - rnd() * w * .30, y = y0 + (i - 2) * 34 * sc; g.bezierCurveTo(x - 160, y - 30, tip + 200, y - 26, tip, y + 4); g.bezierCurveTo(tip + 160, y + 8, w * .78, y + 4, w * (.80 + rnd() * .04), y + 17 * sc); } g.lineTo(w, y0 + 90 * sc); g.fill(); }
    if (kind === 5) { const s = 32; for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) if ((i + j) % 2 && rnd() > (i * s / w) * 1.25) g.fillRect(i * s, j * s, s, s); }
    if (kind === 6) for (let i = 0; i < 240; i++) { const y = rnd() * h, x = rnd() * w * .25 - 120, l = w * (.25 + rnd() * .5) * (.5 + .5 * Math.sin(y * .02 + 1) ** 2); g.globalAlpha = .25 + rnd() * .6; g.lineWidth = 1 + rnd() * 9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - 14); g.stroke(); }
  });
}
let shared; const glowTex = () => tex(128, 256, (g, w, h) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.scale(1, 2); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
export function sharedMats() {
  if (shared) return shared; const S = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, ...o }), E = (c, i) => S('#000', .3, 0, { emissive: c, emissiveIntensity: i });
  const cf = tex(64, 64, (g) => { g.fillStyle = '#15171a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 4 < 2) { g.fillStyle = '#2b2f34'; g.fillRect(i * 8, j * 8, 8, 8); } }); cf.wrapS = cf.wrapT = THREE.RepeatWrapping; cf.repeat.set(24, 12);
  const mesh = tex(64, 64, g => { g.fillStyle = '#050607'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#3a4046'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }); mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping; mesh.repeat.set(26, 5);
  return shared = { black: S('#08090a', .75, .1), trim: S('#0c0d0f', .35, .3), line: S('#050505', .9, 0), chrome: S('#d5dadd', .12, 1), carbon: new THREE.MeshPhysicalMaterial({ map: cf, roughness: .45, metalness: .3, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }), mesh: S('#fff', .5, .5, { map: mesh }),
    lens: new THREE.MeshPhysicalMaterial({ color: '#2a3036', roughness: .08, metalness: .7, clearcoat: 1, side: THREE.DoubleSide }), amber: E('#ff7a10', .9), tail: S('#5a0508', .15, .2, { emissive: '#ff0a10', emissiveIntensity: .55 }), rev: S('#c9ced2', .2, .3), reflect: S('#c4ccd0', .10, 1), seat: S('#1c1f22', .9, 0), screen: E('#57c8ff', .8), tyre: S('#0d0e0f', .88, 0), disc: S('#8d9296', .3, .9), glow: glowTex() };
}
export function plateTexture(t) { return tex(512, 112, (g, w, h) => { g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3f94'; g.fillRect(0, 0, 44, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#0c0d0e'; g.font = '700 86px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.toUpperCase().slice(0, 10), w / 2 + 20, h / 2 + 6, w - 80); }); }

export function buildCar(id, b, opt = {}) {
  const S = shell(id, b), sh = sharedMats(), bins = new Bins(), root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  body(S, bins); cabin(S, bins, { weight: b.weight, driver: opt.driver, kit: b.front }); details(S, bins, b);
  const F = b.finish, D = THREE.DoubleSide, map = b.vinyl ? vinylTexture(b.vinyl, b.paint, b.vinylColor) : null, own = [];
  const paint = new THREE.MeshPhysicalMaterial({ color: map ? '#fff' : b.paint, map, side: D, metalness: [.12, .75, .15, .55, 1][F], roughness: [.42, .36, .72, .30, .07][F], clearcoat: F === 2 ? 0 : 1, clearcoatRoughness: .04, iridescence: F === 3 ? 1 : 0, iridescenceIOR: 2.0, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 520, envMapIntensity: F === 2 ? .8 : 1.15 });
  if (opt.grime) paint.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; float gh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);} float gD;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat gm=gn(vG.xy*vec2(5.,9.))*.6+gn(vG.xy*vec2(26.,34.))*.4; gD=clamp(smoothstep(.72,.16,vG.y+(gm-.5)*.45)*.72+smoothstep(.62,.9,gm)*.10,0.,.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.046,.036),gD);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,gD);').replace('#include <clearcoat_physical_fragment>', '#include <clearcoat_physical_fragment>'); };
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: D, ...o });
  const mats = { ...sh, paint, paintS: paint, glass: new THREE.MeshPhysicalMaterial({ transparent: b.tint < 2, opacity: [.46, .86, 1][b.tint], depthWrite: b.tint === 2, color: ['#10181b', '#040506', '#6d7f88'][b.tint], roughness: .04, metalness: b.tint === 2 ? 1 : .25, clearcoat: 1, side: D, envMapIntensity: 1.3 }), rim: std(b.rimColor, .28, .85), caliper: std(b.caliper, .4, .2), lamp: std('#000', .2, 0, { emissive: b.light, emissiveIntensity: 3.2 }), drl: std('#000', .2, 0, { emissive: b.light, emissiveIntensity: 2.4 }), tailOn: std('#200', .2, 0, { emissive: '#ff1418', emissiveIntensity: 1.6 }) };
  bins.build(mats, bodyG, S.B.crease);
  const pt = plateTexture(b.plate), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: .5 }); own.push(paint, mats.glass, mats.rim, mats.caliper, mats.lamp, mats.drl, mats.tailOn, pm, pt); if (map) own.push(map);
  for (const [p, d] of S.plates) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.50, .11), pm); m.position.set(p[0] + d * .012, p[1], 0); m.rotation.y = d * Math.PI / 2; bodyG.add(m); }
  bodyG.position.y = -drop(b);
  // tekerler
  const W = wheel(b, S.B), cam = [0, .05, .11][b.camber], wheels = [], gs = W.spin.map(q => q), proto = new THREE.Group(); gs.forEach(q => q.build(mats, proto)); const fix = new THREE.Group(); W.fixed.build(mats, fix);
  for (const [x, q, front] of [[S.xf, 1, 1], [S.xf, -1, 1], [S.xr, 1, 0], [S.xr, -1, 0]]) { const st = new THREE.Group(), tilt = new THREE.Group(), sp = proto.clone(), ot = [-.0, .0, .02][b.rimSize]; st.position.set(x, S.wy, q * (S.wheelZ(x) + ot - (b.camber ? .015 * b.camber : 0))); tilt.rotation.x = -q * cam; if (q < 0) tilt.rotation.y = Math.PI; if (q < 0) tilt.rotation.x = -cam; tilt.add(sp, fix.clone()); st.add(tilt); root.add(st); wheels.push({ st, sp, front, side: q, x }); }
  // alt neon
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.5), new THREE.MeshBasicMaterial({ map: sh.glow, color: b.neonColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true, opacity: .85 })); glow.rotation.x = -Math.PI / 2; glow.position.y = .03; glow.visible = b.neon > 0; glow.name = 'glow';
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.5), new THREE.MeshBasicMaterial({ map: sh.glow, color: '#000', transparent: true, depthWrite: false, opacity: .9 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .022; own.push(glow.material, shadow.material); root.add(shadow, glow); shadow.name = 'shadow'; shadow.renderOrder = 1; glow.renderOrder = 2;
  const car = { root, body: bodyG, wheels, mats, S, glow, neon: b.neon, wheelR: S.wy, dispose() { root.removeFromParent(); root.traverse(o => o.geometry?.dispose()); own.forEach(m => m.dispose()); },
    brake(on) { mats.tailOn.emissiveIntensity = on ? 5 : 1.6; }, pulse(t) { if (b.neon === 2) glow.material.opacity = .45 + .4 * Math.sin(t * 6); } };
  return car;
}
