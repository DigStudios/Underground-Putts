// One analytic height field for rendering, roll, flight and online contacts.
const BR=BALL, CR=2.32*BALL, DEPTH=.48;
const plane=Object.freeze({y:0,dx:0,dz:0,s:1,floor:0});
function groundAt(x,z) {
  let y=0, dx=0, dz=0;
  for(const q of hole.hills) {
    const a=x-q.x, b=z-q.z, rr=q.R*q.R;
    const u=1-(a*a+b*b)/rr;
    if(u<=0) continue;
    const f=q.h*u*u;
    y+=f*u; dx-=6*a*f/rr; dz-=6*b*f/rr;
  }
  if(!y) return plane;
  const s=Math.hypot(1,dx,dz);
  return {y,dx,dz,s,floor:y+BALL*(s-1)};
}
function H0(x,z) { return groundAt(x,z).y; }
function grad(x,z) { const t=groundAt(x,z); return [t.dx,t.dz]; }
const oldHole=mkHole;
mkHole=function(i) {
  const h=oldHole(i), r=rng(i*331+7+SEED), hills=[];
  // Put a readable, climbable ridge on the first fairway. Preserve the
  // seed's original tee, scoring, hazards, wind and cup.
  if(!i && !SEED) hills.push({x:h.cup.x*.63,z:-h.len*.63,R:4.25,h:1.16});
  for(let t=0;t<220 && hills.length<2+(h.len>40)+(h.len>56);t++) {
    const R=3+r()*2.8, x=(r()-.5)*2*(h.hw-R-.4), z=-h.len*(.14+.72*r());
    const clear=(q,pad)=>Math.hypot(x-q.x,z-q.z)>R+pad;
    if(clear({x:0,z:0},2) && clear(h.cup,2) && h.hz.every(q=>clear(q,q.R+.23)) && hills.every(q=>clear(q,q.R+.15)))
      hills.push({x,z,R,h:R*(.24+.08*r())});
  }
  h.hills=hills; h.sl=[];
  return h;
};
