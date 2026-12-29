// One analytic height field for rendering, roll, flight and online contacts.
const BR=BALL, CR=.233, DEPTH=.48; // cup keeps its original size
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
  for(const [z0,h] of hole.drops||[]){
    const u=Math.max(0,Math.min(1,(z-z0+1)/2));
    y+=h*u*u*(3-2*u); dz+=h*3*u*(1-u);
  }
  if(!y&&!dz) return plane;
  const s=Math.hypot(1,dx,dz);
  return {y,dx,dz,s,floor:y+BALL*(s-1)};
}
function H0(x,z) { return groundAt(x,z).y; }
function grad(x,z) { const t=groundAt(x,z); return [t.dx,t.dz]; }
