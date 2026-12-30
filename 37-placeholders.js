// All tour cards, Tournaments and Shop share the same notice. No round starts.
function openingSoon12(button){
 const name=button.dataset.locked;
 const locks=document.querySelector("#shop .lock12").outerHTML;
 const onTour=!$("careerTours").hidden;
 if(onTour)$("careerTours").inert=true;
 panel('<div class="soon12">'+locks+'<p>'+esc(name)+'</p><h2>Opening Soon</h2><button class="go" id="x">Back</button></div>',()=>{
   if(onTour)$("careerTours").inert=false;
   button.focus({preventScroll:true});
 });
 $("x").focus({preventScroll:true});
}
for(const button of document.querySelectorAll("[data-locked]"))button.onclick=()=>openingSoon12(button);

const tours12=(()=>{
 const host=document.getElementById("careerTours"),menu=document.getElementById("setup"),entry=document.getElementById("career");
 const root=host.attachShadow({mode:"open"});
 root.append(document.getElementById("tourTemplate").content.cloneNode(true));
 const $=s=>root.querySelector(s),main=$("main"),stage=$(".stage"),rail=$(".window");
 $(".logo").src=document.querySelector("#wordmark img").src;
 const names=["Rookie","Amateur","Professional","Elite","Championship"];
const images=["art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","cave960.webp"];
const colors=[
['#153547','#00d7c4','#fff5ad','#c77335','#81411c','#166056'],
['#352337','#f3902b','#f7ffff','#bdcfea','#586685','#3b5889'],
['#092c42','#0fc6ea','#ffffab','#ffbc33','#a2470b','#25427c'],
['#390f25','#ff481e','#ffeaff','#c688ff','#672eaa','#492180'],
['#200e40','#c251ff','#fffcaf','#ffba34','#aa4d07','#55206b']];
function crest(i){
 const [,,a,b,c,d]=colors[i],metal='url(#metal'+i+')';
 const mirror=id=>'<use href="#'+id+'"/><use href="#'+id+'" transform="translate(180 0) scale(-1 1)"/>';
 const stars=(i===0?[[90,60,1.16]]:i===1?[[74,58,.78],[106,58,.78]]:[[66,62,.59],[90,52,.92],[114,62,.59]]).map(([x,y,s])=>'<use href="#star" transform="translate('+x+' '+y+') scale('+s+')"/>').join('');
 return `<svg class="crest" viewBox="0 0 180 122" aria-hidden="true">
 <defs><linearGradient id="metal${i}" x2=".22" y2="1"><stop stop-color="${a}"/><stop offset=".38" stop-color="${b}"/><stop offset=".55" stop-color="${c}"/><stop offset=".79" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
 ${i===4?mirror("leaf")+`<g stroke="#7b390c" stroke-width="2" stroke-linejoin="round">
 <path d="M61 25H44Q43 62 78 60M119 25H136Q137 62 102 60" fill="none" stroke="url(#gold)" stroke-width="7"/>
 <path d="M57 17H123Q122 59 99 68L96 82 110 89H70L84 82 81 68Q57 59 57 17Z" fill="url(#cup)"/>
 <rect x="53" y="13" width="74" height="9" rx="4" fill="url(#gold)"/><rect x="77" y="68" width="26" height="7" rx="3" fill="url(#gold)"/>
 <path d="M69 88H111L116 102H64Z" fill="#552655" stroke="#ffca52" stroke-width="3"/><rect x="59" y="101" width="62" height="6" rx="2" fill="url(#gold)"/>
 <use href="#star" transform="translate(90 42) scale(.85)"/></g>`:
 `<g fill="${metal}">${mirror('wing')}</g>
 <path d="M90 9 137 27 131 72Q126 91 90 111Q54 91 49 72L43 27Z" fill="${metal}" stroke="#251429" stroke-width="3"/>
 <path d="M90 17 128 32 123 70Q118 86 90 101Q62 86 57 70L52 32Z" fill="${d}" stroke="${a}" stroke-width="2"/>
 <path d="M90 19V99Q117 84 122 70L127 33Z" fill="#0e052c" opacity=".36"/>
 <path d="M58 36 90 24 122 36M67 76 90 91 113 76" fill="none" stroke="${b}" stroke-width="2" opacity=".59"/>
 ${i===3?`<path d="M60 41 78 51 90 32 102 51 120 41 112 74H68Z" fill="url(#gold)" stroke="#5d291b" stroke-width="2"/><path d="M90 47 99 58 90 69 81 58Z" fill="#882ee1" stroke="#fffbaa" stroke-width="2"/><path d="M90 48 90 59 82 58Z" fill="#ffddff"/><path d="M69 77H111" stroke="#ffe692" stroke-width="5"/>`:stars}`}
 </svg>`;
}
let index=0,visible=5;
const cards=names.map((name,i)=>{
 const btn=document.createElement("button");btn.className="card";
 btn.setAttribute("aria-label",name+" Tour, locked, Opening Soon");btn.setAttribute("aria-haspopup","dialog");
 btn.style.cssText='--pos:'+['53%','60%','60%','54%','100%'][i]+';--dark:'+colors[i][0]+';--shine:'+colors[i][1]+';--size:'+[2.22,2.04,1.57,2.22,1.5][i]+'em';
 btn.innerHTML=`<span class="inner"><span class="scene" style="background-image:url(${images[i]})"></span><span class="flare"></span>${crest(i)}<span class="name">${name}<b>Tour</b></span><span class="foot"><svg class="lock"><use href="#lock"/></svg><span>Opening Soon</span></span></span>`;
 rail.append(btn);
 btn.dataset.locked=name+' Tour';
 btn.onclick=e=>{if(!swiped||e.detail===0)openingSoon12(btn)};
 let dot=document.createElement("button");dot.setAttribute("aria-label","Show "+name+" Tour");dot.onclick=()=>go(i);$("#dots").append(dot);
 return btn;
});
function go(num,initial=false){
 index=(num+5)%5;
 visible=Number(getComputedStyle(main).getPropertyValue("--visible"));
 cards.forEach((c,i)=>{
 let offset=(i-index+5)%5;if(visible===1&&offset>2)offset-=5; if(visible===3)offset=offset===4?-2:offset-1;
 if(visible===5)offset-=2;
 const prev=Number(c.style.getPropertyValue("--x"));
 if(initial||Math.abs(prev-offset)>2){c.style.transition="none";c.style.setProperty("--x",offset);void c.offsetWidth;c.style.transition="";if(!initial&&!SET.calm&&!matchMedia("(prefers-reduced-motion: reduce)").matches)c.animate([{opacity:.12},{opacity:1}],{duration:380})}
 else c.style.setProperty("--x",offset);
 c.tabIndex=Math.abs(offset)<=Math.floor(visible/2)?0:-1;
 c.setAttribute("aria-current",i===index);$("#dots").children[i].setAttribute("aria-current",i===index);
 });
}

 let start=null,swiped=false,tap=null;
 // Some mobile browsers suppress the synthesized click immediately after a swipe.
 // Consume a tour tap once at touchend, keeping keyboard and mouse clicks native.
 stage.addEventListener("touchstart",e=>{
   const t=e.changedTouches[0],button=e.target.closest("button");
   tap=e.touches.length===1&&button?{id:t.identifier,x:t.clientX,y:t.clientY,button}:null;
 },{passive:true});
 stage.addEventListener("touchend",e=>{
   const down=tap;tap=null;
   if(!down||e.touches.length||!e.cancelable)return;
   const t=e.changedTouches[0];
   if(t.identifier!==down.id)return;
   e.preventDefault();
   if(Math.hypot(t.clientX-down.x,t.clientY-down.y)<20)down.button.click();
 },{passive:false});
 stage.addEventListener("touchcancel",()=>tap=null,{passive:true});
 function close(){
   host.hidden=true;menu.inert=false;start=null;swiped=false;
   entry.setAttribute("aria-expanded","false");
   entry.focus({preventScroll:true});
 }
 entry.onclick=()=>{
   host.toggleAttribute("data-calm",!!SET.calm);
   menu.inert=true;host.hidden=false;
   entry.setAttribute("aria-expanded","true");
   go(0,true);cards[0].focus({preventScroll:true});
 };
 function move(delta,focus=false){
   go(index+delta);
   if(focus||root.activeElement?.classList.contains("card"))cards[index].focus({preventScroll:true});
 }
 $(".back").onclick=close;
 $("#prev").onclick=()=>move(-1);$("#next").onclick=()=>move(1);
 stage.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   swiped=false;
   if(e.target.closest(".arrow"))return;
   start={id:e.pointerId,x:e.clientX,y:e.clientY};
   e.target.closest("button")?.setPointerCapture(e.pointerId);
 };
 window.addEventListener("pointerup",e=>{
   if(!start||start.id!==e.pointerId)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
   if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy)){
     swiped=true;move(-Math.sign(dx));
   }
 });
 window.addEventListener("pointercancel",()=>start=null);
 window.addEventListener("resize",()=>{if(!host.hidden){go(index,true);if(root.activeElement?.tabIndex===-1)cards[index].focus({preventScroll:true})}});
 window.addEventListener("hashchange",()=>{if(!host.hidden&&inviteCode())close()});
 window.addEventListener("keydown",e=>{
   const panel=document.getElementById("panel");
   if(!panel.hidden){
     if(e.key==="Escape"&&panel.querySelector(".soon12")){e.preventDefault();document.getElementById("x").click()}
     return;
   }
   if(host.hidden)return;
   if(e.key==="Escape"){e.preventDefault();close()}
   if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
     e.preventDefault();move(e.key==="ArrowRight"?1:-1,true);
   }
 });
 function pad(edge){
   if(edge(1)||edge(9))close();
   else if(edge(14)||edge(12))move(-1,true);
   else if(edge(15)||edge(13))move(1,true);
   else if(edge(0))cards[index].click();
 }
 return {pad};
})();
const originalLoad12=load;
load=function(){
 originalLoad12();side11=brake11=0;
 const next=daily?.list[daily.index+1]||(!singleHole&&H<8?[COURSE,H+1]:null);
 if(next) setTimeout(()=>{if(state!=="menu"){loadTrack11(next[0]);const img=new Image();img.src="art-"+next[0]+".jpg"}},500)
};
