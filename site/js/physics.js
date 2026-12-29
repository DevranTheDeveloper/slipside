// Arcade araç modeli: lastik modeli + motor, turbo, vites + dört tekerli süspansiyon (yük aktarımı, yokuş, bordür, sıçrama).
// Three.js'e bağlı değildir, Node'da test edilir. y: gövde yüksekliği, p: burun yukarı açısı, q: sağ taraf yukarı açısı.
// x,z zemin düzlemi; h yön açısı; ileri = (cos h, sin h); sağ = (-sin h, cos h).
const TW = .74, HCG = .46, DROOP = .13;                                     // iz yarı genişliği, ağırlık merkezi, tekerin sarkma payı
const G = 9.81, GEARS = [3.4, 2.1, 1.5, 1.13, .89], WR = .315;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const tyre = s => Math.sin(1.35 * Math.atan(9 * s));
export const noInput = () => ({ throttle: 0, brake: 0, steer: 0, hand: false, nitro: false, up: false, down: false });

export class Car {
  constructor(sp) { this.sp = sp; this.reset(0, 0, 0); }
  reset(x, z, h, y0) {
    this.y0 = y0;
    Object.assign(this, { x, z, h, vx: 0, vz: 0, r: 0, steer: 0, gear: 1, rpm: 900, boost: 0, shiftT: 0, u: 0, w: 0, beta: 0, dr: 0, ax: 0, ay: 0, spin: 0, skid: 0, hit: 0, nitroOn: false, manual: this.manual || false });
    this.nitro = 1; this.nl = 0; this.draft = 0; Object.assign(this, { y: null, vy: 0, p: 0, vp: 0, q: 0, vq: 0, gp: 0, gq: 0, gy: 0, air: 0, land: 0, load: 1, fzf: 0, fzr: 0, gw: [0, 0, 0, 0], hub: { y: 0, p: 0, q: 0 } }); return this;
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  step(inp, dt, env = null, hold = false) {
    const s = this.sp, c = Math.cos(this.h), n = Math.sin(this.h), m = s.mass, L = s.a + s.b, Iz = m * 1.55;
    let u = this.vx * c + this.vz * n, w = -this.vx * n + this.vz * c;
    const spd = Math.hypot(u, w), beta = spd > 3 && u > 0 ? Math.atan2(w, u) : 0, drift = Math.abs(beta) > .17 && spd > 7;
    // drift kilidi: el freni + direksiyonla girilir, gaz ve direksiyonla sürer, direksiyonu bırakınca biter
    if (inp.hand && Math.abs(inp.steer) > .3 && spd > 8) this.dr = 1;
    else if (spd < 6.5 || inp.brake || (!inp.throttle && !inp.hand) || (Math.abs(inp.steer) < .1 && Math.abs(beta) < .12)) this.dr = Math.max(0, this.dr - dt * 5);
    this.suspend(dt, env, c, n); const mg = m * G, touch = clamp(this.load, 0, 1), surf = env && env.cobble(this.x, this.z) > .5 ? .95 : 1;
    // direksiyon: hızla daralır, kayarken tekerler gidiş yönüne döner (arcade yardım)
    const max = .60 / (1 + Math.max(0, spd - 6) * .034);
    const tgt = clamp(inp.steer * max + beta * (inp.hand ? .45 : .80), -.75, .75);
    this.steer += clamp(tgt - this.steer, -5.5 * dt, 5.5 * dt);
    // motor
    const rev = u < 1 && inp.brake > 0 && !inp.throttle;
    if (this.shiftT > 0) this.shiftT -= dt;
    const gr = GEARS[this.gear - 1] * s.final, wheelRpm = Math.abs(u) / WR * 9.549 * gr;
    let rpm = Math.max(900, wheelRpm);
    if (inp.throttle && spd < 9 && this.gear === 1) rpm = Math.max(rpm, 900 + inp.throttle * s.redline * .5);
    if (this.spin > .1) rpm = Math.min(s.redline, rpm * (1 + this.spin * .25));
    if (hold) rpm = 900 + inp.throttle * s.redline * .7;
    this.rpm += (rpm - this.rpm) * Math.min(1, dt * 14);
    const f = rpm / s.redline;
    if (!this.manual) {
      if (this.shiftT <= 0 && wheelRpm > s.redline * .94 && this.gear < 5 && inp.throttle) this.shift(1);
      else if (this.shiftT <= 0 && this.gear > 1 && wheelRpm * GEARS[this.gear - 2] / GEARS[this.gear - 1] < s.redline * .74) this.shift(-1);
    } else { if (inp.up) this.shift(1); if (inp.down) this.shift(-1); }
    const spool = inp.throttle * clamp((f - .28) / .3, 0, 1);
    this.boost += (spool - this.boost) * Math.min(1, dt / (spool > this.boost ? s.lag : .12));
    let drv = 0;
    if (!hold) {
      const curve = clamp(1 - 1.7 * (f - .62) ** 2, .35, 1);
      if (inp.throttle && this.shiftT <= 0 && wheelRpm < s.redline * 1.02) drv = inp.throttle * s.torque * curve * (1 + s.boost * this.boost) * gr * .88 / WR;
      if (rev) drv = -inp.brake * 4200 * (u > -9 ? 1 : 0);
      if (!inp.throttle && !rev) drv -= Math.sign(u) * Math.min(Math.abs(u) * 200, 380);
    }
    this.nitroOn = !hold && inp.nitro && this.nitro > 0 && inp.throttle > 0;
    if (this.nitroOn) this.nitro = Math.max(0, this.nitro - dt / s.nitroTime);
    this.nl += clamp((this.nitroOn ? 1 : 0) - this.nl, -dt / .45, dt / .75);                 // 0-1 nitro seviyesi
    // yük ve tutuş
    const Fzf = this.fzf, Fzr = this.fzr;
    const mu = s.grip * 1.12 * surf, driven = Math.max(1, mu * (s.awd ? (Fzf + Fzr) * .92 : s.rwd ? Fzr : Fzf) * 1.15);
    this.spin = clamp(Math.abs(drv) / driven - 1, 0, 2); drv = clamp(drv, -driven, driven);
    const bk = !rev && inp.brake ? Math.min(s.brake * 7.4 * m, mu * (Fzf + Fzr)) * inp.brake * Math.sign(u) : 0;
    let Fx = drv - bk - .40 * (1 - .38 * this.draft) * u * Math.abs(u) - u * 9 * touch - this.load * mg * this.gp;     // hava, yuvarlanma, yokuş
    if (this.nl > 0 && !hold) Fx += s.nitroPow * this.nl * this.nl * (3 - 2 * this.nl);
    const hb = inp.hand && spd > 1.5; if (hb) Fx -= Math.sign(u) * m * (drift ? .9 : 2.6) * touch;
    // yanal lastik kuvveti
    const au = Math.max(Math.abs(u), 2.5), sg = u < -.5 ? -1 : 1;
    const af = Math.atan2(w + s.a * this.r, au) - this.steer * sg, ar = Math.atan2(w - s.b * this.r, au);
    let muR = mu * s.stiff ** .3 * 1.07;
    if (hb) muR *= .42; else if (drift && inp.throttle) muR *= s.rwd ? .80 : s.awd ? .83 : .86;
    if ((s.rwd || s.awd) && inp.throttle) muR *= 1 - (s.awd ? .10 : .22) * Math.min(1, this.spin + Math.abs(drv) / driven * .5);
    const muF = mu * (s.rwd ? 1 : 1 - (s.awd ? .05 : .10) * Math.min(1, Math.abs(drv) / driven));
    const Ff = -muF * Fzf * tyre(af * s.stiff), Fr = -muR * Fzr * tyre(ar * s.stiff);
    const cs = Math.cos(this.steer), ss = Math.sin(this.steer);
    let ax = (Fx - Ff * ss * sg * .55) / m, ay = (Fr + Ff * cs - this.load * mg * this.gq) / m;
    if (drift && inp.throttle && u > 0 && touch > .3) { ax += 2.7 * Math.abs(Math.sin(beta)); ay -= Math.sign(beta) * 2.4 * this.dr; }        // drift hızı korur
    let tq = (s.a * Ff * cs - s.b * Fr) / Iz - this.r * (drift ? 1.5 : .9);
    if (this.dr > 0 && touch > .2) {                                                                   // hedef kayma açısını tut
      const bt = -inp.steer * .72 * (s.rwd ? 1 : s.awd ? .92 : .86) / s.grip ** .8, path = ay / Math.max(spd, 6);
      const want = path + 3.2 * (beta - bt); tq = tq * (1 - .85 * this.dr) + (clamp(want, -2.6, 2.6) - this.r) * 9 * this.dr;
    }
    const lim = .80; if (Math.abs(beta) > lim) tq += (Math.abs(beta) - lim) * Math.sign(beta) * 26 - this.r * 2.5; // spin koruması
    u += ax * dt; w += ay * dt; this.r += tq * dt;
    if (spd < 4) {                                                                     // düşük hızda kinematik
      const k = Math.min(1, dt * 12) * (1 - spd / 4); w += (0 - w) * k; this.r += (u * Math.tan(this.steer) / L - this.r) * k;
      if (!inp.throttle && !rev && spd < .4) { u *= .9; w *= .9; this.r *= .9; }
    }
    if (hold) { u = w = 0; this.r = 0; }
    this.ax += (ax - this.ax) * Math.min(1, dt * 8); this.ay += (ay - this.ay) * Math.min(1, dt * 8);
    this.vx = u * c - w * n; this.vz = u * n + w * c;
    this.x += this.vx * dt; this.z += this.vz * dt; this.h += this.r * dt;
    this.slipL = w - s.b * this.r; this.slipF = w + s.a * this.r - Math.tan(this.steer) * u; this.burn = this.spin > .02 && inp.throttle ? Math.min(12, 2 + this.spin * 7) : 0; this.lock = hb || bk && spd > 12 ? spd * (hb ? .7 : .35) : 0;   // arka/ön yanal kayma, patinaj ve kilit hızı
    this.u = u; this.w = w; this.beta = beta; this.drift = drift;
    this.skid = touch < .15 ? 0 : spd > 3 ? clamp((Math.abs(ar) - .13) * 4 + (hb ? .5 : 0) + (s.rwd || s.awd ? this.spin * .4 : 0) + (bk && spd > 12 ? .25 : 0), 0, 1) : clamp(this.spin, 0, 1) * (inp.throttle ? 1 : 0);
    if (drift && !this.nitroOn) this.nitro = Math.min(1, this.nitro + dt * .11 * Math.min(1.5, Math.abs(beta) * 2));
    this.hit *= 1 - 6 * dt; if (env) this.bounds(env);
  }
  // Dört yay-amortisör: gövdenin yükselme, yunuslama ve yatması; lastik yükleri buradan çıkar.
  suspend(dt, env, c, n) {
    const s = this.sp, m = s.mass, L = s.a + s.b, st = s.stiff || 1, w = 12.5 * Math.sqrt(st), kf = m * s.b / L / 2 * w * w, kr = m * s.a / L / 2 * w * w, z = .40 * 2 / w, W = [[s.a, -TW], [s.a, TW], [-s.b, -TW], [-s.b, TW]], g = this.gw, H = env ? env.ground : null;
    const first = this.y === null; for (let i = 0; i < 4; i++) { const [lx, lz] = W[i], v = H ? H(this.x + c * lx - n * lz, this.z + n * lx + c * lz, first ? this.y0 : this.y) : 0; this['d' + i] = first ? 0 : clamp((v - g[i]) / dt, -7, 7); g[i] = v; }
    const gp = (g[0] + g[1] - g[2] - g[3]) / 2 / L, gq = (g[1] + g[3] - g[0] - g[2]) / 4 / TW, mid = (g[0] + g[1]) / 2 * s.b / L + (g[2] + g[3]) / 2 * s.a / L; this.gp = gp; this.gq = gq; this.gy = mid;
    if (first) { this.y = mid; this.p = gp; this.q = gq; this.vy = this.vp = this.vq = 0; }
    const df = (s.aero || .25) * this.u * Math.abs(this.u); let F = -m * G - df, Mp = m * this.ax * (s.hcg || HCG), Mq = m * this.ay * (s.hcg || HCG) * .8, ff = 0, fr = 0;
    for (let i = 0; i < 4; i++) { const [lx, lz] = W[i], k = i < 2 ? kf : kr, F0 = m * G * (i < 2 ? s.b : s.a) / L / 2 + df / 4, x = g[i] - (this.y + this.p * lx + this.q * lz), v = this['d' + i] - (this.vy + this.vp * lx + this.vq * lz); let f = F0 + k * x + k * z * v; if (x > .10) f += k * 5 * (x - .10); if (x < -DROOP) f = 0; f = clamp(f, 0, m * G * 2.2); F += f; Mp += f * lx; Mq += f * lz; if (i < 2) ff += f; else fr += f; }
    this.vy += F / m * dt; this.vp += Mp / (m * 1.5) * dt; this.vq += Mq / (m * .42) * dt; this.y += this.vy * dt; this.p += this.vp * dt; this.q += this.vq * dt;
    const e = Math.min(1, dt * 30); this.fzf += (ff - this.fzf) * (first ? 1 : e); this.fzr += (fr - this.fzr) * (first ? 1 : e); this.load = (this.fzf + this.fzr) / (m * G);
    const air = ff + fr < m * G * .02; if (!air && this.air > .16) this.land = Math.min(1, this.air * 1.6); this.air = air ? this.air + dt : 0;
    if (this.y < mid - .16) { this.y = mid - .16; if (this.vy < 0) this.vy *= -.15; } this.p = clamp(this.p, -.6, .6); this.q = clamp(this.q, -.5, .5);
    // tekerlerin oturduğu düzlem: yerde zemin, havada gövdeden sarkar
    const h = this.hub, up = W.map(([lx, lz], i) => Math.max(g[i], this.y + this.p * lx + this.q * lz - DROOP)); h.y = (up[0] + up[1]) / 2 * s.b / L + (up[2] + up[3]) / 2 * s.a / L; h.p = (up[0] + up[1] - up[2] - up[3]) / 2 / L; h.q = (up[1] + up[3] - up[0] - up[2]) / 4 / TW;
  }
  shift(d) { const g = clamp(this.gear + d, 1, 5); if (g !== this.gear) { this.gear = g; this.shiftT = d > 0 ? this.sp.shift : .06; this.shifted = d; } }
  ends() { const c = Math.cos(this.h) * 1.2, n = Math.sin(this.h) * 1.2; return [[c, n], [-c, -n], [0, 0]]; }
  // duvar: uzaklık alanı; direk, araç, bariyer: kapsüller
  bounds(env) {
    for (const [ox, oz] of this.ends()) { const px = this.x + ox, pz = this.z + oz, d = env.wallD(px, pz, this.y); if (d > -.9) { const [nx, nz] = env.wallN(px, pz, this.y), pen = Math.min(d + .9, 1.5); this.x += nx * pen; this.z += nz * pen; this.impulse(ox - nx * .9, oz - nz * .9, nx, nz, .2, 0, 0); } }
    for (const l of [env.statics.at(this.x, this.z), env.extra.at(this.x, this.z), env.live]) if (l) for (const q of l) { if (q.car === this || q.y0 !== undefined && (this.y < q.y0 || this.y > q.y1)) continue; const R = q.r + .9; if (Math.abs(this.x - (q.x0 + q.x1) / 2) > R + 14 || Math.abs(this.z - (q.z0 + q.z1) / 2) > R + 14) continue;
      for (const [ox, oz] of this.ends()) { const px = this.x + ox, pz = this.z + oz, dx = q.x1 - q.x0, dz = q.z1 - q.z0, t = clamp(((px - q.x0) * dx + (pz - q.z0) * dz) / (dx * dx + dz * dz || 1), 0, 1); let nx = px - q.x0 - dx * t, nz = pz - q.z0 - dz * t; const d = Math.hypot(nx, nz); if (d >= R || d < 1e-4) continue; nx /= d; nz /= d; this.x += nx * (R - d); this.z += nz * (R - d); const j = this.impulse(ox - nx * .9, oz - nz * .9, nx, nz, .15, q.vx || 0, q.vz || 0); if (j && q.onHit) q.onHit(j, nx, nz); } }
  }
  // (rx,rz) temas noktası, n: bizden dışarı doğru itme yönü
  impulse(rx, rz, nx, nz, e, ovx, ovz, share = 1) {
    const vx = this.vx - this.r * rz - ovx, vz = this.vz + this.r * rx - ovz, vn = vx * nx + vz * nz;
    if (vn >= 0) return 0;
    const m = this.sp.mass, I = m * 1.55, cr = rx * nz - rz * nx, j = -(1 + e) * vn / (1 / m + cr * cr / I) * share;
    const tx = -nz, tz = nx, vt = vx * tx + vz * tz, jt = clamp(-vt * m * .5, -.10 * j, .10 * j);
    this.vx += (j * nx + jt * tx) / m; this.vz += (j * nz + jt * tz) / m; this.r = clamp(this.r + cr * j / I * .45, -3, 3);
    this.hit = Math.max(this.hit, -vn); this.hx = this.x + rx; this.hz = this.z + rz; return j;
  }
}
export function collide(A, B) {
  if (Math.abs((A.y ?? 0) - (B.y ?? A.y ?? 0)) > 2) return;
  if (Math.hypot(A.x - B.x, A.z - B.z) > 6.2) return;
  for (const [ax, az] of A.ends()) for (const [bx, bz] of B.ends()) {
    let nx = A.x + ax - B.x - bx, nz = A.z + az - B.z - bz; const d = Math.hypot(nx, nz);
    if (d > 1.8 || d < 1e-4) continue; nx /= d; nz /= d; const p = (1.8 - d) / 2;
    A.x += nx * p; A.z += nz * p; B.x -= nx * p; B.z -= nz * p;
    const avx = A.vx, avz = A.vz;
    A.impulse(ax - nx * .9, az - nz * .9, nx, nz, .1, B.vx, B.vz, .5); B.impulse(bx + nx * .9, bz + nz * .9, -nx, -nz, .1, avx, avz, .5);
  }
}
// Garaj çubukları için gerçek simülasyon ölçümü
export function measure(sp) {
  const c = new Car(sp), i = noInput(), dt = 1 / 60; i.throttle = 1; let t = 0, t100 = 0, top = 0;
  while (t < 45) { c.step(i, dt); t += dt; const k = c.u * 3.6; if (!t100 && k >= 100) t100 = t; top = Math.max(top, k); }
  return { t100: t100 || 45, top, grip: sp.grip * sp.stiff ** .3 * 1.12, drift: (sp.rwd ? 1.25 : sp.awd ? 1.06 : .92) / sp.grip * (1 + Math.min(.25, sp.torque * (1 + sp.boost) / sp.mass * .4)) };
}
