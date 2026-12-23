// 13-rounds-and-scores.js - Turns, holes, leaderboard
function begin(first = 0) {
  matchRules=defaultRules();setShotType("roll");
  began = true;state='between';
  P.forEach(p=>disposeTree(p.g));
  P = setupList.map((p,i) => ({...p, col: COL[i], sc: [], th: 0, g: ball(COL[i]), h: 0, x: 0, z: 0, st: 0, done: false}));
  H = first;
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
  if(P.length>1)toast(P[turn].name+"’s shot",1200);
  hud();
}
function hud() {
  const p = P[turn];
  $("info").innerHTML=`<div class="holeNum">${H+1}<small>/${N}</small></div><div class="readout"><div>PAR ${hole.par} <span>·</span> <b id="distance">${dist(p).toFixed(1)} m</b></div><div><strong>${esc(p.name)}</strong> · ${p.st} shot${p.st===1?"":"s"}</div></div>`;
  $("conditions").textContent=`${COURSES[courseIndex].name} · ${hole.name}`;
  if(!net.on)$("lb").hidden=P.length<2;
  if(!net.on) liveBoard(P.map(q=>({name:q.name,sc:q.sc,st:q.st,done:q.done,me:q===p})));
}
const rel = (n) => (n > 0 ? "+" + n : n < 0 ? String(n) : "E");
// total strokes and score against par for the holes already finished
function tally(sc){
  let tot=0, par=0;
  sc.forEach((s,i)=>{ if(s!=null){tot+=s;par+=HOLES[i].par;} });
  return {tot,diff:tot-par};
}
// Keep server time in tenths of a second until display, including ties.
const speedGame=()=>net.on && matchRules.mode==="speed";
const secondsText=n=>(n/10).toFixed(1)+"s";
function liveBoard(rows,extra=""){
  const speed=speedGame();
  const board=rows.map(r=>{
    const {tot,diff}=tally(r.sc);
    const pending=r.sc[H]==null;
    const now=speed?r.elapsed??0:r.st;
    return {...r,value:tot+(pending?now:0),diff,now};
  }).sort((a,b)=>a.value-b.value);
  const el=$("lb"),top=el.scrollTop;
  el.innerHTML=`<div class="lbHead">${net.on?onlineModes[matchRules.mode]:"Local"} · Par ${HOLES[H].par}${extra}</div>`+
    board.map((r,i)=>`<div class="lbRow${r.me?" me":""}"><span>${board.findIndex(x=>x.value===r.value)+1} · ${esc(r.name)}${r.done?" ✓":""}</span><span>${r.st} shot${r.st===1?"":"s"}</span><b>${speed?secondsText(r.value):r.value+" tot"}</b></div>`).join("");
  el.scrollTop=top;
}
function card(rows){
  const speed=speedGame(), fmt=n=>speed?secondsText(n):n;
  const head=HOLES.map((h,i)=>`<th class="${i===H?"cur":""}">${i+1}</th>`).join("");
  const par=speed?"":`<tr class="par"><th>Par</th>${HOLES.map(h=>"<td>"+h.par+"</td>").join("")}<td>${HOLES.reduce((s,h)=>s+h.par,0)}</td><td></td></tr>`;
  const sorted=rows.map(r=>({...r,...tally(r.sc)})).sort((a,b)=>a.tot-b.tot);
  const body=sorted.map(r=>
    `<tr><th>${sorted.findIndex(b=>b.tot===r.tot)+1}. ${esc(r.name)}</th>${HOLES.map((h,i)=>{
      const s=r.sc[i],c=s==null||speed?"":s===1?"ace":s<h.par?"under":s>h.par?"over":"even";
      return `<td class="${i===H?"cur":""}"><i class="${c}">${s==null?"–":fmt(s)}</i></td>`;
    }).join("")}<td><b>${fmt(r.tot)}</b></td>${speed?"":"<td><b>"+rel(r.diff)+"</b></td>"}</tr>`
  ).join("");
  const final=sorted.length&&sorted.every(r=>r.sc.filter(s=>s!=null).length===N);
  const winners=final?sorted.filter(r=>r.tot===sorted[0].tot).map(r=>esc(r.name)):[];
  const title=final?`<p class="winner">${winners.length>1?"Tie":rows.length>1?"Winner":"Finished"} · ${winners.join(" & ")} · ${fmt(sorted[0].tot)}${speed?"":" strokes"}</p>`:"";
  return title+`<div class="cardScroll"><table class="score"><tr><th>${speed?"Time":"Hole"}</th>${head}<th>Total</th>${speed?"":"<th>+/−</th>"}</tr>${par}${body}</table></div>`;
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
  if(auto)playResult(!practiceOnly&&H===N-1);
  if(auto&&practiceOnly){
    panel(holeTitle()+card(P)+'<button class="go" id="again">Retry hole</button><button id="choose">Select hole</button><button id="x">Main menu</button>',showSetup);
    $("again").onclick=()=>{$("panel").hidden=true;begin(H)};
    $("choose").onclick=()=>{showSetup();practiceView(true)};
    return;
  }
  const last = H >= N - 1;
  panel(
    (auto && last ? "<h2>"+COURSES[courseIndex].name+" complete</h2>" : holeTitle()) + card(P) +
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
$("cam").onclick = () => { camMode = (camMode + 1) % 2; toast(camMode ? "Inside the ball" : "Ball chase cam", 900); };
