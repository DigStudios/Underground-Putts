// Shared by both the Node room simulation and each local game.
// p.y is clearance above the turf under the ball. Velocities use world axes.
const GRAV = 9.81, STEP = 1/720;
const MU = {green:.89, fair:1.38, rough:3.3, sand:10.5};
function surf(p) {
  for (const z of hole.hz) if ((p.x-z.x)**2+(p.z-z.z)**2 < z.R*z.R) return z.t;
  if ((p.x-hole.cup.x)**2+(p.z-hole.cup.z)**2 < 36) return "green";
  return Math.abs(p.x)>hole.hw-3 ? "rough" : "fair";
}
function settle() {
  const p=P[turn];
  vx=vy=vz=p.time=p.still=0;
  p.air=p.cup=false;
  if(!p.done) p.y=0;
  if(p.st>=8 && !p.done) {
    p.done=true;
    toast("Pick up · 8 strokes max");
  }
  nextTurn();
}
function sunk(p) {
  p.st=Math.min(8,p.st+1);
  toast("Splash! +1 stroke");
  p.x=shot.x; p.z=shot.z;
  settle();
}
function rail(p) {
  const bound=hole.hw-.11-BALL;
  if(Math.abs(p.x)>bound) {
    p.x=Math.sign(p.x)*bound;
    vx*=-.61; vz*=.94;
    beep(155,.09,SET.sfx*.6,"triangle",75);
  }
  if(p.z<hole.zmin+BALL || p.z>hole.zmax-BALL) {
    p.z=Math.max(hole.zmin+BALL, Math.min(hole.zmax-BALL,p.z));
    vz*=-.61; vx*=.94;
    beep(155,.09,SET.sfx*.6,"triangle",75);
  }
}
// The nearest point on the circular lip is the contact point above grade.
// Below grade, only the cylinder wall can push the ball sideways.
function lip(p,dt,r) {
  p.cup=true;
  p.air=false;
  const height=p.y+BALL, up=Math.max(0,height), gap=CR-r;
  const d=Math.hypot(gap,up);
  if (r>0 && d<BALL) {
    const nx=(hole.cup.x-p.x)/r*gap/d, ny=up/d, nz=(hole.cup.z-p.z)/r*gap/d;
    p.x+=nx*(BALL-d); p.z+=nz*(BALL-d); p.y+=ny*(BALL-d);
    const hit=-(vx*nx+vy*ny+vz*nz);
    if(hit>0) {
      const bounce=hit<.2 ? 0 : height>0 ? .41 : .31;
      const grip=1-Math.min(.22,hit*.06);
      vx=(vx+hit*nx)*grip+hit*bounce*nx;
      vy=(vy+hit*ny)*grip+hit*bounce*ny;
      vz=(vz+hit*nz)*grip+hit*bounce*nz;
      if(hit>.5 && p.time>(p.soundAt||0)) {
        beep(height>0?790:460,.11,SET.sfx*Math.min(.9,hit/3),"triangle",200);
        p.soundAt=p.time+.08;
      }
    }
  }
  // Require the whole sphere below the rim before awarding a stroke result.
  if(!p.done && p.y<=-2*BALL && vy<0) {
    p.done=true; p.rest=0;
    toast(p.st===1?"Hole in one!":p.name+" sinks it in "+p.st,1300);
  }
  if(p.y<=-DEPTH) {
    p.y=-DEPTH;
    if(vy<-1) beep(320,.12,SET.sfx*.5,"triangle",105);
    vy=vy<-.5 ? -vy*.21 : 0;
    vx*=.85; vz*=.85;
  }
  if(p.done && (p.rest+=dt)>.9) settle();
}
function land(p,t) {
  const sf=surf(p);
  if(sf==="water") return sunk(p);
  p.y=0;
  const nx=-t.dx/t.s, ny=1/t.s, nz=-t.dz/t.s;
  const v=-(nx*vx+ny*vy+nz*vz);
  if(v<0) return;
  const sand=sf==="sand", rough=sf==="rough";
  const bounce=sand || v<.85 ? 0 : v*(rough?.18:.35);
  const keep=sand?.3:1-Math.min(rough?.52:.32,v*.05);
  vx=(vx+v*nx)*keep+bounce*nx;
  vz=(vz+v*nz)*keep+bounce*nz;
  vy=(vy+v*ny)*keep+bounce*ny;
  p.air=bounce>0;
  if(!p.air) vy=0;
  if(v>1) beep(155,.08,SET.sfx*Math.min(.7,v/10),"sine",67);
}
function physics(dt) {
  const p=P[turn], from=groundAt(p.x,p.z);
  p.time=(p.time||0)+dt;
  if(p.air || p.cup) {
    if(!p.cup && p.y>.05) {
      vx+=hole.wx*.25*dt; vz+=hole.wz*.25*dt;
    }
    p.x+=vx*dt; p.z+=vz*dt;
    rail(p);
    const to=groundAt(p.x,p.z);
    p.y+=from.floor-to.floor+vy*dt-.5*GRAV*dt*dt;
    vy-=GRAV*dt;
    const r=Math.hypot(p.x-hole.cup.x,p.z-hole.cup.z);
    if(r<CR && (p.cup || p.y<=0)) return lip(p,dt,r);
    if(p.cup) {
      p.cup=false;
      if(p.y>0 && vy>.25) toast("Lip out!",650);
    }
    p.air=true;
    if(p.y<=0) land(p,to);
    return;
  }
  const sf=surf(p);
  if(sf==="water") return sunk(p);
  // I=2/5 m r² for a solid sphere. Apply tangential gravity before
  // resistance even when velocity reaches zero at the top of a climb.
  const accel=-(5/7)*GRAV/(from.s*from.s);
  vx+=accel*from.dx*dt; vz+=accel*from.dz*dt;
  const rise=vx*from.dx+vz*from.dz, speed=Math.hypot(vx,vz,rise);
  const loss=MU[sf]/from.s+.006*speed*speed;
  const s=Math.max(0,speed-loss*dt), k=speed?s/speed:0;
  vx*=k; vz*=k;
  p.x+=vx*dt; p.z+=vz*dt;
  rail(p);
  const to=groundAt(p.x,p.z), tangent=vx*to.dx+vz*to.dz;
  const r=Math.hypot(p.x-hole.cup.x,p.z-hole.cup.z);
  if(r<CR || rise*k-tangent>GRAV*dt*1.01) {
    // No pulling force over convex ground. Continue along the tangent.
    p.cup=r<CR; p.air=!p.cup; p.still=0;
    vy=rise*k;
    p.y=Math.max(0,from.floor+vy*dt-to.floor);
    return;
  }
  if(from.s>1 || to.s>1) {
    const adjust=Math.hypot(vx,vz,rise*k)/(Math.hypot(vx,vz,tangent)||1);
    vx*=adjust; vz*=adjust;
  }
  p.y=vy=0;
  if(s>.1) p.h=Math.atan2(vx,-vz);
  const hold=(5/7)*GRAV*Math.hypot(to.dx,to.dz)<=MU[sf]+.001;
  p.still=s<.018 && hold ? (p.still||0)+dt : 0;
  if(p.still>.11) settle();
}
