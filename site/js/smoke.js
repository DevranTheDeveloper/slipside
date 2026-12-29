// Drift dumanı. İki parça: (1) hava akımı, iz girdabı, zemin, duvar ve tavanla etkileşen parçacık benzetimi,
// (2) parçacıkları yarım çözünürlükte tek hacimde birleştirip çizgi film tonlarıyla boyayan ekran geçişi.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ground, wallD, wallN, ceiling } from './map.js';
const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;

export class Smoke extends Pass {
  // lite: telefonda daha az parçacık ve daha ucuz gürültü
  constructor(N = 1500, lite = false) {
    super(); this.N = N; this.rate = lite ? .55 : 1; this.fat = lite ? 1.14 : 1; this.p = [...Array(N)].map(() => ({ l: 0 })); this.i = 0; this.time = 0; this.live = 0; this.scale = .5; this.light = null; this.wheel = new Map(); this.enabled = false; this.needsSwap = true;
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const k of ['A', 'B', 'C']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
    // A: konum, boy · B: yoğunluk, dönüş, tohum, seri tonu · C: üzerine düşen ışık (rgb), yatıklık
    this.rt = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false }); this.rt.textures.forEach(t => { t.minFilter = t.magFilter = THREE.LinearFilter; });
    this.m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { tDepth: { value: null }, nf: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() }, zr: { value: 7 }, st: { value: 0 } },
      vertexShader: 'in vec4 A,B,C;out vec2 u;out vec4 b,c;out float vz,sz;void main(){b=B;c=C;u=position.xy*1.18;sz=A.w;vec4 m=modelViewMatrix*vec4(A.xyz,1.);vz=-m.z;m.xy+=position.xy*1.18*A.w*vec2(1.,1.-C.w*.45);gl_Position=projectionMatrix*m;}',
      fragmentShader: `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2D tDepth;uniform vec2 nf,res;uniform float zr,st;in vec2 u;in vec4 b,c;in float vz,sz;${NOISE}
      void main(){float r0=length(u);if(r0>1.18||vz<.5)discard;float cr=cos(b.y),sr=sin(b.y);mat2 M=mat2(cr,sr,-sr,cr);vec2 p=M*u;float s=b.z;
        // karnabahar kenarı: iki ölçekli yumrular, zamanla içe doğru döner
        // mutlak değerli gürültü: dışa yuvarlak, içe keskin girinti
        float n1=abs(n(p*1.9+s+vec2(0.,st*.20))*2.-1.),n2=abs(n(p*3.9-s*1.7+vec2(st*.32,0.))*2.-1.),n3=${lite ? '.42' : 'abs(n(p*8.+s*2.3-vec2(st*.5,0.))*2.-1.)'};float lump=(n1-.42)*.50+(n2-.42)*.30+(n3-.42)*.13;float r=r0-lump*smoothstep(.1,.8,r0);
        float f=1.-r;if(f<=0.)discard;float hz=sqrt(max(0.,1.-min(1.,r*r)));float z=vz-hz*sz*.75;
        float d=texture(tDepth,gl_FragCoord.xy/res).r;float sc=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));
        float w=smoothstep(0.,.55,f)*b.x*clamp((sc-z)/(sz*.42+.03),0.,1.)*smoothstep(1.1,3.2,vz);if(w<.002)discard;
        float e=.07;${lite ? 'float g0=n(p*2.6+s);vec2 gr=vec2(n((p+vec2(e*2.,0.))*2.6+s)-g0,n((p+vec2(0.,e*2.))*2.6+s)-g0);' : 'vec2 gr=vec2(n((p+vec2(e,0.))*2.6+s)-n((p-vec2(e,0.))*2.6+s),n((p+vec2(0.,e))*2.6+s)-n((p-vec2(0.,e))*2.6+s));'}vec2 nn=(u/max(r0,.001))*min(1.,r)*1.12+(gr*M)*-.85;vec2 cp=fract(p*1.55+s*.37)-.5;nn+=(cp*M)*(1.-smoothstep(.0,.55,length(cp)))*1.1;
        float wf=w*exp2(clamp((zr-z)*2.4+hz*2.2,-11.,11.));o0=vec4(c.rgb*wf,w);o1=vec4(nn*wf,b.w*wf,wf);}` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh);
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, a: { value: this.rt.textures[0] }, b: { value: this.rt.textures[1] }, px: { value: new THREE.Vector2() }, c: { value: new THREE.Color('#c9ccca') }, k: { value: new THREE.Color('#7ff0d6') }, L: { value: new THREE.Vector3() }, st: { value: 0 }, fw: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D t,a,b;uniform vec2 px;uniform vec3 c,k,L;uniform float st;varying vec2 u;${NOISE}
      const float TH=.36;
      void main(){vec3 bg=texture2D(t,u).rgb;vec4 A=texture2D(a,u);if(A.a<.012){gl_FragColor=vec4(bg,1.);return;}
        vec4 l=texture2D(a,u-vec2(px.x,0.)),r=texture2D(a,u+vec2(px.x,0.)),d=texture2D(a,u-vec2(0.,px.y)),e=texture2D(a,u+vec2(0.,px.y));
        vec4 Bl=texture2D(b,u-vec2(px.x,0.)),Br=texture2D(b,u+vec2(px.x,0.)),Bd=texture2D(b,u-vec2(0.,px.y)),Be=texture2D(b,u+vec2(0.,px.y)),B0=texture2D(b,u);
        float th=(A.a*2.+l.a+r.a+d.a+e.a)/6.;vec2 g=vec2(r.a-l.a,e.a-d.a)*.5;float gl=length(g)+1e-4;float dist=(th-TH)/gl;   // kenara uzaklık, piksel
        vec2 N=(B0.xy*2.+Bl.xy+Br.xy+Bd.xy+Be.xy)/max(1e-5,B0.w*2.+Bl.w+Br.w+Bd.w+Be.w);float tint=clamp(B0.z/max(B0.w,1e-5),0.,1.);vec3 li=A.rgb/max(B0.w,1e-5);
        float core=smoothstep(-.6,.6,dist),haze=smoothstep(.015,TH,th);vec3 n3=normalize(vec3(N*1.05,sqrt(max(.06,1.-min(.94,dot(N,N))))));
        vec2 bn=-g/(gl+.02);float big=smoothstep(26.,4.,dist);   // büyük kütlenin yönü: alt taraf gölgede, tepe ışıkta
        float df=dot(n3,L)*.5+.5;df=mix(df,df*.78+.22*(bn.y*.5+.5),big*.8);df-=.10*smoothstep(1.2,5.,th)*(1.-n3.y);df=clamp((df-.5)*1.25+.47,0.,1.);float ed=.022;
        // beş ton: derin gölge, gölge, gri, açık, parlak
        vec3 deep=c*vec3(.050,.056,.070),sh=c*vec3(.105,.112,.130),mid=c*vec3(.20,.205,.215),lite=c*.36,hot=c*.62;
        vec3 q=mix(deep,sh,smoothstep(.24-ed,.24+ed,df));q=mix(q,mid,smoothstep(.45-ed,.45+ed,df));q=mix(q,lite,smoothstep(.66-ed,.66+ed,df));q=mix(q,hot,smoothstep(.87-ed*.6,.87+ed*.6,df));
        // seri rengi: açık tonlarda güçlü, gölgede hafif
        float lum=dot(q,vec3(.33));q=mix(q,k*(lum*1.7+.02),tint*mix(.12,.52,smoothstep(.40,.85,df)));
        q*=.38+li*.84;
        // yumrular arası kıvrım çizgisi ve gölge taraması
        vec2 n1=Bl.xy/max(Bl.w,1e-5),n2=Br.xy/max(Br.w,1e-5),n4=Bd.xy/max(Bd.w,1e-5),n5=Be.xy/max(Be.w,1e-5);float cv=dot(n1-n2,vec2(1.,0.))+dot(n4-n5,vec2(0.,1.));   // içbükey birleşim
        float crease=smoothstep(.55,1.1,cv)*step(1.8,dist);q*=1.-.55*crease;
        vec2 sp=u/px;float hat=step(.70,fract((sp.x+sp.y)*.105))*step(df,.36)*step(.24,df)*step(.5,n(sp*.045+st*.3));q*=1.-.30*hat;
        // çizgi: ışık alan kenarda açık, altta mürekkep
        float lw=1.5+1.2*n(sp*.05+st);float rim=core*(1.-smoothstep(lw-.6,lw+.6,dist));vec3 lc=mix(vec3(.012),mix(vec3(.52),k*.85,.25+.65*tint)*(.45+li*.8),smoothstep(.44,.60,df));q=mix(q,lc,rim*.60);
        vec3 hz=c*.17*(.6+li);gl_FragColor=vec4(mix(mix(bg,hz,haze*.42),q,core*mix(.70,.97,smoothstep(TH,1.5,th))),1.);}` }));
  }
  setSize(w, h) { const s = this.scale; this.rt.setSize(Math.max(4, w * s | 0), Math.max(4, h * s | 0)); }
  colors(smoke, accent) { const U = this.q.material.uniforms; U.c.value.set(smoke); U.k.value.set(accent); }
  wipe() { for (const q of this.p) q.l = 0; this.wheel.clear(); this.live = 0; this.enabled = false; }
  // y: yerden yükseklik. o: { m yoğunluk, tint, flat, glow:[r,g,b], heat }
  puff(x, y, z, vx, vy, vz, l, s0, s1, o = {}) { const q = this.p[this.i]; this.i = (this.i + 1) % this.N; q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.l = q.L = l; q.s0 = s0; q.s1 = s1 * this.fat; q.m = o.m ?? 1; q.tint = o.tint ?? 0; q.flat = o.flat ?? 0; q.glow = o.glow ?? null; q.heat = o.heat ?? .5; q.r = R() * 6.28; q.vr = (R() - .5) * 1.1; q.sd = R() * 40; q.lt = null; q.k = R() * 8 | 0; return q; }
  // Lastik teması: o = { x,y,z, cvx,cvz araç hızı, sx,sz yerde kayma hızı, load 0-1.5, st drift serisi, fx,fz ileri yön, side, glow }
  tyre(key, o, dt) {
    let w = this.wheel.get(key); if (!w) this.wheel.set(key, w = { heat: 0, acc: 0, x: o.x, y: o.y, z: o.z }); const slip = Math.hypot(o.sx, o.sz), pw = Math.min(1.6, slip / 7.5) * o.load;
    w.heat += (Math.min(1, pw * 1.15) - w.heat) * Math.min(1, dt * (pw > w.heat ? 1.5 : .55));                       // lastik ısınır, yavaş soğur
    const jump = Math.hypot(o.x - w.x, o.z - w.z) > 6, X = jump ? o.x : w.x, Z = jump ? o.z : w.z, Y = jump ? o.y : w.y; w.x = o.x; w.y = o.y; w.z = o.z; if (pw < .20) { w.acc = 0; return w.heat; }
    const h = w.heat, st = o.st, spd = Math.hypot(o.cvx, o.cvz), dens = clamp(pw * (.30 + .85 * h), 0, 1.35); w.acc += dt * (14 + spd * 2.9) * dens * (o.big ? 1 : .55) * this.rate; const n = Math.min(9, w.acc | 0); w.acc -= n; const J = a => (R() - .5) * a, sl = slip || 1, dx = o.sx / sl, dz = o.sz / sl;
    for (let i = 0; i < n; i++) { const t = (i + R()) / n, x = X + (o.x - X) * t, y = Y + (o.y - Y) * t, z = Z + (o.z - Z) * t, u = R();
      // duman kayma yönünün tersine savrulur, bir kısmı lastikle birlikte yukarı döner
      const bk = Math.min(5.5, slip * .30), vx = o.cvx * .13 - dx * bk * .55 + J(1.1), vz = o.cvz * .13 - dz * bk * .55 + J(1.1), life = (.55 + .55 * h + st * 2.9) * (.75 + R() * .5), big = (.50 + .32 * dens) * (1 + st * .80);
      if (u < .56) this.puff(x + J(.22), y + .10, z + J(.22), vx, .45 + R() * .7 + h * .4, vz, life, .13, (.62 + R() * .38) * big, { m: .82 * Math.min(1, dens + .25), tint: st, glow: o.glow, heat: h });
      else if (u < .80) this.puff(x + J(.3), y + .06, z + J(.3), vx * 1.3 + J(2.2), .08, vz * 1.3 + J(2.2), life * 1.15, .16, (.80 + R() * .4) * big, { m: .62 * Math.min(1, dens + .2), tint: st * .6, flat: 1, glow: o.glow, heat: h * .2 });   // yere yayılan etek
      else this.puff(x + J(.2), y + .28, z + J(.2), vx * .6 + o.fx * -1.2 + J(1.6), 1.5 + R() * 1.6, vz * .6 + o.fz * -1.2 + J(1.6), life * .62, .08, (.26 + R() * .24) * big, { m: .95, tint: Math.min(1, st * 1.25), glow: o.glow, heat: 1 }); }   // önde uçuşan tutam
    return h;
  }
  update(dt, cars) {
    if (!this.live && !this.p.some(q => q.l > 0)) { this.time += dt; this.g.instanceCount = 0; this.enabled = false; return; }
    this.time += dt; const T = this.time, A = this.g.attributes.A.array, B = this.g.attributes.B.array, C = this.g.attributes.C.array, fr = this.fr = (this.fr || 0) + 1 & 7, cs = cars.map(c => ({ c, x: c.x, y: c.y, z: c.z, f: Math.cos(c.h), s: Math.sin(c.h), v: c.speed, vx: c.vx, vz: c.vz, dx: c.speed > 1 ? c.vx / c.speed : Math.cos(c.h), dz: c.speed > 1 ? c.vz / c.speed : Math.sin(c.h) })); let j = 0;
    for (const q of this.p) { if (q.l <= 0) continue; q.l -= dt; if (q.l <= 0) continue; const age = q.L - q.l, t = age / q.L, s = q.s0 + (q.s1 - q.s0) * (1 - Math.exp(-age * 3.1)) + age * .13;
      // hedef hava hızı: deniz esintisi + kıvrımlı türbülans
      const a = 1.15 * Math.min(1, age * 2.2) / (1 + s * .5), px = q.x * 1.15, py = q.y * 1.3, pz = q.z * 1.15; let ax = .30 + a * (Math.sin(pz + T * 1.2 + q.sd) - Math.cos(py * 1.7 + T * .9)), az = -.16 + a * (Math.cos(px + T * 1.05) - Math.sin(py * 1.5 + q.sd)), ay = a * .55 * (Math.sin(px * .9 + pz * .7 - T * 1.3)) + q.heat * .95 * Math.exp(-age * .9);
      let drag = 2.6 / (.55 + s);
      for (const c of cs) { const rx = q.x - c.x, rz = q.z - c.z; if (rx * rx + rz * rz > 90 || Math.abs(q.y - c.y) > 3) continue;
        if (c.v > 3) { const lf = rx * c.dx + rz * c.dz, ls = -rx * c.dz + rz * c.dx; if (lf < .8 && lf > -9) { const k = Math.exp(lf * .30) * Math.exp(-(ls * ls) / 2.6), up = Math.exp(-((q.y - c.y - .5) ** 2) / 1.4); ax += c.vx * .40 * k * up; az += c.vz * .40 * k * up; const vo = c.v * .085 * k; ay += vo * (1 - Math.min(1.6, Math.abs(ls)) * .9); const pull = -Math.sign(ls) * vo * (q.y - c.y < .7 ? 1 : -1.3); ax += -c.dz * pull; az += c.dx * pull; drag += 3 * k; } }     // arkadaki boşluk dumanı sürükler, iki yan girdap yukarı sarar
        const bf = rx * c.f + rz * c.s, bs = -rx * c.s + rz * c.f; if (Math.abs(bf) < 2.2 && Math.abs(bs) < .98 && q.y < c.y + 1.25) { const sg = Math.sign(bs) || 1, push = (.98 - Math.abs(bs)) * 9; q.x += -c.s * sg * push * dt; q.z += c.f * sg * push * dt; ay += .8; } }
      const k = Math.min(1, drag * dt); q.vx += (ax - q.vx) * k; q.vz += (az - q.vz) * k; q.vy += (ay - q.vy) * Math.min(1, dt * 1.9);
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt * (1 - t * .6);
      // zemin: çarpınca yana yayılır; duvar: kayıp yükselir; tavan: altında birikir
      const g = ground(q.x, q.z, q.y + .3), lo = g + s * (q.flat ? .20 : .34); if (q.y < lo) { q.y += (lo - q.y) * Math.min(1, dt * 14); if (q.vy < 0) { const o = -q.vy * .6; q.vx += (q.vx > 0 ? o : -o); q.vy = 0; } } if (q.flat && q.y > g + s * .5) q.vy -= dt * 1.2;
      if ((q.k ^ fr) % 4 === 0) { const d = wallD(q.x, q.z, q.y) + s * .45; if (d > 0 && d < 3) { const [nx, nz] = wallN(q.x, q.z, q.y); q.x += nx * d * .5; q.z += nz * d * .5; const vn = q.vx * nx + q.vz * nz; if (vn < 0) { q.vx -= vn * nx; q.vz -= vn * nz; q.vy += -vn * .45; } } const ce = ceiling(q.x, q.z, q.y); if (ce < 900 && q.y > ce - s * .4) { q.y = ce - s * .4; q.vy = Math.min(0, q.vy); } }
      if (!q.lt || (q.k === fr && age > .3)) { const v = this.light ? this.light(q.x, q.y - g, q.z, q.y) : [.35, .35, .35]; q.lt = q.lt ? q.lt.map((o, i) => o + (v[i] - o) * .5) : v; }
      const gl = q.glow ? Math.exp(-age * 2.4) : 0, m = q.m * Math.min(1, age * 14) * (1 - t * t * (3 - 2 * t)) * Math.min(1.1, .55 + .55 / (.5 + s)), i = j++ * 4;
      A[i] = q.x; A[i + 1] = q.y; A[i + 2] = q.z; A[i + 3] = s; B[i] = m; B[i + 1] = q.r; B[i + 2] = q.sd; B[i + 3] = q.tint; C[i] = q.lt[0] + (gl && q.glow[0] * gl); C[i + 1] = q.lt[1] + (gl && q.glow[1] * gl); C[i + 2] = q.lt[2] + (gl && q.glow[2] * gl); C[i + 3] = q.flat; }
    this.live = j; this.g.instanceCount = j; this.enabled = j > 0 && !this.off; if (j) for (const k in this.g.attributes) { if (k === 'position') continue; const t = this.g.attributes[k]; t.clearUpdateRanges(); t.addUpdateRange(0, j * 4); t.needsUpdate = true; }
  }
  view(cam, dist) { this.cam = cam; this.m.uniforms.zr.value = dist; const L = this.q.material.uniforms.L.value; L.set(-.34, .80, .30).normalize().transformDirection(cam.matrixWorldInverse); L.z = Math.max(L.z, .28); L.normalize(); const s = Math.floor(this.time * 14) / 14; this.m.uniforms.st.value = s; this.q.material.uniforms.st.value = s % 50; }
  render(renderer, write, read) { read = this.src || read;
    const U = this.m.uniforms, c = this.cam, old = renderer.autoClear; U.tDepth.value = read.depthTexture; U.nf.value.set(c.near, c.far); U.res.value.set(this.rt.width, this.rt.height); renderer.getClearColor(this.cc ||= new THREE.Color()); const ca = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.autoClear = false; renderer.setRenderTarget(this.rt); renderer.clear(true, false, false); renderer.render(this.sc, c); renderer.setClearColor(this.cc, ca);
    const V = this.q.material.uniforms; V.t.value = read.texture; V.px.value.set(1 / this.rt.width, 1 / this.rt.height); renderer.setRenderTarget(this.renderToScreen ? null : write); this.q.render(renderer); renderer.autoClear = old;
  }
}
