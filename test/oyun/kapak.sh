# paylaşım görseli: test/kapak.sh sahil "[.2,-1.0,0.42],[3.3,-.9,.30],[6.5,-.2,.16]" "-.2,-8.6" "3.0,0" .7 40 1.85  → /tmp/kapak0.png, sonra site/img/kapak.jpg (1200x630)
cd /home/claude/game; SIZE=1200x630 node test/shot.mjs index.html "${OUT:-/tmp/kapak}" "
window.__nodraw=1;const {newBuild}=await import('/js/data.js'),{buildCar}=await import('/js/carmesh.js'),{LOTS,lotXZ,ground}=await import('/js/map.js');
__g.sv.dirt=1;__g.startRace('free');for(let i=0;i<30;i++)__g.tick(1/60,i/60);
const l=LOTS.find(q=>q.id==='${1:-sahil}'),C=[['tenkai',{front:2,rear:1,skirt:1,wide:2,spoiler:3,rim:2,rimSize:2,susp:3,camber:1,paint:'#0f4fa8',finish:3,rimColor:'#f2f4f3',neon:1,neonColor:'#19d3ff',plate:'34 GC 034',hood:2}],['volken',{front:2,rear:2,skirt:2,wide:2,spoiler:2,rim:3,rimSize:2,susp:3,camber:1,paint:'#d9d8d2',rimColor:'#ffb400',plate:'34 GECE 34',hood:1,vinyl:2,vinylColor:'#b3122a'}],['ardeno',{front:2,rear:2,skirt:2,wide:2,spoiler:3,rim:2,rimSize:2,susp:3,paint:'#b3122a',finish:3,rimColor:'#0b0d0f',hood:2,plate:'35 ECE 17'}]];
const G=[${2:-[0,-1.5,0.1],[3.3,-.4,-.05],[6.7,.8,-.2]}];const S=__g.city;
// oyuncunun ve buluşmanın kendi arabalarını kaldır
for(const q of [...__g.R.party,...__g.R.cars])q.mesh.root.visible=false;__g.R.ol.g.visible=false;
C.forEach(([id,o],i)=>{const m=buildCar(id,{...newBuild(id),...o});const [u,v,a]=G[i],[x,z]=lotXZ(l,u,v);m.root.position.set(x,ground(x,z,l.y),z);m.root.rotation.y=-(l.a-Math.PI/2+a);m.root.traverse(q=>{if(q.isMesh)q.castShadow=true});S.add(m.root)});
const cam=__g.cam,P=(u,v)=>lotXZ(l,u,v),[cx,cz]=P(${3:--1.6,-9.4}),[tx,tz]=P(${4:-.2,0}),y=ground(cx,cz,l.y);cam.position.set(cx,y+${5:-1.0},cz);cam.fov=${6:-46};cam.aspect=1200/630;cam.updateProjectionMatrix();cam.lookAt(tx,y+${7:-1.5},tz);cam.updateMatrixWorld();__g.R.gy=y;
__g.life&&0;__g.renderer.setPixelRatio(1);document.querySelectorAll('.ui,#toast,.on-hud').forEach(e=>e.style.visibility='hidden');document.querySelectorAll('#online *').forEach(e=>e.style.visibility='hidden');__g.city.userData.tick(1);window.__nodraw=0;__g.draw();
const d=document.createElement('div');d.className='marka';d.style.cssText='position:fixed;left:52px;top:52px;font-size:216px';d.innerHTML='<svg><use href=\"#yazi\"/></svg><span class=serit></span>';document.body.append(d);"
