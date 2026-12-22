// Camera gestures live on the playfield. The separate left button owns
// its own pointer, so a second finger can aim while power is building.
const LOOK=2.3, touches=new Map(), canvas=$("c");
let pitch=.45,zoom=2.45,look=LOOK,orbit=0,focus=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const setZoom=z=>zoom=clamp(z,1.2,4.5);
canvas.addEventListener("wheel",e=>{
  e.preventDefault();setZoom(zoom*(e.deltaY>0?1.11:.90));
},{passive:false});
canvas.addEventListener("pointerdown",e=>{
  if(state==="menu" || touches.size>=2) return;
  canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
canvas.addEventListener("pointermove",e=>{
  const old=touches.get(e.pointerId);
  if(!old) return;
  const pt={x:e.clientX,y:e.clientY};
  if(touches.size===2) {
    const q=[...touches].find(([id])=>id!==e.pointerId)[1];
    const a=Math.hypot(old.x-q.x,old.y-q.y), b=Math.hypot(pt.x-q.x,pt.y-q.y);
    if(a>8 && b>8) setZoom(zoom*a/b);
  }else{
    const dx=pt.x-old.x;
    const sensitivity=(charging?.0024:.0058)*(Math.abs(dx)<3?.58:1);
    if(state==="aim") aim+=dx*sensitivity;
    else orbit+=dx*.007;
    pitch=clamp(pitch+(pt.y-old.y)*.004,.12,1.24);
  }
  touches.set(e.pointerId,pt);
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])
  canvas.addEventListener(event,e=>touches.delete(e.pointerId));
function goFullscreen() {
  const el=document.documentElement, request=el.requestFullscreen || el.webkitRequestFullscreen;
  if(request && !document.fullscreenElement) Promise.resolve(request.call(el)).catch(()=>{});
  else if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
}
const full=document.createElement("button");
full.id="fullscreen";full.title="Toggle fullscreen";full.setAttribute("aria-label",full.title);
full.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
full.onclick=goFullscreen;$("tools").appendChild(full);
hit.oncontextmenu=e=>e.preventDefault();
function makeAim() {
  const group=new THREE.Group(), circle=new THREE.CircleGeometry(1,16);
  for(let i=0;i<15;i++){
    const m=new THREE.Mesh(circle,new THREE.MeshBasicMaterial({color:0xffffff,
      depthWrite:false,transparent:true,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));
    group.add(m);
  }
  scene.add(group);
  return group;
}
let powerBar;
function showPowerBar(p){
  if(!powerBar){
    powerBar=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({transparent:true,opacity:.75,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));
    scene.add(powerBar);
  }
  powerBar.visible=state==="aim" && charging && pw>0;
  if(!powerBar.visible) return;
  // a strip from the ball along the shot: longer and hotter with more power
  const dx=Math.sin(aim),dz=-Math.cos(aim),max=.2+2.3*pw;
  let len=0;
  while(len<max && insideCourse(p.x+dx*(len+.05),p.z+dz*(len+.05))) len+=.05;
  powerBar.position.set(p.x,groundAt(p.x,p.z).y+.008,p.z);
  powerBar.rotation.y=-aim;
  powerBar.scale.set(.09,1,Math.max(.05,len));
  powerBar.material.color.setHex(pw<.5?0x4dffe3:pw<.8?0xffdf46:0xff6647);
}
function aimDots(p) {
  showPowerBar(p);
  arrow.visible=state==="aim";
  if(!arrow.visible) return;
  const step=clamp((dist(p)-.33)/16,.055,.30),dx=Math.sin(aim),dz=-Math.cos(aim);
  let clear=true;
  arrow.children.forEach((m,i)=>{
    const d=.25+step*i,x=p.x+d*dx,z=p.z+d*dz;
    if(Math.hypot(x-hole.cup.x,z-hole.cup.z)<CR+.035 || !insideCourse(x,z)) clear=false;
    m.visible=clear && (!camMode || d>.75);
    if(!m.visible)return;
    const t=groundAt(x,z);
    m.position.set(x,t.y+.012,z);
    m.quaternion.setFromUnitVectors(V(0,0,1),V(-t.dx,1,-t.dz).normalize());
    const lit=i<Math.round(15*pw);
    m.scale.setScalar(Math.min(.058,step*.29)*(lit?1.18:1)*(1-i*.018));
    m.material.color.setHex(lit?(i<7?0x4dffe3:i<12?0xffdf46:0xff6647):0xffffff);
    m.material.opacity=lit?1:.92-.035*i;
  });
}
let camBack=2.2,camUp=1.25;
let intro=0;
const introBuild=build;
build=function(h){introBuild(h);intro=SET.calm?0:1;};
function followBall(p,dt){
  if(intro>0 && !charging && state==="aim"){
    intro-=dt/2.2;
    const last=hole.way.length-1, e=Math.max(0,intro)**1.3, i=Math.round(e*last);
    const q=hole.way[i], fx=Math.sin(q.a), fz=-Math.cos(q.a);
    camera.position.set(q.x-fx*(2+e),1.5+2.2*e,q.z-fz*(2+e));
    camera.lookAt(q.x+fx*1.5,0,q.z+fz*1.5);
    return;
  }
  intro=0;
  const base=groundAt(p.x,p.z).floor, y=base+Math.max(0,p.y||0);
  const drop=p.cup && (p.done || p.y<-BALL);
  const target=drop?1:dist(p)<3.6?.44*clamp(1-(dist(p)-.4)/3.2,0,1):0;
  focus+=((SET.calm?0:target)-focus)*(1-Math.exp(-dt*7));
  if(state==="aim") orbit=0;
  const dir=aim+orbit-camHead;
  camHead+=Math.atan2(Math.sin(dir),Math.cos(dir))*(1-Math.exp(-dt*16));
  const sx=Math.sin(camHead),sz=-Math.cos(camHead);
  if(camMode && !drop){
    camera.position.set(p.x,y+.22,p.z);
    camera.lookAt(p.x+sx*2,y+.13+H0(p.x+sx,p.z+sz)-base,p.z+sz*2);
    p.g.visible=false;
    return;
  }
  const tilt=pitch+(1.15-pitch)*focus, radius=zoom+(1.38-zoom)*focus;
  const want=Math.min(2.65,Math.cos(tilt)*radius), lead=Math.min(LOOK,radius*.82)*(1-focus);
  // distance behind the ball before the view line crosses a wall
  let t=0;
  while(t<want && insideCourse(p.x-sx*(t+.05),p.z-sz*(t+.05))) t+=.05;
  const goal=Math.min(want,Math.max(.9,t+.5));
  const rise=t<goal?.25*goal/Math.max(t,.15):0;
  const k=1-Math.exp(-dt*8), height=Math.max(Math.sin(tilt)*radius+.16,rise+.13);
  camBack+=(goal-camBack)*k; camUp+=(height-camUp)*k;
  const back=camBack;
  const eye=y+camUp;
  camera.position.set(p.x-sx*back,eye,p.z-sz*back);
  const x=p.x+sx*lead,z=p.z+sz*lead;
  camera.lookAt(x,.08+y*.73+H0(x,z)*.27,z);
}
let oldPower=-1;
function showPower(p) {
  const ready=state==="aim", ctl=$("ctl"), meter=$("meter");
  ctl.classList.toggle("waiting",!ready);
  ctl.classList.toggle("charging",charging);
  if(!ready) return;
  const k=charging?pw:0, pct=Math.round(k*100);
  // Place the arc a constant screen gap ahead of the projected ball,
  // keeping both thumbs clear. First person uses a fixed lower anchor.
  camera.updateMatrixWorld();
  const top=p.g.position.clone().addScaledVector(V(0,1,0).applyQuaternion(camera.quaternion),BALL).project(camera);
  let bottom=camMode?innerHeight*.27:clamp((1+top.y)*innerHeight/2+7,28,innerHeight*.67);
  // On a short putt the arc could cover the hole. Clear the back edge
  // of the opening before it reaches the normal gauge position.
  if(dist(p)<4.3){
    const far=V(hole.cup.x+Math.sin(camHead)*CR,0,hole.cup.z-Math.cos(camHead)*CR).project(camera);
    if(far.z<1 && far.z>0 && Math.abs(far.x)<.7) {
      const margin=clamp((4.3-dist(p))/1.5,0,1);
      const clear=(1+far.y)*innerHeight/2+8;
      if(clear>bottom) bottom+=margin*(Math.min(clear,innerHeight*.75)-bottom);
    }
  }
  meter.style.bottom=Math.round(bottom)+"px";
  if(oldPower!==pct){
    oldPower=pct;
    $("fill").style.strokeDashoffset=String(100-pct);
    const path=$("arc"), pos=path.getPointAtLength(k*path.getTotalLength());
    $("pin").setAttribute("transform","translate("+pos.x+" "+pos.y+")");
    $("pct").textContent=pct+"%";
  }
}
