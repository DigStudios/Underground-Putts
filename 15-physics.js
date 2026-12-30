// Shared by both the Node room simulation and each local game.
// p.y is clearance above the turf under the ball. Velocities use world axes.
const GRAV = 9.81, STEP = 1/720;
const MU = {green:.89, rough:2.25, sand:4.6, slick:.27};
function surf(p){
  const patch=hole.patch;
  if(!patch) return "green";
  const dx=p.x-patch.x, dz=p.z-patch.z;
  const lateral=(dx*patch.cos+dz*patch.sin)/patch.width;
  const along=(dz*patch.cos-dx*patch.sin)/patch.length;
  return lateral*lateral+along*along<=1 ? patch.kind : "green";
}
// Seconds since the hole began. Server and clients use it, so obstacles match.
let obsNow=0;
const barAt=o=>{const s=obstacleMotion(o,obsNow).offset;return [o.x+o.rx*s,o.z+o.rz*s];};
// One-way rifts carry velocity through the bend. Both aim and entry
// position matter. Arrive off-centre and the exit putt needs correction.
function featureContact(p,o,dt){
  const dx=p.x-o.x,dz=p.z-o.z;
  if(o.k==="ramp"){
    const lateral=dx*o.rx+dz*o.rz, remaining=-(dx*o.fx+dz*o.fz);
    const approach=vx*o.fx+vz*o.fz;
    if(p.air||p.y>.001||Math.abs(lateral)>o.half||remaining<0||remaining>=approach*dt||approach<2.15)return;
    vy=Math.min(4.4,approach*.65);
    p.air=true; p.y=.006;
    beep(205,.18,SET.sfx*.55,"sine",510);
    return;
  }
  const r=Math.hypot(dx,dz);
  if(o.k==="rift"){
    if(p.y>.12||r>o.radius||vz>=0)return;
    const e=o.exit, speed=Math.hypot(vx,vz), s=Math.min(6.6,speed*.86);
    const offset=(p.x*o.z-p.z*o.x)/Math.hypot(o.x,o.z);
    const yaw=-offset*.36, forward=s*Math.cos(yaw), side=s*Math.sin(yaw);
    p.x=e.x;p.z=e.z;p.y=vy=0;p.air=false;
    vx=e.dx*forward-e.dz*side;vz=e.dz*forward+e.dx*side;
    p.h=Math.atan2(vx,-vz);
    beep(322,.35,SET.sfx*.64,"sine",1285);
    return;
  }
  const reach=o.radius+BALL;
  if(p.y>.32||r>=reach)return;
  const nx=r?dx/r:1,nz=r?dz/r:0, vn=vx*nx+vz*nz;
  p.x=o.x+nx*(reach+.00001);p.z=o.z+nz*(reach+.00001);
  if(vn>=0)return;
  const impulse=-vn+Math.min(8.1,Math.max(1.6,-vn*1.09));
  vx+=nx*impulse;vz+=nz*impulse;
  if(p.time>=(p.soundAt||0)){
    beep(780,.21,SET.sfx*.55,"triangle",350);
    beep(1560,.13,SET.sfx*.19,"sine",760);
    p.soundAt=p.time+.08;
  }
}
function obstacles(p,dt){
  for(const o of hole.obs){
    if(o.k==="spring"||o.k==="ramp"||o.k==="rift"){featureContact(p,o,dt);continue;}
    if(o.k!=="m" && p.y>=.15) continue;
    const at=o.k==="b"||o.k==="m"?barAt(o):[o.x,o.z], dx=p.x-at[0], dz=p.z-at[1];
    const u=dx*o.rx+dz*o.rz, f=dx*o.fx+dz*o.fz;
    if(o.k==="h"){if(Math.hypot(dx,dz)<.55){offCourse(p,"Hazard! Try again");return true;}}
    else if(o.k==="X"||o.k==="P"){
      if(p.y<.03&&Math.abs(f)<GAP_DEPTH&&Math.abs(u)<2){
        if(o.k==="P"&&Math.abs(u-obstacleMotion(o,obsNow).offset)<DECK_HALF)continue;
        offCourse(p,"Into the chasm!");return true;
      }
    }
    else if(o.k==="R"){
      const t=rotorAngle(o,obsNow),ax=Math.cos(t),az=Math.sin(t);
      const l=Math.max(-ARM_HALF,Math.min(ARM_HALF,dx*ax+dz*az)),ex=dx-ax*l,ez=dz-az*l,d=Math.hypot(ex,ez),reach=BALL+ARM_RADIUS;
      if(d<reach){
        const nx=d?ex/d:-az,nz=d?ez/d:ax;
        p.x+=nx*(reach-d);p.z+=nz*(reach-d);
        const rel=(vx+az*l*1.1)*nx+(vz-ax*l*1.1)*nz;
        if(rel<0){vx-=1.6*rel*nx;vz-=1.6*rel*nz;}
        if(!insideCourse(p.x,p.z))rail(p);
      }
    }
    else if(o.k==="c"){if(Math.abs(u)<.6&&Math.abs(f)<.7){vx+=o.fx*3.2*dt;vz+=o.fz*3.2*dt;}}
    else if(o.k==="f"){if(Math.abs(u)<HW&&Math.abs(f)<.55){vx+=o.rx*1.7*dt;vz+=o.rz*1.7*dt;}}
    else {
      const cart=o.k==="m";
      const a=Math.abs(u)-(cart?CART.halfWidth:.45), b=Math.abs(f)-(cart?CART.halfDepth:.12);
      if(a<BALL&&b<BALL){ // push out of the nearest face and bounce
        const side=a>b, sg=Math.sign(side?u:f)||1, nx=(side?o.rx:o.fx)*sg, nz=(side?o.rz:o.fz)*sg;
        const push=BALL-(side?a:b); p.x+=nx*push; p.z+=nz*push;
        const relative=vx*nx+vz*nz-obstacleMotion(o,obsNow).speed*(nx*o.rx+nz*o.rz);
        if(relative<0){
          const response=1+(cart?.51:.62)*Math.min(1,.65-relative);
          vx-=response*relative*nx;
          vz-=response*relative*nz;
          if(relative<-.35 && p.time>=(p.soundAt||0)){
            beep(cart?620:330,.13,SET.sfx*.35,"triangle",cart?140:95);
            p.soundAt=p.time+.08;
          }
        }
        if(!insideCourse(p.x,p.z)) rail(p);
      }
    }
  }
  return false;
}
function settle() {
  const p=P[turn];
  vx=vy=vz=p.time=p.still=0;
  p.air=p.cup=false;
  if(!p.done) p.y=0;
  if(p.st>=strokeLimit && !p.done) {
    p.done=true; p.outcome="limit";
    toast("Stroke limit · scored "+(strokeLimit+1));
  }
  nextTurn();
}
// Solve sphere vs. the inner rail segments, including their rounded ends.
// Height above the rail shortens the horizontal reach of the ball.
function rail(p) {
  const high=Math.max(0,p.y+BALL-hole.railHeight);
  if(high>=BALL) return;
  for(let pass=0;pass<3;pass++) {
    let contact=false;
    for(const r of hole.rails) {
      const x=p.x-r.x, z=p.z-r.z;
      const along=Math.max(0,Math.min(r.len,x*r.tx+z*r.tz));
      const dx=x-along*r.tx,dz=z-along*r.tz;
      const d2=dx*dx+dz*dz+high*high;
      if(d2>=BALL*BALL) continue;
      const d=Math.sqrt(d2);
      const nx=d>1e-9?dx/d:r.nx,nz=d>1e-9?dz/d:r.nz,ny=d>1e-9?high/d:0;
      const push=BALL-d+1e-6;
      p.x+=nx*push;p.z+=nz*push;p.y+=ny*push;
      contact=true;
      const vn=vx*nx+vz*nz+vy*ny;
      if(vn>=0)continue;
      // Preserve speed on a thin skim. Firmer impacts compress the cushion.
      if(!r.backstop&&vn<-.3)p.banks=(p.banks||0)+1;
      const e=cushionBounce(r,vn),slip=cushionSlip(vn);
      if(p.spin)p.spin*=-.48;
      vx=(vx-vn*nx)*slip-e*vn*nx;
      vz=(vz-vn*nz)*slip-e*vn*nz;
      vy=(vy-vn*ny)*slip-e*vn*ny;
      if(vn<-.27 && p.time>=(p.soundAt||0)) {
        beep(240-6*Math.min(14,-vn),.09,SET.sfx*Math.min(.8,-vn*.16),"triangle",84);
        p.soundAt=p.time+.055;
      }
    }
    if(!contact)break;
  }
}
// Put the ball back where it was resting before this stroke.
function respawn(p,why) {
  p.x=shot.x; p.z=shot.z; p.y=0; p.out=0; p.lastHazard=why;
  settle();
}
function offCourse(p,why) {
  toast(why,1200);
  respawn(p,why);
}
// Over the barrier: the ball keeps flying for a moment before it comes back.
const OOB="Out of bounds", OOB_TIME=1.3, SPLASH=-.75;
function flyOut(p,dt) {
  p.out+=dt;
  if(p.y>SPLASH){
    const from=groundAt(p.x,p.z);
    p.x+=vx*dt; p.z+=vz*dt;
    p.y+=from.floor-groundAt(p.x,p.z).floor+vy*dt-.5*GRAV*dt*dt;
    vy-=GRAV*dt;
    if(p.y<=SPLASH){p.y=SPLASH; vx=vy=vz=0; beep(150,.18,SET.sfx*.4,"sine",55);}
  }
  if(p.out>=OOB_TIME) respawn(p,OOB);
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
      const bounce=hit<.2 ? 0 : height>0 ? .59*Math.min(1,.55+hit*.45) : .38;
      const grip=1-Math.min(.13,hit*.036);
      vx=(vx+hit*nx)*grip+hit*bounce*nx;
      vy=(vy+hit*ny)*grip+hit*bounce*ny;
      // The padded upper lip deadens upward kicks. Keep the horizontal
      // rebound, without catapulting a fast rolling putt over the back rail.
      if(height>0 && vy>1.45) vy=1.45+.32*Math.tanh((vy-1.45)/.32);
      vz=(vz+hit*nz)*grip+hit*bounce*nz;
      if(hit>.5 && p.time>(p.soundAt||0)) {
        beep(height>0?790:460,.11,SET.sfx*Math.min(.9,hit/3),"triangle",200);
        p.soundAt=p.time+.08;
      }
    }
  }
  // Require the whole sphere below the rim before awarding a stroke result.
  if(!p.done && p.y<=-2*BALL && vy<0) {
    p.done=true; p.outcome="holed"; p.rest=0;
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
  if(p.out) return flyOut(p,dt);
  if(!p.cup && p.time>20 && !p.air) return settle();
  if(!p.cup && (p.y||0)<.55 && obstacles(p,dt)) return;
  if(p.air || p.cup) {
    if(!p.cup && p.y>.05) {
      vx+=hole.wx*.25*dt; vz+=hole.wz*.25*dt;
    }
    p.x+=vx*dt; p.z+=vz*dt;
    const to=groundAt(p.x,p.z);
    p.y+=from.floor-to.floor+vy*dt-.5*GRAV*dt*dt;
    vy-=GRAV*dt;
    if(!p.cup){
      if(!insideCourse(p.x,p.z) && !(p.y>hole.railHeight && hole.islands.some(poly=>overIsland(poly,p.x,p.z)))) {
        p.out=dt; p.cup=false; p.air=true; toast(OOB,OOB_TIME*1000); return;
      }
      rail(p);
    }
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

  // I=2/5 m r² for a solid sphere. Apply tangential gravity before
  // resistance even when velocity reaches zero at the top of a climb.
  const accel=-(5/7)*GRAV/(from.s*from.s);
  vx+=accel*from.dx*dt; vz+=accel*from.dz*dt;
  const rise=vx*from.dx+vz*from.dz, speed=Math.hypot(vx,vz,rise);
  // A short contact impulse decays as the ball transitions to pure rolling.
  const grip=Math.exp(-2.5*p.time)*(sf==="slick"?.42:sf==="sand"?1.4:1);
  const loss=MU[sf]/from.s+.006*speed*speed+(p.brake||0)*grip*5;
  if(p.spin&&p.time<3){
    const a=p.spin*.46*dt*grip,c=Math.cos(a),s=Math.sin(a),old=vx;
    vx=c*old-s*vz;vz=s*old+c*vz;
  }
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
  // On a slope too steep for rolling resistance, allow the ball to roll back.
  p.still=s<.018 && hold ? (p.still||0)+dt : 0;
  if(p.still>.11){
    // A ball cannot park on the live rails while the player aims.
    for(const o of hole.obs) if(o.k==="m"){
      const lateral=(p.x-o.x)*o.rx+(p.z-o.z)*o.rz;
      const forward=(p.x-o.x)*o.fx+(p.z-o.z)*o.fz;
      const clearance=CART.halfDepth+BALL+.025;
      if(Math.abs(lateral)<CART.travel+CART.halfWidth+BALL && Math.abs(forward)<clearance){
        const offset=(forward>0?clearance:-clearance)-forward;
        p.x+=o.fx*offset;
        p.z+=o.fz*offset;
        rail(p);
      }
    }
    settle();
  }
}
