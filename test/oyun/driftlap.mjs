import {newBuild,spec} from '../../site/js/data.js';import {Car,noInput} from '../../site/js/physics.js';import {buildRoute,blocks,walls,locate} from '../../site/js/track.js';
const rt=buildRoute('merkez'),rects=[...blocks,...walls,...rt.rects],N=rt.pts.length,dt=1/120;
for(const id of ['volken','miravel','ardeno'])for(const v0 of [13,16,19]){const c=new Car(spec(id,newBuild(id))),i=noInput(),p=rt.pts[rt.start];c.reset(p.x,p.z,Math.atan2(p.tz,p.tx));let li=rt.start,score=0,chain=0,ct=0,mult=1,hits=0,h=0,dtme=0,st=0;
 for(let t=0;t<75;t+=dt){li=locate(rt,c.x,c.z,li).i;const at=k=>rt.pts[(li+k)%N],turn=k=>{const a=at(0),b=at(k);return Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)};
  const q=at(5),dir=Math.atan2(c.vz,c.vx),mv=c.speed>3?dir:c.h;let e=Math.atan2(q.z-c.z,q.x-c.x)-mv;e=Math.atan2(Math.sin(e),Math.cos(e));const near=Math.abs(turn(12))>.5,far=Math.abs(turn(22))>.5;
  i.brake=far&&!c.dr&&c.speed>v0+1?1:0;i.throttle=i.brake?0:1;let want=c.dr?Math.max(-1,Math.min(1,e*3.2)):Math.max(-1,Math.min(1,e*2.2));st+=Math.max(-5*dt,Math.min(5*dt,want-st));i.steer=st;i.hand=near&&!c.drift&&Math.abs(e)>.12&&c.speed>8;c.step(i,dt,rects);
  if(c.hit>3&&!h){hits++;h=1}if(c.hit<1)h=0;const a=Math.abs(c.beta);if(c.drift&&a>.2){chain+=c.speed*a*dt*26*mult;ct=1.1;mult=Math.min(5,mult+dt*.35);dtme+=dt}else if(ct>0&&(ct-=dt)<=0){score+=chain;chain=0;mult=1}if(c.hit>3){chain=0;mult=1}}
 console.log(id,'giriş',v0*3.6|0,'km/sa puan',(score+chain).toFixed(0),'drift sn',dtme.toFixed(0),'çarpma',hits)}
