import { stage } from './gate.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';
import { CARS, PERF, LOOK, PALETTE, newBuild, spec, drop, pack, unpack, style } from './data.js';
import { Car, collide, noInput } from './physics.js';
import { ROUTES, buildRoute, locate, Driver, world, spots } from './track.js';
import { W, D, streets, wallD, ground, ceiling, LOTS, lotD, lotXZ } from './map.js';
import { Smoke } from './smoke.js';
import { buildCar, loadCars } from './carmesh.js';
import { Mirror, envMap, buildGarage, routeDress } from './world.js';
import { loadModel } from './models.js';
import { buildCity } from './town.js';
import { Life } from './life.js';
import { FX, outline, Wings } from './fx.js';
import { Sound } from './audio.js';
import { createGarageUi, calm } from './select.js';
import { createHud, order, time } from './hud.js';
import { createSheets } from './sheets.js';
import { read, pressed, held, clearInput, clearKeys } from './input.js';
import { net, gridOrder, gridPos } from './net.js';
import { createOnlineUi, EMOTES } from './online-ui.js';
import { createTitle } from './title.js';
import { createTouch } from './touch.js';
import { phone, LEVELS } from './tier.js'; import { Auto } from './quality.js'; import { Lite } from './lite.js'; import { lighten } from './lighten.js';
import { Remotes, stateOf, parkSpot, startPark, tickPark } from './online.js';

