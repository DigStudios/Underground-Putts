// 13-rounds-and-scores.js - Turns, holes, leaderboard
function begin() {
  began = true;
  P.forEach(p=>disposeTree(p.g));
  P = setupList.map((p) => ({...p, col: COL[0], sc: [], th: 0, g: ball(), h: 0, x: 0, z: 0, st: 0, done: false}));
  H = 0;
  $("setup").hidden = true;
  $("hud").hidden = $("ctl").hidden = $("lb").hidden = false;
  load();
}
function load() {
  hole = mkHole(H);
  build(hole);
  P.forEach((p) => {
    p.x = p.z = p.y = 0;
    p.g.userData.last=null; p.cup=p.air=false; p.still=p.rest=p.time=0;
    p.th = p.st = p.h = 0;
    p.done = false;
    scene.add(p.g);
  });
  nextTurn();
  camHead=aim; simLeft=0;
}
function clearLine(x,z,q){
  for(let i=1;i<=30;i++){
    const t=i/30, X=x+(q.x-x)*t, Z=z+(q.z-z)*t;
    if(![[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([a,b])=>insideCourse(X+a,Z+b))) return false;
  }
  return true;
}
function ang(p){
  let q=hole.cup;
  if(!clearLine(p.x,p.z,q)){
    for(let i=hole.way.length-1;i>=0;i--) if(clearLine(p.x,p.z,hole.way[i])){q=hole.way[i];break;}
  }
  return Math.atan2(q.x - p.x, -(q.z - p.z));
}
const dist = (p) => Math.hypot(hole.cup.x - p.x, hole.cup.z - p.z);
function nextTurn() {
  const w = P.filter((p) => !p.done);
  if (!w.length) return endHole();
  turn = P.indexOf(w.sort((a, b) => dist(b) - dist(a))[0]);
  aim = ang(P[turn]);
  state = "aim";
  pw = 0;
  charging = false;
  toast(P.length > 1 ? P[turn].name + "’s shot" : "Hole " + (H+1) + " · " + hole.name, 1300);
  hud();
}
function hud() {
  const p = P[turn];
  $("info").innerHTML=`<div class="holeNum">${H+1}<small>/${N}</small></div><div class="readout"><div>PAR ${hole.par} <span>·</span> <b id="distance">${dist(p).toFixed(1)} m</b></div><div><strong>${esc(p.name)}</strong> · ${p.st} shot${p.st===1?"":"s"}</div></div>`;
  $("conditions").textContent=`Caves · ${hole.name}`;
  if(!net.on) liveBoard(P.map(q=>({name:q.name,sc:q.sc,st:q.st,done:q.done,me:q===p})));
}
const rel = (n) => (n > 0 ? "+" + n : n < 0 ? String(n) : "E");
// total strokes and score against par for the holes already finished
function tally(sc){
  let tot=0, par=0;
  sc.forEach((s,i)=>{ if(s!=null){tot+=s;par+=HOLES[i].par;} });
  return {tot,diff:tot-par};
}
function liveBoard(rows, extra="") {
  $("lb").innerHTML=`<div class="lbHead">Hole ${H+1} · Par ${HOLES[H].par}${extra}</div>`+
    rows.map(r=>`<div class="lbRow${r.me?" me":""}"><span>${esc(r.name)}${r.done?" ✓":""}</span><span>${r.st} now</span><b>${rel(tally(r.sc).diff)}</b></div>`).join("");
}
// one row per player, one column per hole, ranked by score against par
function card(rows) {
  const head=HOLES.map((h,i)=>`<th class="${i===H?"cur":""}">${i+1}</th>`).join("");
  const par=HOLES.map(h=>`<td>${h.par}</td>`).join("");
  const body=rows.map(r=>({...r,...tally(r.sc)})).sort((a,b)=>a.diff-b.diff||a.tot-b.tot).map((r,n)=>
    `<tr><th>${n+1}. ${esc(r.name)}</th>${HOLES.map((h,i)=>{
      const s=r.sc[i], c=s==null?"":s===1?"ace":s<h.par?"under":s>h.par?"over":"even";
      return `<td class="${i===H?"cur":""}"><i class="${c}">${s??""}</i></td>`;}).join("")}<td><b>${r.tot}</b></td><td><b>${rel(r.diff)}</b></td></tr>`).join("");
  return `<div class="cardScroll"><table class="score"><tr><th>Hole</th>${head}<th>Tot</th><th>+/−</th></tr><tr class="par"><th>Par</th>${par}<td>${HOLES.reduce((a,h)=>a+h.par,0)}</td><td></td></tr>${body}</table></div>`;
}
const holeTitle = () => `<h2>Hole ${H+1} of ${N}</h2><p>${HOLES[H].name} · Par ${HOLES[H].par}</p>`;
function endHole() {
  state = "between";
  P.forEach((p) => (p.sc[H] = p.st));
  hud();
  const ace = P.find((p) => p.st == 1);
  if (ace) toast("HOLE IN ONE — " + ace.name + "!", 2500);
  setTimeout(() => state==="between" && scores(true), ace ? 1800 : 700);
}
function scores(auto) {
  const last = H >= N - 1;
  panel(
    (auto && last ? "<h2>Caves complete</h2>" : holeTitle()) + card(P) +
      (auto ? `<button class="go" data-go>${last ? "Back to menu" : "Next hole"}</button>` : '<button id="x">Close</button>'),
    auto ? () => { if (last) showSetup(); else { H++; load(); } } : null,
  );
}
$("sb").onclick = () => {
  if(state==="menu" || state==="between") return;
  cancelShot();
  if(net.on){ panel(holeTitle()+card(P)+'<button id="x">Close</button>'); } else scores(false);
};
$("mn").onclick=()=>matchMenu();
function toggleLob() {
  if(state!=="aim" || charging || !$("panel").hidden) return;
  lob = !lob;
  $("mode").textContent=lob?"LOB":"ROLL";
  $("lf").classList.toggle("loft",lob);
}
$("lf").onclick = toggleLob;
$("cam").onclick = () => { camMode = (camMode + 1) % 2; toast(camMode ? "Inside the ball" : "Ball chase cam", 900); };
addEventListener("keydown", (e) => { if (e.key == "l" || e.key == "L") toggleLob(); });
