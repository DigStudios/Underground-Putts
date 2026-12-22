// The shot pointer and camera pointers are independent. Releasing a camera
// finger must never fire a shot, even during a pinch or a lost capture.
let shotPointer=null, chargeStart=0;
function updateCharge() {
  if(!charging) return;
  ct=Math.max(0,(performance.now()-chargeStart)/1000);
  pw=(1-Math.abs((ct/1.56)%2-1))**1.14;
}
function press() {
  if(state!=="aim" || charging || !$("panel").hidden) return false;
  chargeStart=performance.now();
  charging=true; ct=pw=0;
  return true;
}
function cancelShot() {
  shotPointer=null; charging=false; ct=pw=0;
}
function release() {
  if(state!=="aim" || !charging) return;
  charging=false;
  if(pw<.04) {pw=0; return;}
  const p=P[turn], s=(4.25*pw+7.25*pw**1.65)*(lob?.86:1);
  const t=groundAt(p.x,p.z), dx=Math.sin(aim), dz=-Math.cos(aim);
  const scale=lob?1:Math.hypot(1,dx*t.dx+dz*t.dz);
  vx=s*dx/scale; vz=s*dz/scale; vy=lob?1.6+3.55*pw:0;
  p.y=0; p.air=lob; p.cup=false;
  p.time=p.still=p.rest=p.soundAt=0;
  shot={x:p.x,z:p.z};
  p.st++; p.h=aim; state="roll"; hud();
}
const hit=$("hit"), keys={};
hit.onpointerdown=e=>{
  if(e.button!==0 || shotPointer!==null) return;
  e.preventDefault();
  if(!press()) return;
  shotPointer=e.pointerId;
  hit.setPointerCapture(e.pointerId);
};
hit.onpointerup=e=>{
  if(e.pointerId!==shotPointer) return;
  shotPointer=null;
  const rect=hit.getBoundingClientRect();
  if(e.clientY<rect.top-48) return cancelShot();
  updateCharge(); release();
};
hit.onpointercancel=hit.onlostpointercapture=e=>{
  if(e.pointerId===shotPointer) cancelShot();
};
addEventListener("keydown",e=>{
  if(state==="menu" || !$("panel").hidden || /INPUT|SELECT/.test(e.target.tagName)) return;
  keys[e.key]=1;
  if(e.code==="Space") {
    e.preventDefault();
    if(!e.repeat) press();
  }
});
addEventListener("keyup",e=>{
  keys[e.key]=0;
  if(e.code==="Space" && shotPointer===null && charging) {updateCharge();release();}
});
function resetControls(){
  cancelShot();
  for(const k in keys) delete keys[k];
  touches.clear();
}
addEventListener("blur",resetControls);
document.addEventListener("visibilitychange",()=>{if(document.hidden) resetControls();});
