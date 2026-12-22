// 04-login-and-setup.js - Main menu with a tappable map of every hole
let picked=0, chosen=0;
$("course").onchange=()=>{chosen=+$("course").value;picked=0;showSetup();practiceView(true);};
function holeMap(i){
  const h=mkHole(i), pad=.6;
  return `<svg viewBox="${h.xmin-pad} ${h.zmin-pad} ${h.xmax-h.xmin+2*pad} ${h.zmax-h.zmin+2*pad}" aria-hidden="true">
    <polygon points="${h.points.join(" ")}" fill="#3fae75" stroke="#ee995a" stroke-width=".42" stroke-linejoin="round"/>
    <circle cx="0" cy="0" r=".42" fill="#fff"/><circle cx="${h.cup.x}" cy="${h.cup.z}" r=".48" fill="#0b2a22"/>
    <path d="M${h.cup.x} ${h.cup.z}v-2l1.3.45-1.3.45" stroke="#fff" stroke-width=".18" fill="#ff5151"/></svg>`;
}
function pick(i){
  picked=i;
  const h=HOLES[i];
  $("preview").innerHTML=holeMap(i)+`<div><b>${i+1}. ${h.name}</b><span>Par ${h.par}</span></div>`;
  [...$("holes").children].forEach((b,k)=>b.setAttribute("aria-pressed",k===i));
}
function practiceView(on) {
  $("mainMenu").hidden = on; $("practiceView").hidden = !on;
}
$("practice").onclick = () => practiceView(true);
$("back").onclick = () => practiceView(false);
function showSetup() {
  practiceView(false);
  state = "menu"; began = false;
  setCourse(chosen);
  $("course").innerHTML=COURSES.map((c,i)=>`<option value="${i}" ${i===chosen?"selected":""}>${c.name}</option>`).join("");
  $("setup").hidden = false;
  $("hud").hidden = $("ctl").hidden = $("lb").hidden = true;
  $("holes").innerHTML=HOLES.map((h,i)=>`<button aria-label="Hole ${i+1}, ${h.name}">${holeMap(i)}<span>${i+1}</span></button>`).join("");
  [...$("holes").children].forEach((b,i)=>b.onclick=()=>pick(i));
  pick(picked);
  $("plist").innerHTML = setupList.slice(1).map((p)=>`<div class="pl">${esc(p.name)}</div>`).join("");
}
function takeName(){
  const n=$("un").value.trim().slice(0,14) || "Golfer";
  sv("bg_name",n); me=n;
  setupList=[{name:n},...setupList.slice(1)];
}
$("ga").onclick = () => {
  const n = $("gn").value.trim();
  if (n && setupList.length < 6) { takeName(); setupList.push({ name: n }); $("gn").value = ""; showSetup(); practiceView(true); }
};
$("start").onclick = () => { takeName(); N = HOLES.length; begin(picked); };
