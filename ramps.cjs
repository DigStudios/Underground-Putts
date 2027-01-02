"use strict";
const assert=require("node:assert/strict"),sim=require("../sim.js");
const game=sim(),legacy=sim(false,11);
let count=0,holes=0;
for(let i=0;i<45;i++){
 const h=game.course(i%9,0,Math.floor(i/9));
 if(!h.pipes)continue;
 holes++;
 legacy.course(i%9,0,Math.floor(i/9));
 h.pipes.forEach((o,j)=>{
   count++;
   assert.equal(game.height(o.x,o.base),0);
   assert.equal(legacy.height(o.x,o.lip),0);
   const y=game.height(o.x,o.lip);
   assert(y>2.1&&y<2.3);
   assert(game.height(o.x,o.base-o.run*.5)<y*.5);
   const near=h.platforms[j+1][0][1],far=h.platforms[j+1][4][1];
   assert.equal(game.height(o.target,near),0);
   const z=j?o.lip+Math.min(12,(h.platforms[j][0][1]-o.lip)*.68):0;
   const p={x:o.x,y:0,z,st:0};
   const power=j?.90:([27,32,44].includes(i)?.94:.90);
   game.clock(0);
   game.hit(p,Math.atan2(o.target-o.x,z-near+3),power);
   let rising=false,air=false,landed=false;
   while(p.moving&&!p.out&&p.time<20){
     game.step(p,12,true);
     if(p.z<o.base&&p.z>o.lip&&!p.air&&game.height(p.x,p.z)>.4)rising=true;
     if(p.z<o.lip&&p.z>near&&p.air&&p.jumped&&p.y>y)air=true;
     if(p.z<near&&!p.air)landed=true;
   }
   assert(rising&&air&&landed&&!p.out&&p.z<=near&&p.z>=far,h.name+" #"+(j+1));
 });
}
assert.equal(holes,9);assert.equal(count,19);
game.course(1,0,3);
function trial(power){
 game.clock(0);
 const p={x:0,y:0,z:0,st:0};
 game.hit(p,0,power);
 let furthest=0,firstContact=null,previous=0;
 while(p.moving&&!p.out&&p.time<20){
   const before=p.vy;
   game.step(p,6,true);
   furthest=Math.max(furthest,-p.z);
   if(p.z<-22&&before<0&&p.vy>=0&&firstContact===null){
     firstContact=-p.z;
     assert(-p.vz>.8*previous,"Carry horizontal speed across impact");
   }
   previous=-p.vz;
 }
 return {p,firstContact,furthest};
}
const weak=trial(.65),short=trial(.75),good=trial(.85),hard=trial(1);
assert(weak.furthest>9&&weak.furthest<15&&-weak.p.z<weak.furthest-1);
assert(short.p.out&&short.furthest<22);
assert(good.firstContact>22&&!good.p.out&&-good.p.z>good.firstContact+4);
assert(hard.firstContact>good.firstContact&&hard.p.out);
console.log("All 19 curved ramps tested, including rollback, missed landings, follow-through, roll-off and legacy timing.");
