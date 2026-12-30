let planPower=50;
function extraSettings(){
 const select=(k,label,items)=>'<label>'+label+'<select style="width:auto" data-k="'+k+'">'+items.map(([value,n])=>'<option value="'+value+'" '+(value===SET[k]?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
 const slider=(k,label,min,max,step)=>'<label class="soundRow">'+label+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-k="'+k+'" value="'+SET[k]+'"></label>';
 const check=(k,label)=>'<label class="optRow">'+label+'<input type="checkbox" data-k="'+k+'" '+(SET[k]?'checked':'')+'></label>';
 return check("wheel","One-hand aim wheel")+slider("opacity","Button opacity",.35,1,.05)+slider("camera","Camera speed",.25,2,.05)+slider("echo","Cave echo",0,.6,.05)+slider("vibration","Vibration strength",.1,1,.1)+select("assist","Shot planner",[["assist","Assisted"],["pro","Pro"]])+check("precision","Fine aim & slow charge")+slider("sense","Aim speed",.25,2,.05)+check("left","Left-handed")+slider("size","Button size",.8,1.35,.05)+slider("offset","Button lift",0,28,1)+slider("horizontal","Button inset",0,65,1)+select("palette","Color support",[["normal","Standard"],["blue","Blue / gold"],["mono","High visibility"]])+select("quality","Graphics",[["auto","Automatic"],["low","Low"],["medium","Medium"],["high","High"],["ultra","Ultra"]]);
}
function attachPlan(map,bounds){
 const pro=rules11==="champion"||SET.assist==="pro"||net.on&&net.room.set.mode!=="stroke";
 map.insertAdjacentHTML("afterend",'<div class="simbar"><button id="resetZoom">1×</button><input aria-label="Preview power" type="range" min="4" max="100" value="'+planPower+'" id="simPower"><b id="simLabel"></b><span id="forecast"></span></div>');
 const g=$("planWorld");g.insertAdjacentHTML("beforeend",'<g id="predicted"></g>');
 for(const o of hole.obs)if(["P","b","m"].includes(o.k)){
  const a=o.k==="m"?CART.travel:1.05;
  g.insertAdjacentHTML("afterbegin",'<path d="M'+(o.x-o.rx*a)+' '+(o.z-o.rz*a)+'l'+o.rx*a*2+' '+o.rz*a*2+'" stroke="white" stroke-width=".12" stroke-dasharray=".1 .12"/>');
 }
 for(const [z,drop] of hole.drops){
  const q=hole.way.reduce((a,b)=>Math.abs(a.z-z)<Math.abs(b.z-z)?a:b);
  g.insertAdjacentHTML("beforeend",'<text transform="translate('+q.x+' '+z+') rotate('+(g.getAttribute("transform")==="rotate(90)"?-90:0)+')" fill="white" stroke="#122537" stroke-width=".11" paint-order="stroke" font-size=".72" text-anchor="middle">↓'+drop+'m</text>');
 }
 map.pro=pro;$("simPower").hidden=pro;
 $("simPower").oninput=e=>{planPower=+e.target.value;drawPlan()};
 $("planRay").style.opacity=pro?1:.15;$("bankRay").style.opacity=pro?0:.15;
 let pts=new Map(),pinch=false,scale=1,center=[bounds[0]+bounds[2]/2,bounds[1]+bounds[3]/2],origin=center.slice();
 function zoomMap(n,x,y){
  scale=clamp(n,1,5);
  if(scale===1)center=origin.slice();
  else if(x!=null){const p=new DOMPoint(x,y).matrixTransform(map.getScreenCTM().inverse());center=[p.x,p.y]}
  const w=bounds[2]/scale,h=bounds[3]/scale;
  map.setAttribute('viewBox',[center[0]-w/2,center[1]-h/2,w,h].join(" "));$("resetZoom").textContent=scale.toFixed(1)+"×";
 }
 $("resetZoom").onclick=()=>zoomMap(1);
 map.onwheel=e=>{e.preventDefault();zoomMap(scale*(e.deltaY<0?1.22:.82),e.clientX,e.clientY)};
 const move=map.onpointermove;
 let oldAngle;
 map.onpointerdown=e=>{if(!pts.size)oldAngle=planAngle;map.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);if(pts.size>1){pinch=true;planAngle=oldAngle;drawPlan()}};
 map.onpointermove=e=>{
  const old=pts.get(e.pointerId);if(!old)return;pts.set(e.pointerId,e);
  if(pts.size===2){
   const q=[...pts.values()].find(p=>p.pointerId!==e.pointerId),d=Math.hypot(old.clientX-q.clientX,old.clientY-q.clientY);
   if(d>10)zoomMap(scale*Math.hypot(e.clientX-q.clientX,e.clientY-q.clientY)/d,pinch&&scale===1?(e.clientX+q.clientX)/2:null,(e.clientY+q.clientY)/2)
  }else if(!pinch)move(e)
 };
 map.onpointerup=e=>{if(!pinch)move(e);pts.delete(e.pointerId);if(!pts.size)pinch=false};
 map.onpointercancel=e=>{pts.delete(e.pointerId);if(!pts.size)pinch=false};
}
function updatePrediction(){
 const map=$("planMap");if(!map||!$("predicted"))return;
 const p=P[turn],key=[planAngle,planPower,net.on?Math.floor(obsNow*4):0].join();
 if(map.last===key)return;map.last=key;
 const dh=H0(hole.cup.x,hole.cup.z)-H0(p.x,p.z);
 $("simLabel").textContent=map.pro?"Pro":planPower+"%";
 if(map.pro){$("forecast").textContent="Elevation "+dh.toFixed(1)+" m";return}
 const sim=previewSim;if(!map.simReady){sim.course(H,0,COURSE,8,rules11);map.simReady=true}
 const q={x:p.x,z:p.z,y:0,st:0,done:false};sim.hit(q,planAngle,planPower/100,...spin11());
 let path="M"+p.x+" "+p.z,marks="",air=false;
 for(let i=0;i<1500&&q.moving;i++){
  const x=q.x,z=q.z;sim.clock(obsNow+i/60);sim.step(q);
  const jump=Math.hypot(x-q.x,z-q.z)>1;
  if(jump||i%3===0||!q.moving)path+=(jump?"M":"L")+q.x.toFixed(3)+" "+q.z.toFixed(3);
  if((air&&!q.air||jump)&&!q.lastHazard)marks+='<circle cx="'+q.x+'" cy="'+q.z+'" r=".22" fill="#ffcc55"/>';
  air=q.air;
 }
 $("predicted").innerHTML='<path d="'+path+'" fill="none" stroke="#a1fff2" stroke-width=".11" stroke-dasharray=".18 .1"/>'+marks+'<circle cx="'+q.x+'" cy="'+q.z+'" r=".22" stroke="white" stroke-width=".07" fill="'+(q.lastHazard?"#ff6060":"#60fdbe")+'"/>';
 const remaining=Math.hypot(q.x-hole.cup.x,q.z-hole.cup.z);
 $("forecast").textContent=(q.lastHazard?"Reset":q.done?"In cup":remaining.toFixed(1)+"m left")+" · Δ "+dh.toFixed(1)+"m"+(net.on?" · solo estimate":"");
}
function filmPad(){
 const pad=navigator.getGamepads?.()?.[0];if(!pad)return;
 if(padMenu11(pad))return;
 const down=i=>pad.buttons[i]?.pressed,prev=filmPad.last||[];
 if(down(9)&&!prev[9]){if($("panel").hidden)matchMenu();else $("resume")?.click()}
 if(state==="aim"&&$("panel").hidden){
  const x=pad.axes[0]||0;if(Math.abs(x)>.16)aim+=x*.018*SET.sense*(SET.precision?.2:1);
  if(down(0)&&!prev[0]){startAudio();press()}
  if(down(1))cancelShot();
  if(!down(0)&&prev[0]&&charging&&shotPointer===null){updateCharge();release()}
 }
 filmPad.last=pad.buttons.map(b=>b.pressed)
}
addEventListener("gamepaddisconnected",resetControls);
