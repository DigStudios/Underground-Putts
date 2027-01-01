const vm=require("vm"),fs=require("fs");
const sim = require("../sim.js")();
const html=fs.readFileSync(require("node:path").join(__dirname,"..","index.html"),"utf8");
const script=n=>html.split('<script data-source="'+n+'">')[1].split('</script>')[0];
const prev=vm.runInNewContext(script("31-simulation").replace("return {score:strokeScore","return {insideCourse,score:strokeScore")+";previewSim");
const extra=html.split("function clearLine(x,z,q)")[1].split("const dist = (p)")[0];
const angle=new Function("hole","insideCourse","p","function clearLine(x,z,q)"+extra+";return ang(p)");
let errs=0, mismatch=0, count=0, oob=0;

function hit(sim,h,a,p,clock=0,solo=true,from=h.tee){let b={...from,y:0,st:0,th:0,banks:0,out:0,done:false};sim.clock(clock);sim.hit(b,a,p);if(solo)sim.step(b,21600,true);else for(let i=0;i<1500&&b.moving;i++){sim.clock(clock+i/60);sim.step(b)} return b}
for(let c=0;c<5;c++){
  let par=0;
  for(let i=0;i<9;i++){
    const h=sim.course(i,0,c),v=prev.course(i,0,c);const a=angle(h,prev.insideCourse,h.tee);
    par+=h.par;
    if(!prev.insideCourse(h.cup.x,h.cup.z)||!prev.insideCourse(h.tee.x,h.tee.z)||!Number.isFinite(a)||h.rails.some(r=>!r.len)||!Number.isFinite(sim.flySeconds()))throw Error("Geometry "+h.name);
    for(const o of h.obs)if(o.exit&&!prev.insideCourse(o.exit.x,o.exit.z))throw Error("Portal "+h.name);
    
    for(const p of [.04,.25,.5,.65,.8,.9,1])for(let ah of [a,a-.14,a+.14]){
      let b=hit(sim,h,ah,p,8),q=hit(prev,h,ah,p,8,false);count++;
      if(b.moving||!Number.isFinite(b.x+b.y+b.z)){console.log("BAD",h.name,b);errs++}
      if(!prev.insideCourse(b.x,b.z)){console.log("OOB",h.name,b);oob++}
      if(q.moving||!Number.isFinite(q.x+q.z)||Math.hypot(b.x-q.x,b.z-q.z)>.01||b.done!==q.done){console.log("DIFF",h.name,b,q);mismatch++}
      
    }
    let close=hit(sim,h,0,.115,8,true,{x:h.cup.x,z:h.cup.z+1});
    if(close.outcome!=='holed') throw Error('Missed putt '+h.name);
    
  }
  console.log({c,par,count,errs,mismatch,oob});
}
if(errs||mismatch||oob||count!==945)throw Error("Course regression")