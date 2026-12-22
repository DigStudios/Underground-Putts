// Deterministic fixtures. Only the test sim's own returned course is edited.
const assert=require("node:assert/strict");
const sim=require("./sim")();
let h=sim.course(0,0);
function shot(x,z,angle,power,vertical=false,speed=0) {
  const p={x,z,st:0,done:false,name:"Test"};
  sim.hit(p,angle,power,vertical);
  if(speed) p.vz=-speed;
  let front=z,back=false,cross=false,below=false,impact=false,depth=0,peak=0;
  for(let i=0;i<1500 && p.moving;i++) {
    sim.step(p);
    assert(Number.isFinite(p.x+p.y+p.z+p.vx+p.vy+p.vz));
    front=Math.min(front,p.z); peak=Math.max(peak,p.y+sim.height(p.x,p.z));
    depth=Math.min(depth,p.y);
    if(p.z<h.cup.z) cross=true;
    if(p.vz>.05) back=true;
    if(p.cup && p.y<-.001) below=true;
    if(cross && below && p.vz>.1) impact=true;
    if(p.done && p.st<8) assert(p.y<=-2*sim.BALL);
  }
  assert(!p.moving,"did not settle "+JSON.stringify(p));
  return {p,front,back,cross,below,impact,depth,peak};
}
const aim=Math.atan2(h.cup.x,h.len);
const weak=shot(0,0,aim,.5);
assert(weak.back && weak.p.z-weak.front>2 && weak.peak>.5);
assert.deepEqual(weak,shot(0,0,aim,.5));
const strong=shot(0,0,aim,.56);
assert(strong.front<-20);
console.log("PASS repeatable climb and rollback", (weak.p.z-weak.front).toFixed(2),"m, and crest clearance");
h.hills=[]; h.hz=[]; h.cup.x=0;
const putt=(x,s)=>shot(x,h.cup.z+.5,0,.2,false,s);
const soft=putt(0,1), rim=putt(.09,2.6), miss=putt(.25,2.6), fast=putt(0,6);
assert(soft.p.done && soft.depth<-.4);
assert(rim.impact && rim.p.done);
assert(!miss.p.done && miss.cross);
assert(!fast.p.done && fast.below && fast.cross && fast.p.z<h.cup.z);
console.log("PASS drop, rim rebound into cup, glancing miss, straight overshoot");
h.hz=[{x:0,z:-2,R:1,t:"water"}];
const wet=shot(0,0,0,.4);
assert(wet.p.st===2 && wet.p.z===0);
const flight=shot(0,0,0,.4,true);
assert(flight.peak>1 && flight.p.st===1 && flight.p.z<-3);
h.hz[0].t="sand";
assert(shot(0,0,0,.4).p.z>-4);
console.log("PASS water/reset, lob clearance and sand");
for(let seed of [0,10007,20014,30021,653422]) for(let i=0;i<9;i++) {
  h=sim.course(i,seed);
  assert.equal(sim.height(h.cup.x,h.cup.z),0);
  assert.equal(sim.height(0,0),0);
  shot(0,0,Math.atan2(h.cup.x,h.len),.36+.071*i,i%3===1);
}
console.log("PASS 45 course and shot fixtures");
