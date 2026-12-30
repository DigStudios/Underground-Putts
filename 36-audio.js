// Keep large PCM scripts out of the initial page load. Local files work offline.
addEventListener("load",()=>setTimeout(()=>{
  for(const file of ["18-cavern.js","18-drift.js"]){
   const script=document.createElement("script");script.src=file;document.head.append(script);
  }
},30));
document.addEventListener("click",e=>{
 if(e.target.closest("button"))beep(630,.055,.28*SET.ui,"sine",410)
},true);
const feedback10=toast;
toast=function(t,ms){
 if(t.includes("HOLE IN ONE")||t.includes("sinks it")){
   haptic([35,50,70]);beep(1280,.25,.42*SET.sfx,"triangle",2600);
 }
 if(t.includes("chasm")||t.includes("bounds")){haptic(45);beep(180,.3,.4*SET.sfx,"triangle",48)}
 feedback10(t,ms);
};
const originalSound=mixAudio;let lastCue=0;
mixAudio=function(){
 originalSound();
 if(!AC||AC.state!=="running"||state==="menu"||!$("panel").hidden||!P[turn]||AC.currentTime<lastCue)return;
 lastCue=AC.currentTime+1.1;
 const p=P[turn];
 for(const o of hole.obs){
  const d=Math.hypot(p.x-o.x,p.z-o.z);if(d>6||!["P","R","rift","f"].includes(o.k))continue;
  const pan=((o.x-p.x)*Math.cos(camHead)+(o.z-p.z)*Math.sin(camHead))/5;
  const f={P:92,R:121,rift:697,f:280}[o.k];
  beep(f,.38,.065*SET.ambience*(1-d/6),"sine",f*1.06,pan)
 }
};
