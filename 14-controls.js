// The shot pointer and camera pointers are independent. Releasing a camera
// finger must never fire a shot, even during a pinch or a lost capture.
let shotPointer=null, chargeStart=0, pullStart=null, cancelPending=false;
function haptic(ms){
  if(typeof navigator!=="undefined" && SET.haptics && navigator.vibrate) navigator.vibrate(Array.isArray(ms)?ms.map(n=>Math.round(n*(SET.vibration||1))):Math.round(ms*(SET.vibration||1)));
}
function pullPower(delta){
  const range=Math.max(64,Math.min(164,innerHeight*.32));
  return Math.max(0,Math.min(1,(delta-5)/range));
}
function updateCharge() {
  if(!charging || pullStart) return;
  ct=Math.max(0,(performance.now()-chargeStart)/1000);
  pw=chargePower(ct/(SET.precision?2:1));
}
function press() {
  if(state!=="aim" || charging || !$("panel").hidden) return false;
  chargeStart=performance.now();
  charging=true; cancelPending=false; ct=pw=0;
  return true;
}
function cancelShot() {
  shotPointer=null; charging=false; ct=pw=0; pullStart=null; cancelPending=false;
}
function release() {
  if(state!=="aim" || !charging) return;
  charging=false; pullStart=null;
  if(pw<.04) {pw=0; return;}
  const p=P[turn], s=launchSpeed(pw);
  const t=groundAt(p.x,p.z), dx=Math.sin(aim), dz=-Math.cos(aim);
  const scale=Math.hypot(1,dx*t.dx+dz*t.dz);
  vx=s*dx/scale; vz=s*dz/scale; vy=0;
  p.y=0; p.air=false; p.cup=false;
  p.time=p.still=p.rest=p.soundAt=0;
  shot={x:p.x,z:p.z};
  p.lastHazard=null; haptic(10); p.st++; p.h=aim; state="roll"; hud();
}
const hit=$("hit"), keys={};
function beginPull(e){
  if(shotPointer!==null || !press()) return;
  shotPointer=e.pointerId;
  pullStart={x:e.clientX,y:e.clientY,aim};
}
function movePull(e){
  if(!pullStart||e.pointerId!==shotPointer) return;
  aim=pullStart.aim+(e.clientX-pullStart.x)*.004*(SET.sense||1)*(SET.precision?.25:1);
  pw=pullPower(e.clientY-pullStart.y);
  cancelPending=e.clientY<pullStart.y-18;
}
function endPull(e){
  if(!pullStart||e.pointerId!==shotPointer) return;
  movePull(e);
  if(cancelPending||pw<.04){cancelShot();return;}
  shotPointer=null;pullStart=null;
  release();
}
hit.onpointerdown=e=>{
  if(e.button!==0 || shotPointer!==null) return;
  e.preventDefault();
  if(SET.control==="pull") beginPull(e);
  else if(press()) shotPointer=e.pointerId;
  if(shotPointer===e.pointerId) hit.setPointerCapture(e.pointerId);
};
hit.onpointermove=e=>{
  if(e.pointerId!==shotPointer) return;
  if(pullStart) movePull(e);
  else cancelPending=e.clientY<hit.getBoundingClientRect().top-36;
};
hit.onpointerup=e=>{
  if(pullStart) return endPull(e);
  if(e.pointerId!==shotPointer) return;
  shotPointer=null;
  const rect=hit.getBoundingClientRect();
  if(e.clientY<rect.top-36) return cancelShot();
  updateCharge(); release();
};
hit.onpointercancel=hit.onlostpointercapture=e=>{
  if(e.pointerId===shotPointer) cancelShot();
};
addEventListener("keydown",e=>{
  if(state==="menu" || !$("panel").hidden || /INPUT|SELECT/.test(e.target.tagName)) return;
  if(e.key==="Escape"&&charging){e.stopImmediatePropagation();cancelShot();return;}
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
