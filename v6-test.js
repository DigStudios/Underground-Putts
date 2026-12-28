// Both routes must be usable, even if the best solver line skips one side.
const assert=require('node:assert/strict');
const sim=require('./sim')();
const routes=[
  [.69,0,[[.536096,.48],[-.006062,.4],[-.534685,.48]]],
  [.75,0,[[-.59204,.5],[.015949,.41],[.604674,.5]]],
  [.69,1,[[.593477,.52],[-.010795,.43],[-.604283,.52]]],
  [.72,0,[[-.517649,.5],[.009516,.42],[.525713,.5]]]
];
function run(h,shots,time,wide){
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,done:false,st:0};
  let crossed=false, bounced=false;
  for(const [a,pw] of shots){
    sim.hit(p,a,pw);
    for(let t=0;t<1300&&p.moving;t++){
      sim.clock(time);sim.step(p);time+=1/60;
      if(p.vz>1&&p.z>-5)bounced=true;
      if(Math.abs(p.z+h.fork.length/2)<.1){
        const u=h.fork.side*p.x;
        assert.ok(wide?u>h.fork.width-3.2:Math.abs(u)<h.fork.gap,h.name);
        crossed=true;
      }
    }
    assert.ok(!p.moving&&!p.lastHazard,h.name);
  }
  assert.equal(p.st,shots.length);
  return {crossed,bounced,result:p.outcome};
}
for(const [c,[power,time,bypass]] of routes.entries()){
  const h=sim.course(c===1?1:4,0,c);
  for(const wide of [false,true]){
    const result=run(h,wide?bypass:[[0,power]],wide?0:time,wide);
    assert.ok(result.crossed,h.name);
    assert.equal(result.result,"holed",h.name);
  }
  if(c===1||c===2){
    const hit=run(h,[[0,power]],c===1?.6:0,false);
    assert.ok(hit.bounced&&!hit.crossed,h.name);
  }
  console.log(h.name,"direct and bypass passed");
}
let carts=0, holes=0;
for(let i=0;i<9;i++){
  const h=sim.course(i,0,1), tracks=h.obs.filter(o=>o.k==="m");
  if(tracks.length) holes++;
  for(const o of tracks){
    carts++;
    for(const u of [-1,0,1])assert.equal(sim.height(o.x+u*o.rx,o.z+u*o.rz),0);
  }
}
assert.equal(carts,8);assert.equal(holes,7);
console.log("Eight level cart crossings across seven holes and timed block checks passed.");

const split=sim.course(1,0,1);
const results=[];
for(const steps of [12,1]){
  const outcomes=[];
  for(let n=0;n<32;n++){
    const p={x:0,z:0,y:0,vx:0,vy:0,vz:0,st:0,done:false};
    sim.hit(p,0,.8);
    for(let t=0;t<15000&&p.moving;t+=steps){
      sim.clock(n*.12+t/720);sim.step(p,steps);
    }
    assert.ok(!p.moving && Number.isFinite(p.z));
    const o=split.obs[0];
    assert.ok(Math.abs(p.z-o.z)>.29+sim.BALL);
    outcomes.push(p.outcome==="holed"?1:0);
  }
  assert.ok(outcomes.includes(0)&&outcomes.includes(1));
  console.log("32 release phases at",720/steps,"clock updates/s yielded",outcomes.reduce((a,b)=>a+b),"aces");
  results.push(outcomes);
}
const changed=results[0].filter((r,i)=>r!==results[1][i]).length;
assert.equal(changed,0,"cart timing depends on step grouping");
console.log("All 32 outcomes agree with 1 or 12 physics substeps per call.");
