// Plays every hole with the real physics: a simple bot must finish each one.
const assert=require("assert"), sim=require("./sim")();
for(const C of process.argv[2]?[+process.argv[2]]:[0,1,2,3]) for(let i=+process.argv[3]||0;i<9;i++){
  if(process.argv[4] && !process.argv[4].split(",").includes(String(i))) continue;
  const h=sim.course(i,0,C);
  const inside=(x,z)=>h.rails.reduce((c,r)=>(r.z>z)!==(r.bz>z)&&x<r.x+(z-r.z)*(r.bx-r.x)/(r.bz-r.z)?!c:c,false);
  const roll=(from,a,pw)=>{
    const p={...from,vx:0,vy:0,vz:0,st:from.st||0,done:false,moving:false,cup:false,air:false,n:0};
    sim.hit(p,a,pw);
    for(let t=0;t<1500&&p.moving;t++){sim.clock((from.elapsed||0)+t/60); sim.step(p);p.elapsed=(from.elapsed||0)+(t+1)/60;assert(p.done||p.cup||p.air||inside(p.x,p.z),"escaped hole "+(i+1));}
    assert(!p.moving);return p;
  };
  const left=p=>{let k=0,best=1e9;h.way.forEach((q,j)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;k=j;}});
    return p.outcome==="holed"?-1:(h.way.length-k)*.5+Math.hypot(h.cup.x-p.x,h.cup.z-p.z)*.1;};
  let ball={x:0,y:0,z:0};
  const solution=[];
  for(let s=0;s<8&&!ball.done;s++){
    let best, bestShot;
    const target=Math.atan2(h.cup.x-ball.x,ball.z-h.cup.z);
    const angles=[target,0,-.305,.37,-2.87,.1,-3.005,.235,-.25,.7,-.7,-.575,-.98,-.1];
    for(let a=-3.14;a<3.14;a+=.135)angles.push(a);
    search: for(const a of angles)for(const pw of [.55,.6,.5,.45,.7,.35,.8,.9,1,.85,.4,.24,.14,.08]){const p=roll(ball,a,pw);if(!best||left(p)<left(best)){best=p; bestShot=[a,pw];} if(best.outcome==="holed")break search;}
      
    // Multiple jumps can strand the greedy line in front of a gap.
    // Try a two-shot lookahead from the tee before accepting it.
    if(!s && best.outcome!=="holed" && h.obs.filter(o=>o.k==="X").length>1){
      searchPair: for(const a of angles){
        const q=roll(ball,a,1);
        if(q.lastHazard)continue;
        const direction=Math.atan2(h.cup.x-q.x,q.z-h.cup.z);
        for(const power of [1,.85,.7,.55,.4,.25]){
          const r=roll(q,direction,power);
          if(r.outcome==="holed"){solution.push([a,1]);bestShot=[direction,power];best=r;break searchPair;}
        }
      }
    }
    ball=best;
    solution.push(bestShot);
  }
  assert(ball.outcome==="holed","hole "+(i+1)+" not finished");
  if(process.env.SHOW_SHOTS) console.log(JSON.stringify([C,i,solution]));
  console.log("course",C+1,"hole",i+1,h.name,"par",h.par,"bot strokes",ball.st);
}
