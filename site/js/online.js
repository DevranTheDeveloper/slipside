// Online sürüş sahnesi: uzak araçları yarış döngüsünün araç listesine (r.cars) bağlar, durumumuzu gönderir, park ve bakış yardımcıları.
import * as THREE from 'three';
import { Car, noInput } from './physics.js';
import { spec } from './data.js';
import { ground } from './map.js';
import { spots } from './track.js';
import { buildCar } from './carmesh.js';
import { lighten } from './lighten.js';
import { Wings } from './fx.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, FAR = 330;
export const F = { brake: 1, hand: 2, flash: 4, horn: 8, drift: 16, throttle: 32, reverse: 64 };

// --- kendi durumumuz ---
const out = { x: 0, y: 0, z: 0, h: 0, p: 0, q: 0, vx: 0, vz: 0, r: 0, steer: 0, rpm: 900, nl: 0, st: 0, spin: 0, flags: 0 };
export function stateOf(o, flash, horn) {
  const c = o.car, i = o.inp, h = c.hub; out.x = c.x; out.y = h.y; out.z = c.z; out.h = wrap(c.h); out.p = h.p; out.q = h.q; out.vx = c.vx; out.vz = c.vz; out.r = c.r; out.steer = c.steer; out.rpm = c.rpm; out.nl = c.nl; out.st = o.st || 0; out.spin = c.spin;
  out.flags = (i.brake > 0 ? 1 : 0) | (i.hand ? 2 : 0) | (flash ? 4 : 0) | (horn ? 8 : 0) | (c.drift ? 16 : 0) | (i.throttle > 0 ? 32 : 0) | (c.u < -.5 ? 64 : 0); return out;
}
// --- gelen durum, yerel araç modelinin görsel alanlarına yazılır; fizik adımı atılmaz ---
export function applyState(o, s, dt) {
  const c = o.car, sp = c.sp, i = o.inp, f = s.flags | 0; c.x = s.x; c.z = s.z; c.h = s.h; c.vx = s.vx; c.vz = s.vz; c.r = s.r; c.steer = s.steer; c.rpm = s.rpm; c.nl = s.nl; c.spin = s.spin;
  const cs = Math.cos(s.h), sn = Math.sin(s.h), u = s.vx * cs + s.vz * sn, w = -s.vx * sn + s.vz * cs, spd = Math.hypot(u, w), ax = dt > 0 ? clamp((u - c.u) / dt, -12, 12) : 0; c.ax += (ax - c.ax) * Math.min(1, dt * 5); c.ay = u * s.r;
  c.u = u; c.w = w; c.beta = spd > 3 && u > 0 ? Math.atan2(w, u) : 0; c.drift = !!(f & F.drift); i.brake = f & F.brake ? 1 : 0; i.hand = !!(f & F.hand); i.throttle = f & F.throttle ? 1 : 0;
  const h = c.hub; h.y = s.y; h.p = s.p; h.q = s.q; c.y = s.y; c.p = s.p + clamp(c.ax * .002, -.03, .03); c.q = s.q + clamp(c.ay * .0043, -.07, .07); c.gp = s.p; c.gq = s.q; c.gy = ground(s.x, s.z, s.y); c.load = s.y - c.gy > .35 ? 0 : 1; c.fzr = sp.mass * 4.9; c.fzf = sp.mass * 4.9;
  const ar = Math.atan2(w - sp.b * s.r, Math.max(Math.abs(u), 2.5)); c.slipL = w - sp.b * s.r; c.burn = s.spin > .02 && i.throttle ? Math.min(12, 2 + s.spin * 7) : 0; c.lock = i.hand && spd > 1.5 ? spd * .7 : 0; c.hit *= Math.max(0, 1 - 6 * dt); c.nitroOn = s.nl > .3; c.boost = i.throttle * .6;
  c.skid = !c.load ? 0 : spd > 3 ? clamp((Math.abs(ar) - .13) * 4 + (i.hand ? .5 : 0), 0, 1) : clamp(s.spin, 0, 1) * i.throttle;
}

