// The planner uses the same metric coordinates as the simulation. A tap
// stages the new direction. Closing the panel leaves the original aim alone.
let planAngle=0;
function guideRay(p,a,length=50){
  const dx=Math.sin(a),dz=-Math.cos(a);
  let t=length, rail=null;
  for(const r of hole.rails){
    const approach=dx*r.nx+dz*r.nz;
    if(approach>=-1e-6)continue;
    const from=(p.x-r.x)*r.nx+(p.z-r.z)*r.nz;
    const d=(BALL-from)/approach;
    const u=(p.x+dx*d-r.x)*r.tx+(p.z+dz*d-r.z)*r.tz;
    if(d>=0&&d<t&&u>=0&&u<=r.len){t=d;rail=r;}
  }
  return [p.x+t*dx,p.z+t*dz,rail,t];
}
function bankLine(p,a,limit=45,power=.65){
  const [x,z,r,d]=guideRay(p,a,limit);
  if(!r||r.backstop)return {x,z,d};
  const speed=launchSpeed(power),sx=speed*Math.sin(a),sz=-speed*Math.cos(a);
  const vn=sx*r.nx+sz*r.nz,b=cushionBounce(r,vn),k=cushionSlip(vn);
  const dx=(sx-vn*r.nx)*k-b*vn*r.nx,dz=(sz-vn*r.nz)*k-b*vn*r.nz;
  const theta=Math.atan2(dx,-dz);
  const [u,v]=guideRay({x,z},theta,Math.min(3,limit-d));
  return {x,z,d,u,v,theta};
}
function drawPlan(){
  const layer=$("planWorld");
  if(!layer||$("panel").hidden)return;
  if(state!=="aim"||P[turn]?.done){$("panel").hidden=true;return;}
  const p=P[turn], {x,z,u,v}=bankLine(p,planAngle);
  $("bankRay").setAttribute("d",u==null?"":"M"+x+" "+z+" L"+u+" "+v);
  const pos=(node,q)=>node.setAttribute("transform","translate("+q.x+" "+q.z+")");
  pos($("planBall"),p);
  $("planRay").setAttribute("d","M"+p.x+" "+p.z+" L"+x+" "+z);
  $("planAngle").textContent=(Math.atan2(Math.sin(planAngle),Math.cos(planAngle))*180/Math.PI).toFixed(1)+"°";
  for(const el of layer.querySelectorAll("[data-ob]")){
    const o=hole.obs[+el.dataset.ob];
    if(o.k==="R"||o.k==="P"){el.setAttribute("transform",hazardTransform(o,obsNow));continue;}
    if(o.k!=="m"&&o.k!=="b")continue;
    el.setAttribute("width",o.k==="m"?.98:.9); el.setAttribute("x",o.k==="m"?-.49:-.45);
    el.setAttribute("transform","translate("+barAt(o).join(" ")+") rotate("+Math.atan2(o.rz,o.rx)*180/Math.PI+")");
  }
  updatePrediction();
  $("planPeers").innerHTML=P.filter(q=>q!==p&&!q.done).map(q=>'<circle cx="'+q.x+'" cy="'+q.z+'" r=".21" fill="#ffbc6e"/>').join("");
}
function openPlan(){
  if(state!=="aim"||!$("panel").hidden||net.on&&net.room.phase!=="play")return;
  resetControls();intro=0;planAngle=aim;
  const h=hole, rotate=h.zmax-h.zmin>h.xmax-h.xmin;
  const bounds=rotate?[-h.zmax-1,h.xmin-1,h.zmax-h.zmin+2,h.xmax-h.xmin+2]:[h.xmin-1,h.zmin-1,h.xmax-h.xmin+2,h.zmax-h.zmin+2];
  panel(`<div id="planner"><div class="planHead"><strong>${H+1} · ${h.name}</strong><span>${net.on?"Live · timer running":COURSE===3?"Red gap · Cyan ferry · Gold rotor":"Tap to aim · Pinch to zoom"}</span></div>
    <svg id="planMap" viewBox="${bounds.join(" ")}"><g id="planWorld" transform="rotate(${rotate?90:0})">
    <polygon points="${h.points.join(" ")}" fill="${THEMES[COURSE].turf[2]}" stroke="#f9b563" stroke-width=".22" stroke-linejoin="round"/>
    ${mapFeatures(h,obsNow)}
    <circle cx="${h.cup.x}" cy="${h.cup.z}" r=".33" stroke="#fff5c4" stroke-width=".1" fill="#141327"/>
    <g id="planPeers"></g><path id="planRay" stroke="#fff" stroke-width=".097" stroke-dasharray=".19 .16"/>
    <path id="bankRay" stroke="#88fcff" stroke-width=".1" stroke-dasharray=".16 .13"/><g id="planBall"><circle r=".41" fill="#86f8ff66"/><circle r=".21" fill="#fff"/></g>
    </g></svg>
    <div class="planFoot"><button id="x">Cancel</button><button id="nudgeL" aria-label="Aim left">−</button><b id="planAngle"></b><button id="nudgeR" aria-label="Aim right">+</button><button class="go" id="useLine">Set aim</button></div></div>`);
  const map=$("planMap");
  function point(e){
    const q=new DOMPoint(e.clientX,e.clientY).matrixTransform($("planWorld").getScreenCTM().inverse()),p=P[turn];
    if(Math.hypot(q.x-p.x,q.y-p.z)>.12)planAngle=Math.atan2(q.x-p.x,p.z-q.y);
    drawPlan();
  }
  map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);point(e);};
  map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))point(e);};
  $("nudgeL").onclick=()=>{planAngle-=Math.PI/1800;drawPlan();};
  $("nudgeR").onclick=()=>{planAngle+=Math.PI/1800;drawPlan();};
  attachPlan(map,bounds);
  $("useLine").onclick=()=>{if(state==="aim")aim=planAngle;$("panel").hidden=true;};
  drawPlan();
}
$("plan").onclick=openPlan;
addEventListener("keydown",e=>{
  if(e.key.toLowerCase()==="m"&&!e.repeat&&state==="aim"){
    if($("planner")&&!$("panel").hidden)$("x").click();else openPlan();
  }
});