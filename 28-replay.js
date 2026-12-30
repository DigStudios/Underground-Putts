// V10 solo play. Capture samples after fixed physics steps. Playback is
// read-only and runs on its own clock, including the original cart phase.
let recording=[], comparison=null, ghostMesh=null, playback=null;
let golferSlot=0,recordPrefix="up12.practice.";
function scoreKey(c,i){return recordPrefix+"best."+c+"."+i;}
function medal(n,par){return !n?"":n===1?"Ace":n<par?"Gold":n===par?"Silver":"Bronze";}
function ghostKey(){return recordPrefix+"ghost."+COURSE+"."+H;}
function resetRecording(){
  recording=[];comparison=null;playback=null;
  $("stopFilm").hidden=true;
  if(net.on||P.length!==1)return;
  const saved=ls(ghostKey(),null);
  if(Array.isArray(saved)&&saved.length<=8&&saved.every(s=>Array.isArray(s.frames)&&s.frames.length>1&&s.frames.every(f=>Array.isArray(f)&&f.length===4&&f.every(Number.isFinite))))comparison=saved;
  if(!ghostMesh){
    ghostMesh=add(new THREE.SphereGeometry(BALL,18,12),new THREE.MeshBasicMaterial({color:0x83fffe,transparent:true,opacity:.5,depthWrite:false}),0,0,0,scene,false);
  }
  ghostMesh.visible=false;
}
function captureFrame(p){
  const s=recording.at(-1);
  if(!s)return;
  s.frames.push([Math.round(obsNow*1000),Math.round(p.x*1000),Math.round((H0(p.x,p.z)+BALL+p.y)*1000),Math.round(p.z*1000)]);
}
const fireBase=release;
release=function(){
  const power=pw, heading=aim, was=state;
  fireBase();
  if(was==="aim"&&state==="roll"&&!net.on&&P.length===1){
    recording.push({power,heading,frames:[]}); captureFrame(P[0]);
  }
};
function saveRun(){
  const p=P[0];
  if(net.on||P.length!==1)return;
  if(p.outcome==="holed"&&recording.length===p.st&&p.st<=(comparison?.length??Infinity))sv(ghostKey(),recording);

}
// Discontinuous resets and rifts must never interpolate across solid rock.
function readFrame(s,elapsed){
  const f=s.frames, ms=f[0][0]+elapsed*1000;
  let a=0,b=f.length-1;
  while(a+1<b){const m=(a+b)>>1;if(f[m][0]<=ms)a=m;else b=m;}
  const lo=f[a],hi=f[b];
  let t=clamp((ms-lo[0])/Math.max(1,hi[0]-lo[0]),0,1);
  if(Math.hypot(hi[1]-lo[1],hi[3]-lo[3])>1000)t=Math.round(t);
  const v=j=>(lo[j]+(hi[j]-lo[j])*t)/1000;
  return {x:v(1),y:v(2),z:v(3),clock:v(0),finished:ms>=f.at(-1)[0]};
}
function updateGhost(p){
  if(!ghostMesh)return;
  const ref=comparison?.[p.st-1];
  ghostMesh.visible=!!(SET.ghost&&ref&&!net.on&&state==="roll"&&!p.done&&P.length===1);
  if(!ghostMesh.visible)return;
  const q=readFrame(ref,p.time);
  ghostMesh.position.set(q.x,q.y,q.z);
  ghostMesh.visible=!q.finished&&Math.hypot(q.x-p.x,q.z-p.z)>.17;
}
function startFilm(){
  if(!recording.length||net.on||state!=="between")return;
  playback={index:0,t:0,oldClock:obsNow,view:[camMode,camHead,aim,pitch,zoom],last:P[0].g.position.clone()};
  $("panel").hidden=$("hud").hidden=$("ctl").hidden=true;
  $("stopFilm").hidden=false;filmControls();state="replay";camMode=0;pitch=.68;zoom=3.15;intro=0;
  $("toast").style.transition="none";$("toast").style.opacity=0;arrow.visible=false;if(powerBar)powerBar.visible=false;
  if(ghostMesh)ghostMesh.visible=false;
}
function stopFilm(){
  if(!playback)return;
  $("filmControls")?.remove();
  [camMode,camHead,aim,pitch,zoom]=playback.view;
  obsNow=playback.oldClock;P[0].g.position.copy(playback.last);
  $("toast").style.transition="";playback=null;state="between";$("stopFilm").hidden=true;
  $("hud").hidden=$("ctl").hidden=$("panel").hidden=false;
}
$("stopFilm").onclick=stopFilm;
addEventListener("keydown",e=>{if(playback&&e.key==="Escape"){e.stopImmediatePropagation();stopFilm();}},true);
function filmTick(dt){
  const f=playback, s=recording[f.index], q=readFrame(s,f.t),b=P[0].g;
  if(!f.t){camHead=aim=s.heading;focus=orbit=0;b.userData.last=null;}
  const delta=readFrame(s,f.t+.045);
  const speed=Math.hypot(delta.x-q.x,delta.z-q.z);
  if(speed>.002&&speed<.95)aim=Math.atan2(delta.x-q.x,q.z-delta.z);
  const y=q.y-H0(q.x,q.z)-BALL;
  const actor={x:q.x,z:q.z,y,h:aim,g:b,cup:y<-.01,done:y<-.1,
    out:!insideCourse(q.x,q.z)&&!hole.islands.some(poly=>overIsland(poly,q.x,q.z))};
  obsNow=q.clock;clock+=dt;
  pole.position.y=dist(actor)<3.5?5.5:.88;flag.position.y=pole.position.y+.64;
  b.visible=true;updateBall(actor,false);followBall(actor,dt);
  animateCavern();renderer.render(scene,camera);
  $("stopFilm").textContent="Shot "+(f.index+1)+" / "+recording.length+" · "+Math.round(s.power*100)+"%   ×";
  f.t+=dt*(f.rate??1);
  if(f.t>(s.frames.at(-1)[0]-s.frames[0][0])/1000+.37){
    f.t=0;if(++f.index>=recording.length)stopFilm();
  }
}
