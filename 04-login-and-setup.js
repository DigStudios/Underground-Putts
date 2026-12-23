// 04-login-and-setup.js - Main menu with a tappable map of every hole
let picked=0;
// Top-down route guide. Sample exactly the same moving poses as the 3D scene.
const mapPaint={fair:"#9cda73",rough:"#215d4f",sand:"#ffd576",water:"#2378ca",lava:"#ff572c",block:"#524668",rotor:"#655370",gate:"#77496e",cart:"#713825",belt:"#143546",wind:"#5296be",boost:"#ffb630",steam:"#78969d",tunnel:"#853af3"};
function holeMap(i,live=false) {
  const h=live?hole:mkHole(i),pad=live?.88:.6;
  const rect=(x,z,w,d,color,angle=0,outline=true)=>`<rect x="${-w/2}" y="${-d/2}" width="${w}" height="${d}" fill="${color}" stroke="${outline?"#fff3cb":"none"}" stroke-width=".064" transform="translate(${x} ${z}) rotate(${-angle*180/Math.PI})"/>`;
  const dot=(x,z,r,c)=>`<circle cx="${x}" cy="${z}" r="${r}" fill="${c}" stroke="#142033" stroke-width=".113"/>`;
  let details="";
  for(const s of h.hills)details+=`<circle cx="${s.x}" cy="${s.z}" r="${s.R*.78}" stroke="#e3fa81" stroke-width=".1" fill="#ccff9b66"/><circle cx="${s.x}" cy="${s.z}" r="${s.R*.4}" stroke="#e3fa81" stroke-width=".07" fill="#e7fc8f55"/>`;
  for(const o of h.hz){
    const pose=obstaclePose(o,h.elapsed);
    if(o.span){
      details+=rect(o.x,o.z,o.w,o.d,o.lava?mapPaint.lava:mapPaint.water);
      if(pose.y>=-.025)details+=rect(pose.x,pose.z,o.span,o.d,"#a98a59",pose.angle);
    }else if(o.kind==="tunnel"){
      details+=dot(o.x,o.z,.42,mapPaint.tunnel)+dot(o.toX,o.toZ,.42,"#77fff5");
    }else{
      details+=rect(pose.x,pose.z,o.w,o.d,pose.y>.26?"#c3baca75":mapPaint[o.kind]||"#ffdf92",pose.angle);
      if(["boost","belt","wind"].includes(o.kind))details+=`<path d="M-.31 .2L0 -.2L.31 .2" transform="translate(${o.x} ${o.z}) rotate(${o.a*180/Math.PI})" stroke="white" fill="none" stroke-width=".12"/>`;
    }
  }
  const p=live&&P[turn];
  if(p){
    for(const q of P)if(q!==p&&!q.done)details+=dot(q.x,q.z,.3,q.col);
    if(state==="aim")details+=`<path d="M${p.x} ${p.z}l${Math.sin(aim)*2.8} ${-Math.cos(aim)*2.8}" stroke="white" stroke-width=".15" stroke-dasharray=".31 .12"/>`;
    details+=dot(p.x,p.z,.43,"#ffffff");
  }else details+=dot(0,0,.37,"#ffffff");
  return `<svg viewBox="${h.xmin-pad} ${h.zmin-pad} ${h.xmax-h.xmin+2*pad} ${h.zmax-h.zmin+2*pad}" aria-label="${esc(h.name)} from above" role="img">
    <polygon points="${h.points.join(" ")}" fill="#38a972" stroke="#f5aa63" stroke-width=".34" stroke-linejoin="round"/>
    ${details}${dot(h.cup.x,h.cup.z,.39,"#0b2a22")}
    <path d="M${h.cup.x} ${h.cup.z}v-2l1.3.45-1.3.45" stroke="#fff" stroke-width=".14" fill="#ff5151"/></svg>`;
}
function viewRoute(){
  if(state==="menu" || state==="between" || !$("panel").hidden)return;
  resetControls();
  panel(`<div class="route"><div class="menuKicker">${COURSES[courseIndex].name} · ${H+1} / 9 · Par ${hole.par}</div>
    <h2>${esc(hole.name)}</h2><div id="routePlan">${holeMap(H,true)}</div>
    <p>${esc(hole.tip)}</p><small>White ball · Current golfer &nbsp; / &nbsp; Flag · Cup</small>
    <button class="go" id="x">Back to play</button></div>`);
  if(net.on)updateRoute();
}
let routeAt=0;
function updateRoute(){
  const guide=$("routePlan");
  if(!guide||$("panel").hidden||performance.now()<routeAt)return;
  guide.innerHTML=holeMap(H,true);
  $("x").textContent="Back to play · "+Math.ceil(net.left/1000)+"s";
  routeAt=performance.now()+120;
}
$("conditions").onclick=viewRoute;
addEventListener("keydown",e=>{
  if(e.code!=="KeyM"||e.repeat||state==="menu"||/INPUT|SELECT/.test(e.target.tagName))return;
  if(!$("panel").hidden&&$("routePlan"))$("x").click();else viewRoute();
});