const $ = i => document.getElementById(i), TL = n => '₺' + Math.round(n).toLocaleString('tr-TR'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// --- kayıt ---
const KEY = 'gece-hatti-1', fresh = () => ({ cash: 6000, car: 'volken', builds: {}, own: {}, best: {}, guests: [], nick: '', dirt: 1, q: 'auto', on: true, music: true, vol: .8, mvol: .8, help: 0, wins: 0 });
let sv = fresh(); try { Object.assign(sv, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
for (const id in CARS) { sv.builds[id] = Object.assign(newBuild(id), sv.builds[id]); sv.own[id] ||= {}; } if (!CARS[sv.car]) sv.car = 'volken';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch { } };
// --- çizim ---
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const mirror = new Mirror(renderer), cam = new THREE.PerspectiveCamera(42, 1, .1, 1700), rt0 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }), comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .55, .92);
const post = new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0 }, v: { value: .5 }, n: { value: 0 }, s: { value: 0 }, nc: { value: new THREE.Color(1, .48, .09) }, as: { value: 1.7 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float k,v,n,s,as;uniform vec3 nc;varying vec2 u;float h(float p){return fract(sin(p*127.1+s*3.7)*43758.5);}void main(){vec2 d=u-vec2(.5,.46);float r=dot(d,d);vec3 c=vec3(0.);for(int i=0;i<8;i++){float t=1.-k*r*float(i)*.035;c+=texture2D(tDiffuse,vec2(.5,.46)+d*t).rgb;}c/=8.;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.12);c*=1.-v*smoothstep(.12,.62,r);if(n>.02){vec2 e=d*vec2(as,1.);float a=atan(e.y,e.x)*19.1,i=floor(a),f=abs(fract(a)-.5)*2.,l=length(e);float g0=.58+.36*h(i),w=.16+.5*h(i+7.);float L=step(1.-n*.55,h(i+3.))*step(g0,l)*step(f,w*min(1.,(l-g0)*3.))*step(l,g0+.25+.6*h(i+11.));vec3 lc=h(i+5.)<.45?nc*.8:h(i+5.)<.8?vec3(.62):vec3(.01);c=mix(c,lc,L*min(1.,n*1.1)*.85);}gl_FragColor=vec4(c,1.);}' });
const guard = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;bvec3 ok=bvec3(c.r>=0.&&c.r<9e3,c.g>=0.&&c.g<9e3,c.b>=0.&&c.b<9e3);gl_FragColor=vec4(all(ok)?min(c,vec3(40.)):vec3(0.),1.);}' }); const smoke = new Smoke(phone ? 520 : 1500, phone);
// Sahne tek bir çok örnekli hedefe çizilir; efekt geçişleri örneksiz hedeflerde döner (hepsi 4x olunca ekran kartını boşuna yoruyordu).
class ScenePass extends Pass { constructor() { super(); this.needsSwap = false; } setSize(w, h) { rt0.setSize(w, h); } render(r) { const a = r.autoClear; r.autoClear = false; r.setRenderTarget(rt0); r.clear(); r.render(this.scene, cam); r.autoClear = a; } }
const rp = new ScenePass(), guard0 = guard.render.bind(guard); smoke.src = rt0; guard.render = (r, w, read) => guard0(r, w, smoke.enabled ? read : rt0); /* duman yokken geçişi kapalıdır, sahneyi guard alır */ comp.addPass(rp); comp.addPass(smoke); comp.addPass(guard); comp.addPass(bloom); comp.addPass(post); const trail = new AfterimagePass(.0); comp.addPass(trail); comp.addPass(new OutputPass());
// Eski kasa oyun havası: sıcak-yeşil renk, gren, kirli mercek, renk kayması, hafif yumuşaklık. a = 0 temiz.
const dirt = new ShaderPass({ uniforms: { tDiffuse: { value: null }, a: { value: 1 }, t: { value: 0 }, r: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float a,t;uniform vec2 r;varying vec2 u;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.3)*.28+n(p*5.1)*.22;}
  void main(){vec2 c=u-.5;float d=dot(c,c);vec2 s=c*d*.012*a,px=.62*a/r;vec3 q=vec3(0.);
    for(int i=0;i<4;i++){vec2 o=(vec2(i==0||i==3?-1.:1.,i<2?-1.:1.))*px;q+=vec3(texture2D(tDiffuse,u+o+s).r,texture2D(tDiffuse,u+o).g,texture2D(tDiffuse,u+o-s).b);}q*=.25;
    vec3 w=vec3(0.);for(int i=0;i<8;i++){float f=float(i)*.785;w+=texture2D(tDiffuse,clamp(u+vec2(cos(f),sin(f)*r.x/r.y)*.045,0.,1.)).rgb;}w*=.125;
    float l=dot(q,vec3(.3,.59,.11));float st=max(q.r,max(q.g,q.b))-min(q.r,min(q.g,q.b));vec3 g=mix(vec3(l),q,mix(.62,1.05,smoothstep(.22,.55,st)));g=mix(g*vec3(.90,.97,.95),g*vec3(1.05,1.,.90),smoothstep(.10,.70,l));g=g*g*(3.-2.*g)*.32+g*.68;g=g*.95+vec3(.018,.019,.018);
    g+=w*vec3(1.,.86,.55)*.05;float as=r.x/r.y;vec2 k=vec2(c.x*as,c.y);float sm=smoothstep(.52,.80,fb(k*3.2+7.))*smoothstep(.05,.45,d*1.9)+smoothstep(.75,.80,n(k*24.))*.25*smoothstep(.10,.5,d*2.);g+=w*sm*vec3(1.,.90,.66)*.32;g*=1.-sm*.10;
    float gr=h(u*r*.5+fract(t)*vec2(91.7,37.3))-.5;gr+=.6*(h(floor(u*r*.5)+fract(t*1.7)*71.)-.5);g+=gr*mix(.095,.045,smoothstep(.0,.6,l))*vec3(1.,.96,.86);
    g*=1.-.26*smoothstep(.13,.52,d+(.05*fb(k*2.+3.)));gl_FragColor=vec4(mix(q,g,min(a,1.))+(a>1.?gr*.05*(a-1.):0.),1.);}` }); comp.addPass(dirt);
const Q = { high: [1.5, .5, 1], mid: [1, .4, 1], low: [.75, 0, 0] }, QN = ['high', 'mid', 'low']; let qn = 'high';
// Telefonda ayrı, ucuz çizim hattı ve kendi kademeleri var (tier.js); ayardaki Yüksek, Orta, Düşük ilk üç kademeyi sabitler.
const lite = phone ? new Lite(renderer, smoke) : null, auto = phone ? new Auto(LEVELS.length, { start: 1, low: 50, down: 2, up: 8 }) : new Auto(3, { up: 14 }); smoke.off = !renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float');
if (lite) { mirror.scr.value = lite.d4.texture; mirror.vp.value = lite.VP; for (const k of ['k', 'n', 's', 'v']) lite.u[k] = post.uniforms[k]; lite.u.nc = post.uniforms.nc; lite.out.material.uniforms = lite.u; }
function resizeLite() { const w = innerWidth, h = innerHeight, i = sv.q === 'auto' ? auto.i : { high: 0, mid: 1, low: 2 }[sv.q] ?? 1, L = LEVELS[i], pr = Math.min(devicePixelRatio || 1, L.pr); qn = 'telefon ' + i; renderer.setPixelRatio(pr); renderer.setSize(w, h, false); lite.size(w * pr, h * pr, L.s, L.aa, L.bloom); lite.u.a.value = [0, 1, 1.6][sv.dirt]; smoke.scale = L.smoke; smoke.setSize(w * pr * L.s, h * pr * L.s); mirror.scale = L.mirror || .1; mirror.on.value = L.mirror ? 1 : 0; mirror.size(w * pr, h * pr); if (city) { city.userData.lod = L.lod; city.userData.pack = L.pack; } cam.aspect = w / h; cam.updateProjectionMatrix(); }
function resize() { if (lite) return resizeLite(); const w = innerWidth, h = innerHeight, q = Q[qn = sv.q === 'auto' ? QN[auto.i] : sv.q], pr = Math.min(devicePixelRatio || 1, q[0]); renderer.setPixelRatio(pr); renderer.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); bloom.enabled = !!q[2]; dirt.uniforms.r.value.set(w * pr, h * pr); dirt.uniforms.a.value = [0, 1, 1.6][sv.dirt]; dirt.enabled = sv.dirt > 0; trail.enabled = !!q[2]; if (city) city.userData.lod = { high: 1, mid: .78, low: .55 }[qn]; mirror.on.value = q[1] ? 1 : 0; mirror.scale = q[1] || .1; smoke.scale = { high: .6, mid: .5, low: .5 }[qn]; smoke.setSize(w * pr, h * pr); mirror.size(w * pr, h * pr); cam.aspect = w / h; post.uniforms.as.value = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);
let scene, city, garage, fx, life; const snd = new Sound(); snd.on = sv.on; snd.music = sv.music; snd.vol = sv.vol; snd.mvol = sv.mvol;
const ALL = { ...PERF, ...LOOK };

// --- garaj ---
let mode = 'title', gcar, cat = 'engine', pick = null, az = .75, el = .20, dist = 6.6, idle = 0, vt = null, drag = null;
const B = () => sv.builds[sv.car], preview = () => pick === null ? B() : { ...B(), [cat]: pick };
const owns = (c, i) => i === 0 || (sv.own[sv.car][c] || []).includes(i) || B()[c] === i;
// 3B araç havuzu: seçim ekranında iki komşu araç önceden kurulur. Çıkan araç iki kare sonra silinir, böylece gölgelendiriciler yeniden derlenmez.
const pool = new Map(), out = [], carIds = Object.keys(CARS), near = d => carIds[(carIds.indexOf(sv.car) + d + carIds.length) % carIds.length], ckey = (id, b) => id + JSON.stringify(b);
function makeCar(id, b) { const c = buildCar(id, b); c.k = ckey(id, b); c.root.traverse(o => { if (o.isMesh && !['glow', 'shadow'].includes(o.name)) o.castShadow = true; }); return c; }
function gcarBuild() {
  const k = ckey(sv.car, preview()); if (gcar?.k === k) return; const prev = gcar; gcar = pool.get(k) || makeCar(sv.car, preview()); pool.delete(k); garage.add(gcar.root); if (!prev) return;
  prev.root.removeFromParent(); prev.mats.lamp.emissiveIntensity = 3.2; if (shop.step === 'select' && prev.k) pool.set(prev.k, prev); else out.push([prev, 2]); trimPool();
}
function trimPool(all) { const keep = all || shop.step !== 'select' ? [] : [-1, 1].map(d => ckey(near(d), sv.builds[near(d)])); for (const [k, c] of pool) if (!keep.includes(k)) { pool.delete(k); out.push([c, 2]); } for (let i = out.length; i--;) if (all || out[i][1]-- <= 0) out.splice(i, 1)[0][0].dispose(); }
function warmNear() { const d = [1, -1].find(d => !pool.has(ckey(near(d), sv.builds[near(d)]))); if (!d) return false; const c = makeCar(near(d), sv.builds[near(d)]); pool.set(c.k, c); renderer.compile(c.root, cam, garage); return true; }
function paintLive() { const b = B(), c = gcar; c.k = null; if (cat === 'paint' && !b.vinyl) c.mats.paint.color.set(b.paint); else if (cat === 'rimColor') c.mats.rim.color.set(b.rimColor); else if (cat === 'caliper') c.mats.caliper.color.set(b.caliper); else if (cat === 'neonColor') c.glow.material.color.set(b.neonColor); else gcarBuild(); }
// kamera: açı, yükseklik, uzaklık, araç boyunca bakılan nokta (önü artı)
const VIEW = { select: [.62, .10, 6.6], body: [.62, .16, 6.4], wheel: [1.25, .07, 5.2], skin: [.85, .26, 6.6], glow: [.35, .10, 5.6, .5], front: [.45, .1, 4.4, 1.1], rear: [2.7, .1, 4.4, -1.1], spoiler: [2.55, .30, 4.8, -1], hood: [.5, .5, 4.6, 1], exhaust: [2.8, .06, 3.8, -1.3], rim: [1.2, .06, 4.2, .8], rimSize: [1.45, .06, 5.4, .3], rimColor: [1.2, .06, 4.2, .8], caliper: [1.3, .05, 3.7, 1.1], brakes: [1.3, .05, 3.7, 1.1], tires: [1.2, .05, 4.2, .8], camber: [.25, .06, 4.6, .8], susp: [1.57, .04, 6.7, .1], light: [.4, .08, 4.4, 1.2], skirt: [1.3, .06, 6, .1], wide: [1.1, .12, 5.8, .1], plate: [3.0, .1, 3.7, -1.5], tint: [1.5, .2, 6, -.1] };
const look = () => { vt = VIEW[shop.key] || [.75, .2, 6.6]; aim = vt[3] || 0; idle = 0; }, gui = () => shop.render();
let shadowOf = null, flick = 0, beam = 0, since = 0, aim = 0, ax = 0, gf = 0, gx = 0, gy = 0, lamps = null;
function setCar(id, dir = 1) { if (id === sv.car) return; snd.ui(); sv.car = id; pick = null; save(); gcarBuild(); since = 0; gui(); shop.swapped(); look(); if (!calm.matches) { flick = .34; az = vt[0] - dir * .55; dist = vt[2] + .7; } else [az, el, dist] = vt; }
const shop = createGarageUi({ $, sv, save, toast, snd, esc, B, preview, owns, build: gcarBuild, paintLive, look, setCar, money: TL, flash: () => { beam = .7; trimPool(); }, active: () => mode === 'garage' && !$('garage').hidden, st: { get car() { return sv.car; }, get cat() { return cat; }, set cat(v) { cat = v; }, get pick() { return pick; }, set pick(v) { pick = v; } } });
$('onlineb').onclick = () => { snd.start(); snd.ui('go'); openOnline(); };
// Odadayken garajın ana düğmesi: garageReturn('Odaya dön', fn). Oda bitince garageReturn(null).
function garageReturn(label, fn) { shop.giveReturn(label, fn); }
// Garaj sahnesinin bir karesi: kamera hedefe gider, araç panellerin boş bıraktığı alana ortalanır.
function garageTick(dt, t) {
  idle += dt; since += dt; const sel = shop.step === 'select', still = calm.matches, title = mode === 'title', w = innerWidth, h = innerHeight;
  if (vt) { const k = still ? 1 : Math.min(1, dt * (sel ? 6 : 4)); let d = vt[0] - az; d = Math.atan2(Math.sin(d), Math.cos(d)); az += d * k; el += (vt[1] - el) * k; dist += (vt[2] - dist) * k; if (Math.abs(d) < .03 && (sel || idle > 5 && !VIEW[shop.key])) vt = null; } else if (title) { const q = still ? 0 : Math.sin(idle * .11); az = .52 + q * .30; el = .075 + q * .03; dist = 7.2; } else if (!drag && !still) az += dt * (sel ? .14 : .05);
  if (shadowOf !== gcar) { shadowOf = gcar; renderer.shadowMap.needsUpdate = true; } if (out.length) trimPool(); if (mode === 'garage' && sel && !drag && since > .4) { if (warmNear()) since = .15; else since = -1e9; }
  if (!lamps) { lamps = []; garage.traverse(o => { if (o.isLight) { if (o.isSpotLight) o.intensity *= .55; lamps.push([o, o.intensity]); } }); } // tavan ışığı kısılır: açık renk boya patlamasın
  if (flick > 0 || lamps.dim) { flick = Math.max(0, flick - dt); const q = 1 - flick / .34, f = q < .35 ? .12 : q < .5 ? .7 : q < .62 ? .3 : 1; for (const [o, i] of lamps) o.intensity = i * f; garage.environmentIntensity = .85 * f; lamps.dim = flick > 0; }
  if (beam > 0) { beam = Math.max(0, beam - dt); gcar.mats.lamp.emissiveIntensity = beam > 0 && beam % .35 > .15 ? 9 : 3.2; }
  // aracın çevresindeki 5,6 m x (araç boyu + 1 m) alan boş yere sığacak görüş açısı ve kaydırma
  let F = clamp(38 * 1.4 / cam.aspect, 38, 72), X = 0, Y = 0; if (mode === 'garage' || title) { const r = title ? door.free() : shop.free(); F = clamp(2 * Math.atan(Math.max(5.6 / (r.x1 - r.x0), (gcar.S.y1 + 1) / Math.max(80, r.y1 - r.y0)) * h / 2 / 6.6) * 57.3, 22, 74); X = w / 2 - (r.x0 + r.x1) / 2; Y = h / 2 - (r.y0 + r.y1) / 2; }
  if (mode !== 'events') { const k = still || !gf ? 1 : Math.min(1, dt * 7); gf += (F - gf) * k; gx += (X - gx) * k; gy += (Y - gy) * k; ax += ((mode === 'garage' ? aim : 0) - ax) * k; } cam.fov = gf || F; if (Math.abs(gx) + Math.abs(gy) > .5) cam.setViewOffset(w, h, gx, gy, w, h); else if (cam.view?.enabled) cam.clearViewOffset();
  const D = dist; cam.updateProjectionMatrix(); cam.position.set(ax + Math.cos(az) * Math.cos(el) * D, .62 + Math.sin(el) * D, Math.sin(az) * Math.cos(el) * D); cam.position.x = clamp(cam.position.x, -8.3, 8.3); cam.position.z = clamp(cam.position.z, -6.9, 6.9); cam.lookAt(ax, gcar.S.y1 * .46, 0); gcar?.pulse(t);
}
$('gl').onpointerdown = e => { if (mode === 'garage' && e.isPrimary) { drag = [e.clientX, e.clientY]; $('gl').setPointerCapture(e.pointerId); vt = null; } }; $('gl').onpointermove = e => { if (!drag || !e.isPrimary) return; if (touch.pinching) return void (drag = [e.clientX, e.clientY]); az += (e.clientX - drag[0]) * .007; el = clamp(el + (e.clientY - drag[1]) * .004, .02, 1.1); drag = [e.clientX, e.clientY]; idle = 0; }; $('gl').onpointerup = $('gl').onpointercancel = () => drag = null; $('gl').addEventListener('wheel', e => { if (mode === 'garage' && shop.step === 'select') return shop.wheel(e.deltaY); if (mode === 'garage') { dist = clamp(dist + e.deltaY * .004, 3.6, 7.4); vt = null; } }, { passive: true });
let tt; function toast(m) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 2200); }

// --- araç buluşması ---
// Tek başına serbest sürüşte sahil otoparkında bekleyen araçlar.
const CREW = [['Baran', 'tenkai', { front: 1, rear: 1, skirt: 1, spoiler: 3, rim: 3, rimSize: 2, susp: 3, camber: 1, paint: '#f2f4f3', finish: 3, rimColor: '#ffb400', tint: 1, exhaust: 2, plate: '34 BRN 88' }], ['Ece', 'ardeno', { front: 2, rear: 2, skirt: 2, wide: 2, spoiler: 3, rim: 2, rimSize: 2, susp: 3, paint: '#5b2bd6', finish: 3, neon: 1, neonColor: '#ff3fa4', rimColor: '#f2f4f3', hood: 2, plate: '35 ECE 17' }],
  ['Kaan', 'sorano', { front: 2, rear: 2, skirt: 2, wide: 1, spoiler: 3, rim: 1, rimSize: 1, susp: 2, paint: '#e8e6df', vinyl: 2, vinylColor: '#b3122a', rimColor: '#0b0d0f', plate: '06 KN 012' }], ['Selin', 'piko', { front: 1, rear: 1, wide: 1, spoiler: 4, rim: 2, rimSize: 1, susp: 3, camber: 2, paint: '#2f6b5a', rimColor: '#d8d2c0', plate: '34 SLN 07' }],
  ['Mert', 'grantor', { front: 2, rear: 1, skirt: 1, hood: 1, spoiler: 2, rim: 4, rimSize: 2, susp: 2, paint: '#0b0d0f', vinyl: 1, vinylColor: '#ff4d12', rimColor: '#1c1f22', tint: 1, exhaust: 1, plate: '16 V8 416' }], ['Defne', 'kavela', { front: 1, rear: 2, skirt: 1, spoiler: 2, rim: 5, rimSize: 2, susp: 3, paint: '#b3122a', finish: 1, neon: 1, neonColor: '#ff8a1f', rimColor: '#c8a24a', plate: '07 DFN 21' }],
  ['Yiğit', 'bastion', { front: 1, rear: 1, skirt: 1, rim: 3, rimSize: 2, susp: 2, paint: '#3a3f46', finish: 2, tint: 2, neon: 1, neonColor: '#00d2c6', rimColor: '#d5dadd', plate: '34 XL 034' }]];

// --- açılış ve davet ---
let door, beenIn = false, doorOff = [];
function titleOpen() {
  door ||= createTitle({ net, me: () => ({ nick: sv.nick, id: sv.car, b: B() }), setNick: n => { sv.nick = n; save(); publish(); }, pickCar: id => { sv.car = id; save(); publish(); gcarBuild(); }, sfx: k => { snd.start(); snd.ui(k); }, sound: { get on() { return sv.on; }, toggle() { sv.on = !sv.on; snd.set('on', sv.on); save(); } }, onJoined: toRoom, onOnline: openOnline, onGarage: toGarage });
  // duvardaki neon tabela yazıyla yarışmasın
  if (!doorOff.length) garage.traverse(o => { if (o.isMesh && o.material.blending === THREE.AdditiveBlending && o.material.map?.image?.width === 1024) doorOff.push(o); }); for (const o of doorOff) o.visible = false;
  mode = 'title'; scene = garage; show('title'); door.open();
}
function titleClose() { if (!doorOff.length || mode !== 'title') return; door.close(); for (const o of doorOff) o.visible = true; }
// --- online ---
let ui, rem, seen = 0, wasAt = '', hudT = 0;
const inRoom = () => !!net.room, mePlayer = () => net.room?.players.find(p => p.me), publish = () => net.profile({ nick: sv.nick, id: sv.car, b: B() });
function openOnline(screen) { titleClose(); endRace(); pick = null; scene = garage; mode = 'online'; snd.drive(null); gcarBuild(); vt = [.75, .16, 6.8]; post.uniforms.k.value = post.uniforms.n.value = trail.uniforms.damp.value = 0; publish(); show(); ui.open(screen); }
function toRoom() { const q = net.room; if (!q) return openOnline(); titleClose(); publish(); ui.close(); seen = q.race?.n || 0; wasAt = q.place; startRace('meet'); if (q.mode === 'race') ui.banner('Yarış sürüyor. Bitince sen de katılırsın.'); }
function onlineSetup() {
  rem = new Remotes(net, snd, EMOTES.map(e => e.text));
  ui = createOnlineUi({ net, toast, sound: { ui: k => { snd.start(); snd.ui(k); } }, getProfile: () => ({ nick: sv.nick, id: sv.car, b: B() }), setNick: n => { sv.nick = n; save(); publish(); }, onEnterRoom: toRoom, onLeaveRoom: () => { if (net.room) net.leave(); openOnline(); }, onStartRace: () => { }, onClose: () => { ui.close(); toGarage(); }, onGarage: () => { ui.showRoomPanel(false); toGarage(); } });
  net.on('emote', e => { const o = R?.cars.find(o => o.net === e.peer) || (e.peer === mePlayer()?.peer ? R?.me : null); if (o) { rem.say(o, e.id); snd.blip('triangle', 660, .09, .07); } });
  net.on('joined', () => snd.blip('triangle', 740, .12, .07)); net.on('closed', e => { toast(e.reason); if (mode === 'garage') garageReturn(null); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && R?.online) { snd.drive(null); snd.other(900, 0); for (const k of [...(snd.hn?.keys() || [])]) snd.horn(k, 0); clearKeys(); } });
  publish(); net.init({ local: /[?&]yerel\b/.test(location.search), server: window.__SITE ? location.origin.replace(/^http/, 'ws') : '' });
  setInterval(() => { if (document.hidden) net.tick(1); }, 1000);                       // sekme arkadayken oda düşmesin
}
// Oda sahibinin kararları: yarış başlat, bitir, yer değiştir
function roomWatch(dt) {
  const q = net.room; if (!q) { if (R?.online) openOnline(); return; }
  const c = q.race; if (c && q.mode === 'race' && c.n !== seen && c.state !== 'done') { seen = c.n; if (c.state === 'run' && !gridOrder(q).includes(mePlayer()?.peer)) ui.banner('Yarış sürüyor. Bitince sen de katılırsın.'); else { publish(); ui.close(); ui.banner(null); startRace('net', c); } }
  if (!R?.online) return;
  if (R.kind === 'net') { const over = !c || c.n !== R.race.n || c.state === 'done' || q.mode !== 'race'; if (over && !R.over) { R.over = 1; if (!R.me.fin) { net.finish(null); R.me.fin = 1e6; } if (mode !== 'result') netResult(); } if (mode === 'result' && (R.rf = (R.rf || 0) - dt) <= 0) { R.rf = .5; netRows(); } }
  else { if (q.mode !== 'race') ui.banner(null); if (q.place !== wasAt) { wasAt = q.place; startRace('meet'); toast('Buluşma yeri değişti'); } }
  if ((hudT -= dt) <= 0 && mode === 'race') { hudT = .2; const m = R.me, near = m.car.speed < 4 && !R.race ? R.cars.filter(o => o.net && o.live && o.dist < 10).sort((a, b) => a.dist - b.dist)[0] : null, p = near && q.players.find(p => p.peer === near.net); ui.hudUpdate({ players: q.players, me: mePlayer(), near: p ? { peer: p.peer, nick: p.nick, id: p.id, b: p.b, style: style(p.b) } : null }); }
}
const PRIZE = [3000, 1900, 1200, 800, 600, 500, 400, 300];
function netResult() { mode = 'result'; gauges.clear(); show(); netRows(); snd.ui('buy'); }
function netRows() {
  const r = R, all = r.cars.filter(o => o.me || r.race.grid.includes(o.net)), F = o => o.fin >= 1e6 ? 0 : o.fin, o = all.sort((a, b) => (F(a) || 1e9 - a.prog) - (F(b) || 1e9 - b.prog)), i = o.indexOf(r.me); if (F(r.me) && !r.paid && r.race.grid.length > 1) { r.paid = PRIZE[i] || 300; sv.cash += r.paid; if (!i) sv.wins++; save(); toast(`Kazancın ${TL(r.paid)}`); }
  ui.results(o.map(c => ({ nick: c.me ? mePlayer()?.nick || 'Sen' : c.name, id: c.me ? sv.car : c.cid, ms: F(c) ? F(c) * 1000 : r.over || c.fin ? null : undefined, me: c.me })), { isHost: !!net.room?.isHost, wait: !r.over, onBack: toRoom, onAgain: () => net.startRace({ route: r.race.route, laps: r.race.laps }) });
}

// --- yarış seçimi ---
const EV = { merkez: { n: 'Galata turu', d: '2 tur, yokuşlu', prize: [2600, 1600, 1000, 600] }, halic: { n: 'Haliç turu', d: '2 tur, dar virajlar', prize: [2800, 1750, 1050, 600] }, liman: { n: 'Rıhtım turu', d: '2 tur, hızlı ve düz', prize: [3000, 1900, 1100, 600] }, drag: { n: 'Köprü drag', d: '400 metre, bire bir', prize: [1800, 500] }, drift: { n: 'Drift gecesi', d: '75 saniye, en yüksek puan', route: 'merkez' } }, DIFF = [['Kolay', 1, .86], ['Orta', 1.8, .94], ['Zor', 3, 1]];
let ev = 'merkez', df = 0;
const sheets = createSheets({ $, sv, save, snd, calm, money: TL, EV, DIFF, st: { get ev() { return ev; }, set ev(v) { ev = v; }, get df() { return df; }, set df(v) { df = v; } }, mode: () => mode, start: k => startRace(k), resize: () => resize(), resume: () => $('resume').click() }), gauges = createHud({ $, sv, save, snd, calm, net });

// --- yarış ---
let R = null; const NAMES = ['Serkan', 'Deniz', 'Baran', 'Ece', 'Kaan', 'Mert', 'Selin', 'Tolga'], rnd = n => Math.random() * n | 0;
function rival(level) { const id = Object.keys(CARS)[rnd(Object.keys(CARS).length)], b = newBuild(id), c = () => PALETTE[rnd(PALETTE.length)]; for (const k of ['engine', 'gearbox', 'susp', 'weight', 'nitro']) b[k] = Math.min(3, level + (Math.random() < .3 ? 1 : 0)); b.tires = Math.min(2, level); b.turbo = level; b.brakes = Math.min(2, level); const mu = ['#0b0d0f', '#1c1f22', '#d9d8d2', '#5d1a17', '#1e2c40', '#2f3b32', '#6d6f70', '#8a6a24', '#3a3d40']; b.paint = mu[rnd(mu.length)]; b.vinylColor = mu[rnd(mu.length)]; b.rimColor = ['#f2f4f3', '#0b0d0f', '#ffb400', '#9aa3a8'][rnd(4)]; b.neonColor = PALETTE[4 + rnd(8)]; b.rim = rnd(6); b.rimSize = 1 + rnd(2); b.vinyl = Math.random() < .5 ? rnd(7) : 0; b.front = rnd(3); b.rear = rnd(3); b.skirt = rnd(3); b.wide = rnd(3); b.neon = Math.random() < .2 ? 1 : 0; b.tint = 1; b.plate = `${[34, 6, 35, 16, 41, 7][rnd(6)]} ${'ABCDEFGHJKLMNPRSTUVYZ'[rnd(21)]}${'ABCDEFGHJKLMNPRSTUVYZ'[rnd(21)]} ${100 + rnd(899)}`; b.finish = rnd(4); const s = CARS[id].spoilers; b.spoiler = s[rnd(s.length)]; return [id, b]; }
const tag = t => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = 'italic 700 44px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#eef3f4'; g.shadowColor = '#000'; g.shadowBlur = 8; g.fillText(t, 128, 46); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .8, color: '#8d8d88' })); s.scale.set(1.9, .47, 1); s.position.y = 2.15; return s; };
function endRace() { if (!R) return; for (const o of R.cars) o.wings?.m.dispose(); if (R.online) rem.clear(R); snd.horn('me', 0); for (const c of [...R.cars, ...(R.party || [])]) c.mesh.dispose(); R.dress?.traverse(o => o.geometry?.dispose()); R.dress?.removeFromParent(); fx.clear(); R = null; }
const PARTY = () => { const free = spots.filter(q => q.lot === 'sahil' && !q.full); return CREW.slice(0, 4).map(([owner, id, o], i) => ({ id, owner, b: { ...newBuild(id), ...o }, s: free[[2, 5, 9, 14][i] % free.length] })); };
// kind: yarış adı, drift, free (tek başına gezinti), meet (odada gezinti), net (odada yarış; q = { n, route, laps })
function startRace(kind, q) {
  endRace(); const online = kind === 'meet' || kind === 'net', free = kind === 'free' || kind === 'meet', rid = free ? 'liman' : kind === 'net' ? q.route : EV[kind].route || kind, rt = buildRoute(rid), solo = free || kind === 'drift', n = solo || online ? 1 : kind === 'drag' ? 2 : 4, laps = kind === 'net' ? q.laps : 2;
  R = { kind, rt, free, solo, env: world(free ? [] : rt.caps), cars: [], online, race: kind === 'net' ? { ...q } : null, t: free ? 0 : -3.6, laps: kind === 'drag' ? 0 : laps, goal: kind === 'drag' ? 201 : rt.pts.length * laps, done: 0, score: 0, chain: 0, mult: 1, chainT: 0, limit: 75, wrong: 0, cam: 0, shake: 0, near: 0 };
  if (!free) { R.dress = routeDress(rt); city.add(R.dress); }
  R.party = kind === 'free' ? PARTY().map(q => { const mesh = lighten(buildCar(q.id, q.b)), h = q.s.h, c = Math.cos(h) * 1.2, n = Math.sin(h) * 1.2; mesh.root.position.set(q.s.x, q.s.y, q.s.z); mesh.root.rotation.y = -h; mesh.root.add(tag(q.owner || 'Misafir')); mesh.root.visible = false; city.add(mesh.root); R.env.extra.add({ x0: q.s.x - c, z0: q.s.z - n, x1: q.s.x + c, z1: q.s.z + n, r: .88 }); return { mesh, s: q.s }; }) : [];
  const names = [...NAMES].sort(() => Math.random() - .5);
  for (let i = 0; i < n; i++) {
    const me = i === n - 1, [id, b] = me ? [sv.car, B()] : rival(df), car = new Car(spec(id, b)), mesh = lighten(buildCar(id, b, { driver: true, grime: true }), me), row = kind === 'drag' ? 0 : i >> 1, lane = n === 1 ? 0 : i % 2 ? 2.8 : -2.8, gi = Math.max(0, rt.start - row * 4 - (kind === 'drag' ? 0 : i % 2)), p = rt.pts[gi];
    car.manual = me && !!sv.manual; car.reset(p.x - p.tz * lane, p.z + p.tx * lane, Math.atan2(p.tz, p.tx)); if (online) { const at = Math.max(0, gridOrder(net.room).indexOf(mePlayer()?.peer)), g = free ? net.spot() : gridPos(rt, at); if (g) car.reset(g.x, g.z, g.h, g.y); } city.add(mesh.root); if (!me) mesh.root.add(tag(names[i]));
    if (me) { const l = new THREE.SpotLight(b.light, 62, 60, .40, .8, 1.25); l.position.set(1.9, .75, 0); l.target.position.set(14, -.4, 0); mesh.root.add(l, l.target); R.beam = l; if (b.neon) { const q = new THREE.PointLight(b.neonColor, 5, 5); q.position.y = .3; mesh.root.add(q); } }
    const o = { car, mesh, me, cid: id, name: me ? 'Sen' : names[i], inp: noInput(), drv: me ? null : new Driver(rt, DIFF[df][2] * (.97 + Math.random() * .05), lane * .55), li: gi, prog: gi - rt.start, roll: 0, pitch: 0, spin: 0, fin: 0 }; if (o.drv) o.drv.i = gi; R.cars.push(o); if (me) R.me = o;
  }
  post.uniforms.nc.value.set(B().nitroColor); fx.colors(B().smoke, B().neon ? B().neonColor : '#7ff0d6', B().nitroColor); city.userData.props.reset(); for (const o of R.cars) { o.wings = new Wings(o.mesh.root); o.wings.m.uniforms.c.value.set(o.me ? B().nitroColor : ['#ff7a18', '#c6ff3d', '#19c8ff', '#ff3fa4'][rnd(4)]); } R.ol = outline(R.me.mesh); R.ol.m.uniforms.c.value.setRGB(...fx.nc); R.nitro = 0; R.olT = 0; scene = city; R.cy = R.me.car.h; if (!lite) mirror.on.value = Q[qn][1] ? 1 : 0; gauges.start(R); clearInput(); show('hud'); mode = 'race'; acc = 0; life.start(kind === 'free', R.me.car.x, R.me.car.z); ui.setInGame(online); if (kind !== 'net') ui.results(null); if (kind === 'meet') { const c = R.me.car, a = c.h + .5; R.look = { o: null, a, e: .2, d: 7, x: c.x + Math.cos(a) * 9, y: c.y + 3, z: c.z + Math.sin(a) * 9, tx: c.x, tz: c.z }; } document.body.classList.toggle('net', online);
}
function finishRace() {
  const m = R.me, b = sv.best, r = R; mode = 'result'; gauges.clear(); let o;
  if (r.kind === 'drift') { const s = Math.round(r.score), old = b.drift || 0, rec = s > old; if (rec) b.drift = s; o = { title: rec ? 'Yeni drift rekoru' : 'Süre doldu', big: s.toLocaleString('tr-TR'), small: 'puan', win: rec, prize: Math.min(9000, Math.round(r.score * .35 / 50) * 50), rows: [['Rekorun', `${b.drift.toLocaleString('tr-TR')} puan`, rec], ...(rec && old ? [['Eski rekorun', `${old.toLocaleString('tr-TR')} puan`]] : [])] }; }
  else { const i = order(r).indexOf(m), key = r.kind + 'K', old = b[key], rec = !old || m.fin < old; if (rec) b[key] = m.fin; if (!i) sv.wins++; const L = b[r.rt.id + 'L']; o = { title: i ? 'Bitirdin' : 'Kazandın', big: `${i + 1}.`, win: !i, prize: EV[r.kind].prize[i] * DIFF[df][1], rows: [[rec ? 'Yeni en iyi süren' : 'En iyi süren', time(b[key]), rec], ...(rec && old ? [['Önceki', time(old)]] : []), ...(!r.rt.open && L ? [['En iyi turun', time(L)]] : [])] }; }
  sv.cash += o.prize; save(); snd.ui('buy'); show('result'); sheets.result({ r, ...o });
}
let acc = 0; const H = 1 / 120;
function simulate(dt) {
  const r = R, m = r.me, inp = read(dt); r.t += dt; if (r.race) r.t = (performance.now() - r.race.at) / 1000 - 3.6; if (mode === 'pause') Object.assign(inp, noInput()); if (r.online) rem.tick(r, dt, city, cam.position); const horn = held('KeyH') && mode === 'race', beam = held('KeyF') && mode === 'race'; snd.horn('me', horn ? .8 : 0); m.mesh.mats.lamp.emissiveIntensity = beam ? 11 : 3.2; r.beam.intensity = beam ? 170 : 62; meetKeys(r, inp, dt); const hold = r.t < 0, over = m.fin || mode === 'result';
  if (pressed('KeyR') && !hold && !r.park) { let p = r.rt.pts[locate(r.rt, m.car.x, m.car.z).i]; if (r.free) { let d = 1e9; for (const s of streets) for (const q of s.pts) { const e = (q.x - m.car.x) ** 2 + (q.z - m.car.z) ** 2; if (e < d) { d = e; p = q; } } } m.car.reset(p.x, p.z, Math.atan2(p.tz, p.tx)); r.cy = m.car.h; }
  if (pressed('KeyC')) r.cam = (r.cam + 1) % 3; if (pressed('KeyM')) { m.car.manual = !m.car.manual; sv.manual = m.car.manual; save(); toast(m.car.manual ? 'Manuel vites: E artır, Q düşür' : 'Otomatik vites'); }
  for (const o of r.cars) { if (o.net) continue; if (o.drv && !hold) o.drv.think(o.car, o.inp, dt, r.cars.map(c => c.car)); else if (o.me && over) { (o.auto ||= Object.assign(new Driver(r.rt, .6, 0), {})).think(o.car, o.inp, dt, []); o.inp.nitro = false; } else if (o.me) { Object.assign(o.inp, inp); if (m.car.manual) inp.up = inp.down = false; } else o.inp.throttle = Math.random() < .5 ? 1 : 0;
    if (r.rt.open && o.fin) { o.inp.throttle = 0; o.inp.brake = 1; o.inp.nitro = false; } }
  // hava koridoru: öndeki aracın hemen arkasında sürtünme azalır
  for (const o of r.cars) { const c = o.car, cs = Math.cos(c.h), sn = Math.sin(c.h); let d = 0; for (const q of r.cars) if (q !== o) { const dx = q.car.x - c.x, dz = q.car.z - c.z, f = dx * cs + dz * sn, s = Math.abs(-dx * sn + dz * cs); if (f > 3 && f < 22 && s < 2.2 && c.speed > 18) d = Math.max(d, 1 - (f - 3) / 19); } c.draft += (d - c.draft) * Math.min(1, dt * 3); }
  r.env.live.length = 0; const cars = [m.car, ...r.cars.filter(o => o !== m).map(o => o.car)]; life.update(dt, cars, r.env.live); city.userData.folk.update(dt, cars, r.env.live);
  acc += dt; let n = 0; while (acc >= H && n++ < 14) { acc -= H; for (const o of r.cars) { if (o.net) continue; const cr = o.car; if (o.me && r.park) { cr.suspend(H, r.env, Math.cos(cr.h), Math.sin(cr.h)); if (tickPark(r, H)) snd.blip('noise', 420, .12, .10); continue; } o.car.step(o.inp, H, r.env, hold); if (o.inp.up) o.inp.up = false; if (o.inp.down) o.inp.down = false; } for (let i = 0; i < r.cars.length; i++) for (let j = i + 1; j < r.cars.length; j++) { const a = r.cars[i], b = r.cars[j]; if (a.net || b.net) { if (!net.room?.collide || r.park || r.t < 0 || !(a.me || b.me) || !(a.me || a.live) || !(b.me || b.live)) continue; } collide(a.car, b.car); } if (life.on) for (const q of life.cars) collide(m.car, q); } if (n >= 14) acc = 0;
  const N = r.rt.pts.length;
  for (const o of r.cars) { const l = locate(r.rt, o.car.x, o.car.z, o.li); if (l.d > 26 && !r.free) { const g = locate(r.rt, o.car.x, o.car.z); l.i = g.i; } let d = l.i - o.li; if (!r.rt.open) { if (d < -N / 2) d += N; if (d > N / 2) d -= N; } if (r.race && o.net && r.t < 0) { d = l.i - r.rt.start; o.prog = d < -N / 2 ? d + N : d > N / 2 ? d - N : d; } else if (Math.abs(d) < 60) o.prog += d; o.li = l.i; if (!r.solo && !o.net && !o.fin && o.prog >= r.goal) { o.fin = r.t; if (r.race) net.finish(Math.round(r.t * 1000)); } }
  if (!r.solo && m.fin && mode === 'race' && r.t > m.fin + 1.6) r.race ? netResult() : finishRace(); if (r.online) net.send(stateOf(m, beam, horn));
  // drift puanı
  const c = m.car; if (!hold && !over && r.kind !== 'drag') { const a = Math.abs(c.beta); if (c.drift && a > .20) { r.chain += c.speed * a * dt * 26 * r.mult; r.chainT = 1.1; r.mult = Math.min(5, r.mult + dt * .35); } else if (r.chainT > 0 && (r.chainT -= dt) <= 0) { r.score += r.chain; if (r.chain > 60) r.last = [r.chain, 1.4]; r.chain = 0; r.mult = 1; } if (c.hit > 3 && r.chain) { r.chain = 0; r.mult = 1; r.chainT = 0; r.last = [-1, 1.2]; } }
  if (r.kind === 'drift' && mode === 'race' && r.t >= r.limit && (r.chainT <= 0 || r.t > r.limit + 4)) { r.score += r.chain; r.chain = 0; finishRace(); }
  const p = r.rt.pts[m.li]; r.wrong = !r.free && !over && c.speed > 6 && c.vx * p.tx + c.vz * p.tz < -4 ? r.wrong + dt : 0;
}
// park, bakış ve buluşma tuşları
function meetKeys(r, inp, dt) {
  const c = r.me.car, drive = inp.throttle || inp.brake || Math.abs(inp.steer) > .2;
  if (r.free) { const s = r.park ? null : parkSpot(r), on = !!s; if (on !== r.ph) { r.ph = on; $('park').hidden = !on; } if (pressed('KeyP')) { if (s) { startPark(r, s); snd.ui(); } else if (!r.park) toast('Boş bir park yerine yaklaş ve yavaşla'); } }
  if (r.look && (drive || r.look.o && !r.cars.includes(r.look.o) || r.race)) r.look = null;
  if (pressed('KeyV') && r.free) { const l = [...r.cars.filter(o => o.net && o.live && o.dist < 16), ...r.party.filter(q => Math.hypot(q.s.x - c.x, q.s.z - c.z) < 16)].sort((a, b) => (a.dist || 9) - (b.dist || 9)), i = r.look?.o ? l.indexOf(r.look.o) : -1, o = l[i + 1]; r.look = o ? { o, a: (o.s || o.car).h + .62, e: .16, d: 5.4 } : null; if (!l.length) toast('Yakında bakılacak araç yok'); }
}
let orb = null; addEventListener('pointerdown', e => { if (e.isPrimary && e.target === $('gl') && mode === 'race' && R.free && (R.look || R.me.car.speed < 1.5)) { orb = [e.clientX, e.clientY]; const c = R.me.car; R.look ||= { o: null, a: Math.atan2(cam.position.z - c.z, cam.position.x - c.x), e: .24, d: 6.2 }; } }); addEventListener('pointermove', e => { if (!orb || !R?.look || !e.isPrimary && e.pointerType === 'mouse' || e.target !== $('gl')) return; if (touch.pinching) return void (orb = [e.clientX, e.clientY]); R.look.a += (e.clientX - orb[0]) * .007; R.look.e = clamp(R.look.e + (e.clientY - orb[1]) * .004, .03, 1.1); orb = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => orb = null); addEventListener('pointercancel', () => orb = null);
const v3 = new THREE.Vector3(), tgt = new THREE.Vector3();
function visuals(dt, t) {
  const r = R;
  for (const o of r.cars) {
    if (o.net && (!o.live || o.dist > 330)) continue;
    const c = o.car, M = o.mesh; if (M.fine && !o.me) { const f = Math.hypot(c.x - cam.position.x, c.z - cam.position.z) < 24; if (f !== M.near) { M.near = f; for (const q of M.fine) q.visible = f; } } const hb = c.hub, k = Math.min(1, dt * 16); o.hy = o.hy === undefined ? hb.y : o.hy + (hb.y - o.hy) * Math.min(1, dt * 40); M.root.rotation.order = 'YZX'; M.root.position.set(c.x, o.hy, c.z); M.root.rotation.set(-hb.q, -c.h, hb.p); o.roll += ((c.q - hb.q) * 1.25 - o.roll) * k; o.pitch += ((c.p - hb.p) * 1.2 - o.pitch) * k; o.by ??= M.body.position.y; M.body.rotation.x = -clamp(o.roll, -.14, .14); M.body.rotation.z = clamp(o.pitch, -.10, .10); M.body.position.y = o.by + clamp(c.y - hb.y, -.09, .12); fx.lift = Math.max(0, hb.y - c.gy); fx.cy = c.y;
    if (c.land > 0) { const s = c.land; c.land = 0; for (let i = 0; i < 10; i++) { const a = i * .628; fx.puff(c.x + Math.cos(a) * 1.1, .12, c.z + Math.sin(a) * 1.1, c.vx * .3 + Math.cos(a) * 3, .4, c.vz * .3 + Math.sin(a) * 3, .55 + s * .5, .12, .4 + s * .5, { m: .5, flat: 1 }); } fx.spark(c.x, c.z, 3 + s * 6 | 0); if (o.me) { r.shake = Math.max(r.shake, .10 + s * .22); snd.blip('noise', 150, .22, .12 + s * .25); } }
    o.spin += c.u / M.wheelR * dt; for (const w of M.wheels) { if (w.front) w.st.rotation.y = -c.steer; const lock = !w.front && o.inp.hand; w.a = (w.a || 0) + (lock ? 0 : (c.u + (c.spin > 0 && (w.front ? !c.sp.rwd : c.sp.rwd || c.sp.awd) ? 8 : 0)) / M.wheelR * dt); w.sp.rotation.z = -w.side * w.a; }
    M.brake(o.inp.brake > 0 || o.inp.hand); M.pulse(t); const cs = Math.cos(c.h), sn = Math.sin(c.h), P2 = (x, z) => [c.x + cs * x - sn * z, c.z + sn * x + cs * z], W = P2;
    o.ds = c.drift && Math.abs(c.beta) > .18 ? (o.ds || 0) + dt : Math.max(0, (o.ds || 0) - dt * 2.5); o.st = 1 - Math.exp(-Math.max(0, o.ds - .35) / 2.6); if (o.me) { const tr = Math.min(4, o.ds / 1.6 | 0); if (tr > (o.tr || 0)) { fx.tier(c.x, c.z, c.h, c.vx, c.vz, tr); snd.blip('triangle', 420 + tr * 130, .16, .10); } o.tr = tr; }
    o.gw = o.inp.brake > 0 || o.inp.hand ? [.55, .03, .02] : c.nl > .2 ? fx.nc.map(v => v * .5 * c.nl) : o.me && B().neon ? (o.nw ||= new THREE.Color(B().neonColor).toArray().map(v => v * .5)) : [.10, .01, .008]; const k0 = c.speed || 1, bx = -c.vx / k0, bz = -c.vz / k0;
    for (const s of [-1, 1]) { const [x, z] = W(-c.sp.b, s * .72), [fxx, fz] = W(c.sp.a, s * .72); fx.skid((o.key || o.name) + s, x, z, -sn, cs, c.skid); const out = clamp(1 - c.q * s * 7 + c.gq * s * 7, .55, 1.45), gt = c.load > .15 ? 1 : 0, wy = ground(x, z, c.y), lat = Math.abs(c.slipL) > 1.6 ? c.slipL : 0, lon = -(c.sp.rwd || c.sp.awd ? c.burn : 0) + (o.inp.hand ? c.lock : 0), gw = o.gw; smoke.tyre((o.key || o.name) + s, { x, y: wy, z, cvx: c.vx, cvz: c.vz, sx: cs * lon - sn * lat, sz: sn * lon + cs * lat, load: out * gt * Math.min(1.3, c.fzr / (c.sp.mass * 4.6)), st: o.st, fx: cs, fz: sn, big: o.me, glow: gw }, dt); if (!c.sp.rwd && c.burn > 3) smoke.tyre((o.key || o.name) + 'f' + s, { x: fxx, y: ground(fxx, fz, c.y), z: fz, cvx: c.vx, cvz: c.vz, sx: -cs * c.burn, sz: -sn * c.burn, load: .7 * gt, st: 0, fx: cs, fz: sn, big: 0, glow: gw }, dt); if (o.me && c.skid > .4 && c.speed > 7 && Math.random() < dt * 7) fx.scratch(x, z, bx + (Math.random() - .5) * .18, bz + (Math.random() - .5) * .18, 1.3 + Math.random() * 1.7); }
    // drift serisi: kesintisiz kaydıkça büyür, bırakınca hızla söner
    const li = o.me ? 0 : 4 + (r.cars.indexOf(o)) * 2, ra = o.ra = (o.ra || 0) + ((c.speed < 5 ? 0 : Math.max(c.nl * .9, c.drift ? .85 : 0, o.inp.brake > 0 && c.u > 6 ? .8 : 0) * (o.me ? 1 : .6)) - (o.ra || 0)) * Math.min(1, dt * 9), Lx = M.S.Rr - .02, w2 = M.S.half(M.S.Rr); (o.me ? [-.95, -.62, .62, .95] : [-.8, .8]).forEach((q, i) => { const [x, z] = P2(Lx, q * w2); fx.ribbon(li + i, x, .70 - drop(o.me ? B() : { susp: o.susp ?? 1 }), z, ra); });
    if (o.me && c.drift && Math.random() < dt * 17) fx.doodles(c.x, c.z, c.h, 1 + rnd(2), c.vx, c.vz);
    if (c.hit > 2 && c.hx !== undefined && !(o.sp > 0)) { fx.spark(c.hx, c.hz, Math.min(16, c.hit * 1.6 | 0)); o.sp = .12; } o.sp = (o.sp || 0) - dt; const py = M.S.pipe[1] - drop(o.me ? B() : { susp: o.susp ?? 1 });
    const nl = c.nl; o.wings.update(dt, nl, clamp(c.ay * .06, -1, 1), c.speed, cam, M.root, -drop(o.me ? B() : { susp: o.susp ?? 1 }));
    if (nl > .04) { for (const pz of M.S.pipes) { const [x, z] = W(M.S.pipe[0] + .1, pz), L = (.35 + nl * 1.5) * (.85 + Math.random() * .4); fx.flame(x, py, z, -cs, -sn, L, undefined, .06 + nl * .09); fx.flame(x, py, z, -cs, -sn, L * .5, fx.nh, .03 + nl * .06); if (Math.random() < dt * 26 * nl) fx.mark(6, x - cs, py, z - sn, .03, .3, fx.nc, { dx: -cs, dy: .05, dz: -sn, len: .5, vx: c.vx * .5 + (Math.random() - .5) * 4, vy: Math.random() * 2, vz: c.vz * .5 + (Math.random() - .5) * 4 }); }
      if (o.me && c.nitroOn && nl < .98) fx.surge(c.x, c.z, c.h, c.vx, c.vz, Math.random() < dt * 60 ? 1 + (nl * 2 | 0) : 0);
      if (o.wings.o > .5 && Math.random() < dt * (o.me ? 38 : 12)) { const p = o.wings.tips[Math.random() * o.wings.tips.length | 0]; if (p) { const [x, z] = W(p[0], p[2]), ink = Math.random() < .4; fx.mark(ink ? 6 : [6, 6, 0, 1][Math.random() * 4 | 0], x, p[1], z, ink ? .05 : .022 + Math.random() * .03, .35 + Math.random() * .3, ink ? [.03, .025, .025] : Math.random() < .6 ? fx.nc : fx.nh, { dx: -cs * .6 + (Math.random() - .5), dy: .6 + Math.random() * .6, dz: -sn * .6 + (Math.random() - .5), len: ink ? .22 : .16 + Math.random() * .22, vx: c.vx * .72, vy: 1 + Math.random() * 1.6, vz: c.vz * .72, g: 3 }); } } } else if (o.me && c.shiftT > 0 && c.sp.boost && Math.random() < .35) { const [x, z] = W(M.S.pipe[0] + .1, M.S.pipe[2]); fx.flame(x, py, z, -cs, -sn, .7, [1.35, .75, .15], .10); } 
  }
  if (r.t > 0 && !r.go) { r.go = 1; r.olT = 1.1; }
  r.olT = Math.max(0, r.olT - dt); const NL = r.me.car.nl, on = r.olT > 0 || NL > .15; r.ol.g.visible = on; r.ol.m.uniforms.s.value = Math.floor(t * 12); r.ol.m.uniforms.w.value = Math.max(.035 * NL, .055 * Math.min(1, r.olT * 1.5));
  for (const q of r.party) { q.mesh.root.visible = Math.hypot(q.s.x - r.me.car.x, q.s.z - r.me.car.z) < 95; if (q.mesh.root.visible) q.mesh.pulse(t); }
  if (r.free) { const l = LOTS.find(l => lotD(l, r.me.car.x, r.me.car.z) < 0); if (l !== r.lot) { r.lot = l; if (l) toast(l.kat ? 'Katlı otopark. Rampa arkada, terasa çıkabilirsin' : l.name); } }
  city.userData.tick(t); if (r.dress) { r.dress.userData.tick(t); r.dress.userData.folk.pack(cam.position.x, cam.position.z, !(r.dk = (r.dk || 0) + 1 & 15)); } city.userData.props.update(dt, r.cars.map(o => o.car), (q, s, c) => { fx.spark(q.x, q.z, q.t === 'lamp' ? 14 : 5); snd.blip('noise', q.m > .06 ? 320 : 700, .18, clamp(s * .016, .08, .4)); if (c === r.me.car) r.shake = Math.max(r.shake, q.m * 1.6); });
  for (const [x, z] of city.userData.vents) if (Math.random() < dt * 5) fx.dust(x + (Math.random() - .5) * .6, .1, z + (Math.random() - .5) * .6, (Math.random() - .3) * .5, 1.1 + Math.random() * .5, (Math.random() - .5) * .4, 3.2, .7, 3.6, .030, .031, .032, .13);
  const c = r.me.car, sp = c.speed, va = sp > 4 && c.u > 0 ? Math.atan2(c.vz, c.vx) : c.h; let want = c.h + Math.atan2(Math.sin(va - c.h), Math.cos(va - c.h)) * .55, d = Math.atan2(Math.sin(want - r.cy), Math.cos(want - r.cy)); r.cy += d * Math.min(1, dt * 5.5); r.shake = Math.max(r.shake * (1 - dt * 6), Math.min(.4, c.hit * .03)); const j = () => (Math.random() - .5) * (r.shake + c.nl * .022);
  let D = [6.1, 8.2, .0][r.cam] + c.nl * .9 + sp * .012, hgt = [2.05, 3.1, 0][r.cam]; if (r.t < 0 && r.cam < 2) { const q = -r.t / 3.6; D += q * 3; r.cy = c.h + q * q * 2.4; hgt += q * -.8; }
  r.gy = r.gy === undefined ? c.gy : r.gy + (Math.max(c.gy, c.y - .1) - r.gy) * Math.min(1, dt * 9); r.gp = (r.gp || 0) + (clamp(c.p, -.25, .25) * (c.u < 0 ? -1 : 1) - (r.gp || 0)) * Math.min(1, dt * 4);
  if (r.look) { const l = r.look, q = l.o ? l.o.s || l.o.car : c, k = Math.min(1, dt * 5), ca = Math.cos(l.a), sa = Math.sin(l.a); let L = 1.5; while (L < l.d && wallD(q.x + ca * (L + .6), q.z + sa * (L + .6), q.y || 0) < -.5) L += .3; L = Math.min(L, l.d); l.x = l.x === undefined ? cam.position.x : l.x + (q.x + ca * Math.cos(l.e) * L - l.x) * k; l.z = l.z === undefined ? cam.position.z : l.z + (q.z + sa * Math.cos(l.e) * L - l.z) * k; const gy = ground(q.x, q.z, q.y || 0), y = gy + .5 + Math.sin(l.e) * L + (l.d - L) * .35; l.y = l.y === undefined ? cam.position.y : l.y + (y - l.y) * k; l.tx = l.tx === undefined ? c.x : l.tx + (q.x - l.tx) * k; l.tz = l.tz === undefined ? c.z : l.tz + (q.z - l.tz) * k; cam.position.set(l.x, Math.min(l.y, ceiling(l.x, l.z, gy) - .3), l.z); cam.lookAt(l.tx, gy + .6, l.tz); }
  else if (r.cam === 2) { const cp = Math.cos(c.h), sp2 = Math.sin(c.h); cam.position.set(c.x + cp * .55, c.y + 1.18 + (r.me.mesh.S.y1 - 1.3) * .75, c.z + sp2 * .55); cam.lookAt(c.x + cp * 12, c.y + .8 + c.p * 11, c.z + sp2 * 12); }
  else { const cp = Math.cos(r.cy), sq = Math.sin(r.cy); let e = 1; while (e < D && wallD(c.x - cp * (e + .35), c.z - sq * (e + .35), c.y) < -.35) e += .35; e = Math.min(D, e); r.cd2 = r.cd2 === undefined ? e : e < r.cd2 ? e : r.cd2 + (e - r.cd2) * Math.min(1, dt * 4); const cut = D - Math.min(D, r.cd2); D -= cut; hgt += cut * .42; const x = c.x - cp * D, z = c.z - sq * D, y = Math.max(r.gy + hgt - r.gp * D * .75, ground(x, z, r.gy + .6) + .75), ce = ceiling(c.x, c.z, c.y), yc = Math.min(y, Math.min(ce, ceiling(x, z, r.gy)) - .32);
    cam.position.set(x + j(), yc + j(), z + j()); cam.lookAt(c.x + cp * 3.2, r.gy + 1.0 + r.gp * 3.2, c.z + sq * 3.2); }
  const f = 58 + Math.min(20, sp * .32) + c.nl * 9; cam.fov += (f - cam.fov) * Math.min(1, dt * 3.2); cam.updateProjectionMatrix(); post.uniforms.n.value += (c.nl * c.nl - post.uniforms.n.value) * Math.min(1, dt * 5); post.uniforms.s.value = Math.floor(t * 14) % 997; trail.uniforms.damp.value = (sv.dirt ? .42 : .25) * clamp((sp - 14) / 22, 0, 1) + c.nl * .22; post.uniforms.k.value += (c.nl * 2.4 + Math.max(0, sp - 22) * .035 - post.uniforms.k.value) * Math.min(1, dt * 4);
  // gölge ihtiyacı olmayan uzak araçları gizleme yok; en çok 4 araç var
}
// --- gösterge ---
// js/hud.js çizer: gauges.start(R) yarış başında, gauges.tick(R, dt) her karede
// --- ekranlar ---
const show = (...a) => { if (!a.includes('garage')) trimPool(true); for (const s of ['title', 'garage', 'events', 'hud', 'pause', 'result']) $(s).hidden = !a.includes(s); $('park').hidden = true; if (R) R.ph = false; if (!R) document.body.classList.remove('net'); document.activeElement?.blur?.(); };
function toGarage() { ui.setInGame(false); if (R?.race && !R.me.fin && inRoom()) net.finish(null); const first = !beenIn; beenIn = true; titleClose(); endRace(); publish(); trail.uniforms.damp.value = 0; scene = garage; mode = 'garage'; pick = null; snd.drive(null); gcarBuild(); show('garage'); garageReturn(...(inRoom() ? ['Odaya dön', toRoom] : [null])); shop.open(first ? 'select' : 'mod'); post.uniforms.k.value = post.uniforms.n.value = 0; }
// js/touch.js: ekrandaki direksiyon ve pedallar, telefon ayarları
const touch = createTouch({ $, sv, save, snd, toast, mode: () => mode, race: () => R, ui: () => ui, pause: () => { if (mode === 'race') pauseMenu(); }, resize, pinch: k => { if (mode === 'garage') { dist = clamp(dist * k, 3.6, 7.4); vt = null; } else if (R?.look) R.look.d = clamp(R.look.d * k, 3.6, 9); } });
function pauseMenu() { mode = 'pause'; touch.settings(); ui.setInGame(false); snd.drive(null); gauges.helped(); sheets.pause(!!R?.online); show('pause'); $('resume').focus({ preventScroll: true }); }
$('race').onclick = () => { snd.start(); snd.ui('go'); if (pick !== null) { pick = null; gcarBuild(); gui(); } mode = 'events'; show('events'); sheets.events(true); }; $('back').onclick = () => { snd.ui(); mode = 'garage'; show('garage'); }; $('test').onclick = () => { snd.start(); snd.ui('go'); startRace('free'); };
$('resume').onclick = () => { mode = 'race'; ui.setInGame(!!R.online); clearInput(); show('hud'); }; $('again').onclick = $('ra').onclick = () => startRace(R.kind); $('quit').onclick = $('rg').onclick = toGarage;
addEventListener('blur', () => { if (mode === 'race' && !R.online && !window.__test) pauseMenu(); });
// --- döngü ---
let lt = 0, lt0 = 0, fa = 0, fn = 0, fps = 60, lost = false;
// Ekran kartı bağlantısı koparsa (telefon belleği dolunca olur) donuk ekran yerine açıklama ve yenileme düğmesi
$('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; snd.drive(null); save(); $('lt').textContent = 'Görüntü durdu'; $('lp').textContent = 'Cihazın ekran kartı oyunu kapattı. İlerlemen kayıtlı, yenileyince devam edersin.'; for (const i of ['lbar', 'lany', 'lcopy']) $(i).hidden = true; $('lagain').hidden = false; $('load').hidden = false; });
function frame(ms) {
  const t = ms / 1000, raw = Math.min(.25, t - lt || .016), dt = Math.min(.1, raw); lt = t; if (lost) return; fa += raw; if (++fn && fa > .5) { fps = fn / fa; fa = fn = 0; }
  if (sv.q === 'auto' && mode === 'race' && R.t > 1.5 && !document.hidden && auto.step(t - lt0)) resize(); lt0 = t;
  requestAnimationFrame(frame); tick(dt, t);
}
function tick(dt, t) {
  touch.tick(dt);
  if (pressed('Escape')) { if (mode === 'race') pauseMenu(); else if (mode === 'pause') $('resume').click(); else if (mode === 'events') $('back').click(); }
  net.tick(dt); roomWatch(dt); const live = mode === 'pause' && R?.online;
  snd.tick(); if (scene !== garage && cam.view?.enabled) cam.clearViewOffset();
  if (mode === 'race' || mode === 'result' || live) { simulate(dt); if (!R) return; visuals(dt, t); if (mode === 'race') { gauges.tick(R, dt); if (window.__fps) $('fps').textContent = (fps.toFixed(0) + ' fps ' + qn); } snd.drive(live ? null : R.me.car, R.me.inp.throttle, dt); fx.update(dt, renderer.domElement.height, cam); smoke.update(dt, R.cars.map(o => o.car)); cam.updateMatrixWorld(); smoke.view(cam, cam.position.distanceTo(R.me.mesh.root.position)); }
  else if (scene === garage) garageTick(dt, t);
  if (mode === 'result') sheets.tick(dt); if (!window.__nodraw) draw();
}
function draw() { cam.updateMatrixWorld(); if (scene === city) city.userData.cull(cam.position, cam); if (lite) { mirror.t.value = performance.now() / 1000 % 1000; if (scene === garage) mirror.render(renderer, scene, cam, 0); lite.u.tm.value = performance.now() / 1000 % 60; lite.render(scene, cam); return; } mirror.t.value = performance.now() / 1000 % 1000; mirror.render(renderer, scene, cam, scene === city && R ? Math.max(0, R.gy ?? 0) : 0); rp.scene = scene; dirt.uniforms.t.value = performance.now() / 1000 % 60; comp.render(); }
async function boot() {
  const cars = loadCars(), props = loadModel('props'); cars.catch(() => { }); props.catch(() => { });              // yazı tipleri ve sahne hazırlanırken iner
  try { await Promise.race([Promise.all([document.fonts.load('italic 700 40px "Barlow Condensed"', 'Şğı'), document.fonts.load('700 40px "Barlow Condensed"', 'Şğı')]), new Promise(r => setTimeout(r, 2500))]); } catch { }
  stage('garaj'); await props; await new Promise(r => setTimeout(r, 30)); resize(); garage = buildGarage(mirror, envMap(renderer, true)); stage('sehir'); await new Promise(r => setTimeout(r, 30)); city = buildCity(mirror, envMap(renderer, false)); life = new Life(city, mirror); resize(); fx = new FX(city, mirror, smoke); onlineSetup(); smoke.light = city.userData.lightAt; scene = garage; await cars; gcarBuild(); stage('son'); titleOpen(); if (!window.__manual) tick(.016, 0); $('load').hidden = true; window.ready = 1;
  window.__g = { lite, auto, setStep(i) { sv.q = 'auto'; auto.set(i); resize(); }, touch, smoke, comp, mirror, rt0, get R() { return R; }, get city() { return city; }, life, sv, startRace, toGarage, net, get ui() { return ui; }, gauges, sheets, toRoom, openOnline, tick, draw, cam, renderer, get mode() { return mode; }, get fps() { return fps; }, get q() { return qn; }, setQ(q) { sv.q = q; resize(); }, sel(t, c, p = null) { shop.part(c); pick = p; gcarBuild(); look(); gui(); [az, el, dist] = vt; }, get gkey() { return shop.step + ':' + shop.key; }, garageReturn, setEv(e, d) { ev = e; df = d; } };
  if (!window.__manual) requestAnimationFrame(frame);
}
boot();
