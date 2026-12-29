// Sokak çizimi efektleri: gri duman kütlesi, stop ışığı şeritleri, 12 kare/sn elle çizilmiş işaretler, alev ve lastik izi.
import * as THREE from 'three';
import { ground } from './map.js';
import { phone } from './tier.js';
const R = Math.random, LIME = [.70, .90, .12], MINT = [.30, .85, .68], WHITE = [.78, .78, .74], AMBER = [1.0, .46, .08];
export const T = { x: 0, star: 1, ring: 2, zig: 3, lines: 4, splat: 5, dash: 6, flame: 7 };
const quad = (n, at) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of at) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); return g; };
export class FX {
  constructor(scene, mirror, smoke) {
    this.scene = scene; const add = (g, m, o = 0) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; scene.add(q); mirror.hide.push(q); return q; };
    this.smoke = smoke; this.cy = undefined; // cy: üzerinde çalışılan aracın yüksekliği (katlı otopark için)
    // --- elle çizilmiş işaretler
    this.DN = phone ? 200 : 380; this.dd = [...Array(this.DN)].map(() => ({ l: 0 })); this.di = 0; this.dg = quad(this.DN, ['A', 'B', 'C', 'D']);
    this.dm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { s: { value: 0 } },
      vertexShader: `attribute vec4 A,B,C,D;varying vec2 u;varying vec4 b;varying vec3 col;void main(){b=B;col=D.rgb;u=position.xy;vec4 m=modelViewMatrix*vec4(A.xyz,1.);
        if(C.w>0.){vec4 e=modelViewMatrix*vec4(A.xyz+C.xyz*C.w,1.);vec3 ax=e.xyz-m.xyz;vec3 sd=normalize(cross(ax,m.xyz)+vec3(1e-5));float v=position.y*.5+.5;m.xyz+=ax*v+sd*position.x*A.w;}
        else{float c=cos(B.y),s=sin(B.y);m.xy+=mat2(c,s,-s,c)*position.xy*A.w;}gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform float s;varying vec2 u;varying vec4 b;varying vec3 col;float h(float p){return fract(sin(p*127.1)*43758.5);} float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){float ty=b.w,z=b.z,t=b.x,a=0.;vec3 q=col;vec2 p=u;float w=fwidth(u.x)*1.1;float jt=floor(s)+z;
        if(ty<.5){vec2 r=vec2(p.x+p.y,p.x-p.y)*.707;r+=.05*sin(r.yx*9.+jt);float d=min(abs(r.x),abs(r.y))-.15;a=smoothstep(w,-w,max(d,length(p)-.92));}
        else if(ty<1.5){float an=atan(p.y,p.x)+h(jt)*.4,r=length(p),e=.50+.34*cos(an*5.);a=smoothstep(w,-w,abs(r-e)-.085);}
        else if(ty<2.5){float an=atan(p.y,p.x);a=smoothstep(w,-w,abs(length(p)-.62-.05*sin(an*3.+jt))-.13)*step(.16,fract(an*.16+h(jt)));}
        else if(ty<3.5){float tr=abs(fract(p.x*1.6+h(jt)*.3)*2.-1.)-.5;a=smoothstep(w,-w,abs(p.y-tr*.95)-.15)*step(abs(p.x),.93);}
        else if(ty<4.5){float v=p.y*.5+.5;for(int i=0;i<6;i++){float f=float(i),x0=(f-2.5)*.30+(h(jt+f)-.5)*.22,sp=1.+.5*v,l0=h(z+f*3.)*.35,l1=.55+h(jt*1.3+f)*.45;float th=.055*(1.-v*.55)*step(l0,v)*step(v,l1);a=max(a,smoothstep(w,-w,abs(p.x-x0*sp*.62)-th)*step(.01,th));}}
        else if(ty<5.5){float an=atan(p.y,p.x),r=length(p),k=an*2.54;float e=.26+.66*pow(n1(k*1.9+jt*3.),2.6)+.05*sin(an*9.);a=smoothstep(w,-w,r-e);q=mix(col,col*1.25+.1,step(r,e*.55));}
        else if(ty<6.5){float v=p.y*.5+.5;float th=(v<.22?v/.22:1.-(v-.22)/.78);a=smoothstep(w,-w,abs(p.x)-th*.85);}
        else{float v=p.y*.5+.5;float e=(1.-pow(v,1.5))*(.62+.38*n1(v*6.-s*1.7+z*9.))*smoothstep(0.,.10,v)+.05;float gap=step(.80,v)*step(.45,n1(v*13.-s*2.+z));a=smoothstep(w,-w,abs(p.x+.18*(n1(v*5.-s*1.3+z)-.5)*v)-e)*(1.-gap);q=mix(col,min(col*.4+vec3(.72),vec3(1.1)),step(abs(p.x),e*.45)*step(v,.62));}
        if(a*step(t,1.)<.06)discard;gl_FragColor=vec4(q,a);}` });
    this.dq = add(this.dg, this.dm, 2);
    // --- stop ışığı şeritleri
    this.RB = 18; this.RM = 30; this.rb = [...Array(this.RB)].map(() => ({ p: [], a: 0 })); const rg = this.rg = new THREE.BufferGeometry(), N = this.RB * this.RM * 2; rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); rg.setAttribute('q', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); const ix = []; for (let r = 0; r < this.RB; r++) for (let i = 0; i < this.RM - 1; i++) { const o = (r * this.RM + i) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } rg.setIndex(ix);
    this.rq = add(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float x=clamp(1.-abs(v.x),0.,1.);float c=smoothstep(.0,.9,x);gl_FragColor=vec4((vec3(.95,.035,.03)*c+vec3(.9,.25,.2)*x*x*x*x*x)*max(v.y,0.),1.);}' }), 3);
    // --- toz / kıvılcım noktaları
    this.PN = phone ? 110 : 220; this.p = [...Array(this.PN)].map(() => ({ l: 0 })); this.pk = 0; const pg = this.pg = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['col', 4], ['siz', 1]]) pg.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.PN * n), n));
    this.pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { h: { value: 700 } }, vertexShader: 'attribute vec4 col;attribute float siz;varying vec4 c;uniform float h;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(siz*h/max(-m.z,.1),380.);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);a*=a;gl_FragColor=vec4(c.rgb*a,max(c.a,0.)*a);}' }); const po = this.po = new THREE.Points(pg, this.pm); po.frustumCulled = false; scene.add(po); mirror.hide.push(po);
    // --- lastik izi
    const K = this.K = phone ? 700 : 1400; this.kp = new Float32Array(K * 12); this.ka = new Float32Array(K * 4); const g = this.kg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.kp, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.ka, 1)); const kx = []; for (let i = 0; i < K; i++) { const q = i * 4; kx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } g.setIndex(kx);
    add(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(.004,.004,.005,v);}' })); this.ki = 0; this.last = new Map(); this.time = 0;
  }
  colors(smoke, accent, nitro) { const n = new THREE.Color(nitro), m = 1 / Math.max(n.r, n.g, n.b, .2); this.nc = [n.r * m * .92 + .02, n.g * m * .92 + .02, n.b * m * .92 + .02]; this.nh = this.nc.map(v => Math.min(1.1, v * .45 + .62)); this.smoke.colors(smoke, accent); const c = new THREE.Color(accent); this.ac = [c.r * 1.1 + .05, c.g * 1.1 + .05, c.b * 1.1 + .05]; }
  puff(x, y, z, vx, vy, vz, l, s0, s1, o) { this.smoke.puff(x, y + ground(x, z, this.cy), z, vx, vy, vz, l, s0, s1, o); }
  mark(type, x, y, z, size, life, col, o = {}) { const fl = ground(x, z, this.cy) + this.lift; y += fl; const q = this.dd[this.di]; this.di = (this.di + 1) % this.DN; Object.assign(q, { type, x, y, z, s: size, l: life, L: life, c: col, vx: 0, vy: 0, vz: 0, g: 0, dx: 0, dy: 0, dz: 0, len: 0, rot: R() * 6.28, sd: R() * 30, pop: 1, fl }, o); return q; }
  // araç çevresinde rastgele küçük çizimler
  doodles(x, z, h, n, vx, vz) { const pal = [WHITE, this.ac, this.nc, WHITE]; for (let i = 0; i < n; i++) { const a = (R() < .5 ? 1 : -1), c = Math.cos(h), s = Math.sin(h), lx = -2.2 + R() * 2.4, lz = a * (1.15 + R() * 1.1); this.mark([T.x, T.star, T.ring, T.zig, T.x][R() * 5 | 0], x + c * lx - s * lz, .25 + R() * 1.1, z + s * lx + c * lz, .07 + R() * .10, .28 + R() * .3, pal[R() * 4 | 0], { vx: vx * .55 - s * a * 1.6, vy: .5 + R(), vz: vz * .55 + c * a * 1.6 }); } }
  // lastikten geriye taranan çizgi demeti
  scratch(x, z, dx, dz, len, col) { this.mark(T.lines, x, .16, z, .24, .10, col || this.ac, { dx, dy: .03, dz, len, pop: 0 }); }
  // nitro açılışı: tek patlama yerine seviye yükselirken yayılan kıvılcımlar
  surge(x, z, h, vx, vz, n) { const c = Math.cos(h), s = Math.sin(h); for (let i = 0; i < n; i++) { const a = R() * 6.283, e = R() * 1.2, sp = 3 + R() * 6, dx = Math.cos(a) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(a) * Math.cos(e), dash = R() < .78; this.mark(dash ? T.dash : [T.star, T.x, T.ring][R() * 3 | 0], x - c * 1.5 + dx * .7, .4 + dy * .5, z - s * 1.5 + dz * .7, dash ? .025 + R() * .03 : .08 + R() * .08, .3 + R() * .35, dash ? (R() < .7 ? this.nc : this.nh) : WHITE, { dx, dy, dz, len: .25 + R() * .6, vx: vx * .92 + dx * sp, vy: dy * sp, vz: vz * .92 + dz * sp, g: 8 }); } }
  // seri kademe atlayınca arka tekerlerden yelpaze çizgiler
  tier(x, z, h, vx, vz, k) { const c = Math.cos(h), s = Math.sin(h); for (let i = 0; i < 9 + k * 3; i++) { const a = (i / (8 + k * 3) - .5) * 2.9, lat = Math.sin(a), up = Math.cos(a); this.mark(T.dash, x - c * 1.9 - s * lat * .8, .35 + up * .4, z - s * 1.9 + c * lat * .8, .045, .24, i % 2 ? this.ac : WHITE, { dx: -s * lat - c * .3, dy: up * .8, dz: c * lat - s * .3, len: .6 + R() * .5, vx: vx * .96 - s * lat * 3, vy: up * 2, vz: vz * .96 + c * lat * 3 }); } this.mark(T.star, x - c * 2, 1.7, z - s * 2, .30, .5, this.ac, { vx: vx * .97, vy: 1, vz: vz * .97 }); }
  spark(x, z, n) { for (let i = 0; i < n; i++) { const a = R() * 6.283, sp = 3 + R() * 8, dx = Math.cos(a), dz = Math.sin(a), dy = .3 + R(); this.mark(T.dash, x, .3 + R() * .5, z, .022 + R() * .02, .25 + R() * .35, R() < .6 ? AMBER : WHITE, { dx, dy, dz, len: .25 + R() * .45, vx: dx * sp, vy: dy * sp * .6, vz: dz * sp, g: 14 }); } if (n > 5) this.mark(T.splat, x, .7, z, .5 + R() * .3, .16, WHITE); }
  flame(x, y, z, dx, dz, len, col = this.nc, w = .13) { this.mark(T.flame, x, y, z, w, .034, col, { dx, dy: -.02, dz, len, pop: 0 }); }
  // aracın yerden kesilme payı: sonraki işaretler bu kadar yukarıdan çıkar
  lift = 0;
  dust(x, y, z, vx, vy, vz, l, s0, s1, r, g, b, a) { y += ground(x, z); Object.assign(this.p[this.pk], { x, y, z, vx, vy, vz, l, L: l, s0, s1, r, g, b, a }); this.pk = (this.pk + 1) % this.PN; }
  ribbon(i, x, y, z, a) { y += ground(x, z, this.cy) + this.lift; const r = this.rb[i]; if (!r) return; r.a = a; const p = r.p[0]; if (p && Math.hypot(p[0] - x, p[2] - z) > 9) r.p.length = 0; if (!r.p[1] || Math.hypot(r.p[1][0] - x, r.p[1][2] - z) > .42) { r.p.unshift([x, y, z, a]); if (r.p.length > this.RM) r.p.pop(); } else r.p[0] = [x, y, z, a]; }
  skid(key, x, z, nx, nz, a) { const p = this.last.get(key); if (a < .08) { this.last.delete(key); return; } if (p) { if (Math.hypot(x - p[0], z - p[1]) < .35) return; const i = this.ki, w = .10, h = (X, Z) => [X, ground(X, Z, this.cy) + .022, Z]; this.kp.set([...h(p[0] - p[2] * w, p[1] - p[3] * w), ...h(p[0] + p[2] * w, p[1] + p[3] * w), ...h(x - nx * w, z - nz * w), ...h(x + nx * w, z + nz * w)], i * 12); this.ka.set([p[4], p[4], a, a].map(v => v * .8), i * 4); this.ki = (i + 1) % this.K; this.kd = true; } this.last.set(key, [x, z, nx, nz, a]); }
  clear() { this.ka.fill(0); this.kd = true; this.last.clear(); this.smoke.wipe(); for (const l of [this.dd, this.p]) for (const q of l) q.l = 0; for (const r of this.rb) { r.p.length = 0; r.a = 0; } }
  update(dt, h, cam) {
    this.time += dt; const st = Math.floor(this.time * 12); this.dm.uniforms.s.value = st % 1000; this.pm.uniforms.h.value = h;
    let A, B;
    A = this.dg.attributes.A; B = this.dg.attributes.B; const C = this.dg.attributes.C, D = this.dg.attributes.D; let live = 0; const Aa = A.array, Ba = B.array, Ca = C.array, Da = D.array; for (let i = 0; i < this.DN; i++) { const q = this.dd[i], j = live * 4; if (q.l <= 0) continue; live++; q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(q.fl + .05, q.y + q.vy * dt); q.z += q.vz * dt; const t = 1 - Math.max(0, q.l / q.L), s = q.s * (q.pop ? Math.min(1, t * 6 + .35) * (t > .75 ? (1 - t) * 4 : 1) : 1); Aa[j] = q.x; Aa[j + 1] = q.y; Aa[j + 2] = q.z; Aa[j + 3] = s; Ba[j] = t; Ba[j + 1] = q.rot; Ba[j + 2] = q.sd; Ba[j + 3] = q.type; const ax = q.type === T.dash || q.type === T.lines || q.type === T.flame; Ca[j] = q.dx; Ca[j + 1] = q.dy; Ca[j + 2] = q.dz; Ca[j + 3] = ax ? q.len * (q.pop ? 1 - t * .5 : 1) : 0; Da[j] = q.c[0]; Da[j + 1] = q.c[1]; Da[j + 2] = q.c[2]; Da[j + 3] = 1; } this.dg.instanceCount = live; this.dq.visible = live > 0; if (live) for (const k of [A, B, C, D]) { k.clearUpdateRanges(); k.addUpdateRange(0, live * 4); k.needsUpdate = true; }
    const P = this.rg.attributes.position, Q = this.rg.attributes.q, c = cam.position; this.rq.visible = this.rb.some(b => b.p.length > 1 && (b.a > .004 || b.p.some(p => p[3] > .004))); for (let r = 0; r < this.RB; r++) { const b = this.rb[r], n = b.p.length, o = r * this.RM * 2; b.a *= 1 - dt * 3; for (let i = 0; i < this.RM; i++) { const k = (o + i * 2), p = b.p[Math.min(i, n - 1)]; if (!p || n < 2 || i >= n) { const e = b.p[n - 1] || [0, -5, 0]; P.array.set([e[0], e[1], e[2], e[0], e[1], e[2]], k * 3); Q.array.set([-1, 0, 1, 0], k * 2); continue; } p[3] *= 1 - dt * 2.4; const a = b.p[Math.max(0, i - 1)], d = b.p[Math.min(n - 1, i + 1)], tx = a[0] - d[0], ty = a[1] - d[1], tz = a[2] - d[2], ex = c.x - p[0], ey = c.y - p[1], ez = c.z - p[2]; let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const l = Math.hypot(sx, sy, sz) || 1, w = .058 * (1 - i / this.RM * .35) / l; sx *= w; sy *= w; sz *= w; P.array.set([p[0] - sx, p[1] - sy, p[2] - sz, p[0] + sx, p[1] + sy, p[2] + sz], k * 3); const v = p[3] * (1 - i / n) ** .8; Q.array.set([-1, v, 1, v], k * 2); } } P.needsUpdate = Q.needsUpdate = this.rq.visible;
    const g = this.pg.attributes; let pn = 0; for (let i = 0; i < this.PN; i++) { const q = this.p[i]; if (q.l <= 0) { g.siz.array[i] = 0; continue; } pn++; q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const t = Math.max(0, q.l / q.L), f = Math.min(1, t * 1.4) * Math.min(1, (1 - t) * 5); g.position.array.set([q.x, q.y, q.z], i * 3); g.siz.array[i] = q.s0 + (q.s1 - q.s0) * (1 - t); g.col.array.set([q.r * f, q.g * f, q.b * f, q.a * f], i * 4); } this.po.visible = pn > 0; if (pn) for (const k in g) g[k].needsUpdate = true;
    if (this.kd) { this.kg.attributes.position.needsUpdate = this.kg.attributes.a.needsUpdate = true; this.kd = false; }
  }
}
// Nitro ve kalkışta aracın çevresinde titreyen çizgi kontur: gövdenin büyütülmüş düz renkli kopyası, derinlikte geriye itilir.
export function outline(mesh) {
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(1.0, 1.25, .22) }, s: { value: 0 }, w: { value: .05 } }, vertexShader: 'uniform float s,w;void main(){vec3 p=position-vec3(0.,.62,0.);float j=1.+.5*sin(p.x*7.+s*2.1)*sin(p.y*9.+s*1.3);p+=normalize(p*vec3(.45,1.3,1.1))*w*j;vec4 q=projectionMatrix*modelViewMatrix*vec4(p+vec3(0.,.62,0.),1.);q.z+=.012*q.w;gl_Position=q;}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}' });
  const g = new THREE.Group(); mesh.body.children.forEach(o => { if (['paint', 'glass', 'black', 'carbon', 'toplu'].includes(o.name)) { const q = new THREE.Mesh(o.geometry, m); q.name = 'outline'; q.renderOrder = 5; g.add(q); }
    if (o.name === 'glass') { const d = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); d.name = 'outline'; d.renderOrder = 4; g.add(d); } }); // cam derinliği önce yazılır: karşı taraftaki çerçeve camın içinden görünmez
  g.visible = false; mesh.body.add(g); return { g, m };
}