// --- araç üstü yazılar ---
const FT = '"Barlow Condensed","Arial Narrow",sans-serif';
function sprite(w, h, draw, sc) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, color: '#a9aaa4' })); s.material.map.colorSpace = THREE.SRGBColorSpace; s.scale.set(sc * w / h, sc, 1); s.renderOrder = 20; return s; }
const free = s => { s.removeFromParent(); s.material.map.dispose(); s.material.dispose(); };
const nameTag = t => { const s = sprite(384, 64, (g, w) => { g.font = 'italic 700 42px ' + FT; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#050607'; g.strokeText(t, w / 2, 46, 370); g.fillStyle = '#eef3f4'; g.fillText(t, w / 2, 46, 370); }, .44); s.position.y = 2.1; return s; };
export const bubble = t => { const s = sprite(512, 104, (g, w) => { g.font = '700 46px ' + FT; const m = Math.min(440, g.measureText(t).width) + 44, x = (w - m) / 2; g.fillStyle = '#c6ff3d'; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + m, 4); g.lineTo(x + m, 66); g.lineTo(x + m - 14, 80); g.lineTo(w / 2 + 14, 80); g.lineTo(w / 2, 102); g.lineTo(w / 2 - 14, 80); g.lineTo(x, 80); g.fill(); g.fillStyle = '#0b1000'; g.textAlign = 'center'; g.fillText(t, w / 2, 58, 440); }, .74); s.position.y = 2.75; return s; };

const key = p => p.id + JSON.stringify(p.b);
export class Remotes {
  constructor(net, snd, words) { this.net = net; this.snd = snd; this.words = words; }
  make(r, p, city) {
    const car = new Car(spec(p.id, p.b)); car.reset(0, 0, 0, 0); const mesh = lighten(buildCar(p.id, p.b, { driver: true, grime: true })); mesh.root.visible = false; city.add(mesh.root);
    const o = { car, mesh, net: p.peer, key: 'n' + p.peer, cid: p.id, name: p.nick, bk: key(p), me: false, inp: noInput(), drv: null, li: 0, prog: 0, roll: 0, pitch: 0, spin: 0, fin: 0, live: false, susp: p.b.susp }; o.wings = new Wings(mesh.root); o.wings.m.uniforms.c.value.set(p.b.nitroColor); o.neon = p.b.neon ? new THREE.Color(p.b.neonColor).toArray().map(v => v * .5) : null;
    o.tag = nameTag(p.nick); mesh.root.add(o.tag); r.cars.splice(r.cars.length - 1, 0, o); return o;                 // oyuncu hep sonda
  }
  drop(r, o) { this.snd.horn(o.key, 0); if (o.say) free(o.say); free(o.tag); o.wings.m.dispose(); o.mesh.dispose(); r.cars.splice(r.cars.indexOf(o), 1); }
  clear(r) { for (const o of r.cars.filter(o => o.net)) this.drop(r, o); if (r.me.say) { free(r.me.say); r.me.say = null; } this.snd.other(900, 0); for (const k of [...(this.snd.hn?.keys() || [])]) this.snd.horn(k, 0); }
  say(o, i) { const w = this.words[i]; if (!w) return; if (o.say) free(o.say); o.say = bubble(w); o.sayT = 4; o.mesh.root.add(o.say); }
  tick(r, dt, city, eye) {
    const room = this.net.room, me = r.me, ps = room ? room.players : []; let made = 0, loud = 0, lr = 900;
    for (const o of r.cars.filter(o => o.net)) if (!ps.some(p => p.peer === o.net)) this.drop(r, o);
    for (const p of ps) {
      if (p.me) continue; let o = r.cars.find(o => o.net === p.peer); const s = this.net.sample(p.peer);
      if (o && o.bk !== key(p) && !made) { this.drop(r, o); o = null; }                                                  // garajda aracını değiştirdi
      if (!o) { if (made || !s) continue; made = 1; o = this.make(r, p, city); }
      if (o.name !== p.nick) { free(o.tag); o.name = p.nick; o.tag = nameTag(p.nick); o.mesh.root.add(o.tag); }
      if (r.race && r.race.n === room.race?.n) o.fin = p.fin && p.fin.n === r.race.n ? p.fin.ms === null ? 1e6 : p.fin.ms / 1000 : 0;
      const out = r.race && (!r.race.grid.includes(p.peer) || o.fin >= 1e6);                                        // yarışta seyirci ve bırakan görünmez
      if (!s || out) { o.live = false; o.mesh.root.visible = false; continue; }
      const jump = !o.live || Math.hypot(s.x - o.car.x, s.z - o.car.z) > 20; if (jump) { o.car.u = 0; o.hy = undefined; }
      applyState(o, s, dt); o.live = true; const d = Math.hypot(s.x - me.car.x, s.z - me.car.z); o.dist = d; o.mesh.root.visible = d < FAR;
      const v = clamp(1 - d / 70, 0, 1) ** 2; if (v * (.4 + o.car.rpm / 9000) > loud) { loud = v * (.4 + o.car.rpm / 9000); lr = o.car.rpm; } this.snd.horn(o.key, s.flags & F.horn ? clamp(1 - d / 160, 0, 1) ** 1.5 : 0);
      o.mesh.mats.lamp.emissiveIntensity = s.flags & F.flash ? 11 : 3.2; o.tag.visible = d < 90; const k = clamp(Math.hypot(s.x - eye.x, s.z - eye.z) / 14, .28, 2.6); o.tag.scale.set(2.64 * k, .44 * k, 1); o.tag.position.y = 1.95 + .2 * k; o.tag.material.opacity = clamp((90 - d) / 20, 0, 1) * (p.stale ? .35 : .9);
    }
    for (const o of r.cars) if (o.say) { o.sayT -= dt; const k = clamp(Math.hypot(o.car.x - eye.x, o.car.z - eye.z) / 14, .3, 2.4); o.say.scale.set(3.64 * k, .74 * k, 1); o.say.position.y = 2.1 + .75 * k; o.say.material.opacity = clamp(o.sayT * 2, 0, 1); if (o.sayT <= 0) { free(o.say); o.say = null; } }
    this.snd.other(lr, loud);
  }
}

// --- otopark yerleri ---
const near = (cars, me, x, z, y, d) => cars.some(o => o !== me && (o.car.x - x) ** 2 + (o.car.z - z) ** 2 < d * d && Math.abs((o.car.y || 0) - y) < 2);
export function parkSpot(r) {
  const c = r.me.car; if (c.speed > 6) return null; let b = null, d = 7.5; for (const s of spots) { if (s.full || Math.abs(s.y - c.y) > 1.5) continue; const e = Math.hypot(s.x - c.x, s.z - c.z); if (e < d && !near(r.cars, r.me, s.x, s.z, s.y, 1.9) && !r.party.some(q => q.s === s)) { d = e; b = s; } } return b && d > .35 ? b : null;
}
// Park etme: araç kısa bir eğriyle yerine süzülür, burnu hangi yöndeyse öyle kalır. Yakın araçlar arasından geçerken çarpışma kapalıdır.
export function startPark(r, s) { const c = r.me.car, h = Math.abs(wrap(s.h - c.h)) < Math.PI / 2 ? s.h : s.h + Math.PI; r.park = { s, t: 0, T: .7 + Math.hypot(s.x - c.x, s.z - c.z) * .16, x: c.x, z: c.z, h: c.h, dh: wrap(h - c.h) }; }
export function tickPark(r, dt) {
  const p = r.park, c = r.me.car; p.t = Math.min(1, p.t + dt / p.T); const k = p.t * p.t * (3 - 2 * p.t), x = p.x + (p.s.x - p.x) * k, z = p.z + (p.s.z - p.z) * k, h = p.h + p.dh * k, ox = c.x, oz = c.z; c.x = x; c.z = z; c.h = h; c.vx = dt ? (x - ox) / dt : 0; c.vz = dt ? (z - oz) / dt : 0; c.r = 0; c.steer = clamp(p.dh * (1 - k), -.5, .5); c.u = c.vx * Math.cos(h) + c.vz * Math.sin(h); c.hit = 0;
  if (p.t >= 1) { c.vx = c.vz = c.u = c.steer = 0; r.park = null; return true; } return false;
}
