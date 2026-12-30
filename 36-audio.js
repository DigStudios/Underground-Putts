let echo11,duck11=0;
const requested11=new Set(),tracks11=["18-drift","18-mine","18-temple","18-molten","18-tour","18-win","18-cavern"];
function loadTrack11(i){
 if(requested11.has(i))return;
 requested11.add(i);
 const s=document.createElement("script");s.src=tracks11[i]+".js";s.onerror=()=>requested11.delete(i);document.head.append(s)
}
addEventListener("load",()=>setTimeout(()=>[0,5,6].forEach(loadTrack11),100));
function victory11(){
 if(!AC||!beds.win?.clip||!SET.music)return;
 const src=AC.createBufferSource(),g=AC.createGain();
 src.buffer=beds.win.clip;g.gain.value=SET.music*.78;src.connect(g).connect(AC.destination);src.start();duck11=AC.currentTime+4;
 if(net.on){
  const cheer=AC.createBufferSource(),f=AC.createBiquadFilter(),v=AC.createGain(),t=AC.currentTime;
  cheer.buffer=noiseSource.buffer;f.type="bandpass";f.frequency.value=980;
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(.32*SET.sfx,t+.24);v.gain.exponentialRampToValueAtTime(.0001,t+1.9);
  cheer.connect(f).connect(v).connect(AC.destination);cheer.start()
 }
}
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
