"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")
const sim=require("../sim.js")
const text=html.slice(html.indexOf("function scoreName("),html.indexOf("function showScoreCloud("))
const label=vm.runInNewContext(text+";scoreName")
assert.deepEqual([1,2,3,4,5,6,7,8].map(s=>label(s,5)),["Hole in One!","Albatross","Eagle","Birdie","Par","Bogey","Double Bogey","Triple Bogey"])
const now=sim(),old=sim(false,9)
function flat(game){
 const h=game.course(0,0,0)
 h.hills=[];h.rails=[-4,4].map(x=>({x,bx:x,z:-120,bz:120,len:240,tx:0,tz:1}))
 h.obs=[];h.patch=null;h.cup={x:0,z:-100}
 return h
}
function roll(game,power,wall){
 const h=flat(game),p={x:0,z:0,st:0,y:0}
 if(wall)h.rails.push({x:-4,bx:4,z:-.5,bz:-.5,len:8,tx:1,tz:0,nx:0,nz:1})
 game.hit(p,0,power)
 const launch=-p.vz;let rebound=0,frames=0;
 while(p.moving&&frames++<1500){game.step(p);if(!rebound&&p.vz>0)rebound=p.vz}
 assert(!p.moving)
 return {launch,rebound,distance:-p.z,seconds:frames/60}
}
for(const power of [.12,.35,.7]){
 const a=roll(old,power,false),b=roll(now,power,false);
 const x=roll(old,power,true),y=roll(now,power,true)
 assert.equal(a.launch,b.launch)
 assert(b.seconds<a.seconds&&b.distance<a.distance&&b.distance>.89*a.distance)
 assert(y.rebound>0&&y.rebound<x.rebound&&y.rebound<y.launch)
 console.log(power,"time",a.seconds.toFixed(2),b.seconds.toFixed(2),"distance",a.distance.toFixed(2),b.distance.toFixed(2),"rebound",x.rebound.toFixed(2),y.rebound.toFixed(2))
}
for(const [game,width] of [[old,.233],[now,.2796]]){
 for(const d of [-.0001,.0001]){
  const h=flat(game),p={x:width+d,z:h.cup.z,y:0,st:0};
  game.hit(p,0,.04);game.step(p,1)
  assert.equal(p.cup,d<0)
 }
}
const preview=vm.runInNewContext(html.split('<script data-source="31-simulation">')[1].split("</script>")[0]+";previewSim",{Math})
for(const game of [now,preview]){
 const h=game.course(0,0,0),p={x:h.cup.x,z:h.cup.z+1,y:0,st:0}
 game.hit(p,0,.115)
 for(let i=0;i<1500&&!p.rest;i++)game.step(p,1)
 assert(p.cup&&p.rest>0);game.step(p,718)
 assert(!p.done&&p.moving&&p.y<-.4)
 game.step(p,1);assert(p.done&&p.moving&&p.outcome==="holed")
 game.step(p,1187);assert(p.moving)
 game.step(p,1);assert(!p.moving&&p.st===1)
}
console.log("Verified old and new cup edges, one second before scoring, 1.65s cloud, power and bank shots.")

