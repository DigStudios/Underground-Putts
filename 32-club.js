// Personal records, equipment and practice goals. Online standings are separate.
let clubKey="v10.club."+golferSlot;const gear=[["Pearl","#ffffff",0],["Sunstone","#ffbd48",30],["Lagoon","#42ffed",55],["Orchid","#ee9aff",80],["Comet trail","trail",100]];
const newClub=()=>({xp:0,coins:0,owned:[0],ball:0,trail:false,plays:0,aces:0,history:[],weeks:{},badges:[]});
let club=ls(clubKey,newClub());
const weekId=()=>Math.floor((Date.now()/86400000+3)/7);
function weekly(){
 const week=weekId(),c=week%4,h=(week*5)%9;
 return {week,c,h,name:COURSES[c].holes[h].name,par:COURSES[c].holes[h].par}
}
function awardHole(){
 const p=P[0];if(net.on||!p)return;
 const ok=p.outcome==="holed",st=p.st;
 const quest=weekly(),key=scoreKey(COURSE,H),first=ok&&!ls(key,0);
 if(ok&&p.banks&&st<=hole.par&&!ls(key+".bank",false)){sv(key+".bank",true);club.coins+=12;club.xp+=40}
 const coins=ok?3+(st<=hole.par?2:0)+(first?5:0):0;
 club.plays++;club.coins+=coins;club.xp+=ok?20+Math.max(0,hole.par-st)*5:2;
 if(ok&&st===1)club.aces++;
 if(ok&&COURSE===quest.c&&H===quest.h&&st<=quest.par&&!club.weeks[quest.week]){
   club.weeks[quest.week]=true;club.coins+=50;club.xp+=100;
 }
 const addBadge=(test,name)=>{if(test&&!club.badges.includes(name)){club.badges.push(name);club.coins+=10}};
 addBadge(ok,"First cup");addBadge(club.aces,"Ace");addBadge(club.plays>=25,"Regular");
 addBadge(ok&&daily?.index===2&&daily.scores.every(x=>x<=8),"Daily finisher");
 addBadge(ok&&COURSES[COURSE].holes.every((h,i)=>(i===H?st:ls(scoreKey(COURSE,i),99))<=h.par),COURSES[COURSE].name+" mastery");
 club.history.unshift({at:Date.now(),course:COURSE,hole:H,st:strokeScore(p),ok,shots:recording.map(s=>[Math.round(s.power*100),+(s.heading*180/Math.PI).toFixed(2)])});
 club.history.length=Math.min(club.history.length,80);
 sv(clubKey,club);
}
function finishSummary(last){
 const p=P[0],rank=rankedRows(P);
 const title=last&&P.length>1?'<div class="podium">'+rank.slice(0,3).map(r=>'<b>#'+r.rank+' '+esc(r.name)+' · '+r.tot+'</b>').join("")+'</div>':"";
 const delta=comparison&&p.outcome==="holed"?" · "+(p.st===comparison.length?"Tied ghost":(p.st>comparison.length?"+":"")+(p.st-comparison.length)+" vs ghost"):"";
 const info=last&&!singleHole?' · '+tally(p.sc).tot+' strokes · '+p.sc.filter(x=>x===1).length+' aces':'';
 $("pc").insertAdjacentHTML("afterbegin",title+'<div class="ribbon">Level '+(1+Math.floor(club.xp/200))+' · '+club.xp+' XP · '+club.coins+' gems'+info+delta+(p.banks&&p.outcome==="holed"&&p.st<=hole.par?" · Bank star ★":"")+'</div>');
}
const portable=k=>/^(up10\.layout1\.physics2\.(best\.[0-3]\.[0-8](?:\.bank)?|ghost\.[0-3]\.[0-8]|daily\.\d{4}-\d{2}-\d{2})|v10\.club|bg_name)$/.test(k);
function portableKey(k){return k===clubKey?"v10.club":k.startsWith(recordPrefix)?"up10.layout1.physics2."+k.slice(recordPrefix.length):k==="bg_name"?k:""}
function slotKey(k){return k==="v10.club"?clubKey:k.replace("up10.layout1.physics2.",recordPrefix)}
function backup(){
 const obj={};for(const k of Object.keys(localStorage))if(portable(portableKey(k)))obj[portableKey(k)]=ls(k,null);
 const a=document.createElement("a");a.download="Putt-V10-save.json";
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:10,data:obj})],{type:"application/json"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
async function restore(file){
 if(!file)return;
 try{
  if(file.size>6000000)throw Error();
  const {version,data}=JSON.parse(await file.text()),q=data["v10.club"],num=n=>Number.isFinite(n)&&n>=0;
  if(version!==10||![q.plays,q.xp,q.coins,q.aces].every(num)||!Array.isArray(q.owned)||!q.owned.includes(0)||!q.owned.includes(q.ball)||!Number.isInteger(q.ball)||!gear[q.ball]||q.ball===4||!Array.isArray(q.history)||!q.history.every(r=>COURSES[r.course]?.holes?.[r.hole]?.name&&num(r.st)&&Array.isArray(r.shots)&&r.shots.every(s=>Array.isArray(s)&&s.every(Number.isFinite)))||!Array.isArray(q.badges)||!q.badges.every(s=>typeof s==="string")||!q.weeks||typeof q.weeks!=="object")throw Error();
  for(const [k,v] of Object.entries(data)){
   if(!portable(k))throw Error();
   if(k.includes(".ghost.")&&(!Array.isArray(v)||!v.length||v.length>8||!v.every(s=>Array.isArray(s.frames)&&s.frames.length>1&&s.frames.every(f=>Array.isArray(f)&&f.length===4&&f.every(Number.isFinite)))))throw Error();
   if(k.endsWith(".bank")){if(v!==true)throw Error();continue}
   if(k.includes(".best.")||k.includes(".daily.")){if(!Number.isInteger(v)||v<1||v>27)throw Error()}
   if(k==="bg_name"&&typeof v!=="string")throw Error();
  }
  if(!confirm("Merge these records and replace your golfer profile?"))return;
  const old=new Map(Object.keys(data).map(slotKey).map(k=>[k,localStorage.getItem(k)]));
  try{for(const [k,v] of Object.entries(data))localStorage.setItem(slotKey(k),JSON.stringify(v))}
  catch(e){for(const [k,v] of old)if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);throw e}
  club=q;$("un").value=ls("bg_name","");refreshHome();clubhouse();
 }catch{alert("Could not import this save. Choose a V10 backup with enough free storage.")}
}
function clubhouse(){
 const w=weekly(),done=club.weeks[w.week];
 panel('<div class="club"><h2>'+esc($("un").value||"Golfer")+' · Level '+(1+Math.floor(club.xp/200))+'</h2><p>'+club.xp+' XP · '+club.coins+' gems · '+club.plays+' holes · '+club.aces+' aces</p>'+
 '<select aria-label="Local golfer profile" id="golferSlots">'+[0,1,2,3].map(i=>'<option value="'+i+'" '+(i===golferSlot?"selected":"")+'>Profile '+(i+1)+' · '+esc(i===golferSlot?$("un").value:ls("v10.name."+i,"New golfer"))+'</option>').join("")+'</select><progress max="200" value="'+club.xp%200+'"></progress>'+
 '<button class="go" id="week">'+(done?"✓ Weekly complete":"Weekly · Earn 50 gems")+'<small>'+w.name+' · Finish in '+w.par+' or fewer</small></button>'+
 '<details open><summary>Equipment</summary><div class="gear">'+gear.map(([name,color,cost],i)=>'<button data-buy="'+i+'" '+(!club.owned.includes(i)&&cost>club.coins?"disabled":"")+'><span style="color:'+(i===4?"gold":color)+'">● </span>'+name+'<small>'+(club.owned.includes(i)?(i===club.ball||i===4&&club.trail?"Equipped":"Owned"):cost+" gems")+'</small></button>').join("")+'</div></details>'+
 '<details><summary>Achievements & mastery</summary><p>'+esc(club.badges.join(" · ")||"Sink your first putt to get started")+'</p>'+COURSES.map((c,j)=>'<p>'+c.name+' · '+c.holes.filter((h,i)=>ls(scoreKey(j,i),99)<=h.par).length+'/9 at par or better</p>').join("")+'</details>'+
 '<details><summary>Recent rounds & shot history</summary>'+club.history.map(h=>'<p>'+new Date(h.at).toLocaleDateString()+" · "+esc(COURSES[h.course].holes[h.hole].name)+' · '+h.st+(h.ok?"":" MAX")+'<small>'+h.shots.map(([power,a])=>power+"% / "+a+"°").join(" · ")+'</small></p>').join("")+'</details>'+
 '<div class="row"><button id="backup">Export</button><button id="restore">Import</button></div><input hidden type="file" accept=".json" id="saveFile"><button id="x">Back</button></div>');
 $("golferSlots").onchange=e=>{
   sv("v10.name."+golferSlot,$("un").value);golferSlot=+e.target.value;sv("v10.active",golferSlot);
   recordPrefix="up10.layout1.physics2."+golferSlot+".";clubKey="v10.club."+golferSlot;club=ls(clubKey,newClub());
   $("un").value=ls("v10.name."+golferSlot,"");sv("bg_name",$("un").value);setupList=[];refreshHome();$("panel").hidden=true;
   toast("Profile "+(golferSlot+1)+" · Enter your golfer name",1800)
 };
 $("week").onclick=()=>{$("panel").hidden=true;chooseMode(false);chosen=w.c;picked=w.h;showSetup();$("single").click()};
 $("backup").onclick=backup;$("restore").onclick=()=>$("saveFile").click();$("saveFile").onchange=e=>restore(e.target.files[0]);
 document.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.buy;if(!club.owned.includes(i)){if(club.coins<gear[i][2])return;club.coins-=gear[i][2];club.owned.push(i)}
  if(i===4)club.trail=!club.trail;else club.ball=i;
  sv(clubKey,club);clubhouse()
 });
}
$("player10").onclick=()=>{takeName();sv(clubKey,club);clubhouse()};
function filmControls(){
 const bar=document.createElement("div");bar.id="filmControls";
 bar.innerHTML='<button>½×</button><button>Play</button><button>2×</button><button>Pause</button><button>Restart</button>';
 document.body.append(bar);[...bar.children].forEach((b,i)=>b.onclick=()=>{if(i===4){playback.index=playback.t=0;playback.rate=1}else playback.rate=[.5,1,2,0][i]});
}
function lesson(i=0){
 const stages=[["Find the line","Drag sideways to turn. Try pointing straight at the first flag.","aim"],["Choose power","Hold the yellow button and release near 50%. Slide up to cancel. In Pull mode drag down instead.","50%"],["Read the map","Open the folded map or press M. Tap a target, change power and inspect the predicted bounce. Fine aim gives smaller adjustments.","map"]];
 const [title,copy,type]=stages[i];
 panel('<h2>'+title+'</h2><p>'+copy+'</p><div class="lesson" data-stage="'+i+'"><i></i></div><input aria-label="Practice '+type+'" id="demo" type="range" min="0" max="100" value="0"><p id="demoText">Move to the gold center to continue</p><button id="learnNext" class="go" disabled>'+(i===2?"Play the first hole":"Next")+'</button><button id="x">Close</button>');
 $("demo").oninput=e=>{const n=+e.target.value;document.querySelector(".lesson i").style.left=n+"%";$("learnNext").disabled=Math.abs(n-50)>6;$("demoText").textContent=i===1?n+"% power":(n-50)+"°"};
 $("learnNext").onclick=()=>{if(i<2)return lesson(i+1);$("panel").hidden=true;chosen=picked=0;chooseMode(false);$("single").click()};
}
$("guide10").onclick=()=>lesson();
