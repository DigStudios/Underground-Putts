"use strict"
const assert=require("node:assert/strict")
const sim=require("../sim.js")
const game=sim()
assert.equal(game.BALL,.0637*2.5*.875)
assert.equal(sim(false,8).BALL,.0637*2.5)
assert.equal(sim(false,6).BALL,.0637)
const ball=(x,z)=>({x,z,st:0,y:0})
const previous=sim(false,10)
for(let course=0;course<5;course++)for(let hole=0;hole<9;hole++){
 const rates=g=>Array.from(g.course(hole,0,course).obs).filter(o=>o.k==="R").map(o=>o.rate)
 const oldRates=rates(previous),newRates=rates(game)
 if(course===3&&hole===8){
  assert.deepEqual(oldRates,[.31,.31,.31,-.25,-.25,-.25,-.25])
  assert.deepEqual(newRates,oldRates.map(r=>r*1.25))
 }else assert.deepEqual(newRates,oldRates)
}
let arms=0,rotors=0,holes=0
for(let c=0;c<5;c++)for(let i=0;i<9;i++){
 const h=game.course(i,0,c)
 if(!h.obs.some(o=>o.k==="R"))continue
 holes++
 for(const o of h.obs.filter(o=>o.k==="R")){
  const rate=o.rate??.34,sg=Math.sign(rate),t=1.3
  const a=o.phase+rate*t,u=Math.cos(a),v=Math.sin(a)
  const r=.5*(o.spoke+2.9),nx=-v*sg,nz=u*sg
  const start=d=>ball(o.x+r*u+nx*d,o.z+r*v+nz*d)
  // Full-power shot toward the advancing face and a shot touching it at release.
  const width=(o.giant?.94:.90)+game.BALL
  for(const gap of [-.002,.26]){
    const p=start(width+gap)
    game.clock(t);game.hit(p,Math.atan2(-nx,nz),1);game.step(p,40,true)
    assert.ok(p.vx*nx+p.vz*nz>0,h.name+" arm should reverse the shot")
    assert.ok((p.x-o.x)*nx+(p.z-o.z)*nz>width,h.name+" arm penetration")
  }
  const tip=ball(o.x+(o.spoke+width+.2)*u,o.z+(o.spoke+width+.2)*v)
  game.clock(t);game.hit(tip,Math.atan2(-u,v),1);game.step(tip,34,true)
  assert.ok(tip.vx*u+tip.vz*v>0,h.name+" rounded tip")
  arms++
  if(!o.first&&o.phase!==0)continue
  rotors++
  const n=h.obs.filter(q=>q.k==="R"&&q.x===o.x&&q.z===o.z).length
  const mid=a+Math.PI/n,x=Math.cos(mid),z=Math.sin(mid)
  const p=ball(o.x+r*x,o.z+r*z)
  game.clock(t);game.hit(p,Math.atan2(x,-z),.04,0,1);game.step(p,21600,true)
  assert.equal(p.moving,false)
  assert.ok(Number.isFinite(p.sweepAt),h.name+" scheduled contact")
  assert.equal(game.wake(p,p.sweepAt-.001),false)
  const at=p.sweepAt
  assert.ok(game.wake(p,at))
  game.step(p,12,true)
  assert.equal(p.st,1)
  assert.ok(Math.hypot(p.vx,p.vz)>.2,h.name+" resting ball should be hit")
  // Hub contact halfway between adjacent arms.
  const hub=ball(o.x+3*x,o.z+3*z)
  game.clock(t);game.hit(hub,Math.atan2(-x,z),1);game.step(hub,36,true)
  assert.ok(hub.vx*x+hub.vz*z>0,h.name+" hub")
 }
}
assert.equal(rotors,26)
console.log("Passed "+arms+" arms on "+rotors+" rotors across "+holes+" holes, including stationary impacts, release contact, hubs and tips.")

