// 04-login-and-setup.js - Main menu with a tappable map of every hole
let sharedDevice=false, picked=0, chosen=0;
$("course").onchange=()=>{chosen=+$("course").value;picked=0;showSetup();practiceView(true);};
function hazardTransform(o,time){
  const angle=o.k==="R"?rotorAngle(o,time):Math.atan2(o.rz,o.rx);
  const offset=o.k==="P"?obstacleMotion(o,time).offset:0;
  return "translate("+(o.x+offset*o.rx)+" "+(o.z+offset*o.rz)+") rotate("+angle*180/Math.PI+")";
}
function mapFeatures(h,time=0){
  const patch=h.patch;
  const marks=h.islands.map(q=>'<polygon points="'+q.join(" ")+'" fill="#443252"/>');
  if(patch) marks.push('<ellipse cx="'+patch.x+'" cy="'+patch.z+'" rx="'+patch.width+'" ry="'+patch.length+'" transform="rotate('+Math.atan2(patch.sin,patch.cos)*180/Math.PI+' '+patch.x+' '+patch.z+')" fill="'+({rough:"#174a29",sand:"#ffcd70",slick:"#9feafa"}[patch.kind])+'"/>');
  for(const q of h.hills)marks.push('<circle cx="'+q.x+'" cy="'+q.z+'" r="'+q.R*.7+'" fill="none" stroke="'+(q.h>0?"#b5f798":"#1c616c")+'" stroke-width=".07" stroke-dasharray=".14 .14"/>');
  for(const [j,o] of h.obs.entries()){
    if(o.k==="spring"){marks.push('<circle cx="'+o.x+'" cy="'+o.z+'" r=".35" stroke="#ffc369" stroke-width=".15" fill="#7c2744"/>');continue;}
    if(o.k==="rift"){
      marks.push('<path d="M'+o.x+' '+o.z+' L'+o.exit.x+' '+o.exit.z+'" stroke="#96e6ff" stroke-dasharray=".23 .33" stroke-width=".055"/>');
      for(const p of [o,o.exit])marks.push('<circle cx="'+p.x+'" cy="'+p.z+'" r=".45" stroke="'+(p===o?"#5dfaff":"#ef99ff")+'" fill="#1a1841" stroke-width=".18"/>');
      continue;
    }
    if(o.k==="X"||o.k==="P"){
      const a=Math.atan2(o.rz,o.rx)*180/Math.PI;
      marks.push('<rect data-gap="'+j+'" transform="translate('+o.x+' '+o.z+') rotate('+a+')" x="'+(-HW)+'" y="'+(-GAP_DEPTH)+'" width="'+2*HW+'" height="'+2*GAP_DEPTH+'" fill="#360e22" stroke="#ff7043" stroke-width=".13"/>');
      if(o.k==="P")marks.push('<rect data-ob="'+j+'" transform="'+hazardTransform(o,time)+'" x="'+(-DECK_HALF)+'" y="'+(-GAP_DEPTH)+'" width="'+(2*DECK_HALF)+'" height="'+(2*GAP_DEPTH)+'" fill="#60eaff" stroke="#d6fcff" stroke-width=".09"/>');
      continue;
    }
    if(o.k==="R"){
      marks.push('<g data-ob="'+j+'" transform="'+hazardTransform(o,time)+'"><circle r="'+ARM_HALF+'" fill="#ff833933" stroke="#ffba61" stroke-width=".06" stroke-dasharray=".17 .1"/><path d="M-'+ARM_HALF+' 0H'+ARM_HALF+'" stroke="#ffbe38" stroke-width="'+2*ARM_RADIUS+'" stroke-linecap="round"/><circle r=".16" fill="white"/></g>');
      continue;
    }
    if(o.k==="ramp"){
      marks.push('<g transform="'+hazardTransform(o,0)+'"><rect x="'+(-o.half)+'" y="0" width="'+2*o.half+'" height="1.23" fill="#172441" stroke="#ffc252" stroke-width=".06"/><path transform="scale('+(o.half*2)+' 1)" d="M-.5 .8V0L0 -.22L.5 0V.8L0 .5Z" fill="#ffde63"/></g>');
      continue;
    }
    const fill={m:"#f6c753",h:COURSE===3?"#ff5827":"#38b6fc",f:"#efe9fa",b:"#ffaf2c",c:"#485672"}[o.k];
    if(o.k==="h") marks.push('<circle cx="'+o.x+'" cy="'+o.z+'" r=".55" fill="'+fill+'"/>');
    else {
      const width={m:2.7,f:HW*2,b:1.5,c:1.2}[o.k],height=o.k==="b"?.44:1.1;
      marks.push('<rect data-ob="'+j+'" transform="translate('+o.x+' '+o.z+') rotate('+Math.atan2(o.rz,o.rx)*180/Math.PI+')" x="'+(-width/2)+'" y="'+(-height/2)+'" width="'+width+'" height="'+height+'" fill="'+fill+'"/>');
    }
  }
  return marks.join("");
}
function holeMap(i){
  const h=mkHole(i), pad=.6;
  return `<svg viewBox="${h.xmin-pad} ${h.zmin-pad} ${h.xmax-h.xmin+2*pad} ${h.zmax-h.zmin+2*pad}" aria-hidden="true">
    <polygon points="${h.points.join(" ")}" fill="#3fae75" stroke="#ee995a" stroke-width=".42" stroke-linejoin="round"/>
    ${mapFeatures(h)}
    <circle cx="0" cy="0" r=".42" fill="#fff"/><circle cx="${h.cup.x}" cy="${h.cup.z}" r=".48" fill="#0b2a22"/>
    <path d="M${h.cup.x} ${h.cup.z}v-2l1.3.45-1.3.45" stroke="#fff" stroke-width=".18" fill="#ff5151"/></svg>`;
}
function pick(i){
  picked=i;
  const h=HOLES[i];
  const best=ls(scoreKey(COURSE,i),null);
  const {patch,fork,obs,tip}=mkHole(i);
  const detail=[best?medal(best,h.par)+" · Best "+best:"",fork?fork.tip:tip|| (obs.some(o=>o.k==="m")?"Minecart crossing":patch?patch.kind+" turf":"")].filter(Boolean).concat(ls(scoreKey(COURSE,i)+".bank",false)?"★ Bank star":"Bank at par · +12 gems").join(" · ");
  $("preview").innerHTML=holeMap(i)+`<div><b>${i+1}. ${h.name}</b><span>Par ${h.par}</span></div><small>${detail}</small>`;
  [...$("holes").children].forEach((b,k)=>b.setAttribute("aria-pressed",k===i));
}
function practiceView(on) {
  $("mainMenu").hidden = on; $("practiceView").hidden = !on;
}

