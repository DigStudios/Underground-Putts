// Reference shots found by caves-test.js, in radians and normalized power.
// Re-run all routes against the live simulation to detect physics regressions.
const assert=require("node:assert/strict");
const sim=require("./sim")();
const routes=[[3,0,[[-0.04,1],[0.7,1]]],[0,0,[[3.141592653589793,1]]],[0,1,[[0.1,1]]],[0,2,[[-2.039999999999999,0.85]]],[0,3,[[0.8200000000000006,1]]],[0,4,[[3.141592653589793,1]]],[0,5,[[2.580000000000001,1],[-0.8080567703238083,0.55]]],[0,6,[[-2.92,1],[2.941021539927894,0.55]]],[0,7,[[0,1]]],[0,8,[[2.3600000000000008,1],[-2.5412503393813433,0.55]]],[3,1,[[0.1,1],[0.0215883224271214,1]]],[3,2,[[0.38000000000000067,0.85],[-0.32942711970123234,0.4]]],[3,3,[[-3.005,1],[-0.2694002638956235,0.85]]],[3,4,[[-0.7,1],[-2.7934187453618167,0.55]]],[3,5,[[-0.05999999999999936,1],[0.3280183458207834,0.4]]],[3,6,[[-0.27999999999999936,0.7],[-0.6187420791577883,0.85]]],[3,7,[[-0.49999999999999933,1],[-0.3383827025937586,0.4]]],[3,8,[[2.800000000000001,0.85],[0.8200000000000006,1],[-0.0846035032552797,0.55]]]];
const completed=new Set();
for(const [c,i,shots] of routes){
  const h=sim.course(i,0,c,8,c?"champion":"reverse");
  const p={...h.tee,y:0,vx:0,vy:0,vz:0,st:0,done:false};
  let elapsed=0;
  for(const [angle,power] of shots){
    assert.ok(!p.done);
    sim.hit(p,angle,power);
    for(let t=0;t<1500&&p.moving;t++){
      sim.clock(elapsed+t/60);
      sim.step(p);
      if(!p.moving)elapsed+=(t+1)/60;
    }
    assert.ok(!p.moving);
  }
  assert.equal(p.outcome,"holed",h.name);
  assert.equal(p.st,shots.length);
  completed.add(c+"-"+i);
}
assert.equal(completed.size,18);
console.log("Verified all 18 reverse and Championship routes in the current simulation");
