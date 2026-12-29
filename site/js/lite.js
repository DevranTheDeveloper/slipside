// Telefon çizim hattı. Sahne tek hedefe çizilir; ışıma, ton eşleme, renk, köşe karartma ve nitro çizgileri tek geçişte birleşir.
// Aynı küçük kopya bir sonraki karede ıslak yolun yansıması olarak kullanılır, sahne ikinci kez çizilmez.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Işık değeri 1'i aşabilen hedef biçimi: 32 bit, yoksa yarım ondalık, o da yoksa 8 bit
export function hdr(renderer, small) { const e = renderer.extensions; if (e.has('EXT_color_buffer_float')) return small ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }; return { type: e.has('EXT_color_buffer_half_float') && e.has('OES_texture_half_float_linear') ? THREE.HalfFloatType : THREE.UnsignedByteType }; }
const quad = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms, vertexShader: VS, fragmentShader }));
export class Lite {
  constructor(renderer, smoke) {
    this.r = renderer; this.smoke = smoke; const f = hdr(renderer, true), lin = { ...f, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, V2 = () => ({ value: new THREE.Vector2() }), T = () => ({ value: null });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...f, samples: 0, depthTexture: new THREE.DepthTexture(4, 4) }); this.st = new THREE.WebGLRenderTarget(4, 4, lin); this.d4 = new THREE.WebGLRenderTarget(4, 4, lin); this.a = new THREE.WebGLRenderTarget(4, 4, lin); this.b = new THREE.WebGLRenderTarget(4, 4, lin);
    const S = 'uniform sampler2D t;uniform vec2 p;varying vec2 u;';
    this.down = quad({ t: T(), p: V2() }, S + 'vec3 s(vec2 o){vec3 c=texture2D(t,u+o*p).rgb;bvec3 k=bvec3(c.r>=0.&&c.r<9e3,c.g>=0.&&c.g<9e3,c.b>=0.&&c.b<9e3);return all(k)?min(c,vec3(12.)):vec3(0.);}void main(){gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.);}');
    this.thr = quad({ t: T(), p: V2() }, S + 'void main(){vec3 c=(texture2D(t,u+p*vec2(-1.,-1.)).rgb+texture2D(t,u+p*vec2(1.,-1.)).rgb+texture2D(t,u+p*vec2(-1.,1.)).rgb+texture2D(t,u+p).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.1,l),1.);}');
    this.blur = quad({ t: T(), p: V2() }, S + 'void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
    const U = this.u = { t: T(), g: T(), bl: { value: .5 }, k: { value: 0 }, v: { value: .5 }, n: { value: 0 }, s: { value: 0 }, nc: { value: new THREE.Color(1, .48, .09) }, as: { value: 1.7 }, a: { value: 1 }, tm: { value: 0 }, ex: { value: 1.05 }, r: V2() };
    // ACES eşlemesi ve sıra masaüstüyle aynı: önce ton, sonra sRGB, en sonda kirli kaset havası
    this.out = quad(U, `uniform sampler2D t,g;uniform float bl,k,v,n,s,as,a,tm,ex;uniform vec3 nc;uniform vec2 r;varying vec2 u;
      float h(float p){return fract(sin(p*127.1+s*3.7)*43758.5);} float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 fit(vec3 x){vec3 A=x*(x+.0245786)-.000090537,B=x*(.983729*x+.4329510)+.238081;return A/B;}
      vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(O*fit(I*(c*ex/.6)),0.,1.);}
      void main(){vec2 d=u-vec2(.5,.46);float q=dot(d,d);vec3 c;
        if(k>.05){c=vec3(0.);float j=h2(gl_FragCoord.xy+fract(tm)*61.);for(int i=0;i<4;i++)c+=texture2D(t,vec2(.5,.46)+d*(1.-k*q*(float(i)+j)*.061)).rgb;c*=.25;}else c=texture2D(t,u).rgb;
        c=min(max(c,vec3(0.)),vec3(40.))+texture2D(g,u).rgb*bl;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.12)*(1.-v*smoothstep(.12,.62,q));
        if(n>.02){vec2 e=d*vec2(as,1.);float an=atan(e.y,e.x)*19.1,i=floor(an),f=abs(fract(an)-.5)*2.,L=length(e),g0=.58+.36*h(i),w=.16+.5*h(i+7.),m=step(1.-n*.55,h(i+3.))*step(g0,L)*step(f,w*min(1.,(L-g0)*3.))*step(L,g0+.25+.6*h(i+11.));vec3 lc=h(i+5.)<.45?nc*.8:h(i+5.)<.8?vec3(.62):vec3(.01);c=mix(c,lc,m*min(1.,n*1.1)*.85);}
        c=aces(max(c,vec3(0.)));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,c));
        if(a>0.){vec2 cc=u-.5;float z=dot(cc,cc);l=dot(c,vec3(.3,.59,.11));float st=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));vec3 y=mix(vec3(l),c,mix(.62,1.05,smoothstep(.22,.55,st)));y=mix(y*vec3(.90,.97,.95),y*vec3(1.05,1.,.90),smoothstep(.10,.70,l));y=y*y*(3.-2.*y)*.32+y*.68;y=y*.95+vec3(.018,.019,.018)+c*vec3(1.,.86,.55)*.05;
          float gr=h2(floor(u*r)+fract(tm)*vec2(91.7,37.3))-.5;y+=gr*mix(.085,.04,smoothstep(0.,.6,l))*vec3(1.,.96,.86)*max(1.,a);y*=1.-.26*smoothstep(.13,.52,z);c=mix(c,y,min(a,1.));}
        gl_FragColor=vec4(c,1.);}`);
    this.bloom = true; this.VP = new THREE.Matrix4();
  }
  // w,h: tuvalin piksel ölçüsü. s: sahnenin iç çözünürlük çarpanı
  size(w, h, s, samples, bloom) { const W = Math.max(4, w * s | 0), H = Math.max(4, h * s | 0); this.bloom = bloom; if (this.rt.samples !== samples) { this.rt.samples = samples; this.rt.dispose(); } this.rt.setSize(W, H); this.st.setSize(W, H); this.d4.setSize(W >> 2, H >> 2); this.a.setSize(W >> 3, H >> 3); this.b.setSize(W >> 3, H >> 3); this.u.as.value = w / h; this.u.r.value.set(w, h).multiplyScalar(.6); }
  pass(q, from, to, x, y) { const U = q.material.uniforms; U.t.value = from.texture; if (U.p) U.p.value.set(x, y); this.r.setRenderTarget(to); q.render(this.r); }
  render(scene, cam) {
    const r = this.r, tm = r.toneMapping, ac = r.autoClear; r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); let img = this.rt;
    if (this.smoke.enabled) { this.smoke.src = this.rt; this.smoke.render(r, this.st, null); img = this.st; }
    this.pass(this.down, img, this.d4, 1 / this.rt.width, 1 / this.rt.height); this.VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.bloom) { const w = this.a.width, h = this.a.height; this.pass(this.thr, this.d4, this.a, .5 / this.d4.width, .5 / this.d4.height); this.pass(this.blur, this.a, this.b, 1 / w, 0); this.pass(this.blur, this.b, this.a, 0, 1 / h); }
    this.u.g.value = this.a.texture; this.u.bl.value = this.bloom ? .85 : 0; this.pass(this.out, img, null, 0, 0); r.toneMapping = tm; r.autoClear = ac;
  }
}
