const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
const {spawn}=require('child_process');
const folder=process.cwd();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'underground12-'));
console.log('Screenshots in',profile);
const edge=spawn(process.env.BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-port=0',
  '--window-size=844,390','--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'});
const server=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:"127.0.0.1",PUTT_DB:":memory:",PORT:8349,COUNT_MS:300},windowsHide:true});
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
 fs.writeFileSync(path.resolve(profile,'v12-'+name+'.png'),Buffer.from(r.data,'base64'));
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

 console.log("Load event ms",await evaluate('performance.getEntriesByType("navigation")[0].loadEventEnd'));
 await click('#local');await click('#soloOnly');await click("#single");
 await evaluate("intro=0;true");
 for(const quality of ["low","medium","high","ultra","auto"]){
   console.log(quality,await evaluate(`(async()=>{
    SET.quality="${quality}";applySettings();
    await new Promise(r=>requestAnimationFrame(r));const t=performance.now();
    for(let j=0;j<120;j++)await new Promise(r=>requestAnimationFrame(r));
    return [Math.round(120000/(performance.now()-t)),renderer.info.memory.geometries,renderer.info.memory.textures,renderer.shadowMap.enabled];
   })()`));
   if(quality==="high")await shot("high");
 }
 await evaluate('SET.left=true;SET.size=.8;SET.horizontal=15;SET.offset=10;SET.precision=true;SET.palette="blue";SET.assist="pro";applySettings();true');
 await sleep(450);assert.ok(await evaluate("hit.getBoundingClientRect().right<innerWidth/2"));await shot("left");await click("#plan");assert.ok(await evaluate('$("simPower").hidden'));await click("#x");
 await evaluate('SET.assist="assist";SET.left=false;SET.palette="normal";applySettings();true');
 await click("#plan");await touch("touchStart",[[1,300,180]]);await touch("touchStart",[[1,300,180],[2,480,180]]);await touch("touchMove",[[1,230,180],[2,560,180]]);await touch("touchEnd",[]);
 assert.ok(await evaluate('$("planMap").viewBox.baseVal.width<14'));await click("#x");
 await evaluate('showSetup();$("local").click();for(let i=0;i<5;i++){$("gn").value="Guest"+i;$("ga").click()}$("single").click();true');
 assert.ok(await evaluate('P.length===6&&new Set(P.map(p=>p.col)).size===6'));console.log("Pro map, left controls, pinch zoom and six players passed");
 await evaluate('showSetup();$("local").click();$("soloOnly").click();$("single").click();true');
 const memory=await evaluate(`(async()=>{
   let m=[],times=[];
   for(let r=0;r<28;r++)for(let i=0;i<36;i++){
    const t=performance.now();setCourse(Math.floor(i/9));H=i%9;load();intro=0;
    await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
    times.push(performance.now()-t);
    if(renderer.getContext().isContextLost())throw Error("context loss");
    if(i===35)m.push([renderer.info.memory.geometries,renderer.info.memory.textures])
   }
   return [m,Math.round(times.sort((a,b)=>a-b)[504]),Math.round(Math.max(...times))]
 })()`);
 console.log("1008 transitions, memory per pass, median and max ms",JSON.stringify(memory));
 assert.ok(memory[0][27][0]<=memory[0][1][0]+5 && memory[0][27][1]<=memory[0][1][1]+5);
 assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e,errors);process.exitCode=1;}).finally(async()=>{
 if(socket?.readyState===1){socket.send(JSON.stringify({method:'Browser.close',id:++id}));await sleep(250);socket.close();}
 server.kill();edge.kill();
});