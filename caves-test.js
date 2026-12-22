// Plays every hole with the real physics: a simple bot must finish each one.
const assert=require("assert"), sim=require("./sim")();
for(const C of process.argv[2]?[+process.argv[2]]:[0,1,2,3]) for(let i=+process.argv[3]||0;i<9;i++){
  const h=sim.course(i,0,C);
  const inside=(x,z)=>h.rails.reduce((c,r)=>(r.z>z)!==(r.bz>z)&&x<r.x+(z-r.z)*(r.bx-r.x)/(r.bz-r.z)?!c:c,false);
  const roll=(from,a,pw)=>{
    const p={...from,vx:0,vy:0,vz:0,st:from.st||0,done:false,moving:false,cup:false,air:false,n:0};
    sim.hit(p,a,pw);
    for(let t=0;t<6000&&p.moving;t++){sim.step(p);assert(p.done||p.cup||inside(p.x,p.z),"escaped hole "+(i+1));}
    return p;
  };
  const left=p=>{let k=0,best=1e9;h.way.forEach((q,j)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;k=j;}});
    return p.done?-1:(h.way.length-k)*.5+Math.hypot(h.cup.x-p.x,h.cup.z-p.z)*.1;};
  let ball={x:0,y:0,z:0};
  for(let s=0;s<8&&!ball.done;s++){
    let best;
    for(let a=-3.14;a<3.14&&!(best&&best.done);a+=.07)for(let pw=.1;pw<=1;pw+=.09){const p=roll(ball,a,pw);if(!best||left(p)<left(best))best=p; if(best.done)break;}
      
    ball=best;
  }
  assert(ball.done,"hole "+(i+1)+" not finished");
  console.log("hole",i+1,h.name,"par",h.par,"bot strokes",ball.st);
}
