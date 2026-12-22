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

assert.equal(h.name,"Crystal Hollow");
assert.equal(h.par,2);
assert.deepEqual(sim.course(8,773),h);
assert.equal(h.hills.length+h.hz.length,0);
for(let z=-12;z<=1;z+=.25) assert.equal(sim.height(0,z),0);
const short=shot(0,0,0,.45);
assert(!short.back && !short.p.done && short.peak===0 && short.p.z>-8.1);
assert.deepEqual(short,shot(0,0,0,.45));
assert(shot(0,0,0,.52).p.done);
console.log("PASS repeatable flat course, short roll and controlled ace");

const putt=(x,s)=>shot(x,h.cup.z+.5,0,.2,false,s);
const soft=putt(0,1), rim=putt(.05,2.6), miss=putt(.09,2.6), fast=putt(0,5);
assert(soft.p.done && soft.depth<-.4);
assert(rim.impact && rim.p.done);
assert(!miss.p.done && miss.cross && miss.impact);
assert(!fast.p.done && fast.below && fast.cross && fast.p.z<h.cup.z-.75);
assert(fast.peak<h.railHeight);
console.log("PASS drop, back-rim save, glancing lip-out and straight overshoot");

const hit=(a,power,isLob=false,x=0,z=-3)=>{
  const p={x,z,st:0,done:false};
  sim.hit(p,a,power,isLob);
  return p;
};
const bank=hit(Math.PI/3,.6), mirror=hit(-Math.PI/3,.6);
const start=Math.hypot(bank.vx,bank.vz);
for(let i=0;i<60 && bank.vx>0;i++){
  sim.step(bank);sim.step(mirror);
  assert(bank.x<=1.68-sim.BALL+1e-5);
  assert(Math.abs(bank.x+mirror.x)<1e-6 && Math.abs(bank.z-mirror.z)<1e-6);
}
assert(bank.vx<0 && bank.vz<0 && Math.hypot(bank.vx,bank.vz)<start);
const normal=hit(Math.PI/2,1);
sim.step(normal,104);
assert(normal.vx<0 && Math.abs(normal.vz)<1e-6);
console.log("PASS normal and mirrored glancing banks at the visible cushion");

const flight=shot(0,0,0,.4,true);
assert(flight.peak>.42 && flight.p.st===1 && flight.p.z<-3 && flight.p.y===0);
const out=shot(.2,-3,Math.PI/2,1,true);
assert(out.peak>h.railHeight && out.p.st===1 && out.p.x===.2 && out.p.z===-3 && out.p.y===0);
const skim=hit(Math.PI/2,.5,true,1.5);
skim.y=h.railHeight-.05;skim.vy=-.1;
sim.step(skim,24);
assert(skim.vy>0 && skim.vx<2);
console.log("PASS lob landing, high lob out of bounds and rail-top deflection");

for(let i=0;i<36;i++){
  const a=i*Math.PI/18;
  const {p}=shot(0,0,a,1);
  for(const r of h.rails){
    const x=p.x-r.x,z=p.z-r.z;
    const s=Math.max(0,Math.min(r.len,x*r.tx+z*r.tz));
    assert(Math.hypot(x-r.tx*s,z-r.tz*s)>=sim.BALL-1e-5);
  }
  assert(Math.abs(p.x)<h.hw && p.z<h.zmax && p.z>h.zmin);
  assert(p.st===1 && Math.hypot(p.x,p.z)>1e-5);
}
console.log("PASS 36 full-power directions settled without a reset or rail overlap");
