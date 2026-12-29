import {CARS,newBuild,pack,unpack,style} from '../../site/js/data.js';import assert from 'assert';
const b={...newBuild('miravel'),front:2,spoiler:5,plate:'34 ŞĞ 77',paint:'#ff4d12'},c=pack('miravel',b,'Çağrı <b>'),u=unpack(c);assert.equal(u.id,'miravel');assert.equal(u.owner,'Çağrı b');assert.deepEqual({...u.b},{...b});
for(const x of ['','GH1.','GH1.'+'A'.repeat(50),null,'GH1.'+btoa(JSON.stringify(['__proto__','a','1','2','3'])),c.slice(0,-9)])assert.equal(unpack(x),null);
const bad={...newBuild('volken'),spoiler:5,turbo:3};const v=unpack(pack('volken',bad,'x'));assert.equal(v.b.spoiler,0);assert.equal(v.b.turbo,0);console.log('paylaşım kodu tamam',c.length,'karakter, tarz',style(b));
