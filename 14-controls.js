// The shot pointer and camera pointers are independent. Releasing a camera
// finger must never fire a shot, even during a pinch or a lost capture.
function setShotType(type){
  shotType=matchRules.shots==="both"?type:matchRules.shots;
  const b=$("shotType");
  b.textContent=shotType==="lob"?"Lob":"Roll";
  b.disabled=matchRules.shots!=="both";
  b.setAttribute("aria-pressed",String(shotType==="lob"));
}
function toggleShot(){
  if(state!=="aim"||charging||!$("panel").hidden||matchRules.shots!=="both")return;
  setShotType(shotType==="roll"?"lob":"roll");
}
$("shotType").onclick=toggleShot;
function launchSpeed(power){
  return (4.25*power+7.25*power**1.65)*(matchRules.modifier==="turbo"?1.18:1);
}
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
  const p=P[turn], s=launchSpeed(pw);
  const t=groundAt(p.x,p.z), dx=Math.sin(aim), dz=-Math.cos(aim);
  const scale=Math.hypot(1,dx*t.dx+dz*t.dz);
  vx=s*dx/scale; vz=s*dz/scale; vy=0;
  p.y=0; p.air=shotType==="lob"; p.cup=false;
  if(p.air){
    // 34 degree loft. Preserve horizontal heading at launch, even on grades.
    vx=s*dx*.82904;vz=s*dz*.82904;vy=s*.55919;
  }
  p.reset=false;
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
  if(e.code==="KeyL"&&!e.repeat)toggleShot();
  if(e.key==="Escape" && charging){e.stopImmediatePropagation();cancelShot();return;}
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