$("back").onclick = () => practiceView(false);
function showSetup() {
  daily=null;refreshHome();$("toast").style.opacity=0;
  practiceView(false);
  state = "menu"; began = false;
  setCourse(chosen);
  $("course").innerHTML=COURSES.map((c,i)=>`<option value="${i}" ${i===chosen?"selected":""}>${c.name} · ${["Beginner","Intermediate","Advanced","Expert"][i]} · Par ${coursePar(i)}</option>`).join("");
  $("setup").hidden = false;
  $("hud").hidden = $("ctl").hidden = $("lb").hidden = true;
  $("holes").innerHTML=HOLES.map((h,i)=>`<button aria-label="Hole ${i+1}, ${h.name}">${holeMap(i)}<span>${i+1}</span><i class="medal ${medal(ls(scoreKey(COURSE,i),0),h.par)}"></i></button>`).join("");
  [...$("holes").children].forEach((b,i)=>b.onclick=()=>pick(i));
  pick(picked);
  $("friends").hidden=$("soloOnly").hidden=!sharedDevice;
  $("daily").hidden=sharedDevice;
  $("roster").textContent=setupList.length+" / 6 players · "+(setupList.length<2?"Add a friend to start":"Edit players");
  $("start").disabled=$("single").disabled=sharedDevice&&setupList.length<2;
  $("ga").disabled=setupList.length>=6;
  $("plist").innerHTML = setupList.slice(1).map((p,i)=>`<div class="pl"><span style="color:${COL[i+1]}">● ${esc(p.name)}</span> <button data-remove="${i+1}">Remove</button></div>`).join("");
  $("plist").querySelectorAll("[data-remove]").forEach(button=>button.onclick=()=>{
    setupList.splice(+button.dataset.remove,1);
    showSetup();
    practiceView(true);
  });
}
function takeName(){
  const n=$("un").value.trim().slice(0,14) || "Golfer";
  sv("bg_name",n); me=n;
  setupList=[{name:n},...setupList.slice(1)];
}
$("ga").onclick = () => {
  const n = $("gn").value.trim();
  if (n && setupList.length < 6) { takeName(); setupList.push({ name: n }); $("friends").open=false; $("gn").value = ""; showSetup(); practiceView(true); }
};
$("single").onclick=()=>{takeName();N=HOLES.length;begin(picked,true);};
$("start").onclick = () => { takeName(); N = HOLES.length; begin(picked); };
