// Shared by browser and room simulation. A local x axis points out the
// right side of the shape and local -z points out its front.
function covers(o,x,z) {
  return Math.abs(x-o.x)<=o.w*.5 && Math.abs(z-o.z)<=o.d*.5;
}
function surfaceAt(x,z) {
  for(const o of hole.hz)
    if((o.kind==="fair" || o.kind==="rough" || o.kind==="sand") && covers(o,x,z)) return o.kind;
  return "green";
}
// The renderer samples the same functions at the authoritative hole time.
function obstaclePose(o,t) {
  let {x,z,angle=0}=o, y=0, speed=0, omega=0;
  const phase=(o.rate||1)*t+(o.phase||0);
  if(o.kind==="cart" || o.kind==="bridge"){
    x+=o.travel*Math.sin(phase);
    speed=o.travel*o.rate*Math.cos(phase);
  }else if(o.kind==="lift"){y=Math.min(0,Math.sin(phase)*.7);}else if(o.kind==="gate"){
    y=o.raise*(.5+.5*Math.sin(phase));
  }else if(o.kind==="rotor" || o.kind==="turntable"){
    angle=phase; omega=o.rate;
  }
  return {x,y,z,angle,speed,omega};
}
// Sphere vs. oriented box. Resolve in the moving frame, including the
// tangential velocity of the point of impact on a spinning paddle.
function obstacleContact(p,o,pose) {
  const {x,y,z,angle,speed,omega}=pose;
  const c=Math.cos(angle), s=Math.sin(angle), dx=p.x-x, dz=p.z-z;
  const u=c*dx-s*dz, v=s*dx+c*dz, b=p.y+BALL;
  const W=o.w/2,D=o.d/2, bound=(a,r)=>Math.min(r,Math.max(-r,a));
  let du=u-bound(u,W), dv=v-bound(v,D);
  let db=b-Math.max(y,Math.min(y+o.height,b));
  let d=Math.hypot(du,dv,db);
  if(d>=BALL)return;
  if(d<1e-7) {
    // A descending door can close over a rolling ball. Use the closest
    // side of the doorway to push it out without trapping it in the floor.
    const across=W-Math.abs(u)<D-Math.abs(v);
    d=across?Math.abs(u)-W:Math.abs(v)-D;
    du=across?Math.sign(u)||1:0; dv=across?0:Math.sign(v)||1; db=0;
  } else {
    du/=d;dv/=d;db/=d;
    if(db<-.6 && p.y<.02) {
      db=du=0; dv=Math.sign(v)||1; d=Math.abs(v)-D;
    }
  }
  const nx=c*du+s*dv, nz=c*dv-s*du, push=BALL-d+.00001;
  p.x+=push*nx;p.z+=push*nz;p.y=Math.max(0,p.y+push*db);
  const hit=(speed+omega*dz-vx)*nx+(-omega*dx-vz)*nz-vy*db;
  if(hit>0) {
    const impulse=hit*(hit<.45?1:1.68);
    vx+=impulse*nx;vz+=impulse*nz;vy+=impulse*db;
    if(hit>.6 && p.time>=(p.soundAt||0)){
      beep(320,.075,SET.sfx*.6,"triangle",130);p.soundAt=p.time+.075;
    }
  }
  if(p.y>0 || vy>0)p.air=true;
  if(p.y===0 && vy<0)vy=0;
}
function interact(p,dt) {
  const t=hole.elapsed;
  for(const o of hole.hz) {
    if(o.height){
      if(Math.abs(p.z-o.z)>o.d/2+BALL && o.kind!=="rotor" && !o.angle)continue;
      obstacleContact(p,o,obstaclePose(o,t));
      // Sleeping balls are static on both clients and server. At very low
      // speed, clear the moving machinery's swept area before settling.
      if(!p.air && vx*vx+vz*vz<.45){
        const x=p.x-o.x,z=p.z-o.z;
        if(o.kind==="cart"||o.kind==="gate"){
          if(Math.abs(z)<o.d/2+BALL+.035)vz+=(z<0?-1:1)*dt*2.8;
        }else if(o.kind==="rotor"){
          const r=Math.hypot(x,z);
          if(r>0 && r<o.w/2+BALL+.04){
            vx+=dt*2.8*x/r;vz+=dt*2.8*z/r;
          }
        }
      }

      continue;
    }
    if(p.y>.004 || !covers(o,p.x,p.z))continue;
    if(o.kind==="water" || o.kind==="lava" || o.span) {
      const {x,y,z,angle,speed,omega}=obstaclePose(o,t);
      const c=Math.cos(angle),s=Math.sin(angle),dx=p.x-x,dz=p.z-z;
      const onDeck=o.span && y>=-.025 &&
        Math.abs(dx*c-dz*s)<=o.span/2 && Math.abs(dx*s+dz*c)<=o.d/2+.035;
      if(!onDeck) {
        offCourse(p);
        toast(o.lava?"Lava · Return to last shot":"Splash · Return to last shot",1100);
        return true;
      }
      // No sleeping on a moving support. The conveyor pulls the ball clear
      // if it slows down midway, with a small drift in the deck's frame.
      vx+=(speed+omega*dz)*.55*dt;
      vz-=omega*dx*.55*dt;
      if(Math.abs(vz)<.85)vz+=(vz>0?1:-1)*1.95*dt;
    }
    if(o.kind==="steam" && !p.air) {
      p.air=true;vy=3.08;p.still=0;
      if(Math.abs(vz)<1.3)vz=vz>0?1.3:-1.3;
      beep(120,.25,SET.sfx*.5,"triangle",530);
    }
    if(o.kind==="belt" || o.kind==="boost" || o.kind==="wind"){
      const a=o.kind==="belt"?3.4:o.kind==="boost"?8.5:4.3;
      vx+=Math.sin(o.a)*a*dt;vz-=Math.cos(o.a)*a*dt;
    }
    if(o.kind==="tunnel") {
      p.x=o.toX;p.z=o.toZ;p.air=false;p.y=vy=0;
      const s=Math.min(4,Math.max(1.4,Math.hypot(vx,vz)*.64));
      vx=s*Math.sin(o.a);vz=-s*Math.cos(o.a);p.still=0;
      toast("Secret passage",900);beep(300,.22,SET.sfx*.55,"sine",880);
      return true;
    }
  }
  return false;
}


