// Optional browser checks. Playwright is separate from the production dependencies.
const {chromium}=require("playwright"),{spawn}=require("node:child_process"),assert=require("node:assert/strict"),path=require('node:path');
const server=spawn(process.execPath,[path.resolve("server/server.js")],{windowsHide:true,env:{...process.env,HOST:'127.0.0.1',PORT:'0',COUNT_MS:'180',BREAK_MS:'900',HOLE_MS:process.argv[2]==='rematch'?'1800':'0'},stdio:['ignore','pipe','inherit']});
const errors=[];
const checks={};
checks.clients=async({open,shot,assert,pause,url})=>{
 const a=await open(740,480), b=await open(390,660,true);
 for(const [p,n] of [[a,"Flint"],[b,"Opal"]]){
   p.setDefaultTimeout(30000);
   await p.evaluate(()=>{SET.resolution=.6;SET.quality='low';applySettings()});
   await p.fill('#un',n);
 }
 await a.click("#playOnline");await a.click('[data-a=priv]');
 await a.waitForSelector('[data-rule=mode]');
 await a.selectOption('[data-rule=mode]','speed');
 await a.waitForFunction('net.room.set.mode==="speed"');
 await a.uncheck('#sc');await a.waitForFunction('!net.room.set.collide');
 const code=await a.evaluate('net.room.code');
 await b.tap('#playOnline');await b.fill('#jc',code);await b.tap('[data-a=join]');await b.tap('[data-a=ready]');
 await a.click('[data-a=start]');
 await Promise.all([a,b].map(p=>p.waitForFunction('state==="aim" && net.buf.length>0 && P.length===2')));
 const fire=async p=>p.evaluate(async()=>{
   // Release through the ordinary input path at a known point on the power curve.
   aim=ang(net.me);press();chargeStart=performance.now()-1560*Math.pow(.53,1/1.14);updateCharge();release();
 });
 await Promise.all([a,b].map(fire));

 for(const p of [a,b])await p.waitForFunction('H===1&&state==="aim"');
 const cards=await Promise.all([a,b].map(p=>p.evaluate('P.map(x=>x.sc)')));
 console.log("Time cards",cards);assert.deepEqual(...cards);
 assert(cards[0].every(s=>s[0]>0&&s[0]<1200));
 await a.click('#sb');await shot(a,'speed');await a.click('#x');
 await b.reload();await b.waitForFunction('net.on&&H===1&&net.me?.name==="Opal"&&state==="aim"');
 await b.tap('#shotType');
 const touch=await b.context().newCDPSession(b);
 const pt=await b.locator('#hit').boundingBox();
 const tap=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
 await tap("touchStart",pt.x+30,pt.y+32);await pause(210);
 await tap("touchMove",pt.x+30,pt.y-90);await tap("touchEnd");
 assert(await b.evaluate('!charging && net.me.st===0'));
 await tap("touchStart",pt.x+30,pt.y+32);await pause(550);await tap("touchEnd");
 await a.waitForFunction('P[1].st===1');
 console.log('PASS desktop + emulated touch, Speed cards, resume after reload, cancel and fire');
}

checks.scenes=async({open,shot,assert,pause})=>{
 const p=await open(1060,630);
 p.setDefaultTimeout(30000);
 await p.waitForFunction('!!world && $("loader").hidden');
 await shot(p,'final-menu');
 await p.click('#set');
 await p.selectOption('[data-k=quality]','low');await p.selectOption('[data-k=resolution]','0.6');
 assert.equal(await p.evaluate('renderer.domElement.width'),636);
 await p.click('#x');
 await p.click('#nextCourse');await p.click('#nextCourse');await p.click('#nextCourse');await shot(p,'core');
 await p.click('#practice');await p.click('#start');await p.waitForFunction('state==="aim"');
 await p.evaluate(()=>{SET.calm=true;reveal=0;$("intro").hidden=true;});
 await shot(p,'volcano');
 const metrics=await p.evaluate(()=>{
   const rows=[];
   // Repeated identical routes should return to the same GPU resource counts.
   for(let r=0;r<3;r++){
     for(let i=0;i<9;i++){H=i;load();tick(.016);}
     H=0;load();tick(.016);
     rows.push([renderer.info.memory.geometries,renderer.info.memory.textures,renderer.info.render.calls]);
   }
   SET.calm=false;burst(0,-1,[0xff0000,0x00ff00],40,4);tick(.02);
   const fx=renderer.info.render.calls;
   for(let i=0;i<2;i++)tick(.75);
   tick(.01);
   return {rows,fx,after:renderer.info.render.calls,bits:bits.length};
 });
 console.log(metrics);
 assert.deepEqual(metrics.rows[0],metrics.rows.at(-1));assert.equal(metrics.bits,0);
 await p.click('#mn');await p.click('#exitMatch');
 await p.setViewportSize({width:360,height:740});await pause(380);await shot(p,'final-phone');

}


