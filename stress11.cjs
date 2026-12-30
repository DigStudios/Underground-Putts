const assert=require("node:assert/strict"),sim=require("./sim")();
let seed=7729,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let n=0,aces=0,hazards=0,bank=0;
for(let k=0;k<54;k++){
 const c=k<36?Math.floor(k/9):k<45?3:0;
 const h=sim.course(k%9,0,c,8,k<36?"classic":k<45?"champion":"reverse");
 for(let j=0;j<185+(k<10);j++){
  const p={...h.tee,y:0,st:0},start=random()*5;
  sim.hit(p,(random()-.5)*2.6,.04+.96*random(),random()*2-1,random());
  for(let i=0;i<1500&&p.moving;i++){sim.clock(start+i/60);sim.step(p)}
  assert(!p.moving&&[p.x,p.y,p.z].every(Number.isFinite),[k,j,p.x,p.y,p.z]);
  n++;if(p.lastHazard)hazards++;if(p.banks)bank++;if(p.done)aces++;
 }
 if(k%9===8)console.log(k+1,"layouts",n,"settled");
}
assert.equal(n,10000);console.log({n,aces,hazards,bank})