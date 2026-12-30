const assert=require("node:assert/strict"),vm=require('node:vm'),fs=require('node:fs');
const sim=require('./sim')();
const portal=[-.24561968868008774,.22575026402715695,-.20951128362936694,-.1349649922026324];
const ramp=[0,0,-.1729039963822928,.024];
function run(c,i,angle,power,steps,start={}){
  const h=sim.course(i,0,c);
  const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,st:0,done:false,...start};
  sim.hit(p,angle,power);
  let high=0,teleported=false,bounced=false,over=false;
  for(let n=0;n<15500&&p.moving;n+=steps){
    let x=p.x;sim.clock(n/720);sim.step(p,steps);
    assert.ok(Number.isFinite(p.x+p.y+p.z+p.vx+p.vz));
    if(Math.abs(p.x-x)>3)teleported=true;
    if(p.z<-1&&p.vz>1)bounced=true;
    if(c===0&&Math.abs(p.z+6.04)<.1&&Math.abs(p.x)<.3&&p.y>.31)over=true;
    high=Math.max(p.y,high);
  }
  assert.ok(!p.moving&&p.st===1,h.name);
  return {p,high,teleported,bounced,over};
}
for(let c=0;c<4;c++){
  const target=sim.course(2,0,c).obs.find(o=>o.k==="spring");
  const bank=c===3?run(c,2,0,.1,12,{x:target.x,z:target.z+1}):run(c,2,Math.atan2(target.x,-target.z),.45,12);
  assert.ok(bank.bounced&&!bank.p.lastHazard);
  const launch=run(c,5,ramp[c],[.68,.7,.66,.7][c],12);
  assert.ok(launch.high>.55&&!launch.p.lastHazard,'ramp '+c);
  if(!c)assert.ok(launch.over);
  const ri=c===3?6:7;
  const portalRun=run(c,ri,portal[c],.45,12);
  assert.ok(portalRun.teleported,"rift crossing "+c);
  if(c<2)assert.equal(portalRun.p.outcome,"holed");
  const bypass=run(c,ri,.05,.35,12);
  assert.ok(!bypass.teleported && !bypass.p.lastHazard);
  for(const [i,a,pw] of [[ri,portal[c],.45],[5,ramp[c],.7],[2,.17,.61]]){
    const ref=run(c,i,a,pw,1).p;
    for(const k of [3,6,12,24]){
      const q=run(c,i,a,pw,k).p;
      assert.equal(q.outcome,ref.outcome);
      assert.ok(Math.hypot(q.x-ref.x,q.z-ref.z)<1e-5);
    }
  }
  console.log('Course',c+1,'portal and outside route, spring, airborne shot and timing passed.');
}
const code=fs.readFileSync("28-replay.js","utf8");
const daily=vm.runInNewContext(code.slice(code.indexOf("function dailyList"),code.indexOf("let golferSlot"))+";dailyList");
for(let i=0;i<365;i++){
  const day=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10), list=daily(day);
  assert.deepEqual(list,daily(day));
  assert.equal(new Set(list.map(p=>p[0])).size,3);
  list.forEach(([c,h],j)=>assert.ok(c>=0&&c<4&&Math.floor(h/3)===j));
}
console.log('365 daily selections checked.');
