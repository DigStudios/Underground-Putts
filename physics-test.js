const assert=require("node:assert/strict"),create=require("./sim");
const sim=create(),other=create();
const ball=()=>({x:0,y:0,z:0,st:0});
function play(s,a,power,type){
 const p=ball();
 s.hit(p,a,power,type);
 let peak=0,bounced=false,dx=p.vx;
 for(let t=0;t<2300&&p.moving;t++){
   s.step(p);peak=Math.max(peak,p.y);
   if(dx*p.vx<0)bounced=true;
   assert(Number.isFinite(p.x+p.y+p.z));
 }
 assert(!p.moving);assert.equal(p.st,1);
 return {p,peak,bounced};
}
sim.course(0);other.course(0);
assert(play(sim,0,.53,"roll").p.y<-.26);
assert(play(sim,.8,.72,"roll").bounced);
const lob=play(sim,0,.64,"lob");
assert(lob.peak>.55);
assert.deepEqual(lob,play(other,0,.64,"lob"));
const wide=play(sim,Math.PI/2,1,"lob").p;
assert(wide.reset && wide.x===0 && wide.z===0);
sim.course(0,0,0,{limit:1});
const pick=play(sim,0,.2,"roll").p;
assert(pick.done && pick.y===0);
assert(!play(other,0,.2,"roll").p.done,"room isolation");
sim.course(0,0,0,{mode:"party",modifier:"ice"});
const ice=play(sim,0,.32,"roll");
other.course(0);
const standard=play(other,0,.32,"roll");
assert(ice.p.z<standard.p.z-1,"Ice should carry a short shot farther");
console.log("PASS Ice resistance");
console.log("PASS launch, bank, lob flight, reset, pickup, isolation and deterministic motion");
