// Audio loops, world sound, club and cup effects, scene tint.
const SET = Object.assign({ camera:1,opacity:1,wheel:false,echo:.22,vibration:1,quality:"auto",assist:"assist",sense:1,precision:false,left:false,size:1,offset:0,horizontal:0,palette:"normal",ui:.4,ghost:true, guide:true,control:"hold",haptics:false,sfx: 0.5, ambience:.24, music: 0.26, sharp: true, contrast: false, big: false, calm: false }, ls("bg_set", {}));
let AC=null, rollBus, rollFilter, noiseSource;
const beds={};
function installBed(key,pcm,packed=false){
  const bed=beds[key]={pcm,packed,key};
  if(AC) decodeBed(bed);
}
async function decodeBed(bed){
  try {
    const raw=atob(bed.pcm),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    bed.pcm=null;
    let clip;
    if(bed.packed){
      clip=AC.createBuffer(1,data.length,24000);
      const a=clip.getChannelData(0),table=Array.from({length:256},(_,i)=>Math.sign(i-128)*(256**(Math.abs(i-128)/127)-1)/255);
      for(let i=0;i<data.length;i++)a[i]=table[data[i]]
    }else clip=await AC.decodeAudioData(data.buffer);
    if(bed.key==="win"){bed.clip=clip;return}
    const src=AC.createBufferSource();
    src.buffer=clip; src.loop=true;
    bed.bus=AC.createGain();bed.bus.gain.value=0;
    src.connect(bed.bus).connect(AC.destination);src.start();
  }catch(err){console.warn("Loop unavailable",err);}
}
function ramp(node,value,tau=.045){
  if(!node||node.targetValue===value)return;
  node.targetValue=value;
  node.setTargetAtTime(value,AC.currentTime,tau);
}
// One filtered noise bed follows the active ball. Rail joints are indexed
// by actual travel so the cart slows audibly before changing direction.
function mixAudio(){
  if(!AC || AC.state!=="running") return;
  const playing=state!=="menu" && $("panel").hidden && !document.hidden && (!net.on||$("netBox").hidden);
  const p=playing&&P[turn];
  const track=state==="menu"?0:COURSE;loadTrack11(track);
  const tournament=net.on&&net.room?.set.mode==="cup"||playing&&H===8;
  if(tournament)loadTrack11(4);
  const alt=tournament&&beds.tour?.bus&&(H===8||Math.floor(AC.currentTime/32)%2);
  const level=SET.music*(charging?.36:state==="roll"?.72:1)*(AC.currentTime<duck11?.13:1);
  ramp(beds.tour?.bus?.gain,alt&&!document.hidden?level:0,.75);
  ["drift","track1","track2","track3"].forEach((k,i)=>ramp(beds[k]?.bus?.gain,!document.hidden&&i===(state==="menu"?0:COURSE)&&!alt?level*[.7,.8,1.75,1.35][i]*(playing?1:.68):0,.38));
  ramp(beds.cavern?.bus?.gain,p?SET.ambience*.33:0,.22);
  const speed=p && state==="roll"&&!p.air&&!p.cup ? Math.hypot(net.on?p.vx:vx,net.on?p.vz:vz):0;
  const [freq,rollLevel]={green:[330,.12],slick:[1700,.047],rough:[570,.21],sand:[1100,.14]}[speed?surf(p):"green"];
  ramp(rollFilter.frequency,freq+speed*95);
  ramp(rollBus.gain,Math.min(1,speed/5)*SET.sfx*rollLevel);
  if(!p)return;
  for(const {o,group} of carts){
    const u=obstacleMotion(o,obsNow), joint=Math.floor(u.offset/.38);
    const dist=Math.hypot(group.position.x-p.x,group.position.z-p.z);
    if(o.lastJoint!=null && joint!==o.lastJoint && dist<10 && Math.abs(u.speed)>.28){
      const vol=SET.sfx*(1-dist/10)*Math.abs(u.speed);
      const pan=(group.position.x-p.x)*Math.cos(camHead)+(group.position.z-p.z)*Math.sin(camHead);
      beep(167,.085,vol*.39,"triangle",80,pan/4);
      beep(joint%2?840:1050,.12,vol*.069,"sine",570,pan/4);
    }
    o.lastJoint=joint;
  }
}
function beep(freq, time, vol, type = "sine", end = freq, pan=0) {
  if (!AC || vol <= 0) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + time);
  g.gain.setValueAtTime(vol * 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + time);
  o.connect(g);if(echo11&&SET.echo>0&&vol>.025){echo11.gain.value=SET.echo;g.connect(echo11)}
  if(pan && AC.createStereoPanner){
    const stereo=AC.createStereoPanner();
    stereo.pan.value=Math.max(-1,Math.min(1,pan));
    g.connect(stereo).connect(AC.destination);
  }else g.connect(AC.destination);
  o.start();
  o.stop(t + time);
}
// browsers only allow sound after a click or key press
function startAudio() {
  if (AC) return AC.resume();
  if(!window.AudioContext && !window.webkitAudioContext) return;
  AC = new (window.AudioContext || window.webkitAudioContext)();
  echo11=AC.createGain();
  for(const d of [.085,.159,.238]){
    const delay=AC.createDelay(),low=AC.createBiquadFilter(),gain=AC.createGain();
    delay.delayTime.value=d;low.frequency.value=1600;gain.gain.value=.8-d*2;
    echo11.connect(delay).connect(low).connect(gain).connect(AC.destination)
  }
  for(const bed of Object.values(beds)) decodeBed(bed);
  const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);
  const noise=buf.getChannelData(0), r=rng(212);
  for(let i=0;i<noise.length;i++)noise[i]=r()*2-1;
  noiseSource=AC.createBufferSource();noiseSource.buffer=buf;noiseSource.loop=true;
  rollFilter=AC.createBiquadFilter();rollFilter.type="lowpass";
  rollBus=AC.createGain();rollBus.gain.value=0;
  noiseSource.connect(rollFilter).connect(rollBus).connect(AC.destination);
  noiseSource.start();
}
document.addEventListener("visibilitychange",()=>{
  if(AC) (document.hidden?AC.suspend():AC.resume()).catch(()=>{});
});
addEventListener("pointerdown", startAudio);
addEventListener("keydown", startAudio);

function applyWeather() {
  scene.background.set(THEMES[COURSE].sky);
  scene.fog.color.set(THEMES[COURSE].sky);
}
const baseLoad = load;
load = function () { baseLoad(); applyWeather(); };
const baseToast = toast;
toast = function (t, ms) {
  if (t.startsWith("Hazard")) beep(COURSE===3?170:390,.47,SET.sfx*.7,"triangle",52);
  baseToast(t, ms);
};
const baseRelease = release;
release = function () {
  const before=state, power=pw;
  baseRelease();
  if (before == "aim" && state == "roll") {
    beep(230+130*power,.11,SET.sfx*(.5+power),"triangle",75);
    beep(1540,.042,SET.sfx*(.13+power*.4),"sine",690);
  }
};

const baseTick = tick;
let wasDone = new WeakSet();
tick = function (dt) {

  P.forEach((p) => {
    if (p.outcome==="holed" && !wasDone.has(p)) { wasDone.add(p); beep(480,.25,SET.sfx*.65,"triangle",890); beep(1320,.43,SET.sfx*.24,"sine",1280); }
    if (!p.done) wasDone.delete(p);
  });
  baseTick(dt);
};
