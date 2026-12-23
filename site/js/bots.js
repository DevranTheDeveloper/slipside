// Deneme odasının sahte oyuncuları. Buluşmada park eder ya da hazır bir yol üzerinde tur atar, yarışta gerçek fizik ve Driver kullanır.
import { newBuild, spec } from './data.js';
import { LOTS, streets, lotXZ, wallD, ground } from './map.js';
import { buildRoute, world, Driver, statics, spots, Caps } from './track.js';
import { Car, noInput, collide } from './physics.js';
import { gridPos, parking, COUNT } from './net.js';

const CREW = [
  ['Tuncay Usta', 'grantor', { paint: '#0b0d0f', rim: 3, rimSize: 2, susp: 2, engine: 1, tint: 1 }],
  ['Sude', 'miravel', { paint: '#ff3fa4', spoiler: 5, rim: 4, rimSize: 1, front: 1, neon: 1, susp: 1, turbo: 1 }],
  ['Kadir34', 'sorano', { paint: '#0f4fa8', wide: 2, rimSize: 2, rim: 1, susp: 2, tires: 2, engine: 2, turbo: 2, hood: 2 }],
  ['Emre_GT', 'tenkai', { paint: '#f2f4f3', vinyl: 2, vinylColor: '#b3122a', rim: 2, rimSize: 1, susp: 3, engine: 2, turbo: 1, tires: 1 }],
  ['Zeynep', 'ardeno', { paint: '#c6ff3d', spoiler: 4, front: 2, rear: 2, skirt: 2, rim: 5, rimSize: 1, susp: 2, engine: 1, turbo: 1 }]
];
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => a - Math.PI * 2 * Math.round(a / Math.PI / 2);
// bir noktanın duvara ve sabit engellere açıklığı (m); boş park yerleri de dolu sayılır, oraya oyuncu park eder
const bays = new Caps(spots.filter(s => !s.full && !s.kat).map(s => ({ x0: s.x - Math.cos(s.h) * 1.3, z0: s.z - Math.sin(s.h) * 1.3, x1: s.x + Math.cos(s.h) * 1.3, z1: s.z + Math.sin(s.h) * 1.3, r: .86 })));
const room = (x, z) => { let d = -wallD(x, z); const y = ground(x, z); for (const l of [statics.at(x, z), bays.at(x, z)]) for (const q of l || []) { if (q.y0 > y || q.y1 < y) continue; const a = q.x1 - q.x0, b = q.z1 - q.z0, t = clamp(((x - q.x0) * a + (z - q.z0) * b) / (a * a + b * b || 1), 0, 1); d = Math.min(d, Math.hypot(x - q.x0 - a * t, z - q.z0 - b * t) - q.r); } return d; };
export const poseRoom = (x, z, h) => { const c = Math.cos(h) * 1.2, n = Math.sin(h) * 1.2; return Math.min(room(x, z), room(x + c, z + n), room(x - c, z - n)) - .9; };

