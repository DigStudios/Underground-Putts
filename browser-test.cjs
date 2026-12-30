const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
const {spawn}=require('child_process');
const folder=process.cwd();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'underground10-'));
console.log('Screenshots in',profile);
const edge=spawn(process.env.BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-port=0',
  '--window-size=844,390','--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'});
const server=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:"127.0.0.1",PUTT_DB:":memory:",PORT:8345,COUNT_MS:300},windowsHide:true});
server.stderr.pipe(process.stderr);
let socket;
const errors=[],waits=new Map();
let id=0;
async function until(f,ms=45000){
  const t=Date.now();
  while(Date.now()-t<ms){const r=await f();if(r)return r;await sleep(180);}
  throw Error('Timeout '+f.toString().slice(0,160)+' '+errors.join(' '));
}
function cmd(method,params={}){
  return new Promise((resolve,reject)=>{
    waits.set(++id,{resolve,reject});
    socket.send(JSON.stringify({method,params,id}));
  });
}
async function evaluate(expression){
  const res=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(res.exceptionDetails) throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
  return res.result.value;
}
const check=async expression=>{try{await until(()=>evaluate(expression))}catch(err){throw Error(expression+" "+err)}};
const click=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
async function shot(name){
 const r=await cmd('Page.captureScreenshot',{format:'png'});
 fs.writeFileSync(path.resolve(profile,'v10-'+name+'.png'),Buffer.from(r.data,'base64'));
}
async function touch(type,points){
 await cmd('Input.dispatchTouchEvent',{type,touchPoints:points.map(([id,x,y])=>({id,x,y}))});
}
(async()=>{
 const file=path.join(profile,'DevToolsActivePort');
 await until(()=>fs.existsSync(file));
 const port=fs.readFileSync(file,'utf8').split('\n')[0].trim();
 const tab=await until(async()=> (await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(t=>t.type==='page'));
 socket=new WebSocket(tab.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
 socket.onmessage=event=>{
  const m=JSON.parse(event.data);
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  const w=waits.get(m.id);if(w){waits.delete(m.id);if(m.error)w.reject(m.error);else w.resolve(m.result);}
 };
 await cmd('Page.enable');await cmd('Runtime.enable');
 await cmd('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
 await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
 await cmd('Page.navigate',{url:require('url').pathToFileURL(path.join(folder,'index.html')).href});
 await check('document.querySelectorAll("#holes button").length===9');
 await check('!!titleWorld');
 await click("#player10");await sleep(400);await shot("club");await click("#x");
 await click("#guide10");await evaluate('$("demo").value=50;$("demo").dispatchEvent(new Event("input"));true');await click("#learnNext");await click("#x");await sleep(500);await shot("menu");
 for(const [width,height] of [[667,375],[740,360],[844,390]]){
   await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
   await sleep(220);
   assert.ok(await evaluate('document.querySelector("#set").getBoundingClientRect().bottom<innerHeight'));
   await click('#solo');await sleep(450);
   assert.ok(await evaluate('document.querySelector("#single").getBoundingClientRect().bottom<innerHeight'));
   if(width===844)await shot('practice');
   await click('#back');
 }
 console.log('Landscape menu and practice actions fit all three browser viewports');
 await click('#local');assert.equal(await evaluate('$("start").disabled'),true);
 await evaluate('$("gn").value="Sam"');await click('#ga');await click('#single');
 assert.ok(await evaluate('P.length===2&&P[0].g.children[0].material.color.getHex()!==P[1].g.children[0].material.color.getHex()'));
 await click('#mn');await click('#exitMatch');
 await evaluate('sv("up7.best.0.0",1);sv("up7.ghost.0.0",[{frames:[[0,0,0,0],[1,0,0,0]]}]);true');
 await click('#solo');await click('#single');
 assert.ok(await evaluate('P.length===1&&!comparison&&!ls(scoreKey(0,0),null)&&ls("up7.best.0.0",null)===1'));
 console.log("Shared round, solo reset and old save isolation passed");
 await evaluate('intro=0');
 for(const delay of [0,30,60,100]){
   const ok=await evaluate(`(async()=>{
    beginPull({pointerId:222,clientX:80,clientY:80});
    window.dispatchEvent(new TouchEvent("touchend"));
    await new Promise(r=>setTimeout(r,${delay}));
    window.dispatchEvent(new PointerEvent("pointerdown",{isPrimary:true,pointerType:"touch",pointerId:222}));
    beginPull({pointerId:222,clientX:80,clientY:80});
    await new Promise(r=>setTimeout(r,90));
    const held=charging;cancelShot();return held;
   })()`);
   assert.ok(ok)
 }
 console.log("Rapid retouch passed at 0/30/60/100ms");
 await check('typeof intro==="number" && intro<=0');
 await shot('aim');
 await click('#plan');await evaluate('$("simPower").value="50";$("simPower").dispatchEvent(new Event("input"));true');await check('$("forecast").textContent.includes("In cup")');
 await shot('map');await click('#nudgeR');await click('#x');
 assert.equal(await evaluate('aim'),0);
 await click('#plan');await touch('touchStart',[[1,270,210]]);await touch('touchEnd',[]);
 await check('Math.abs(planAngle)>.1 && $("bankRay").getAttribute("d").length>0');
 await click('#useLine');assert.ok(await evaluate('Math.abs(aim)>.1&&P[0].st===0'));
 await click('#plan');await evaluate('planAngle=0');await click('#useLine');
 const bounds=await evaluate('(()=>{const r=hit.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
 const [x,y]=bounds;
 await touch('touchStart',[[1,x,y]]);
 await check('charging&&pw>.05');await shot('charge');
 await touch('touchMove',[[1,x,y-128]]);await touch('touchEnd',[]);
 assert.equal(await evaluate('P[0].st'),0);
 await touch('touchStart',[[1,x,y]]);await check("charging&&pw>.12");await touch('touchEnd',[]);
 await check('P[0].st===1&&state==="roll"');
 await check('getComputedStyle($("ctl")).display==="none"');
 await shot('roll');await check('rollBus.gain.value>0.001');
 await click('#mn');await click('#restartHole');
 await check('P[0].st===0&&state==="aim"');
 await click('#mn');await click('#gameSettings');
 await evaluate('(()=>{const s=document.querySelector("[data-k=control]");s.value="pull";s.dispatchEvent(new Event("input"));})()');
 await click('#x');await click('#resume');
 await touch('touchStart',[[1,350,135]]);await touch('touchMove',[[1,350,207]]);
 await check('pw>.5&&charging');
 await touch('touchStart',[[1,350,207],[2,480,207]]);await touch('touchMove',[[1,320,207],[2,510,207]]);await touch('touchEnd',[]);
 assert.equal(await evaluate('P[0].st'),0);
 await touch('touchStart',[[1,350,135]]);await touch('touchMove',[[1,350,209]]);
 await shot('pull');await touch('touchEnd',[]);
 await check('P[0].st===1');
 console.log('Offline launch, touch HOLD, cancel, hidden rolling HUD, restart, pull mode and pinch passed.');
 await check('state!=="roll"');
 if(await evaluate('state==="between"')){
   await check('!!document.getElementById("retry")'); await click('#watchShot');
   await check('state==="replay"');await shot('film');await check('!playback&&state==="between"');
   assert.equal(await evaluate('P[0].sc[0]'),1); await shot('score');await click('#retry');
   assert.equal(await evaluate('P[0].st'),0);
   console.log('Completed hole and replay passed');
 }
 await check('AC?.state==="running"&&Object.values(beds).length===5&&Object.values(beds).every(x=>!!x.bus)');
 for(const [c,name] of ['prism','mines','sun','lava'].entries()){
   const h=c===1?1:4;
   await evaluate('chosen='+c+';picked='+h+';showSetup();takeName();N=9;begin(picked,true);intro=0;pitch=.46;zoom=2.65;true');
   await check('!!hole.fork&&COURSE==='+c+'&&obsNow>.35');
   if(c===1){
     const a=await evaluate('carts[0].group.position.x');
     await sleep(450);
     assert.ok(await evaluate('Math.abs(carts[0].group.position.x-('+a+'))>.0001'));
     assert.ok(await evaluate('Math.abs(carts[0].group.position.x-barAt(carts[0].o)[0])<1e-6'));
   }
   if(c===1){
      await click('#mn');await click('#survey');
      await check('intro>.2');
      await check('intro<=0&&state==="aim"&&P[0].st===0');
      await evaluate('obsNow=0.02;animateCavern();toast(hole.fork.tip);true');
   }
   await shot(name);
   await evaluate('pitch=.86;zoom=4.5;true');await sleep(550);await shot(name+'wide');
 }
 console.log('All five audio loops decoded, four course forks and cart position passed');
 await click('#mn');await click('#gameSettings');
 await click(".options10 button:nth-child(2)");await sleep(450);
 await evaluate('for(const k of ["music","sfx","ambience"]){const slider=document.querySelector("[data-k="+k+"]");slider.value=0;slider.dispatchEvent(new Event("input"))}');
 await shot('settings');
 assert.ok(await evaluate('document.querySelector("#x").getBoundingClientRect().bottom<innerHeight'));
 assert.equal(await evaluate('getComputedStyle($("toast")).visibility'),"hidden");
 assert.equal(await evaluate('ls("bg_set",{}).ambience'),0);
 await click('#x');await click('#resume');
 await check('Object.values(beds).every(b=>b.bus.gain.value<.001)&&beds.cavern.bus.gain.value<.001&&rollBus.gain.value<.001');
 console.log('Mixer mute passed');
 await evaluate('chosen=1;picked=1;showSetup();takeName();N=9;begin(picked,true);intro=0;obsNow=.6;charging=true;pw=.75;release();true');
 await check('state==="aim"&&P[0].st===1');
 assert.ok(await evaluate('P[0].z>-4'));
 await evaluate('restartHole();intro=0;obsNow=0;charging=true;pw=.65;release();true');
 await check('state==="between"&&!!$("retry")');
 assert.equal(await evaluate('P[0].sc[1]'),1);
 await shot('ace');await click('#retry');
 assert.equal(await evaluate('comparison.length'),1);
 await evaluate('intro=0;obsNow=.8;charging=true;pw=.5;release();true');
 await check('ghostMesh.visible');await shot('ghost');
 await click('#mn');await click('#restartHole');
 for(const [c,i,n] of [[0,2,"bumper"],[0,5,"ramp"],[0,7,"rift"]]){
  await evaluate('setCourse('+c+');H='+i+';load();intro=0;true');
  await sleep(640);await shot(n);
 }
 await click('#plan');await shot('riftmap');
 const target=await evaluate('(()=>{const o=hole.obs.find(q=>q.k==="rift"),m=$("planWorld").getScreenCTM(),p=new DOMPoint(o.x,o.z).matrixTransform(m);return [p.x,p.y]})()');
 await touch('touchStart',[[1,...target]]);await touch('touchEnd',[]);await click('#useLine');
 assert.ok(await evaluate('Math.abs(aim+.24562)<.015'));
 await evaluate('charging=true;pw=.45;release();true');
 await check('state==="between"&&P[0].outcome==="holed"&&P[0].st===1&&!$("panel").hidden');
 await click('#retry');
 console.log("Portal aimed on overhead map and sunk in one.");
 console.log('Switchyard blocked shot and timed ace scored correctly');
 let hazards=0;
 for(let i=0;i<9;i++){
   hazards+=await evaluate(`(()=>{
    setCourse(3);H=${i};load();intro=0;openPlan();
    const svg=$("planWorld");
    if(/undefined|NaN/.test(svg.innerHTML+holeMap(H)))throw Error(hole.name);
    let n=0;
    for(const [j,o] of hole.obs.entries()){
     if(!["X","P","R"].includes(o.k))continue;
     const el=svg.querySelector("["+ (o.k==="X"?"data-gap":"data-ob")+"='"+j+"']");
     if(!el)throw Error("Missing "+o.k);
     if(o.k!=="X"){
      const t=el.getAttribute("transform");obsNow+=.5;drawPlan();
      if(el.getAttribute("transform")===t||el.getAttribute("transform")!==hazardTransform(o,obsNow))throw Error("stale marker");
     }
     n++
    }
    return n;
   })()`);
   if(i===8){await sleep(550);await shot("expert-map")}
   await click("#x");
 }
 assert.equal(hazards,22);console.log("All 22 expert hazards mapped");
 const seen=await evaluate(`(async()=>{
    const seen=[];
    for(let c=0;c<4;c++)for(let i=0;i<9;i++){
      setCourse(c);H=i;load();intro=0;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      if(renderer.getContext().isContextLost())throw Error(hole.name);
      seen.push([c,i,carts.length,renderer.info.render.calls]);
    }
    return seen;
 })()`);
 assert.equal(seen.length,36);assert.equal(seen.reduce((n,r)=>n+r[2],0),8);
 console.log('36 scenes rendered, eight carts. Peak draw calls on sampled frames',Math.max(...seen.map(x=>x[3])));
 await evaluate('showSetup();true');await click('#today');
 await check('daily?.index===0&&P.length===1');
 const key=await evaluate('daily.day');
 // Replay physics solutions on today's holes. Set time explicitly to test
 // deterministic scoring without relying on host frame speed or timezone.
 const routes=JSON.parse(fs.readFileSync('route-test.js','utf8').split("const routes=")[1].split(";")[0]);
 let total=0;
 for(let j=0;j<3;j++){
    const pair=await evaluate('daily.list[daily.index]');
    const shots=routes.find(([c,i])=>c===pair[0]&&i===pair[1])[2];
    const score=await evaluate(`(()=>{
      intro=obsNow=0;
      for(const [a,b] of ${JSON.stringify(shots)}){
        aim=a;pw=b;charging=true;release();
        for(let t=0;t<20000&&state==="roll";t++){
          obsNow+=STEP;
          if(t%36===35)captureFrame(P[0]);
          physics(STEP);
        }
      }
      return P[0].sc[H];
    })()`);
    assert.equal(score,shots.length);total+=score;
    await check('!$("panel").hidden&&!!$("dayNext")');
    if(j!==2)await click('#dayNext');
 }
 assert.equal(await evaluate('ls(recordPrefix+"daily.'+key+'",null)'),total);
 await sleep(500);await shot('daily');await click('#dayHome');
 await check('state==="menu"&&!daily');
 assert.ok(await evaluate('club.xp>0&&club.coins>=30&&club.aces>0&&club.history.length>0'));
 await click("#player10");await click('[data-buy="1"]');assert.equal(await evaluate("club.ball"),1);
 const oldXp=await evaluate("club.xp");
 const backupWorks=await evaluate(`(async()=>{
   let data={};for(let k of Object.keys(localStorage))if(portable(portableKey(k)))data[portableKey(k)]=ls(k,null);
   $("golferSlots").value="1";$("golferSlots").dispatchEvent(new Event("change"));
   if(club.xp||ls(scoreKey(0,0),null))return false;
   const previous=window.confirm;window.confirm=()=>true;
   const payload=JSON.stringify({version:10,data});await restore(new File([payload],"save.json"));
   window.confirm=previous;
   if(club.ball!==1||club.xp!==data["v10.club"].xp)return false;
   $("golferSlots").value="0";$("golferSlots").dispatchEvent(new Event("change"));return true;
 })()`);
 assert.ok(backupWorks);assert.equal(await evaluate("club.xp"),oldXp);
 console.log("Separate profiles, rewards, cosmetics and imported backup passed");
 await evaluate('window.beforeReload=true');await cmd('Page.reload');await sleep(800);
 await check('!window.beforeReload&&document.querySelectorAll("#holes button").length===9');
 assert.equal(await evaluate('ls(recordPrefix+"daily.'+key+'",null)'),total);
 assert.equal(await evaluate("SET.control"),"pull");
 assert.ok(await evaluate('ls("up7.best.0.0",null)===1'));
 for(const [width,height] of [[568,320],[390,844],[1280,720],[844,390]]){
   await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
   await sleep(450);
   assert.ok(await evaluate('["solo","local","playOnline","today","set","quitGame"].every(id=>{const r=$(id).getBoundingClientRect();return r.width>0&&r.top>=0&&r.bottom<=innerHeight})'));
   await shot("screen"+width);
 }
 console.log("Map staging, live touch, full daily run, reload, legacy save retention and viewports passed");
 await cmd('Page.navigate',{url:'http://127.0.0.1:8345/'});
 await check('location.protocol==="http:"&&document.querySelectorAll("#holes button").length===9');
 await check("navigator.serviceWorker.controller!==null");await check("document.getElementById('loading10')===null");
 const cached=await evaluate("caches.keys().then(async keys=>(await (await caches.open(keys.find(k=>k.startsWith('underground-putt-')))).keys()).length)");
 assert.ok(cached>=40);console.log("Offline app cached",cached,"assets");
 await cmd("Network.enable");await cmd("Network.emulateNetworkConditions",{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await evaluate('window.loaded10=true');await cmd("Page.reload");await sleep(1000);await check("!window.loaded10&&document.querySelectorAll('#holes button').length===9");
 await click('#solo');await click('#single');await check('state==="aim"');await click('#mn');await click('#exitMatch');
 await cmd("Network.emulateNetworkConditions",{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 console.log("Offline reload and course launch passed");
 await click('#playOnline');await click('#boards10');await check('$("scores10").textContent.includes("No qualifying")');await click('[data-a=home]');await click('[data-a=priv]');await check('!!document.getElementById("cs")');await check('!!$("ruleMode")');
 await evaluate('(()=>{const s=document.getElementById("cs");s.value="1";s.dispatchEvent(new Event("change"));})()');
 await check('net.room.set.course===1');
 await evaluate('$("ruleMode").value="cup";$("ruleMode").dispatchEvent(new Event("change"));true');await check('net.room.set.mode==="cup"&&$("timer").disabled');
 await shot("cup");await evaluate('$("ruleMode").value="stroke";$("ruleMode").dispatchEvent(new Event("change"));true');await check('net.room.set.mode==="stroke"');
 console.log("Competition selector and leaderboard UI passed");
 await shot('lobby');await click('[data-a=start]');await check('net.on&&state==="aim"');
 await check('net.buf.length>2&&!!beds.drift&&!!beds.cavern&&carts.length===1');
 await check('obsNow>3');
 await shot('online');await click('#plan');await check('!!$("planMap")');
 const beforeMap=await evaluate('obsNow');await sleep(350);
 assert.ok(await evaluate('obsNow')>beforeMap);await click('#x');
 const original=await evaluate('[net.id,net.go,obsNow]');
 await evaluate('net.ws.close()');
 await check('!document.querySelector("#netBox").hidden');
 await check('document.querySelector("#netBox").hidden && net.buf.length>1&&obsNow>3');
 const restored=await evaluate('[net.id,net.go,obsNow,Math.abs(obsNow-(Date.now()-net.go)/1000)]');
 assert.equal(original[0],restored[0]);
 assert.equal(original[1],restored[1]);
 assert.ok(restored[2]>original[2]&&restored[3]<1);
 console.log('Browser First Shift resume',original[2],restored[2],restored[3]);
 const ranking=await evaluate('rankedRows([{sc:[2]},{sc:[2]},{sc:[3]}]).map(r=>r.rank)');
 assert.deepEqual(ranking,[1,1,3]);
 console.log('Real browser WebSocket lobby, start, snapshots passed.');
 assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e,errors);process.exitCode=1;}).finally(async()=>{
 if(socket?.readyState===1){socket.send(JSON.stringify({method:'Browser.close',id:++id}));await sleep(250);socket.close();}
 server.kill();edge.kill();
});