function pick(i){
  picked=i;
  const h=HOLES[i];
  $("preview").innerHTML=holeMap(i)+`<div><b>${i+1}. ${h.name}</b><span>Par ${h.par}</span></div><p>${h.tip}</p>`;
  [...$("holes").children].forEach((b,k)=>b.setAttribute("aria-pressed",k===i));
}
function practiceView(on) {
  $("chooser").hidden=on;
  $("offlineTitle").textContent=COURSES[courseIndex].name+" · "+COURSES[courseIndex].difficulty;
  if(on)$("practiceView").scrollTop=0;
  $("mainMenu").hidden = on; $("practiceView").hidden = !on;
}
$("practice").onclick = () => {takeName();practiceView(true);};
$("back").onclick = () => practiceView(false);
function previewCourse(index){
  if(state!=="menu"||!renderer)return;
  selectCourse(index); H=0;
  const c=COURSES[courseIndex],par=c.holes.reduce((s,h)=>s+h.par,0);
  $("courseText").innerHTML=`<small>COURSE 0${courseIndex+1} &nbsp; / &nbsp; ${c.difficulty.toUpperCase()}</small><strong>${c.name}</strong><span>9 holes · Par ${par} · ${c.description}</span>`;
  $("prevCourse").hidden=$("nextCourse").hidden=COURSES.length===1;
  hole=mkHole(0);
  build(hole);
  const orb=ball(COL[0]);orb.position.set(0,BALL,0);world.add(orb);
  arrow.visible=false;
}
function menuFrame(dt){
  if(!hole||!world)return;
  hole.elapsed+=dt;animateCavern();
  const wide=camera.aspect>1.1,slide=SET.calm?0:Math.sin(clock*.23);
  camera.position.set((wide?1.36:1.02)+slide*.63,2.22+slide*.14,(wide?3.85:3.16)+slide*.27);
  camera.lookAt(wide?-2.48:-.9,.63,-4.55);
  renderer.render(scene,camera);
}
function showSetup() {
  resetControls();
  P.forEach(p=>disposeTree(p.g));P=[];
  $("panel").hidden=true;
  matchRules=defaultRules();
  $("intro").hidden=true;
  practiceView(false);
  state = "menu"; began = false;
  previewCourse(courseIndex);
  $("setup").hidden = false;
  $("hud").hidden = $("ctl").hidden = $("lb").hidden = true;
  $("holes").innerHTML=HOLES.map((h,i)=>`<button aria-label="Hole ${i+1}, ${h.name}">${holeMap(i)}<span>${i+1}</span></button>`).join("");
  [...$("holes").children].forEach((b,i)=>b.onclick=()=>pick(i));
  pick(picked);
  $("plist").innerHTML = setupList.slice(1).map((p,i)=>`<div class="pl">${esc(p.name)}<button data-remove="${i+1}">Remove</button></div>`).join("");
}
function takeName(){
  const n=$("un").value.trim().slice(0,14) || "Golfer";
  sv("bg_name",n); me=n;
  setupList=[{name:n},...setupList.slice(1)];
}
$("ga").onclick = () => {
  if(setupList.length>=6)return toast("Six golfers maximum");
  const n = $("gn").value.trim();
  if (n && setupList.length < 6) { takeName(); setupList.push({ name: n }); $("gn").value = ""; showSetup(); practiceView(true); }
};
let practiceOnly=false;
$("start").onclick=()=>{takeName();practiceOnly=true;N=9;begin(picked);};
$("localRound").onclick=()=>{takeName();practiceOnly=false;N=9;begin(0);};
$("plist").onclick=e=>{
  if(e.target.dataset.remove){setupList.splice(+e.target.dataset.remove,1);showSetup();practiceView(true);}
};
for(const [id,dir] of [["prevCourse",-1],["nextCourse",1]])$(id).onclick=()=>{
  selectCourse((courseIndex+COURSES.length+dir)%COURSES.length);picked=0;showSetup();
};
$("help").onclick=()=>panel(`<div class="menuKicker">FIELD GUIDE</div><h2>How to play</h2>
<p><b>Aim</b> by dragging across the green or using ← and →. Hold Shift for fine control. Drag vertically to tilt and pinch or scroll to zoom. Tap the hole name or press M to see the route.</p>
<p><b>Hold</b> the yellow button or Space to build power. Release to putt. Slide above the button or press Escape to cancel.</p>
<p><b>Roll</b> for bank shots. Tap the shot type or press L to switch to Lob for gaps. The arc previews the initial flight on open ground.</p>
<p>Water, lava and stray shots cost the stroke and return you to your last lie. Purple seals lead to shortcuts.</p>
<p>Online, everyone putts together. After finishing, tap the standings to follow another golfer.</p>
<button id="x" class="go">Got it</button>`);