// --- tur yolu: otopark içi dolanım, kapı, sokak, dönüş, geri. 1 m aralıklı kapalı çizgi ---
const LOOP = { sahil: [17, 4.2, 0], tepe: [15, 4.2, 0], iskele: [16, 3.4, 0], antrepo: [22.5, 8.4, 0], katli: [16, 3.7, 4.2] }, memo = {};
const resample = P => { const o = []; let r = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; r < L; r++) o.push([a[0] + (b[0] - a[0]) * r / L, a[1] + (b[1] - a[1]) * r / L]); r -= L; } return o; };
function trace(l, dir, n) {
  const g = l.gates.findIndex(q => q[1] === 'v'), e = l.gates[g][2], lk = l.links[g].pts, S = streets.find(s => s.id === l.gates[g][0]), [U, V, vc] = LOOP[l.id], end = lk.at(-1), P = [];
  const side = (p, sx, sz, o) => P.push([p.x - sz * o, p.z + sx * o]), near = vc + e * V, far = vc - e * V;   // giren sağdan, sola dönerek dolanır
  for (const [u, v] of [[0, far], [U, far], [U, near], [4, near]]) P.push(lotXZ(l, -u * e, v));
  let j = 0, b = 1e9; S.pts.forEach((p, i) => { const d = Math.hypot(p.x - end.x, p.z - end.z); if (d < b) { b = d; j = i; } }); const k = j + dir * n; if (k < 6 || k > S.pts.length - 7) return null;
  for (let i = 2; i < lk.length - 3; i++) side(lk[i], lk[i].tx, lk[i].tz, 2.1);
  const o = Math.min(4.3, S.rh - 2.2), R = Math.max(3.8, o), at = i => S.pts[i]; for (let i = j + dir * 3; i !== k; i += dir) side(at(i), at(i).tx * dir, at(i).tz * dir, Math.abs(k - i) < 8 ? R : o);
  const t = at(k), a0 = Math.atan2(t.tz * dir, t.tx * dir); for (let q = 0; q <= 8; q++) { const a = a0 + Math.PI / 2 - q * Math.PI / 8; P.push([t.x + Math.cos(a) * R, t.z + Math.sin(a) * R]); }
  for (let i = k - dir; i !== j + dir * 3; i -= dir) side(at(i), -at(i).tx * dir, -at(i).tz * dir, Math.abs(k - i) < 8 ? R : o);
  for (let i = lk.length - 4; i > 1; i--) side(lk[i], -lk[i].tx, -lk[i].tz, 2.1);
  for (const [u, v] of [[-4, near], [-U, near], [-U, far], [-6, far]]) P.push(lotXZ(l, -u * e, v));
  return P;
}
export function cruise(place) {
  if (memo[place]) return memo[place]; const l = LOTS.find(q => q.id === place); let best = null;
  for (const n of [60, 45, 75, 34, 90, 26]) for (const dir of [1, -1]) {
    if (best && best.clear > .2) break; let P = trace(l, dir, n); if (!P) continue; P = resample(P);
    for (let it = 0; it < 60; it++) { P = P.map((p, i) => { const N = P.length, a = P[(i + N - 1) % N], b = P[(i + 1) % N]; let x = (a[0] + p[0] * 2 + b[0]) / 4, z = (a[1] + p[1] * 2 + b[1]) / 4; const d = room(x, z); if (d < 1.7) { const e = .5; let gx = room(x + e, z) - room(x - e, z), gz = room(x, z + e) - room(x, z - e); const m = Math.hypot(gx, gz) || 1, s = Math.min(.25, 1.7 - d); x += gx / m * s; z += gz / m * s; } return [x, z]; }); if (it % 20 === 19) P = resample(P); }
    const N = P.length, H = P.map((_, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), K = H.map((_, i) => wrap(H[(i + 2) % N] - H[(i + N - 2) % N]) / 4), clear = Math.min(...P.map((p, i) => poseRoom(p[0], p[1], H[i])));
    const v = K.map(k => Math.min(12.5, Math.sqrt(3.6 / Math.max(Math.abs(k), 1e-3)))); for (let q = 0; q < 2; q++) { for (let i = N * 2; i--;) v[i % N] = Math.min(v[i % N], Math.sqrt(v[(i + 1) % N] ** 2 + 7)); for (let i = 1; i < N * 2; i++) v[i % N] = Math.min(v[i % N], Math.sqrt(v[(i - 1) % N] ** 2 + 5)); }
    if (!best || clear > best.clear) best = { P, H, K, v, N, clear };
  }
  // durak ve savrulma çemberi: başlangıç noktasında, sola
  const [x, z] = best.P[0], h = best.H[0]; best.R = 0; for (const R of [4.2, 3.6, 3.1]) { const cx = x + Math.sin(h) * R, cz = z - Math.cos(h) * R; let c = 9; for (let a = 0; a < 6.28; a += .15) c = Math.min(c, poseRoom(cx + Math.cos(a) * R, cz + Math.sin(a) * R, a - Math.PI / 2 + .6), poseRoom(cx + Math.cos(a) * R, cz + Math.sin(a) * R, a - Math.PI / 2)); if (c > .15) { best.R = R; break; } }
  return memo[place] = best;
}

const GEARS = [12.9, 8, 5.7, 4.3, 3.4], blank = () => ({ x: 0, y: 0, z: 0, h: 0, p: 0, q: 0, vx: 0, vz: 0, r: 0, steer: 0, rpm: 900, nl: 0, st: 0, spin: 0, flags: 0 });
export class Bots {
  constructor(net) {
    this.net = net; this.t = 0; this.env = null;
    this.l = CREW.slice(0, net.S.max - 1).map(([nick, car, o], k) => { const id = 'bot' + (k + 1), b = { ...newBuild(car), ...o }, q = { id, j: net.j + 1 + k, nick, car, b, bot: true, seen: true, ready: false, fin: null, pl: { peer: id, me: false, stale: false } }; net.P.set(id, q); return { q, k, o: blank(), act: rnd(2, 8), say: rnd(6, 25) }; });
    this.by = new Map(this.l.map(b => [b.q.id, b.o])); this.meet();
  }
  sample(id) { return this.by.get(id) || null; }
  // --- buluşma ---
  meet() {
    this.race = 0; this.place = this.net.S.place; const s = parking(this.place), me = this.net.raw, L = this.path = cruise(this.place); let n = 2;
    for (const b of this.l) {
      Object.assign(b.o, blank()); b.c = null; b.v = 0; b.q.ready = false; b.rdy = this.t + rnd(3, 9); b.act = this.t + rnd(2, 8); b.lamp = 0; b.cruise = b.k === 2 || b.k === 3;
      if (b.cruise) { b.s = b.k === 2 ? 0 : L.N * .5; b.wait = b.k === 2 ? rnd(2, 4) : 0; b.spun = 0; b.stop = true; b.a = null; this.pose(b, 0); }
      else { while (me && s[n] && Math.hypot(s[n].x - me.x, s[n].z - me.z) < 2.6) n++; const q = s[n++] || s[0]; b.o.x = q.x; b.o.z = q.z; b.o.h = q.h; this.sit(b.o, q.y); }
    }
  }
  sit(o, y0) { const c = Math.cos(o.h), n = Math.sin(o.h), g = (a, b) => ground(o.x + c * a - n * b, o.z + n * a + c * b, y0), A = g(1.25, -.74), B = g(1.25, .74), C = g(-1.25, -.74), D = g(-1.25, .74); o.y = (A + B + C + D) / 4; o.p = (A + B - C - D) / 5; o.q = (B + D - A - C) / 2.96; }
  pose(b, dt) {
    const L = this.path, i = Math.floor(b.s) % L.N, j = (i + 1) % L.N, f = b.s % 1, o = b.o; let x = L.P[i][0] + (L.P[j][0] - L.P[i][0]) * f, z = L.P[i][1] + (L.P[j][1] - L.P[i][1]) * f, h = L.H[i] + wrap(L.H[j] - L.H[i]) * f, sl = 0, k = L.K[i];
    if (b.a !== null) { const R = L.R, h0 = L.H[0], cx = L.P[0][0] + Math.sin(h0) * R, cz = L.P[0][1] - Math.cos(h0) * R, a = h0 + Math.PI / 2 - b.a; x = cx + Math.cos(a) * R; z = cz + Math.sin(a) * R; h = h0 - b.a; sl = Math.min(1, b.a / 1.5, (b.end - b.a) / 1.5) * .6; k = -1 / R; o.vx = Math.cos(h) * b.v; o.vz = Math.sin(h) * b.v; h -= sl; }
    else { o.vx = Math.cos(h) * b.v; o.vz = Math.sin(h) * b.v; }
    o.x = x; o.z = z; o.h = wrap(h); o.r = k * b.v; const st = sl > .1 ? .35 : Math.atan(k * 2.5); o.steer += (st - o.steer) * Math.min(1, dt * 8); o.st = sl > .3 ? .6 : 0; o.spin = sl > .2 ? 1 : 0;
    let g = 0; while (g < 4 && b.v * GEARS[g] * 30 > 5200) g++; const rpm = sl > .1 ? 4800 + 500 * Math.sin(this.t * 7) : Math.max(900, b.v * GEARS[g] * 30); o.rpm += (rpm - o.rpm) * Math.min(1, dt * 8); this.sit(o);
  }
  cruiseTick(b, dt) {
    const L = this.path, me = this.net.raw, o = b.o; let fl = 0, vt;
    if (b.wait > 0) { b.wait -= dt; b.v = 0; if (b.wait <= 0 && !b.spun && L.R && Math.random() < .6 && this.free([L.P[0][0] + Math.sin(L.H[0]) * L.R, L.P[0][1] - Math.cos(L.H[0]) * L.R], b, L.R + 2.3)) { b.a = 0; b.end = Math.PI * 2 * (2 + (Math.random() * 2 | 0)); b.spun = 1; } }
    else if (b.a !== null) { const d = me ? Math.hypot(me.x - o.x, me.z - o.z) : 99; vt = d < 3.2 || d < 6 && Math.hypot(me.vx, me.vz) > .5 ? 0 : Math.min(6.2, .8 + Math.sqrt(Math.max(0, (b.end - b.a) * L.R * 5))); b.v += clamp(vt - b.v, -7 * dt, 4 * dt); b.a += b.v / L.R * dt; fl = 48; if (b.a >= b.end) { b.a = null; b.v = 0; b.wait = 2; fl = 0; } }
    else {
      const i = Math.floor(b.s), left = L.N - b.s; vt = L.v[(i + 1) % L.N]; if (b.stop) vt = Math.min(vt, .3 + Math.sqrt(2 * 3 * Math.max(0, left)));
      let block = false; for (let d = 2; d < 8 + b.v * 1.6; d += 1.5) { const p = L.P[(i + Math.round(d)) % L.N]; if (!this.free(p, b, 2.3)) { vt = Math.min(vt, Math.sqrt(8 * Math.max(0, d - 5.5))); block = d < 9; break; } }
      b.jam = block && b.v < .5 ? (b.jam || 0) + dt : 0; if (b.jam > 4) { b.jam = -6; b.lamp = 1.2; b.horn = true; }
      fl = vt < b.v - .5 ? 1 : vt > b.v + .2 ? 32 : 0; b.v += clamp(vt - b.v, -7 * dt, 3.2 * dt); b.s += b.v * dt; if (b.s >= L.N) { b.s -= L.N; if (b.stop) { b.s = 0; b.v = 0; b.wait = rnd(4, 10); b.spun = 0; } b.stop = Math.random() < .75; }
    }
    this.pose(b, dt); return fl;
  }
  free([x, z], self, r) { const me = this.net.raw; if (me && (me.x - x) ** 2 + (me.z - z) ** 2 < r * r) return false; for (const b of this.l) if (b !== self && (b.o.x - x) ** 2 + (b.o.z - z) ** 2 < r * r) return false; return true; }
  // --- yarış ---
  line(r) {
    this.race = r.n; const rt = buildRoute(r.route), g = r.grid; this.rt = rt; this.env = world(rt.caps); this.acc = 0; this.goal = rt.open ? 201 : rt.pts.length * r.laps; const M = this.net.me; this.ghost = new Car(spec(M.id, M.b));
    for (const b of this.l) { const p = gridPos(rt, Math.max(0, g.indexOf(b.q.id))), c = b.c = new Car(spec(b.q.car, b.q.b)); c.reset(p.x, p.z, p.h); b.inp = noInput(); b.drv = new Driver(rt, .9 + b.k * .02, p.lane * .55); b.drv.i = b.li = p.i; b.prog = p.i - rt.start; b.q.ready = false; b.q.fin = null; }
    this.cars = this.l.map(b => b.c);
  }
  raceTick(dt, r) {
    const T = (performance.now() - r.at - COUNT) / 1000, hold = T < 0, N = this.rt.pts.length, me = this.net.raw, G = this.ghost, hit = this.net.S.collide, all = me ? [...this.cars, G] : this.cars;
    if (me) Object.assign(G, { x: me.x, y: me.y, z: me.z, h: me.h, vx: me.vx, vz: me.vz, r: me.r });
    for (const b of this.l) if (hold) b.inp.throttle = Math.random() < .5 ? 1 : 0; else { b.drv.think(b.c, b.inp, dt, all); if (b.q.fin && this.rt.open) Object.assign(b.inp, { throttle: 0, brake: 1, nitro: false }); }
    this.acc = Math.min(.1, this.acc + dt); const H = 1 / 120; while (this.acc >= H) { this.acc -= H; for (const b of this.l) b.c.step(b.inp, H, this.env, hold); if (hit) for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) collide(all[i], all[j]); }
    for (const b of this.l) {
      const c = b.c, o = b.o, i = b.drv.i; let d = i - b.li; if (!this.rt.open) d -= N * Math.round(d / N); if (Math.abs(d) < 60) b.prog += d; b.li = i; if (!b.q.fin && b.prog >= this.goal) { b.q.fin = { n: r.n, ms: Math.round(T * 1000) }; b.drv.skill = .6; b.say = this.t + rnd(1, 4); }
      o.x = c.x; o.y = c.hub.y; o.z = c.z; o.h = wrap(c.h); o.p = c.p; o.q = c.q; o.vx = c.vx; o.vz = c.vz; o.r = c.r; o.steer = c.steer; o.rpm = c.rpm; o.nl = c.nl; o.spin = c.spin; o.st = c.drift ? .4 : 0; o.flags = (b.inp.brake ? 1 : 0) | (b.inp.hand ? 2 : 0) | (c.drift ? 16 : 0) | (b.inp.throttle ? 32 : 0) | (c.u < -.5 ? 64 : 0);
    }
  }
  tick(dt) {
    dt = clamp(dt, 0, .1); const { net } = this, S = net.S, r = S.race; this.t += dt;
    if (S.mode === 'race') { if (this.race !== r.n) this.line(r); this.raceTick(dt, r); }
    else {
      if (this.race || this.place !== S.place) this.meet();
      for (const b of this.l) {
        let fl = b.cruise ? this.cruiseTick(b, dt) : 0; if (!b.cruise) { const rev = b.rev > 0; if (rev) b.rev -= dt; const k = rev && Math.sin(b.rev * 9) > -.2; b.o.rpm += ((k ? 5200 : 900) - b.o.rpm) * Math.min(1, dt * 7); fl = k ? 32 : 0; }
        if (this.t > b.act) { b.act = this.t + rnd(7, 20); const a = Math.random(); if (a < .45 || b.cruise) { b.lamp = 1; b.horn = a < .15; } else b.rev = 1.6; }
        if (b.lamp > 0) { b.lamp -= dt; if (b.lamp * 5 % 2 > 1) fl |= 4; if (b.horn && b.lamp > .5) fl |= 8; } b.o.flags = fl; if (this.t > b.rdy) b.q.ready = true;
      }
    }
    if (net.emAt !== this.heard) { this.heard = net.emAt; const b = this.l[Math.random() * this.l.length | 0]; if (b) b.say = this.t + rnd(.8, 2); }
    for (const b of this.l) if (this.t > b.say) { b.say = this.t + rnd(18, 45); b.q.em = Math.random() * 8 | 0; net.sync(); }
  }
}
