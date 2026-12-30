// 13-rounds-and-scores.js - Turns, holes, leaderboard
let singleHole=false, firstHole=0;
function begin(first = 0, single = false) {
  firstHole=first;
  singleHole=single;
  strokeLimit=DEFAULT_LIMIT;
  began = true;
  P.forEach(p=>disposeTree(p.g));
  P = setupList.map((p,i) => ({...p, col: COL[i], sc: [], outcomes:[], th: 0, g: ball(COL[i]), h: 0, x: 0, z: 0, st: 0, done: false}));
  H = first;
  $("setup").hidden = true;
  $("hud").hidden = $("ctl").hidden = false;
  $("lb").hidden=P.length===1;
  load();
}
function load() {
  obsNow=0;
  hole = mkHole(H);
  build(hole);
  P.forEach((p) => {
    p.x=hole.tee.x;p.z=hole.tee.z;p.y=0;p.spin=p.brake=0;
    p.g.userData.last=null; p.cup=p.air=false; p.still=p.rest=p.time=0;
    p.banks=p.th = p.st = p.h = 0;
    p.done = false; p.outcome=null; p.lastHazard=null; p.out=0;
    scene.add(p.g);
  });
  resetRecording();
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
    if(hole.fork && p.x*hole.fork.side>hole.fork.gap){
      const f=hole.fork;
      const exit={x:f.side*(f.width-1.6),z:-f.length*.66};
      if(p.z>exit.z && clearLine(p.x,p.z,exit))return Math.atan2(exit.x-p.x,p.z-exit.z);
    }
    for(let i=hole.way.length-1;i>=0;i--) if(clearLine(p.x,p.z,hole.way[i])){q=hole.way[i];break;}
  }
  return Math.atan2(q.x - p.x, -(q.z - p.z));
}
const dist = (p) => Math.hypot(hole.cup.x - p.x, hole.cup.z - p.z);
function nextTurn() {
  if(!net.on&&state==="roll"&&P.length===1&&P[0].st)captureFrame(P[0]);
  const w = P.filter((p) => !p.done);
  if (!w.length) return endHole();
  turn = P.indexOf(w.sort((a, b) => dist(b) - dist(a))[0]);
  aim = ang(P[turn]);
  state = "aim";
  pw = 0;
  charging = false;
  if((hole.fork||hole.tip) && !P[turn].st && P.length===1) toast(hole.fork?.tip||hole.tip,2600);
  else toast(P.length > 1 ? P[turn].name + "’s shot" : "Hole " + (H+1) + " · " + hole.name, 1300);
  hud();
}
function hud() {
  const p = P[turn];
  $("info").innerHTML=`<div class="holeNum">${H+1}<small>/${N}</small></div><div class="readout"><div>PAR ${hole.par} <span>·</span> <b id="distance">${dist(p).toFixed(1)} m</b></div><div><strong style="color:${p.col}">${esc(p.name)}</strong> · ${p.st} shot${p.st===1?"":"s"}</div></div>`;
  const surface=surf(p);
  $("conditions").textContent=(daily?"Daily "+(daily.index+1)+"/3 · ":"")+`${COURSES[COURSE].name} · ${hole.name}`+(surface==="green"?"":" · "+surface.toUpperCase());
  if(!net.on) liveBoard(P.map(q=>({name:q.name,sc:q.sc,st:q.st,done:q.done,outcome:q.outcome,me:q===p})));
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
    rows.map(r=>`<div class="lbRow${r.me?" me":""}"><span>${esc(r.name)}${r.outcome==="limit"?" · MAX":r.outcome==="timeout"?" · TIME":r.done?" ✓":""}</span><span>${r.st} now</span><b>${rel(tally(r.sc).diff)}</b></div>`).join("");
}
// one row per player, one column per hole, ranked by score against par
function recordBest(player) {
  if(player?.outcomes?.[H]!=="holed") return;
  const key=scoreKey(COURSE,H);
  if(player.sc[H]<ls(key,Infinity)) sv(key,player.sc[H]);
}
function rankedRows(rows){
  const sorted=rows.map(r=>({...r,...tally(r.sc)})).sort((a,b)=>a.diff-b.diff||a.tot-b.tot);
  sorted.forEach((r,i)=>{
    const prev=sorted[i-1];
    r.rank=prev&&prev.diff===r.diff&&prev.tot===r.tot?prev.rank:i+1;
  });
  return sorted;
}
function card(rows) {
  const ranked=rankedRows(rows);
  const winners=ranked.filter(r=>r.rank===1);
  const finished=rows.length>1&&rows.every(r=>r.sc[H]!=null);
  const banner=finished?'<p class="resultBanner">'+(winners.length>1?'Tied · ':(H===N-1||(!net.on&&singleHole))?'Winner · ':'Leading · ')+winners.map(r=>esc(r.name)).join(' & ')+'</p>':'';
  const incomplete=rows.some(r=>r.outcomes?.some(o=>o==="limit"||o==="timeout"));
  const columns=HOLES.map((h,i)=>({...h,index:i})).filter(h=>net.on||(singleHole?h.index===H:h.index>=firstHole));
  const head=columns.map(({index:i})=>`<th class="${i===H?"cur":""}">${i+1}</th>`).join("");
  const par=columns.map(h=>`<td>${h.par}</td>`).join("");
  const body=ranked.map(r=>
    `<tr><th>${r.rank}. ${esc(r.name)}</th>${columns.map(({index:i})=>{
      const result=r.outcomes?.[i];
      if(result==="limit"||result==="timeout") return '<td><i class="over">'+r.sc[i]+(result==="limit"?"M":"T")+'</i></td>';
      const s=r.sc[i], c=s==null?"":s===1?"ace":s<HOLES[i].par?"under":s>HOLES[i].par?"over":"even";
      return `<td class="${i===H?"cur":""}"><i class="${c}">${s??""}</i></td>`;}).join("")}<td><b>${r.tot}</b></td><td><b>${rel(r.diff)}</b></td></tr>`).join("");
  return banner+`<div class="cardScroll"><table class="score"><tr><th>Hole</th>${head}<th>Tot</th><th>+/−</th></tr><tr class="par"><th>Par</th>${par}<td>${columns.reduce((a,h)=>a+h.par,0)}</td><td></td></tr>${body}</table></div>`+(incomplete?'<p>M = stroke limit · T = timeout · both score one above the limit.</p>':"");
}
const holeTitle = () => `<h2>Hole ${H+1} of ${N}</h2><p>${HOLES[H].name} · Par ${HOLES[H].par}</p>`;
function endHole() {
  state = "between";
  P.forEach(p=>{
    p.sc[H]=strokeScore(p);
    p.outcomes[H]=p.outcome;
  });
  saveRun();recordBest(P[0]);

  hud();
  const ace = P.find((p) => p.outcome==="holed" && p.st===1);
  if (ace) victory11();
  if (ace) toast("HOLE IN ONE — " + ace.name + "!", 2500);
  setTimeout(() => state==="between" && scores(true), ace ? 1800 : 700);
}
function restartHole(){
  if(net.on) return;
  $("panel").hidden=true;
  P.forEach(p=>{delete p.sc[H];delete p.outcomes[H];});
  load();
}
function scores(auto) {
  if(daily&&auto)return dailyPanel();
  const last = singleHole || H >= N - 1;
  const full=firstHole===0&&!singleHole&&last;
  const best=ls(scoreKey(COURSE,H),null);
  const title=auto&&last?'<h2>'+(full?COURSES[COURSE].name+" complete":"Practice complete")+'</h2>':holeTitle();
  const next=last?"Back to menu":"Next hole";
  panel(title+card(P)+(best?'<p>Your best on this hole · '+best+'</p>':'')+
    (auto?'<div class="row"><button class="go" data-go>'+next+'</button><button id="retry">Replay hole</button></div>':'<button id="x">Close</button>'),
    auto?()=>{if(last)showSetup();else{H++;load();}}:null);
  if(auto){
    $("retry").onclick=restartHole;
    finishSummary(last);
    if(P.length===1&&recording.length){
      const award=medal(P[0].outcome==="holed"?P[0].st:0,hole.par);
      if(award)$("pc").querySelector("h2").textContent=hole.name+" · "+award;
      $("pc").insertAdjacentHTML("beforeend",'<button id="watchShot">Watch replay</button>');
      $("watchShot").onclick=startFilm;
    }
  }
}
$("sb").onclick = () => {
  if(state==="menu" || state==="between") return;
  cancelShot();
  if(net.on){ panel(holeTitle()+card(P)+'<button id="x">Close</button>'); } else scores(false);
};
$("mn").onclick=()=>matchMenu();
$("cam").onclick = () => { camMode = (camMode + 1) % 2; toast(camMode ? "Inside the ball" : "Ball chase cam", 900); };
