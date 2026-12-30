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
  if(state==="replay")return;
  if(state==="menu" || touches.size>=2) return;
  if(e.button!==0) return;
  intro=0;canvas.setPointerCapture(e.pointerId);
  if(touches.size && pullStart) cancelShot();
  if(!touches.size&&state==="aim"&&SET.control==="pull"&&!charging) beginPull(e);
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
});
canvas.addEventListener("pointermove",e=>{
  const old=touches.get(e.pointerId);
  if(!old) return;
  const pt={x:e.clientX,y:e.clientY};
  if(pullStart&&e.pointerId===shotPointer) movePull(e);
  else if(touches.size===2) {
    const q=[...touches].find(([id])=>id!==e.pointerId)[1];
    const a=Math.hypot(old.x-q.x,old.y-q.y), b=Math.hypot(pt.x-q.x,pt.y-q.y);
    if(a>8 && b>8) setZoom(zoom*a/b);
  }else{
    const dx=pt.x-old.x;
    const sensitivity=(charging?.0024:.0058)*(Math.abs(dx)<3?.58:1);
    if(state==="aim") aim+=dx*sensitivity*SET.sense*(SET.precision?.25:1);
    else orbit+=dx*.007*SET.camera;
    pitch=clamp(pitch+(pt.y-old.y)*.004*SET.camera,.12,1.24);
  }
  touches.set(e.pointerId,pt);
});
for(const event of ["pointerup","pointercancel","lostpointercapture"])
  canvas.addEventListener(event,e=>{
    touches.delete(e.pointerId);
    if(pullStart&&shotPointer===e.pointerId){
      if(event==="pointerup") endPull(e);
      else cancelShot();
    }
  });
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
// Stops iPhones starting a text selection while HOLD is held down.
hit.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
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
// Reuse a ribbon mesh. Sample both sides of every section on the actual lie.
const stripSegments=32;
let powerBar;
const powerColors=[0x48ff83,0xffec45,0xff9e28,0xff4549].map(c=>new THREE.Color(c));
function makePowerBar(){
  const geo=new THREE.BufferGeometry();
  const size=(stripSegments+1)*2+3;
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(size*3),3).setUsage(THREE.DynamicDrawUsage));
  const indices=[];
  for(let i=0;i<stripSegments*2;i+=2) indices.push(i,i+1,i+2,i+1,i+3,i+2);
  indices.push(size-3,size-2,size-1);
  geo.setIndex(indices);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    color:0xffffff,side:THREE.DoubleSide,depthWrite:false,transparent:true,
    stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=2;
  scene.add(mesh);
  return mesh;
}
function showPowerBar(p){
  if(!powerBar) powerBar=makePowerBar();
  powerBar.visible=state==="aim"&&!cancelPending;
  if(!powerBar.visible) return 0;
  const dx=Math.sin(aim), dz=-Math.cos(aim);
  const max=.91+pw*2.34;
  let len=0;
  while(len<max){
    const next=Math.min(len+.04,max);
    if(!insideCourse(p.x+dx*next,p.z+dz*next)) break;
    len=next;
  }
  if(len<.24){powerBar.visible=false;return 0;}
  const start=BALL*.96, tip=Math.min(.30,(len-start)*.48);
  const a=powerBar.geometry.attributes.position;
  function vertex(i,d,w){
    const x=p.x+dx*d-dz*w,z=p.z+dz*d+dx*w;
    a.setXYZ(i,x,H0(x,z)+.032,z);
  }
  for(let j=0;j<=stripSegments;j++){
    const d=start+(len-tip-start)*j/stripSegments;
    vertex(j*2,d,-.054);
    vertex(j*2+1,d,.054);
  }
  vertex(a.count-3,len-tip,-Math.min(.155,tip*.7));
  vertex(a.count-2,len-tip,Math.min(.155,tip*.7));
  vertex(a.count-1,len,0);
  a.needsUpdate=true;
  const t=pw*3, i=Math.min(2,Math.floor(t));
  powerBar.material.color.copy(powerColors[i]).lerp(powerColors[i+1],t-i);
  powerBar.material.opacity=charging?.98:.74;
  return len;
}
function aimDots(p) {
  const length=showPowerBar(p);
  arrow.visible=state==="aim"&&SET.guide&&!cancelPending;
  if(!arrow.visible) return;
  const step=clamp((dist(p)-.33)/16,.055,.30),dx=Math.sin(aim),dz=-Math.cos(aim);
  const bank=bankLine(p,aim,5,charging?Math.max(.2,pw):.65);
  let clear=true;
  arrow.children.forEach((m,i)=>{
    const d=.25+step*i, banked=d>bank.d&&bank.theta!=null;
    const x=banked?bank.x+Math.sin(bank.theta)*(d-bank.d):p.x+d*dx;
    const z=banked?bank.z-Math.cos(bank.theta)*(d-bank.d):p.z+d*dz;
    if(Math.hypot(x-hole.cup.x,z-hole.cup.z)<CR+.035 || !insideCourse(x,z)) clear=false;
    m.visible=clear && d>length+.065 && (!camMode || d>.75);
    if(!m.visible)return;
    const t=groundAt(x,z);
    m.position.set(x,t.y+.012,z);
    m.quaternion.setFromUnitVectors(V(0,0,1),V(-t.dx,1,-t.dz).normalize());
    const lit=i<Math.round(15*pw);
    m.scale.setScalar(Math.min(.058,step*.29)*(lit?1.18:1)*(1-i*.018));
    m.material.color.setHex(banked?0x67fbff:lit?(i<7?0x4dffe3:i<12?0xffdf46:0xff6647):0xffffff);
    m.material.opacity=lit?1:.92-.035*i;
  });
}
let camBack=2.2,camUp=1.25;
let intro=0;
const introBuild=build;
build=function(h){introBuild(h);intro=SET.calm?0:1;};
function followBall(p,dt){
  if(intro>0 && !charging && state==="aim"){
    intro-=dt/(rules11==="champion"?3.4:2.2);
    const last=hole.way.length-1, e=Math.max(0,intro)**1.3, i=Math.round(e*last);
    const j=Math.floor(e*last),r=hole.way[j],s=hole.way[Math.min(j+1,last)],t=e*last-j;
    const q={x:r.x+(s.x-r.x)*t,z:r.z+(s.z-r.z)*t,a:r.a+Math.atan2(Math.sin(s.a-r.a),Math.cos(s.a-r.a))*t};
    const fx=Math.sin(q.a), fz=-Math.cos(q.a);
    if(hole.fork&&rules11!=="reverse"){
      // Pan toward the branch and show where it rejoins the direct lane.
      const open=Math.sin(e*Math.PI), side=hole.fork.side*open*2;
      const z=-hole.fork.length*e;
      camera.position.set(side,1.5+1.65*e+open*1.6,z+2.2+open*2);
      camera.lookAt(side,0,z-1.8);return;
    }
    const sweep=Math.sin(e*Math.PI)*.83;
    camera.position.set(q.x-fx*(2+e)-fz*sweep,H0(q.x,q.z)+1.45+1.12*e+sweep,q.z-fz*(2+e)+fx*sweep);
    camera.lookAt(q.x+fx*1.5,0,q.z+fz*1.5);
    return;
  }
  intro=0;
  const base=groundAt(p.x,p.z).floor, y=base+Math.max(0,p.y||0);
  // Out of bounds: hold the camera and watch the ball drop away.
  if(p.out && !camMode){camera.lookAt(p.x,base+Math.max(-.5,p.y),p.z);return;}
  const drop=p.cup && (p.done || p.y<-BALL);
  const target=drop?1:dist(p)<3.6?.44*clamp(1-(dist(p)-.4)/3.2,0,1):0;
  focus+=((SET.calm?0:target)-focus)*(1-Math.exp(-dt*7));
  if(state==="aim") orbit=0;
  const tracking=state==="roll"&&!SET.calm&&!drop;
  const speed=tracking?Math.hypot(net.on?p.vx:vx,net.on?p.vz:vz):0;
  const dir=(tracking?(speed>.55?p.h:camHead-orbit):aim)+orbit-camHead;
  const yaw=Math.atan2(Math.sin(dir),Math.cos(dir));
  camHead+=tracking?clamp(yaw*(1-Math.exp(-dt*5)),-dt*3.5,dt*3.5):yaw*(1-Math.exp(-dt*16));
  const sx=Math.sin(camHead),sz=-Math.cos(camHead);
  if(camMode && !drop){
    camera.position.set(p.x,y+.22,p.z);
    camera.lookAt(p.x+sx*2,y+.13+H0(p.x+sx,p.z+sz)-base,p.z+sz*2);
    p.g.visible=false;
    return;
  }
  const lift=tracking?Math.min(.24,speed*.029):0;
  const tilt=pitch+(1.15-pitch)*focus+lift, radius=zoom+(1.38-zoom)*focus+lift*2;
  const want=Math.min(2.65,Math.cos(tilt)*radius), lead=Math.min(LOOK,radius*.82)*(1-focus);
  // distance behind the ball before the view line crosses a wall
  let t=0;
  while(t<want && insideCourse(p.x-sx*(t+.05),p.z-sz*(t+.05))) t+=.05;
  const goal=Math.min(want,Math.max(.9,t+.5));
  const rise=t<goal?.25*goal/Math.max(t,.15):0;
  const k=1-Math.exp(-dt*8), height=Math.max(Math.sin(tilt)*radius+.16,rise+.13);
  camBack=goal<camBack?goal:camBack+(goal-camBack)*k;
  // Raise the sightline promptly at rail edges and above nearby cart roofs.
  let floor=rise+.12;
  for(const {group} of carts){
    const dx=p.x-group.position.x,dz=p.z-group.position.z,d=dx*sx+dz*sz;
    if(d>0&&d<camBack+.4&&Math.abs(dx*sz-dz*sx)<.64)
      floor=Math.max(floor,Math.min(2.9,.83*camBack/Math.max(.25,d)));
  }
  camUp=Math.max(floor,camUp+(height-camUp)*k);
  const back=camBack;
  const eye=y+camUp;
  camera.position.set(p.x-sx*back,eye,p.z-sz*back);
  const x=p.x+sx*lead,z=p.z+sz*lead;
  camera.lookAt(x,.08+y*.73+H0(x,z)*.27,z);
}
function showPower(p) {
  const ctl=$("ctl"), meter=$("meter"), hint=$("cancelHint");
  const ready=state==="aim", pulling=SET.control==="pull";
  ctl.classList.toggle("waiting",!ready);
  if(!ready) return;
  ctl.classList.toggle("charging",charging);
  ctl.classList.toggle("pullMode",pulling);
  if(hit.dataset.control!==SET.control){
    hit.dataset.control=SET.control;
    hit.textContent=pulling?"PULL":"HOLD";
    hit.setAttribute("aria-label",pulling?"Drag down to power up, release to shoot":"Hold to charge, release to shoot. Slide up to cancel.");
  }
  meter.hidden=!charging||cancelPending;
  hint.hidden=!charging;
  hint.classList.toggle("cancel",cancelPending);
  const cancelText=cancelPending?"Release to cancel":pullStart?"Return to 0% to cancel":"Slide up to cancel";
  if(hint.textContent!==cancelText) hint.textContent=cancelText;
  const guide=$("shotHint");
  guide.hidden=charging||p.st>0||intro>0;
  const instructions=pulling?"Drag sideways to aim · Pull down to shoot":"Drag to aim · Hold to charge · Release to shoot";
  if(guide.textContent!==instructions) guide.textContent=instructions;
  if(meter.hidden) return;
  camera.updateMatrixWorld();
  const anchor=gPosition(p).project(camera);
  const x=camMode?innerWidth*.5:innerWidth*(anchor.x+1)/2;
  const y=camMode?innerHeight*.71:innerHeight*(1-anchor.y)/2;
  meter.style.left=clamp(x+68,42,innerWidth-50)+"px";
  meter.style.top=clamp(y,80,innerHeight-36)+"px";
  const percent=Math.round(100*pw)+"%";
  if(meter.textContent!==percent) meter.textContent=percent;
  meter.style.color="#"+powerBar.material.color.getHexString();
}
function gPosition(p){
  return V(p.x,groundAt(p.x,p.z).floor+BALL,p.z);
}

let touchEpoch=0;
// Phones sometimes drop the "finger lifted" event, leaving the power bar stuck.
// A new first finger means nothing else is down, so clear any leftover hold.
addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.pointerType!=="touch") return;
  touchEpoch++;
  touches.clear();
  if(shotPointer!==null || charging) cancelShot();
},true);
// When every finger is off the screen, a touch shot cannot still be charging.
for(const type of ["touchend","touchcancel"])
  addEventListener(type,e=>{
    if(e.touches.length) return;
    const epoch=touchEpoch, ended=shotPointer;
    if(ended===null) return;
    setTimeout(()=>{ if(touchEpoch===epoch && shotPointer===ended){ cancelShot(); touches.clear(); } },60);
  },{capture:true,passive:true});