checks.layouts=async({open,shot,assert,pause,url})=>{
 const viewports=[[320,568],[360,640],[390,844],[412,915],[768,1024],[820,1180],[568,320],[667,375],[844,390],[932,430],[1024,768],[1280,720],[1366,768],[1920,1080]];
 const p=await open(640,480,true);p.setDefaultTimeout(30000);
 await p.waitForFunction('!!world && $("loader").hidden');
 await p.evaluate(()=>{SET.quality="low";SET.calm=true;SET.resolution=.6;applySettings();});
 async function sweep(ids){
   const results=[];
   for(const [width,height] of viewports){
     await p.setViewportSize({width,height});
     const issues=await p.evaluate(ids=>{
       const rects=ids.map(id=>[id,$(id).getBoundingClientRect()]);
       const errs=[];
       for(const [id,b] of rects){
         if(b.width===0||b.left<-.5||b.top<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5)errs.push([id,'outside',b.toJSON()]);
         for(const [id2,q] of rects)if(id<id2&&Math.min(b.right,q.right)>Math.max(b.left,q.left)+1&&Math.min(b.bottom,q.bottom)>Math.max(b.top,q.top)+1)errs.push([id,id2]);
       }
       return errs;
     },ids);
     if(issues.length)results.push({width,height,issues});
   }
   console.log("Layout",ids,JSON.stringify(results));return results;
 }
 const menu=await sweep(["chooser","un","playOnline","practice","set","help"]);
 await p.setViewportSize({width:390,height:844});await p.tap('#nextCourse');await p.tap('#practice');await p.tap('#holes button:nth-child(5)');await p.tap('#start');
 await p.tap('#conditions');await p.waitForSelector('#routePlan');await pause(320);await shot(p,'map-phone');
 await p.setViewportSize({width:667,height:375});await pause(300);await shot(p,'map-landscape');await p.tap('#x');
 const hud=await sweep(['info','tools','conditions','shotType','hit']);
 await p.setViewportSize({width:667,height:375});await p.tap('#mn');await p.tap('#exitMatch');
 await p.tap('#prevCourse');await p.tap('#practice');await p.tap('#start');
 await p.evaluate(()=>{aim=0;press();pw=.53;release()});
 await p.waitForSelector('#again');await p.tap('#again');
 assert(await p.evaluate('H===0&&state==="aim"&&P[0].st===0'));
 console.log("PASS practice victory and retry");
 assert.deepEqual(menu,[]);assert.deepEqual(hud,[]);
}

checks.spectate=async({open,shot,assert,pause,url,browser})=>{
 const WS=require('./server/node_modules/ws');
 const guest=await open(780,400,true);guest.setDefaultTimeout(30000);
 const sockets=[];
 async function join(msg){
   const s=new WS(url.replace("http","ws"));sockets.push(s);
   s.on("open",()=>s.send(JSON.stringify(msg)));
   const data=await new Promise(resolve=>s.once("message",v=>resolve(JSON.parse(v))));
   assert(data.code);
   return {socket:s,send:m=>s.send(JSON.stringify(m)),...data};
 }
 try{
  const host=await join({t:"create",name:"Mica",collide:false});
  const peer=await join({t:"join",name:"Quartz",code:host.code});
  await guest.evaluate(()=>{SET.resolution=.6;SET.calm=true;SET.quality="low";applySettings();$("un").value="Fern"});
  await guest.goto(url+'#r-'+host.code);
  await guest.waitForSelector('[data-a=ready]');
  peer.send({t:"ready",ready:true});await guest.tap('[data-a=ready]');
  await guest.waitForFunction('net.room.players.filter(p=>p.ready).length===2');
  host.send({t:"start"});
  await guest.waitForFunction('state==="aim" && P.length===3');
  await guest.evaluate(()=>{aim=ang(net.me);press();pw=.53;release()});
  await guest.waitForFunction('net.me.serverDone&&!net.me.serverMoving&&P[turn].name==="Mica"');
  await guest.tap('#lb');
  await guest.waitForFunction('P[turn].name==="Quartz"');
  await guest.tap('#conditions');
  await guest.waitForFunction('!!$("routePlan")&&!$("panel").hidden');
  await guest.tap('#x');
  host.send({t:"leave"});peer.send({t:"leave"});
  await guest.waitForFunction('net.room.host===net.id&&H===1&&state==="aim"');
  console.log('PASS invite, two spectators to cycle, online route view, host migration and advancement');
 }finally{sockets.forEach(s=>s.close())}
}

checks.rematch=async({open,shot,assert,pause,url})=>{
 const p=await open(720,425,true);p.setDefaultTimeout(45000);
 await p.evaluate(()=>{SET.quality='low';SET.resolution=.6;SET.calm=true;applySettings()});
 await p.tap('#playOnline');await p.tap('[data-a=priv]');await p.selectOption('[data-rule=mode]','party');
 await p.selectOption('[data-rule=modifier]','ice');
 await p.waitForFunction('net.room.set.modifier==="ice"');
 await p.tap('[data-a=start]');await p.waitForFunction('net.on&&net.round===1');
 await p.waitForSelector('[data-n=start]');await pause(400);
 assert(await p.evaluate('P[0].sc.length===9&&P[0].sc.every(v=>v===8)'));
 await shot(p,'results');await p.tap('[data-n=start]');
 await p.waitForFunction('net.round===2&&H===0&&P[0].sc.length===0&&state==="aim"');console.log("PASS Party Ice results, 9 timeout scores, rematch at zero");
}

(async()=>{
 const url=await new Promise((resolve,reject)=>{
   server.once("error",reject);server.once("exit",()=>reject(Error("Prepare game and run npm ci in server first.")));
   server.stdout.once("data",b=>resolve(String(b).trim().split(" ").pop()));
 });
 let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.GOLF_BROWSER||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 async function open(w=1080,h=660,touch=false){
 const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});
 p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message,e.stack?.slice(0,500))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,300))}});
 p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction('!!renderer');return p;
 }
 const shot=async(p,name)=>{if(process.env.GOLF_SCREENSHOTS)await p.screenshot({path:path.join(process.env.GOLF_SCREENSHOTS,name+'.jpg'),quality:90});};
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const run=checks[process.argv[2]];
 if(!run)throw Error("Choose clients, scenes, layouts, spectate or rematch");
 await run({open,shot,browser,assert,pause,url});
 assert.deepEqual(errors,[]);console.log("PASS "+process.argv[2]);
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1});
