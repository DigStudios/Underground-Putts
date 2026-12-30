function leagueKey(){
 let key=ls("league.v10."+golferSlot,null);
 if(!key){key=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,"0")).join("");sv("league.v10."+golferSlot,key)}
 return key;
}
const chats=["👏 Great shot!","Good luck!","So close!","⛳ Nice ace!","Ready?","Good game!"];
function competitionOptions(s,host){
 $("cs").parentNode.insertAdjacentHTML("beforebegin",'<label>Competition<select id="ruleMode" '+(host?"":"disabled")+'><option value="stroke">Casual</option><option value="ranked">Ranked · 9 holes</option><option value="cup">Cup · 2 × 9 holes</option></select></label>');
 const m=$("ruleMode");m.value=s.mode;m.onchange=()=>out({t:"set",mode:m.value});
 if(s.mode==="cup"){
  m.parentNode.insertAdjacentHTML("afterend",'<label>Second course<select id="cupLeg11" '+(host?'':'disabled')+'>'+COURSES.map((c,i)=>'<option value="'+i+'">'+c.name+'</option>').join("")+'</select></label>');
  $("cupLeg11").value=s.second??(s.course+1)%4;$("cupLeg11").onchange=()=>out({t:"set",second:+$("cupLeg11").value})
 }
 if(s.mode!=="stroke"){
  for(const id of ["timer","limit","sc"])$(id).disabled=true;
  m.parentNode.insertAdjacentHTML("afterend",'<small>Pro map · Completed rounds post your name and score on this server. '+(s.mode==="cup"?"Two courses, lowest total wins.":"")+'</small>');
 }
}
let friends10=[];
function openBoard(){
 friends10=ls("putt.friends."+golferSlot,[]);
 netView('<h2>Server leaderboard</h2><select id="boardCourse">'+COURSES.map((c,j)=>'<option value="'+j+'">'+c.name+'</option>').join("")+'</select><div class="row"><select id="boardMode"><option value="ranked">Ranked</option><option value="cup">Cup rounds</option></select><select id="boardScope"><option value="all">Everyone</option><option value="friends">Friends & me</option></select></div><select id="period11"><option value="season">Monthly season</option><option value="all">All time</option></select><p id="tier11"></p><div id="scores10"></div><button data-a="home">Back</button>');
 for(const k of ["boardCourse","boardMode","boardScope","period11"])$(k).onchange=requestBoard;
 requestBoard();
}
function requestBoard(){connect({t:"standings",season:$("period11").value==="season",course:+$("boardCourse").value,mode:$("boardMode").value,friends:$("boardScope").value==="friends"?friends10:null})}
function leagueMessage(m){
 if(m.t==="emote"){toast(m.name+" · "+chats[m.index],1800);return true}
 if(m.t!=="standings")return false;
 if(!$("scores10"))return true;
 showTier11(m.division);
 $("scores10").innerHTML=m.rows.map((r,i)=>'<div class="rank10"><span>#'+(m.rows.findIndex(q=>q.strokes===r.strokes)+1)+' '+esc(r.name)+' · '+r.strokes+' shots</span>'+(m.tag===r.player?"You":'<button data-friend="'+r.player+'">'+(friends10.includes(r.player)?"Unfollow":"Follow")+'</button>')+'</div>').join("")||"<p>No qualifying rounds yet.</p>";
 $("scores10").querySelectorAll("button").forEach(b=>b.onclick=()=>{let tag=b.dataset.friend;friends10=friends10.includes(tag)?friends10.filter(x=>x!==tag):[tag,...friends10].slice(0,35);sv("putt.friends."+golferSlot,friends10);requestBoard()});
 return true;
}
function standingsPanel(last){
 if(!last)return;
 const r=net.room,cup=r.set.mode==="cup",sum=p=>cup?p.series:p.sc.reduce((a,b)=>a+b,0);
 const sorted=r.players.slice().sort((a,b)=>sum(a)-sum(b));
 $("pc").insertAdjacentHTML("afterbegin",'<div class="ribbon">'+(cup?(r.set.leg===1?"Cup · Halfway":"Cup · Final"):"Round podium")+'</div><div class="podium">'+sorted.slice(0,3).map(p=>'<b>#'+(sorted.findIndex(q=>sum(q)===sum(p))+1)+' '+esc(p.name)+' · '+sum(p)+'</b>').join("")+'</div>');
 const next=$("pc").querySelector("[data-n=start]");if(next&&cup&&r.set.leg===1&&!next.disabled)next.textContent="Start second course";
}
const chat10=document.createElement("button");chat10.id="chat10";chat10.textContent="Chat";chat10.hidden=true;$("hud").append(chat10);
const messages=document.createElement("div");messages.id="phrases";messages.hidden=true;document.body.append(messages);
messages.innerHTML=chats.map(t=>'<button>'+t+'</button>').join("")+'<button>Close</button>';
[...messages.children].forEach((b,i)=>b.onclick=()=>{if(i<6)out({t:"emote",index:i});messages.hidden=true});
chat10.onclick=()=>messages.hidden=!messages.hidden;
const priorFrame=v10Frame;v10Frame=function(dt){priorFrame(dt);chat10.hidden=!net.on||!$("panel").hidden;if(chat10.hidden)messages.hidden=true};
