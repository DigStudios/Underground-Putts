// A small procedural soundscape. The loops share one reusable two-second
// noise buffer; the surface, speed and course shape two independent filters.
const SET=Object.assign({sfx:.52,music:.17,ambience:.34,sharp:true,contrast:false,big:false,calm:matchMedia("(prefers-reduced-motion: reduce)").matches,quality:mobileGPU?"medium":"high",resolution:1},ls("bg_set",{}));
let AC,rolling,atmosphere,noteNo=0;
function beep(freq,time,vol,type="sine",end=freq){
  if(!AC||vol<=0||document.hidden)return;
  const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
  o.type=type;
  o.frequency.setValueAtTime(freq,t);
  o.frequency.exponentialRampToValueAtTime(end,t+time);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*.28),t+.006);
  g.gain.exponentialRampToValueAtTime(.0001,t+time);
  o.connect(g).connect(AC.destination);o.start();o.stop(t+time+.01);
}
function startAudio(){
  if(AC){if(AC.state==="suspended")AC.resume();return;}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  AC=new C();
  const buffer=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);
  const values=buffer.getChannelData(0);
  for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1;
  function bed(type){
    const src=AC.createBufferSource(),filter=AC.createBiquadFilter(),g=AC.createGain();
    src.buffer=buffer;src.loop=true;filter.type=type;g.gain.value=0;
    src.connect(filter).connect(g).connect(AC.destination);src.start();
    return {g:g.gain,f:filter.frequency,rate:src.playbackRate};
  }
  rolling=bed("bandpass");atmosphere=bed("lowpass");
  setInterval(()=>{
    if(document.hidden||AC.state!=="running")return;
    const n=noteNo++,f=[196,294,370,440,330,247,294,220,165,247,330,392,370,330,294,247][n%16];
    if(n%4!==3)beep(f,1.72,SET.music*.35);
    if(n%4===0)beep(f*.5,2.2,SET.music*.61);
    if(courseIndex===1&&n%2===0)beep(107,.36,SET.ambience*.34,"triangle",62);
    if(courseIndex===3&&n%3===0)beep(56,1.9,SET.ambience*.54,"sine",33);
    if(courseIndex===0&&n%8===1)beep(f*4,1.6,SET.ambience*.19);
    if(courseIndex===2&&n%3===2)beep(495,.36,SET.ambience*.21,"sine",790);
  },750);
}
addEventListener("pointerdown",startAudio);
addEventListener("keydown",startAudio);
document.addEventListener("visibilitychange",()=>{if(document.hidden)AC?.suspend();else AC?.resume()});
document.addEventListener("click",e=>{if(e.target.closest("button"))beep(560,.083,SET.sfx*.48,"sine",880)},true);
function playResult(last){
  [392,494,587,...(last?[784,988,1175]:[])].forEach((f,i)=>setTimeout(()=>beep(f,.57,SET.sfx*.58),114*i));
}
function updateSound(){
  if(!AC||!hole)return;
  const now=AC.currentTime,p=P[turn],live=p&&state!=="menu"&&(net.on||$("panel").hidden);
  const v=live&&!p.air&&!p.cup&&(net.on?p.moving:state==="roll")?Math.hypot(net.on?p.vx:vx,net.on?p.vz:vz):0;
  const sf=live?surf(p):"green";
  rolling.g.setTargetAtTime(Math.min(1,v/6)*SET.sfx*(sf==="green"?.14:.24),now,.045);
  rolling.f.setTargetAtTime(({sand:1300,rough:570,green:210,fair:340}[sf]||210)+v*34,now,.05);
  rolling.rate.setTargetAtTime(.48+Math.min(v,14)*.1,now,.065);
  atmosphere.f.setTargetAtTime([625,175,1020,110][courseIndex],now,.36);
  atmosphere.g.setTargetAtTime(SET.ambience*[.145,.23,.145,.44][courseIndex]*(1+.13*Math.sin(now*.65)),now,.3);
}
const baseRelease=release;
release=function(){
  const before=state;
  baseRelease();
  if(before==="aim"&&state==="roll"){
    beep(325,.136,SET.sfx*(.5+pw*.5),"triangle",96);
    beep(1320,.046,SET.sfx*.46,"sine",560);
  }
};
const baseTick=tick,wasDone=new WeakSet();
tick=function(dt){
  updateSound();
  P.forEach(p=>{
    if(!(p.serverDone??p.done))wasDone.delete(p);
    else if(!wasDone.has(p)){
      wasDone.add(p);
      if(p.y<-.2)beep(490,.41,SET.sfx*.7,"triangle",980);
    }
  });
  baseTick(dt);
};
