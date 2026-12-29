import {CARS,newBuild,spec,why} from '../../site/js/data.js'; import {Car,noInput,measure,collide} from '../../site/js/physics.js'; import {buildRoute,world,Driver,locate} from '../../site/js/track.js';
const dt=1/120; const race={engine:3,turbo:3,gearbox:3,tires:3,susp:3,brakes:3,weight:3,nitro:3,rimSize:2};
for(const id in CARS)for(const [n,o] of [['stok',{}],['yaris',race]]){const sp=spec(id,{...newBuild(id),...o}),m=measure(sp);
 // brake 100-0
 let c=new Car(sp),i=noInput();c.vx=27.8;i.brake=1;let d=0;while(c.u>.5||d===0){c.step(i,dt);d+=c.speed*dt;if(d>200)break}
 // steady corner
 c=new Car(sp);c.vx=18;i=noInput();i.steer=.6;let maxb=0;for(let t=0;t<3;t+=dt){i.throttle=.4;c.step(i,dt);maxb=Math.max(maxb,Math.abs(c.beta))}const rate=c.r*c.speed/9.81;
 // full steer full throttle: spins?
 c=new Car(sp);c.vx=20;i=noInput();i.steer=1;i.throttle=1;let mb2=0;for(let t=0;t<4;t+=dt){c.step(i,dt);mb2=Math.max(mb2,Math.abs(c.beta))}
 // drift: handbrake .5s then throttle+steer
 c=new Car(sp);c.vx=20;i=noInput();i.steer=1;i.throttle=1;i.hand=true;let log=[];for(let t=0;t<4;t+=dt){if(t>.5){i.hand=false;i.steer=.55}c.step(i,dt);if(Math.abs(t%.5)<dt)log.push((c.beta*57.3).toFixed(0)+'/'+c.speed.toFixed(0))}
 // release recovery
 i.steer=0;i.throttle=1;let rec=0;while(Math.abs(c.beta)>.05&&rec<5){c.step(i,dt);rec+=dt}
 console.log(id,n,'0-100',m.t100.toFixed(1),'top',m.top.toFixed(0),'fren',d.toFixed(0)+'m','lat g',rate.toFixed(2),'b',(maxb*57).toFixed(0),'| tamgaz b',(mb2*57).toFixed(0),'| drift',log.join(' '),'rec',rec.toFixed(1))}
for(const r of ['merkez','halic','liman','drag']){const rt=buildRoute(r),rects=world(rt.caps);console.log(r,'len',rt.len.toFixed(0),'bariyer',rt.caps.length,'start',rt.pts[rt.start].x,rt.pts[rt.start].z);
 for(const id in CARS)for(const [n,o,sk] of [['stok',{},.92],['yaris',race,1]]){const c=new Car(spec(id,{...newBuild(id),...o})),D=new Driver(rt,sk,0),i=noInput(),p=rt.pts[rt.start];c.reset(p.x,p.z,Math.atan2(p.tz,p.tx));let t=0,prog=0,li=rt.start,hits=0,res=0,vm=0,air=0,where=[];const goal=rt.open?201:rt.pts.length*2;
  const rs=c.reset.bind(c);c.reset=(...a)=>{res++;where.push('T'+D.i);return rs(...a)};
  while(prog<goal&&t<200){D.think(c,i,dt,[c]);c.step(i,dt,rects);t+=dt;vm=Math.max(vm,c.speed);if(c.air)air+=dt;if(c.hit>2&&!c._h){hits++;c._h=1;where.push(D.i)}if(c.hit<.5)c._h=0;let l=D.i-li;if(!rt.open){if(l<-rt.pts.length/2)l+=rt.pts.length;if(l>rt.pts.length/2)l-=rt.pts.length}prog+=l;li=D.i}
  console.log('  ',id,n,'süre',t.toFixed(1),'çarpma',hits,'takılma',res,'max',(vm*3.6).toFixed(0),'hava',air.toFixed(2),where.join())}}
