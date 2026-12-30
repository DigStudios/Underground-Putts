// Verify the physical jump footprint independently of the art and planner.
const assert=require("node:assert/strict"),sim=require("./sim")();
let count=0,checks=0,par=0;
const tips=new Set();
for(let i=0;i<9;i++){
  const h=sim.course(i,0,3);par+=h.par;
  const tip=h.tip||h.fork?.tip;
  assert.ok(tip);tips.add(tip);
  for(const o of h.obs.filter(x=>x.k==="ramp")){
    count++;
    for(const dx of [0,-o.half+.001,o.half-.001,-o.half-.001,o.half+.001]){
      const p={x:o.x+dx*o.rx-.001*o.fx,z:o.z+dx*o.rz-.001*o.fz,y:0,st:0};
      sim.hit(p,Math.atan2(o.fx,-o.fz),.7);sim.step(p,1);
      assert.equal(p.vy>1,Math.abs(dx)<=o.half,h.name+" offset "+dx);checks++;
    }
  }
}
assert.equal(count,8);assert.equal(tips.size,9);assert.equal(par,37);
console.log(checks,"jump boundary checks, 9 individual tips and Expert par",par,"passed");
sim.course(0,0,0);
for(let n=900;n<=1000;n++){
  const p={x:0,y:0,z:0,st:0};
  sim.hit(p,0,n/1000);
  for(let j=0;j<1500&&p.moving;j++){sim.clock(j/60);sim.step(p)}
  assert.ok(!p.moving&&!p.done,"overpowered ace "+n/10);
}
console.log("101 straight shots from 90 to 100 percent settled without an ace");
