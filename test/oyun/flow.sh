cd /home/claude/game
FF='window.__nodraw=1;const T=(s,f)=>{for(let i=0;i<s*60;i++){if(f&&f()===false)return i/60;__g.tick(1/60,i/60)}return s};const E=(c,d)=>dispatchEvent(new KeyboardEvent(d?"keydown":"keyup",{code:c}));const auto=()=>{const m=__g.R.me;m.auto||=null;};'
AUTO='const {Driver}=await import("/js/track.js");const bot=()=>{const r=__g.R,o=r.me;r.bot||=new Driver(r.rt,1.02,0);const i={};r.bot.think(o.car,i,1/60,r.cars.map(c=>c.car));E("KeyW",i.throttle);E("KeyS",i.brake);E("KeyA",i.steer<-.12);E("KeyD",i.steer>.12);E("ShiftLeft",i.nitro);return __g.mode==="race"};'
node test/shot.mjs index.html /tmp/f \
"$FF document.getElementById('start').click();T(.1);const q=s=>document.querySelector(s),L=[];const cl=(g,c)=>{q('#gtabs [data-g='+g+'], #cats [data-g='+g+']').click();q('#cats [data-c='+c+']').click()};L.push(['ekran',__g.gkey]);q('#pickcar').click();const opt=i=>q('#opts [data-i=\"'+i+'\"]').click();
cl('perf','turbo');opt(3);L.push(['turbo3 uyumsuz',q('#buy').disabled,q('#buy').textContent]);opt(1);q('#buy').click();L.push(['turbo1 alindi',__g.sv.cash,__g.sv.builds.volken.turbo]);cl('perf','engine');opt(2);L.push(['para yetmez',q('#buy').disabled,q('#buy').textContent]);opt(1);q('#buy').click();L.push([__g.sv.cash]);opt(0);L.push(['geri dön',q('#buy').textContent]);q('#buy').click();opt(1);L.push(['sahip',q('#buy').textContent]);q('#buy').click();cl('body','spoiler');opt(4);L.push(['sedan tavan',q('#buy').disabled]);L.push([JSON.parse(localStorage['gece-hatti-1']).builds.volken.turbo,__g.sv.cash]);window.__nodraw=0;__g.draw();return L" \
"$FF $AUTO const O=[];for(const [k,d] of [['merkez',0],['liman',1],['drag',0],['halic',2]]){__g.setEv(k,d);const c0=__g.sv.cash;__g.startRace(k);const t=T(260,bot);O.push([k,d,t.toFixed(0),document.getElementById('rt').textContent,document.getElementById('rb').innerText.replace(/\\s+/g,' '),__g.sv.cash-c0]);E('ShiftLeft',0)}window.__nodraw=0;__g.draw();return O" \
"$FF __g.startRace('drift');E('KeyW',1);const r=__g.R;let n=0;T(100,()=>{n++;const p=r.rt.pts[(r.me.li+9)%r.rt.pts.length],c=r.me.car;let e=Math.atan2(p.z-c.z,p.x-c.x)-c.h;e=Math.atan2(Math.sin(e),Math.cos(e));E('KeyD',e>.12);E('KeyA',e<-.12);E('Space',Math.abs(e)>.3&&!c.drift);return __g.mode==='race'});E('Space',0);E('KeyW',0);E('KeyD',0);E('KeyA',0);window.__nodraw=0;__g.draw();return document.getElementById('rb').innerText" \
"document.querySelector('#rg').click();const k=__g.gkey;document.querySelector('#race').click();__g.tick(.016,0);return ['garaj',k]" \
"$FF document.querySelector('#go').click();E('KeyW',1);T(6.5);E('Escape',1);T(.02);window.__nodraw=0;__g.draw();return [__g.mode]" \
"$FF document.querySelector('#resume').click();E('KeyW',1);T(3.2);window.__nodraw=0;__g.renderer.info.autoReset=false;__g.renderer.info.reset();__g.draw();const i=__g.renderer.info.render;return ['calls',i.calls,'tris',i.triangles,__g.R.me.car.speed]"
python3 -c "
from PIL import Image
o=Image.new('RGB',(1280,1080))
for i in range(6): o.paste(Image.open(f'/tmp/f{i}.png').resize((640,360)),((i%2)*640,(i//2)*360))
o.save('/tmp/ff.png')"
