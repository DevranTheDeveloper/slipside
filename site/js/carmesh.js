// Araç: Blender'da modellenen parçaları (blender/cars/*.py → site/models/*.glb) kuruluma göre seçer, malzemeye göre birleştirir, boyar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARS, drop } from './data.js';
import { loadModel, model } from './models.js';

// Bütün araçlar açılışta iner. Biri inmezse oyun durmaz, o aracın yerine Volken gövdesi çizilir.
export const loadCars = (ids = Object.keys(CARS)) => Promise.all([loadModel('tekerler'), loadModel('volken'), ...ids.map(i => loadModel(i).catch(e => console.warn('model inmedi: ' + i, e.message)))]);
const car = id => model(id) || model('volken');

class Bins {
  constructor() { this.m = {}; }
  add(parts, mtx) { for (const p of parts || []) (this.m[p.mat] ||= []).push(mtx ? p.geo.clone().applyMatrix4(mtx) : p.geo); }
  build(mats, parent) { for (const k in this.m) { const l = this.m[k], g = l.length > 1 ? mergeGeometries(l) : l[0].clone(), o = new THREE.Mesh(g, mats[k]); o.name = k; o.castShadow = k === 'paint' || k === 'glass'; parent.add(o); } }
}
const scale = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
// Hangi parça düğümleri görünür: kurulumdaki her seçim bir düğüm adına karşılık gelir.
const nodes = (b, opt) => ['body', 'front' + b.front, 'rear' + b.rear, 'exhaust' + b.exhaust, 'koltuk' + (b.front === 2 ? 1 : 0), b.skirt && 'skirt' + b.skirt, b.wide && 'wide' + b.wide, b.hood && 'hood' + b.hood, b.spoiler && 'spoiler' + b.spoiler, b.weight < 1 && 'arka', b.weight === 3 && 'kafes', opt.driver && 'surucu'].filter(Boolean);
function shape(id, b) {
  const c = CARS[id], m = car(id).$meta, h = m.half, pipes = m.pipes[b.exhaust];
  return { c, F: m.front, Rr: m.rear, xf: m.xf, xr: m.xr, wy: m.wheelR, y1: m.y1, pipes: pipes.map(p => p[2]), pipe: [pipes[0][0] - .02, pipes[0][1], pipes[0][2]], plates: m.plates, track: m.wheelZ,
    half: x => { let i = 0; while (i < h.length - 2 && x > h[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (x - h[i][0]) / (h[i + 1][0] - h[i][0]))); return h[i][1] + (h[i + 1][1] - h[i][1]) * t; } };
}
// Teker grubu: jant dudağı rr, lastik R yarıçapına ölçeklenir; fren takımı dönmez.
function wheel(b, R) {
  const W = model('tekerler'), rr = R - [.108, .080, .052][b.rimSize] * R / .34, w = b.wide === 2 ? 1.14 : 1, k = rr / .25, spin = new Bins(), fixed = new Bins(), d = Math.min(rr - .034, Math.max([.125, .135, .15, .17][b.brakes], rr * [.60, .66, .74, .80][b.brakes]));
  spin.add(W['rim' + b.rim], scale(k, k, w)); spin.add(W['tyre' + b.rimSize], scale(R / .34, R / .34, w)); const at = scale(d, d, 1).setPosition(0, 0, .0); spin.add(W.disc, at); fixed.add(W.caliper, at); return { spin, fixed };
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
  const cf = tex(64, 64, (g) => { g.fillStyle = '#15171a'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 4 < 2) { g.fillStyle = '#2b2f34'; g.fillRect(i * 8, j * 8, 8, 8); } }); cf.wrapS = cf.wrapT = THREE.RepeatWrapping; cf.repeat.set(12, 12);
  const mesh = tex(64, 64, g => { g.fillStyle = '#050607'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#3a4046'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke(); }); mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping; mesh.repeat.set(96, 56);
  return shared = { black: S('#08090a', .75, .1), trim: S('#0c0d0f', .35, .3), line: S('#050505', .9, 0), chrome: S('#d5dadd', .12, 1), carbon: new THREE.MeshPhysicalMaterial({ map: cf, roughness: .45, metalness: .3, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }), mesh: S('#fff', .5, .5, { map: mesh }),
    cover: new THREE.MeshStandardMaterial({ color: '#c8d4da', roughness: .05, metalness: .2, transparent: true, opacity: .16, depthWrite: false, envMapIntensity: 1.6 }), amber: E('#ff7a10', .9), tail: S('#5a0508', .15, .2, { emissive: '#ff0a10', emissiveIntensity: .55 }), rev: S('#c9ced2', .2, .3), reflect: S('#c4ccd0', .10, 1), seat: S('#1c1f22', .9, 0), screen: E('#57c8ff', .8), tyre: S('#0d0e0f', .88, 0), disc: S('#8d9296', .3, .9), glow: glowTex() };
}
export function plateTexture(t) { return tex(512, 112, (g, w, h) => { g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3f94'; g.fillRect(0, 0, 44, h); g.strokeStyle = '#111'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#0c0d0e'; g.font = '700 86px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.toUpperCase().slice(0, 10), w / 2 + 20, h / 2 + 6, w - 80); }); }

export function buildCar(id, b, opt = {}) {
  const parts = car(id), S = shape(id, b), sh = sharedMats(), bins = new Bins(), root = new THREE.Group(), bodyG = new THREE.Group(); root.add(bodyG);
  for (const n of nodes(b, opt)) bins.add(parts[n]);
  const F = b.finish, D = THREE.DoubleSide, map = b.vinyl ? vinylTexture(b.vinyl, b.paint, b.vinylColor) : null, own = [];
  const paint = new THREE.MeshPhysicalMaterial({ color: map ? '#fff' : b.paint, map, side: D, metalness: [.12, .75, .15, .55, 1][F], roughness: [.42, .36, .72, .30, .07][F], clearcoat: F === 2 ? 0 : 1, clearcoatRoughness: .04, iridescence: F === 3 ? 1 : 0, iridescenceIOR: 2.0, iridescenceThicknessMinimum: 260, iridescenceThicknessMaximum: 520, envMapIntensity: F === 2 ? .8 : 1.15 });
  if (opt.grime) paint.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; float gh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);} float gD;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat gm=gn(vG.xy*vec2(5.,9.))*.6+gn(vG.xy*vec2(26.,34.))*.4; gD=clamp(smoothstep(.72,.16,vG.y+(gm-.5)*.45)*.72+smoothstep(.62,.9,gm)*.10,0.,.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.046,.036),gD);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.85,gD);').replace('#include <clearcoat_physical_fragment>', '#include <clearcoat_physical_fragment>'); };
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: D, ...o });
  const mats = { ...sh, paint, glass: new THREE.MeshPhysicalMaterial({ transparent: b.tint < 2, opacity: [.46, .86, 1][b.tint], depthWrite: b.tint === 2, color: ['#10181b', '#040506', '#6d7f88'][b.tint], roughness: .04, metalness: b.tint === 2 ? 1 : .25, clearcoat: 1, side: D, envMapIntensity: 1.3 }), rim: std(b.rimColor, .28, .85), caliper: std(b.caliper, .4, .2), lamp: std('#000', .2, 0, { emissive: b.light, emissiveIntensity: 3.2 }), drl: std('#000', .2, 0, { emissive: b.light, emissiveIntensity: 2.4 }), tailOn: std('#200', .2, 0, { emissive: '#ff1418', emissiveIntensity: 1.6 }) };
  bins.build(mats, bodyG); for (const o of bodyG.children) if (o.name === 'cover') o.renderOrder = 1;
  const pt = plateTexture(b.plate), pm = new THREE.MeshStandardMaterial({ map: pt, roughness: .5 }), pg = new THREE.PlaneGeometry(.50, .11); own.push(paint, mats.glass, mats.rim, mats.caliper, mats.lamp, mats.drl, mats.tailOn, pm, pt); if (map) own.push(map);
  S.plates.forEach(([x, y], i) => { const m = new THREE.Mesh(pg, pm); m.position.set(x, y, 0); m.rotation.y = (i ? -1 : 1) * Math.PI / 2; bodyG.add(m); });
  bodyG.position.y = -drop(b);
  // tekerler
  const W = wheel(b, S.wy), cam = [0, .05, .11][b.camber], wheels = [], proto = new THREE.Group(), fix = new THREE.Group(), out = [0, .012, .06][b.wide] + [0, .004, .018][b.rimSize] - .012 * b.camber; W.spin.build(mats, proto); W.fixed.build(mats, fix);
  for (const [x, q, front] of [[S.xf, 1, 1], [S.xf, -1, 1], [S.xr, 1, 0], [S.xr, -1, 0]]) { const st = new THREE.Group(), tilt = new THREE.Group(), sp = proto.clone(); st.position.set(x, S.wy, q * (S.track[front ? 0 : 1] + out)); tilt.rotation.x = -cam; if (q < 0) tilt.rotation.y = Math.PI; tilt.add(sp, fix.clone()); st.add(tilt); root.add(st); wheels.push({ st, sp, front, side: q, x }); }
  // alt neon
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.5), new THREE.MeshBasicMaterial({ map: sh.glow, color: b.neonColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true, opacity: .85 })); glow.rotation.x = -Math.PI / 2; glow.position.y = .03; glow.visible = b.neon > 0; glow.name = 'glow';
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.5), new THREE.MeshBasicMaterial({ map: sh.glow, color: '#000', transparent: true, depthWrite: false, opacity: .9 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .022; own.push(glow.material, shadow.material); root.add(shadow, glow); shadow.name = 'shadow'; shadow.renderOrder = 1; glow.renderOrder = 2;
  const made = { root, body: bodyG, wheels, mats, S, glow, neon: b.neon, wheelR: S.wy, dispose() { root.removeFromParent(); root.traverse(o => o.geometry?.dispose()); own.forEach(m => m.dispose()); },
    brake(on) { mats.tailOn.emissiveIntensity = on ? 5 : 1.6; }, pulse(t) { if (b.neon === 2) glow.material.opacity = .45 + .4 * Math.sin(t * 6); } };
  return made;
}