// Alev kanadı: çatal kol üzerinde yelpaze gibi açılan yedi alev tüyü. Nitro seviyesiyle açılır, hızla geriye savrulur.
export class Wings {
  constructor(parent, mirror) {
    const F = this.F = 8, M = this.M = 15, N = 2 * F * M * 2, g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); const q = new Float32Array(N * 4), ix = []; let i = 0;
    for (let s = 0; s < 2; s++) for (let f = 0; f < F; f++) for (let m = 0; m < M; m++) for (const u of [-1, 1]) q.set([u, m / (M - 1), f * 3.17 + s * 11.3, f], i++ * 4); for (let r = 0; r < 2 * F; r++) for (let m = 0; m < M - 1; m++) { const o = (r * M + m) * 2; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } g.setAttribute('q', new THREE.BufferAttribute(q, 4)); g.setIndex(ix);
    this.m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { c: { value: new THREE.Color() }, o: { value: 0 }, s: { value: 0 }, t: { value: 0 } }, vertexShader: 'attribute vec4 q;varying vec4 v;void main(){v=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 c;uniform float o,s,t;varying vec4 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float u=v.x,a=v.y,z=v.z;float k=floor(t*12.)/12.;float side=sign(u);
        float lick=n(vec2(a*7.-k*5.5,z+side*4.));float fine=n(vec2(a*17.-k*9.,z*2.+side*9.));             // yukarı akan alev dilleri
        float e=1.-.40*lick*smoothstep(.02,.35,a)-.24*fine*a;float tip=smoothstep(.52,1.,a);e*=1.-tip*tip;
        float gap=step(.60,a)*step(.64,n(vec2(a*9.-k*7.+abs(u)*1.6,z*3.+u*1.2)));float grow=1.-smoothstep(o*1.35-.12,o*1.35,a);if(grow<.12)discard;
        float d=abs(u)-e*grow;float w=fwidth(u)*1.2;float al=smoothstep(w,-w,d)*(1.-gap);if(al<.06)discard;
        float r=abs(u)/max(e,.02);vec3 ink=c*.05,deep=c*vec3(.55,.30,.26),core=min(c*.45+vec3(.70,.62,.44),vec3(1.12));
        float flow=n(vec2(u*1.6+z,a*5.-k*4.2));vec3 q=mix(c*.98,deep,step(.60,r+flow*.28-.12*(1.-a)));q=mix(q,core,step(r,.44*(1.-a)*(.7+flow*.7)));q=mix(q,ink,step(.88-.05*fine,r)*step(.06,a));
        q=mix(q,ink,step(.90,n(vec2(a*6.-k*3.,z*5.+u)))*step(.45,a)*.85);gl_FragColor=vec4(q,al);}` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.K = .56; this.mesh.scale.setScalar(this.K); this.mesh.position.set(-1.25 * (1 - this.K), .52 * (1 - this.K), 0); parent.add(this.mesh); this.time = 0; this.o = 0; this.tips = []; this.V = new THREE.Vector3();
  }
  // lv: 0-1 nitro seviyesi, sway: yanal ivme, cam: dünya kamerası, y: gövde yüksekliği
  update(dt, lv, sway, speed, cam, root, y = 0) {
    this.time += dt; this.o += (lv - this.o) * Math.min(1, dt * 7); const o = this.o; this.mesh.visible = o > .03; if (!this.mesh.visible) return; const t = this.time, U = this.m.uniforms; U.o.value = o; U.t.value = t;
    const sp = o * o * (3 - 2 * o), P = this.g.attributes.position.array, C = root.worldToLocal(this.V.copy(cam.position)).sub(this.mesh.position).divideScalar(this.K), flap = Math.sin(t * 7.5) * .07 * sp + Math.sin(t * 3.1) * .05, back = .25 + Math.min(.45, speed * .008), M = this.M; let i = 0; this.tips.length = 0; const pt = [];
    for (let s = 0; s < 2; s++) { const S = s ? 1 : -1, fold = 1 - sp, lift = flap + sway * S * .10; for (let f = 0; f < this.F; f++) {
      // kol omuzdan bileğe yükselir; tüyler bilekten omuza doğru yukarıdan aşağıya yelpaze açar
      const arm = f === 0, a = arm ? 0 : (f - 1) / (this.F - 2), len = [0, 1.75, 2.05, 1.95, 1.70, 1.38, 1.05, .74][f], at = 1 - a * .86, wd = arm ? .15 : .235 - a * .075;
      const ax = q => -1.0 - q * back * 1.1, ay = q => .90 + y + (Math.sin(q * 1.5) * .98 * (.25 + .75 * sp) + q * lift * 1.2), az = q => (.52 + (q * .62 + q * q * .20) * (.35 + .65 * sp)) * S;
      const open = .92 - a * 1.40, ang = open * sp + (1.05 - a * .25) * fold + lift * 1.3, curl = .34 + .10 * Math.sin(t * 5 + f);
      for (let m = 0; m < M; m++) { const v = m / (M - 1); if (arm) pt[m] = [ax(v), ay(v), az(v)]; else { const g = ang - curl * .55 * Math.sin(v * 3.14) + curl * v * v, wob = Math.sin(t * 9 - v * 4.5 + f * 1.3 + s) * .06 * v, L = len * v * (.30 + .70 * sp); pt[m] = [ax(at) - L * (back * .8 + .22 * v) + wob, ay(at) + Math.sin(g) * L + wob * .8, az(at) + Math.cos(g) * L * S]; } }
      for (let m = 0; m < M; m++) { const p = pt[m], A = pt[Math.max(0, m - 1)], B = pt[Math.min(M - 1, m + 1)], v = m / (M - 1), tx = B[0] - A[0], ty = B[1] - A[1], tz = B[2] - A[2], ex = C.x - p[0], ey = C.y - p[1], ez = C.z - p[2]; let nx = ty * ez - tz * ey, ny = tz * ex - tx * ez, nz = tx * ey - ty * ex; const l = Math.hypot(nx, ny, nz) || 1, w = wd * (.40 + .95 * Math.sin(Math.min(1, v * 1.7 + .10) * 2.1)) / l * (.4 + .6 * sp); nx *= w; ny *= w; nz *= w; P[i++] = p[0] - nx; P[i++] = p[1] - ny; P[i++] = p[2] - nz; P[i++] = p[0] + nx; P[i++] = p[1] + ny; P[i++] = p[2] + nz; }
      if (!arm && f < 6) { const e = pt[M - 3 - (Math.random() * 5 | 0)], q = this.mesh.position; this.tips.push([e[0] * this.K + q.x, e[1] * this.K + q.y, e[2] * this.K]); }
    } } this.g.attributes.position.needsUpdate = true;
  }
}
