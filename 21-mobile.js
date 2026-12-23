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
  if(e.button!==0 || state==="menu" || !$("panel").hidden || touches.size>=2) return;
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
// A single dynamic ribbon. The filled distance is power, not predicted roll-out.
// Lob samples the first flight parabola until first landing or the rail.
function makeAim(){
  const g=new THREE.BufferGeometry();
  for(const name of ["position","color"])g.setAttribute(name,new THREE.BufferAttribute(new Float32Array(32*6*3),3).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc}));
  m.frustumCulled=false;
  scene.add(m);
  return m;
}
function aimDots(p){
  arrow.visible=state==="aim";
  if(!arrow.visible)return;
  const dx=Math.sin(aim),dz=-Math.cos(aim),lob=shotType==="lob";
  const speed=Math.max(.1,launchSpeed(charging?pw:.57)),v=speed*.82904,up=speed*.55919;
  const base=groundAt(p.x,p.z).floor+BALL;
  const start=camMode?.68:.18, end=lob?clamp(2*v*up/GRAV,start+.3,10):clamp(dist(p)-CR,.65,4.8);
  const {position,color}=arrow.geometry.attributes;
  const path=[];
  for(let i=0;i<=32;i++){
    const d=start+(end-start)*i/32,x=p.x+d*dx,z=p.z+d*dz;
    if(!insideCourse(x,z)||(!lob&&Math.hypot(x-hole.cup.x,z-hole.cup.z)<CR+.03))break;
    const turf=H0(x,z),t=d/v,loft=base+up*t-.5*GRAV*t*t;
    if(lob&&loft<turf+BALL-.015&&i>2)break;
    path.push([x,lob?Math.max(turf+.028,loft):turf+.016,z]);
  }
  let n=0;
  for(let i=1;i<path.length;i++){
    const remaining=path.length-i,lit=(i-.5)/(path.length-1)<=pw;
    const c=new THREE.Color(lit?(i/path.length<.64?0x3bf7d4:i/path.length<.87?0xffda55:0xff744d):lob?0xffecae:0xe8ffff);
    const vertex=(j,s,w)=>{
      const [x,y,z]=path[j];
      position.setXYZ(n,x-s*dz*w,y,z+s*dx*w);
      color.setXYZ(n++,c.r,c.g,c.b);
    };
    if(remaining>3&&i%5===0)continue;
    const w=lit?.052:.03,a=remaining<=3?remaining*.045:w,b=remaining<=3?(remaining-1)*.045:w;
    vertex(i-1,1,a);vertex(i-1,-1,a);vertex(i,1,b);
    vertex(i-1,-1,a);vertex(i,-1,b);vertex(i,1,b);
  }
  arrow.geometry.setDrawRange(0,n);
  position.needsUpdate=color.needsUpdate=true;
}
let reveal=0;
let camBack=2.2,camUp=1.25;
function followBall(p,dt){
  if(reveal){
    reveal=charging||touches.size||camMode||state==="roll"||SET.calm?0:Math.max(0,reveal-dt/.98);
    $("intro").hidden=!reveal;
    $("intro").style.opacity=Math.min(1,reveal*4);
  }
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
  const goal=Math.min(want,Math.max(.43,t+.28));
  const rise=t<goal?.34*goal/Math.max(t,.095):0;
  const k=1-Math.exp(-dt*8), height=Math.max(Math.sin(tilt)*radius+.16,rise+.13);
  camBack+=(goal-camBack)*k; camUp+=(height-camUp)*k;
  const back=Math.min(camBack,goal+.035);
  const eye=y+Math.max(camUp,rise+.15);
  camera.position.set(p.x-sx*back,eye,p.z-sz*back);
  const ahead=Math.min(lead,back*.83,1.7);
  const x=p.x+sx*ahead,z=p.z+sz*ahead;
  const ease=reveal*reveal*(3-2*reveal);
  if(ease)camera.position.lerp(V(1.1,2.85,2.25),ease);
  camera.lookAt(x*(1-ease),.08+y*.73+H0(x,z)*.27,z*(1-ease)-4*ease);
}
let oldPower=-1;
function showPower(p) {
  const ready=state==="aim", ctl=$("ctl"), meter=$("meter");
  ctl.classList.toggle("waiting",!ready);
  ctl.classList.toggle("charging",charging);
  if(!ready) return;
  const k=charging?pw:0, pct=Math.round(k*100);
  // The meter follows the projected ball, below the line of play.
  camera.updateMatrixWorld();
  const bottom=p.g.position.clone().addScaledVector(V(0,-1,0).applyQuaternion(camera.quaternion),BALL).project(camera);
  meter.style.bottom=Math.round(camMode?innerHeight*.13:clamp((1+bottom.y)*innerHeight/2-meter.offsetHeight-5,8,innerHeight*.54))+"px";
  if(oldPower!==pct){
    oldPower=pct;
    $("fill").style.strokeDashoffset=String(100-pct);
    const path=$("arc"), pos=path.getPointAtLength(k*path.getTotalLength());
    $("pin").setAttribute("transform","translate("+pos.x+" "+pos.y+")");
    $("pct").textContent=pct+"%";
  }
}
