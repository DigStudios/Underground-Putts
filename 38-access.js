let side11=0,brake11=0;
function spin11(){return net.on||rules11==="champion"?[0,0]:[side11,brake11]}
const fire11=release;
release=function(){
 const p=P[turn];
 if(p&&state==="aim")[p.spin,p.brake]=spin11();
 fire11()
};
function spinMenu11(){
 if(rules11==="champion")return;
 $("resume").insertAdjacentHTML("afterend",'<div class="shot11"><label>Side spin <input id="side11" type="range" min="-100" max="100" value="'+Math.round(side11*100)+'"></label><label>Backspin <input id="brake11" type="range" min="0" max="100" value="'+Math.round(brake11*100)+'"></label><button id="reset11">Neutral</button></div>');
 $("side11").oninput=e=>side11=+e.target.value/100;
 $("brake11").oninput=e=>brake11=+e.target.value/100;
 $("reset11").onclick=()=>{$("side11").value=$("brake11").value=side11=brake11=0}
}
const wheel11=document.createElement("input");
wheel11.type="range";wheel11.min=-100;wheel11.max=100;wheel11.value=0;
wheel11.id="wheel11";wheel11.setAttribute("aria-label","Precision aim, release to center");
$("ctl").append(wheel11);
wheel11.onchange=wheel11.onpointercancel=wheel11.onblur=()=>wheel11.value=0;
const frame11=v10Frame;
v10Frame=function(dt){
 frame11(dt);wheel11.hidden=!SET.wheel||state!=="aim"||!$("panel").hidden;
 if(!wheel11.hidden&&+wheel11.value)aim+=Math.sign(+wheel11.value)*(wheel11.value/100)**2*dt*.72*SET.sense
};
function padMenu11(pad){
 const area=!$("panel").hidden?$("pc"):!box.hidden?box:state==="menu"?$("setup"):playback?document.body:null;
 if(!area)return false;
 if(playback&&pad.buttons[1]?.pressed&&!filmPad.last?.[1]){stopFilm();filmPad.last=pad.buttons.map(b=>b.pressed);return true}
 const down=i=>pad.buttons[i]?.pressed,prev=filmPad.last||[],edge=i=>down(i)&&!prev[i];
 filmPad.last=pad.buttons.map(b=>b.pressed);
 if(area===$("setup")&&!$("careerTours").hidden){tours12.pad(edge);return true}
 const list=[...area.querySelectorAll("button,summary,input,select")].filter(b=>!b.disabled&&b.getClientRects().length);
 if(!list.length)return true;
 const at=list.indexOf(document.activeElement),b=list[Math.max(0,at)],dx=+edge(15)-edge(14),dy=+edge(13)-edge(12);
 if(dx&&(b.tagName==="SELECT"||b.type==="range")){
  if(b.tagName==="SELECT")b.selectedIndex=(b.selectedIndex+dx+b.length)%b.length;
  else dx>0?b.stepUp():b.stepDown();
  for(const type of ["input","change"])b.dispatchEvent(new Event(type,{bubbles:true}))
 }else if(dx||dy||at===-1)list[at<0?0:(at+(dy||dx)+list.length)%list.length].focus();
 if(edge(0))b.click();
 if(edge(1)||edge(9))area.querySelector("#resume,#x,#leave11,#stopFilm,[data-a=close],[data-a=home],#back")?.click();
 return true
}
const oldPanel11=panel;
panel=function(...args){
 oldPanel11(...args);
 const card=$("pc");card.scrollTop=0;
 card.querySelector("h2")?.setAttribute("tabindex","-1");
 (card.querySelector("h2")||card.querySelector("button"))?.focus({preventScroll:true})
};
addEventListener("keydown",e=>{
 if(e.key!=="Tab"||$("panel").hidden)return;
 const els=[...$("pc").querySelectorAll("button,summary,select,input")].filter(b=>!b.disabled&&b.getClientRects().length);
 if(!els.length)return;
 let i=els.indexOf(document.activeElement);
 if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===els.length-1){e.preventDefault();els[e.shiftKey?els.length-1:0].focus()}
},true);
