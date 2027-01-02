"use strict";
// Run with node test/gameplay.cjs. Uses only local scripts and in-memory fixtures.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const html = read("index.html");
const block = name => html.split('<script data-source="'+name+'">')[1].split("</script>")[0];
function part(name,start,end){
  const code=block(name), a=code.indexOf(start), b=code.indexOf(end,a+1);
  assert.ok(a>=0 && b>a,"Missing test section in "+name);
  return code.slice(a,b);
}

function controls(){
  const css=read("styles.css");
  // These are layout invariants. A browser check is still needed for native touch handling.
  assert.match(css,/#wheel11\{[^}]*bottom:[^;]*var\(--holdBottom\) \+ var\(--lift,0px\) \+ var\(--holdDiameter\) \* var\(--hitSize,1\) \+ 12px/);
  assert.match(css,/#ctl\.highLift #wheel11\{bottom:max\(12px,env\(safe-area-inset-bottom\)\)/);
  assert.match(css,/#ctl\.pullMode #wheel11\{bottom:max\(18dvh,env\(safe-area-inset-bottom\)\)/);
  const pad={index:1,axes:[1],buttons:Array.from({length:17},()=>({pressed:false}))}, canvas={clientWidth:667,clientHeight:375};
  const renderer={ratio:1,getPixelRatio(){return this.ratio},setPixelRatio(x){this.ratio=x},setSize(){}};
  const classes={}, element={hidden:true,style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(k,v){classes[k]=v}}};
  const SET={quality:"low",sense:1}, timers=[];
  const c={SET,renderer,devicePixelRatio:2,mobileGPU:true,camera:{updateProjectionMatrix(){}},
    document:{body:element,documentElement:element},intro:0,hit:element,innerWidth:667,innerHeight:375,state:"aim",aim:0,
    navigator:{getGamepads:()=>[null,pad]},padMenu11:()=>false,$:id=>id==="c"?canvas:element,
    setTimeout:(fn,t)=>timers.push([fn,t])};
  vm.runInNewContext([
    part("33-precision","function filmPad(","addEventListener(\"gamepaddisconnected\""),
    part("34-world","let autoRatio","function studioMap"),
    part("25-fit-invite","function fit()","[\"resize\",")
  ].join("\n")+"\nthis.refit=refit;",c);
  for(const dpr of [1,2,3])for(const quality of ["low","medium","high","ultra"]){
    c.devicePixelRatio=dpr; SET.quality=quality;
    c.applyV10(); c.refit();
    assert.deepEqual(timers.map(t=>t[1]),[0,150,500]);
    for(const [callback] of timers.splice(0)){
      [canvas.clientWidth,canvas.clientHeight]=[canvas.clientHeight,canvas.clientWidth];
      callback();
      assert.equal(renderer.ratio,Math.min(dpr,{low:.75,medium:1,high:1.5,ultra:2}[quality]));
      assert.equal(c.camera.aspect,canvas.clientWidth/canvas.clientHeight);
    }
  }
  for(const height of [320,375,430,511,812])for(const safe of [0,21,34]){
    for(let lift=0;lift<=28;lift++)for(const scale of [.8,1,1.35])for(const pull of [false,true]){
      SET.offset=lift;SET.size=scale;c.applyV10();
      const bottom=(pull?.46*height:23+safe)+lift*height/100;
      const top=bottom+(pull?72:height<=510?78:92)*scale;
      const wheel=pull?Math.max(.18*height,safe):height<=430&&classes.highLift?
        Math.max(12,safe):Math.max(125,Math.min(.28*height,180),top+12);
      assert.ok(wheel+44<=height && (wheel>=top+10 || wheel+44<=bottom-10));
    }
  }
  for(const fps of [30,60,120])for(const precision of [false,true])for(const x of [-1,.16,1]){
    SET.precision=precision; pad.axes[0]=x; c.aim=0;
    for(let i=0;i<fps;i++)c.v10Frame(1/fps);
    assert.ok(Math.abs(c.aim-(Math.abs(x)<=.16?0:x*1.08*(precision?.2:1)))<1e-9);
  }
  let shots=0,cancelled=0,pauses=0;
  Object.assign(c,{charging:false,shotPointer:null,startAudio(){},press(){return c.charging=true},
    cancelShot(){cancelled++;c.charging=false},updateCharge(){},release(){shots++;c.charging=false},
    matchMenu(){pauses++}});
  function button(i,pressed){pad.buttons[i].pressed=pressed;c.filmPad(.016)}
  SET.precision=false; c.aim=0;
  button(4,true);assert.ok(Math.abs(c.aim-.016*1.08*.2)<1e-10);
  pad.axes[0]=0;button(4,false);
  button(0,true);assert.ok(c.charging);button(0,false);assert.equal(shots,1);
  button(0,true);button(1,true);button(0,false);button(1,false);
  assert.equal(cancelled,1);assert.equal(shots,1);
  button(9,true);button(9,true);button(9,false);assert.equal(pauses,1);
  button(0,true);pad.connected=false;c.filmPad(.016);
  assert.equal(cancelled,2);assert.equal(c.charging,false);
  pad.connected=true;c.filmPad(.016);button(0,false);assert.equal(shots,1);
  c.shotPointer=42;c.charging=true;button(0,true);button(0,false);
  c.navigator.getGamepads=()=>{throw Error("Permission denied")};
  c.filmPad(.016);assert.equal(c.charging,true);assert.equal(shots,1);
}

function audio(){
  assert.match(block("26-multiplayer"),/function results\(last\)\s*\{[^}]*onlineVictory11\(\)/);
  const store=new Map(), played=[];
  const sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
  const net={on:true,room:{code:"LOCAL"},round:1,id:2,me:{outcomes:["holed"],sc:[2]}};
  const SET={music:0,sfx:1};
  const node=()=>({frequency:{},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
    connect(target){return target},start(){played.push(this.buffer)}});
  const AC={createBufferSource:node,createBiquadFilter:node,createGain:node,currentTime:1};
  function mount(){
    const c={AC,net,SET,sessionStorage,H:0,beds:{win:{clip:"music"}},noiseSource:{buffer:"cheer"}};
    vm.runInNewContext("let duck11=0;"+part("36-audio","let lastAce11","document.addEventListener"),c);
    return c.onlineVictory11;
  }
  const confirm=mount();
  confirm();assert.deepEqual(played,[]);
  net.me.sc[0]=1;net.me.outcomes[0]="timeout";confirm();assert.deepEqual(played,[]);
  net.me.outcomes[0]="holed";confirm();confirm();mount()();
  assert.deepEqual(played,["cheer"]);
  net.round++;SET.music=1;SET.sfx=0;confirm();
  assert.deepEqual(played,["cheer","music"]);
  net.round++;SET.music=0;confirm();assert.equal(played.length,2);
}

function bumpers(h){
  const THREE=require("../three.min.js"),world=new THREE.Group(),drum={};
  const batch=()=>({solids:[],solid(...args){this.solids.push(args)},mesh(g){if(g)g.solids=this.solids}});
  const c={THREE,world,batch,COURSE:1,add(){}};
  vm.runInNewContext(part("29-art","function grandArt","function grandMove"),c);
  c.grandArt(h,batch(),{},drum,[]);
  const weights=world.userData.machines.filter(m=>m.o.pendulum);
  assert.equal(weights.length,4);
  for(const {o,g} of weights){
    assert.ok(g.solids.some(([shape,x,y,z,,, ,width,height,depth])=>
      shape===drum && x===0 && z===0 && y-height/2<.05 && y+height/2>.3 &&
      width===o.radius && depth===o.radius),"Missing turf-level bumper");
  }
}

function courses(){
  const sim=require("../sim.js")();
  const preview=vm.runInNewContext(block("31-simulation").replace("return {score:strokeScore","return {insideCourse,score:strokeScore")+"\npreviewSim",{Math});
  const par=[];
  for(let c=0;c<5;c++){
    par[c]=0;
    for(let i=0;i<9;i++){
      const h=sim.course(i,0,c);preview.course(i,0,c);
      par[c]+=h.par;
      assert.ok(h.rails.every(r=>r.len>0)&&Number.isFinite(sim.flySeconds()),h.name);
      for(const p of [h.tee,h.cup,...h.obs.filter(o=>o.exit).map(o=>o.exit)])
        assert.ok(preview.insideCourse(p.x,p.z),h.name);
      if(c===4&&i===7)bumpers(h);
      const shot={...h.tee,y:0,st:0},plan={...shot};
      sim.clock(8);sim.hit(shot,0,.8);sim.step(shot,21600,true);
      preview.hit(plan,0,.8);
      for(let frame=0;frame<1500&&plan.moving;frame++){
        preview.clock(8+frame/60);preview.step(plan);
      }
      assert.ok(!shot.moving&&!plan.moving&&preview.insideCourse(shot.x,shot.z),h.name);
      assert.ok(Math.hypot(shot.x-plan.x,shot.z-plan.z)<.01,h.name);
      assert.equal(shot.outcome,plan.outcome,h.name);
      const putt={x:h.cup.x,z:h.cup.z+1,y:0,st:0};
      sim.hit(putt,0,.115);sim.step(putt,21600,true);
      assert.equal(putt.outcome,"holed",h.name);
    }
  }
  assert.deepEqual(par,[40,46,46,51,41]);
}
controls();audio();courses();
console.log("Passed gameplay checks: layout model, graphics, gamepad, ace cues, bumpers, 45 courses/holes, 45 paired shots and 45 short putts.");
