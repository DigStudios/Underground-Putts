const assert=require("node:assert/strict");
const sim=require("./sim")();
function play(power,{x=0,z=0,a=0,st=0,start=0}={}){
  const p={x,z,y:0,vx:0,vy:0,vz:0,st,done:false};
  sim.hit(p,a,power);
  for(let i=0;i<1500&&p.moving;i++){
    sim.clock(start+i/60);
    sim.step(p);
    assert.ok(Number.isFinite(p.x+p.y+p.z+p.vx+p.vz));
  }
  assert.ok(!p.moving);
  return p;
}
let attempts=0, patches=0;
for(let c=0;c<4;c++)for(let i=0;i<9;i++){
  const h=sim.course(i,0,c);
  if(h.patch){
    patches++;
    assert.equal(sim.surface(h.patch),h.patch.kind);
    assert.equal(sim.surface({x:0,z:0}),"green");
  }
  for(const power of [.35,.6,1]){
    play(power);
    attempts++;
  }
}
assert.equal(patches,12);
console.log(attempts,"settled opening shots, 12 surface zones passed");
sim.course(0,0,0,6);
const missed=play(.1,{st:5});
assert.equal(missed.outcome,"limit");
assert.equal(sim.score(missed),7);
assert.equal(sim.score({outcome:"timeout",st:0}),7);
const final=play(.21,{z:-9.6,st:5});
assert.equal(final.outcome,"holed");
assert.equal(sim.score(final),6);
const h=sim.course(0,0,3);
const lava=h.obs.find(o=>o.k==="h");
const reset=play(.4,{x:lava.x,z:lava.z+1});
assert.equal(reset.st,1);
assert.equal(reset.z,lava.z+1);
assert.ok(reset.lastHazard);
console.log("Stroke cap, timeout, last-stroke finish and lava reset passed.");
sim.course(0,0,0);
const direct=[];
for(let pct=4;pct<=100;pct++){
  const p=play(pct/100);
  if(p.outcome==="holed")direct.push(pct);
}
console.log("Crystal Hollow, straight successful powers",direct.join(", "));
assert.ok(direct.includes(55));
assert.ok(!direct.some(p=>p>=90),"Powering through the cup should not reward a backstop rebound");
