"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const path=require("node:path"),{Readable}=require("node:stream"),{DatabaseSync}=require("node:sqlite");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8")
const block=n=>html.split('<script data-source="'+n+'">')[1].split("</script>")[0]
const section=(n,a,b)=>{const s=block(n),i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)}
function local(){
 const store=Object.create(null)
 return Object.defineProperties(store,{getItem:{value:k=>store[k]??null},setItem:{value:(k,v)=>store[k]=String(v)},removeItem:{value:k=>delete store[k]}})
}
function tab(storage){
 const elements={},timers=[],data=[],listeners={},sockets=[]
 const test={crypto,Blob,localStorage:storage,console,hole:{},document:{getElementById:k=>elements[k]??={value:"",isConnected:true}},
  addEventListener:(k,f)=>listeners[k]=f,location:{protocol:"https:"},navigator:{onLine:false},
  setTimeout:(f,t)=>timers.push([f,t]),clearTimeout(){},toast(){},reward(){},bonusStatus(){},URL_WS:"test",WebSocket:class{constructor(){sockets.push(this)}close(){}send(){}},
  net:{on:false},COURSES:[{holes:Array(9).fill({par:4})}],COURSE:0,H:0,recording:[{heading:0,power:.5,spin:0,brake:0,start:1},{heading:0,power:.5,spin:0,brake:0,start:3}],
  onlineName:()=>"Local",netView(){},head12(){},badge12(){},connect:v=>data.push(v),leagueMessage(){},takeName(){},window:{},wallet12(){},shop12:{}}
 const context=vm.createContext(test),run=s=>vm.runInContext(s,context)
 run([block("01-helpers"),section("28-replay","let member23","function medal"),section("35-league","let guestKey23","const chats"),
 section("41-career","const titles=","function selectStage"),section("41-career","function finish(p)","function showResult"),
 "const points=()=>3;const journey12={merge,exportBook:()=>book}; active=true;loadBook();",block("39-season")].join("\n"))
 return {run,elements,data,timers,listeners,sockets}
}
function checkClient(){
 const jumps=local(),trial=tab(jumps);
 trial.run('hole.pipes=[{}];finish({st:2,outcome:"holed"})');
 assert.equal(tab(jumps).run("book[0][1][0][5]"),12);
 const shared=local(),a=tab(shared),b=tab(shared)
 a.run('finish({st:2,outcome:"holed"});selected=H=1;finish({st:2,outcome:"holed"})')
 b.run('finish({st:2,outcome:"holed"})')
 assert.equal(tab(shared).run("book.length"),2)
 assert.equal(tab(shared).run("book[0][1][0][5]"),10)
 const blocked=tab({setItem(){throw Error()},getItem(){throw Error()}})
 const quota=local(),original="a".repeat(48)
 quota.setItem("league.v10.0",JSON.stringify(original))
 quota.setItem("up12.practice.ghost","old-replay")
 const tight={...quota,getItem:quota.getItem,removeItem:quota.removeItem,setItem(k,v){if(v==="old-replay")throw Error("quota");quota.setItem(k,v)}}
 tab(tight)
 assert.equal(quota.getItem("up23.splitGuests"),null)
 assert.equal(quota.getItem("up12.practice.ghost"),"old-replay")
 quota.setItem("league.v10.0",JSON.stringify("b".repeat(48)))
 tab(quota)
 assert.equal(quota.getItem("up23.practice.guest."+original+".ghost"),"old-replay")
 assert.equal(quota.getItem("up12.practice.ghost"),null)
 assert.equal(quota.getItem("up23.splitGuests"),"true")
 assert.equal(blocked.run('const old=leagueKey();finish({st:2,outcome:"holed"});loadBook();old===leagueKey()&&book.length===1&&hasVolatile23()'),true)
 const legacy=tab(local());legacy.run('merge(leagueKey(),[[1,null]]);finish({st:2,outcome:"holed"})')
 assert.equal(legacy.run("book[0][0]"),1);assert.equal(legacy.run("book[0][1].length"),2)
 a.run('for(let c=0;c<5;c++)for(let i=0;i<9;i++)sv(scoreKey(c,i),3);profile11();$("send11").onclick()')
 const upload=a.data[0].data;assert.equal(Object.keys(JSON.parse(upload).data).length,46)
 const t=tab(local())
 t.run('const own=leagueKey();sv(scoreKey(0,0),1);sv("putt.friends."+golferSlot,["friend"])')
 assert.equal(t.run('restoreScores12('+JSON.stringify(upload)+',"a".repeat(48))'),true)
 assert.equal(t.run('Array.from({length:45},(_,n)=>ls(scoreKey(Math.floor(n/9),n%9),0)).every(n=>n===3)'),true)
 assert.equal(t.run('ls("putt.friends."+golferSlot,[]).length'),0)
 assert.equal(t.run('selectGuest23(own);ls(scoreKey(0,0),0)'),1)
 t.run('profile11();$("secret11").value="a".repeat(48);$("pull11").onclick()')
 t.sockets.at(-1).onclose({code:4003});assert.match(t.elements.syncState.textContent,/Log in/)
 t.run('$("pull11").onclick()');t.timers.at(-1)[0]();assert.match(t.elements.syncState.textContent,/timed out/)
 t.run('$("pull11").onclick();$("pull11").onclick()');assert.match(t.elements.syncState.textContent,/cancelled/)
 assert.doesNotMatch(block("26-multiplayer"),/recordBest\(/)
 const x=tab(local());x.run('selected=H=0;for(;H<3;selected=++H)finish({st:2,outcome:"holed"});navigator.onLine=true;sync()')
 const socket=x.sockets[0];socket.onmessage({data:JSON.stringify({t:"error",retryable:true,retryAfterMs:2000})});socket.onclose({})
 assert.equal(x.timers.at(-1)[1],2000);x.timers.at(-1)[0]();assert.equal(x.sockets.length,2)
 x.sockets[1].onmessage({data:JSON.stringify({t:"trail",group:0,coins:25})});x.sockets[1].onclose({});assert.equal(x.run("paid"),1)
 console.log("Passed stale saves, blocked storage, legacy proof, 45 guest bests, separate guests, restore close/timeout/cancel and verification retry.")
}
process.env.PUTT_DB=":memory:"
const league=require("../league.cjs"),accounts=require("../accounts.cjs"),turso=require("../turso.cjs")
async function checkAccount(storage,cloud){
 const auth=accounts.open(storage,()=>{})
 await auth.ready()
 let cookie=""
 function api(action,payload={}){
   const req=Readable.from([Buffer.from(JSON.stringify(payload))])
   req.method="POST";req.url="/api/"+action
   req.headers={host:"localhost",origin:"http://localhost",cookie,"content-type":"application/json"}
   req.socket={remoteAddress:"127.0.0.1"}
   return new Promise(done=>auth.handle(req,{setHeader(k,v){if(k==="Set-Cookie")cookie=v.split(";")[0]},writeHead(n){this.status=n},end(body){done({status:this.status,...JSON.parse(body)})}}))
 }
 const collector=crypto.randomBytes(32).toString("hex")
 const beforeTour=[0,175,575,1175,1975],totals=[175,400,600,800,1200]
 const bonuses=[100,325,525,725,900]
 const display=vm.runInNewContext("let stage,paid,cleared;"+section("41-career","const tourRewards=","function bonusRow(")+";((s,p,c)=>{stage=s;paid=p;cleared=c;return bonusStatus()})")
 for(let s=0;s<8;s++){
   const i=Math.min(4,s),end=i===4?24:(i+1)*3,label="+"+bonuses[i]+" coins"
   assert.equal(display(s,end-1,3*end-1),label)
   assert.equal(display(s,end-1,3*end),label+" pending")
   assert.equal(display(s,end,3*end),label+" credited")
 }
 for(let g=0;g<24;g++){
   const i=Math.min(4,Math.floor(g/3)),end=i===4?24:(i+1)*3
   await storage.awardTrail(collector,"trail12-"+g)
   const expected=beforeTour[i]+(g+1===end?totals[i]:25*(g+1-3*i))
   assert.equal(await storage.balance(collector),expected,"Checkpoint "+(g+1))
 }
 for(const g of [2,5,8,11,23])await storage.awardTrail(collector,"trail12-"+g)
 assert.equal((await storage.inventory(collector)).coins,3175)
 console.log("Verified all 24 checkpoints and repeated claims. Rookie 175, other tours 3000, total 3175.")
 const eye=await storage.inventory(collector,"buy","eyeball")
 assert.equal(eye.coins,2425);assert.equal(eye.skin,"eyeball")
 assert.deepEqual(eye.owned,["eyeball"])
 assert.equal((await storage.inventory(collector,"buy","eyeball")).coins,2425)
 assert.equal((await storage.inventory(collector,"buy","dartball")).coins,1925)
 for(const [skin,coins] of [["tennis",1425],["volleyball",925],["cricket",425]]){
   const bought=await storage.inventory(collector,"buy",skin)
   assert.equal(bought.skin,skin);assert.equal(bought.coins,coins)
   assert.equal((await storage.inventory(collector,"buy",skin)).coins,coins)
   assert.equal((await storage.inventory(collector,"equip",skin)).skin,skin)
 }
 const legacy=crypto.randomBytes(32).toString("hex")
 await storage.accountQuery([["INSERT INTO up12_balls(golfer,skin,price) VALUES(?,?,500)",[legacy,"eyeball"]]])
 const previouslyOwned=await storage.inventory(legacy,"buy","eyeball")
 assert.equal(previouslyOwned.coins,-500);assert.equal(previouslyOwned.skin,"eyeball")
 assert.deepEqual(previouslyOwned.owned,["eyeball"])
 const regular=crypto.randomBytes(32).toString("hex")
 for(let g=0;g<9;g++)await storage.awardTrail(regular,"trail12-"+g)
 assert.equal((await storage.inventory(regular,"buy","basketball")).coins,675)
 assert.equal((await storage.inventory(regular,"buy","dartball")).coins,175)
 assert.equal((await storage.inventory(regular,"equip","dartball")).skin,"dartball")
 assert.equal((await storage.inventory(collector,"equip","eyeball")).skin,"eyeball")
 const guest=crypto.randomBytes(24).toString("hex"),id=crypto.createHash("sha256").update(guest).digest("hex")
 const credentials={name:"LocalUser",password:crypto.randomUUID(),guest}
 for(let g=0;g<9;g++)await storage.awardTrail(id,"trail12-"+g)
 assert.equal(await storage.balance(id),1175)
 for(let n=0;n<2;n++)assert.equal((await storage.inventory(id,"buy","flashpoint")).coins,425)
 assert.deepEqual((await storage.inventory(id,"buy","basketball")).owned,["flashpoint"])
 assert.equal((await storage.inventory(id,"equip","classic")).skin,"classic")
 await storage.store(id,JSON.stringify({data:{"best18.4.1":3}}))
 const user=await api("signup",{...credentials,progress:{trail:[[1,null]],best:{"4.0":4}}})
 assert.equal(user.status,200);assert.equal(user.linked,true);assert.equal(user.coins,425);assert.equal(user.progress.best["4.1"],3)
 const proof=[[0,.5,0,0,1,10],[0,.5,0,0,3,10]]
 assert.equal((await api("save",{id:user.id,progress:{best:{"4.0":3},trail:[[2,proof]]}})).status,200)
 assert.equal((await api("logout")).status,200);assert.equal((await api("session")).id,null)
 const m=await api("login",{...credentials,name:"localuser"})
 assert.equal(m.linked,true);assert.deepEqual(m.progress.trail,[[1,proof]]);assert.equal(m.progress.best["4.0"],3)
 assert.equal((await api("session",{guest})).linked,true)
 assert.equal((await api("session",{guest:"b".repeat(48)})).linked,false)
 const tag=id.slice(0,12)
 if(cloud)await storage.write([["a","a",null,0,1,tag,"Test",0,"ranked-18",27,Date.now()]])
 else league.record({set:{mode:"ranked",course:0},players:new Map([[1,{name:"Test",tag,sc:Array(9).fill(3),outcomes:Array(9).fill("holed")} ]])})
 assert.equal((await storage.board()).length,0)
 if(cloud)await storage.write([["ace","a",null,0,null,tag,"Test",0,"ace",1,Date.now()]])
 else league.accountQuery([["INSERT INTO rounds(player,name,course,mode,strokes,played) VALUES(?,?,?,?,?,?)",[tag,"Test",0,"ace",1,Date.now()]]])
 assert.equal((await storage.board())[0].aces,1)
 assert.equal((await api("delete",{...credentials,id:m.id,password:crypto.randomUUID()})).status,401)
 assert.equal((await api("delete",{...credentials,id:m.id})).status,200)
 assert.equal((await api("session")).id,null);assert.equal(await auth.claimed(id),false)
 assert.equal((await storage.board()).length,0)
 assert.equal(await storage.balance(id),0);assert.deepEqual((await storage.inventory(id)).owned,[])
 assert.ok(!await storage.savedProfile(id))
 assert.equal((await api("login",credentials)).status,401)
 console.log("Passed account lifecycle, recovery after claim, wallet and deletion for "+(cloud?"cloud SQL fixture":"SQLite")+".")
}
async function cloudFixture(){
 const db=new DatabaseSync(":memory:"),oldFetch=global.fetch
 global.fetch=async(_,options)=>{
  const results=JSON.parse(options.body).requests.map(req=>{
   if(req.type==="close")return {type:"ok",response:{type:"close"}}
   const st=db.prepare(req.stmt.sql),args=req.stmt.args.map(x=>x.type==="null"?null:x.type==="integer"?Number(x.value):x.value)
   const values=st.all(...args),cols=st.columns()
   const rows=values.map(r=>cols.map(({name})=>r[name]==null?{type:"null"}:{type:typeof r[name]==="string"?"text":"integer",value:String(r[name])}))
   return {type:"ok",response:{type:"execute",result:{cols,rows}}}
  })
  return {ok:true,json:async()=>({results})}
 }
 const remote=turso.open({endpoint:"mock",token:"fixture"})
 const tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"putt-test-")),file=path.join(tmp,"source.sqlite")
 try{
  await remote.ready();await checkAccount(remote,true);await require("./account-recovery.test.cjs")(remote,true)
  await require("./weekly-open.test.cjs")(remote,true)
  const golfer=(id,score,account,timeout=false)=>({id,tag:"tag-"+id,name:"Golfer "+id,account,sc:Array(9).fill(score),outcomes:Array(9).fill(timeout?"timeout":"holed")})
  const entries=[golfer(1,1,"a",true),golfer(2,2,"b"),golfer(3,3,"b"),golfer(4,4,"c"),golfer(5,5,"d")]
  const room={players:new Map(entries.map(p=>[p.id,p])),set:{mode:"ranked",course:1},public:true,coinEvent:"fixture"}
  const rows=remote.snapshot(room,league.podium(room,false))
  await remote.write(rows);await remote.write(rows)
  assert.deepEqual(await Promise.all(["a","b","c","d"].map(id=>remote.balance(id))),[0,35,25,0])
  await remote.write([["legacy","legacy",null,0,1,"legacy","Test",1,"ranked",9,Date.now()]])
  const ace={...golfer(9,3,"e"),sc:[1,3,3,3,3,3,3,3,3]}
  const aceRows=remote.snapshot({...room,coinEvent:"ace",players:new Map([[9,ace]])},[{id:9,coins:0,place:1}])
  await remote.write(aceRows);await remote.write(aceRows)
  assert.deepEqual((await remote.board()).map(r=>[r.player,r.aces]),[["tag-9",1]])
  assert.ok(block("35-league").includes("publicly, even in private rooms"))
  const finalists=[1,2,3,4].map(n=>golfer(n,n+1,"podium"+n))
  const round={...room,coinEvent:"four-player",players:new Map(finalists.map(p=>[p.id,p]))}
  const all=remote.snapshot(round,league.podium(round,false))
  await remote.write(all);await remote.write(all)
  assert.deepEqual(await Promise.all(finalists.map(p=>remote.balance(p.account))),[35,25,15,0])
  console.log("Passed cloud SQL fixture for eligible payouts, duplicate writes, current layout and friends filtering.")
  const src=new DatabaseSync(file)
  src.exec("CREATE TABLE up23_users(golfer,username,salt,verifier,progress,rev);INSERT INTO up23_users VALUES('g','Test','s','v','{}',1);CREATE TABLE up12_balls(golfer,skin,price);INSERT INTO up12_balls VALUES('g','basketball',500);CREATE TABLE up12_anime_balls(golfer,skin,price);INSERT INTO up12_anime_balls VALUES('g','flashpoint',750);CREATE TABLE up12_equipped(golfer,skin);INSERT INTO up12_equipped VALUES('g','flashpoint');CREATE TABLE podium_credits(golfer,event,coins,place,played);INSERT INTO podium_credits VALUES('g','event',25,1,1);")
  assert.equal(await turso.importCopy(remote,file),5)
  src.exec("CREATE TABLE up24_recovery(golfer,backup,email,reset_token);INSERT INTO up24_recovery VALUES('g','digest','test@example.invalid','temp');")
  src.close()
  for(let n=0;n<2;n++)assert.equal(await turso.importCopy(remote,file),6)
  const recovered=db.prepare("SELECT backup,email,reset_token FROM up24_recovery WHERE golfer='g'").get()
  assert.equal(recovered.backup,"digest")
  assert.equal(recovered.email,"test@example.invalid")
  assert.equal(recovered.reset_token,null)
  assert.equal(db.prepare("SELECT count(*) AS n FROM up23_users").get().n,1)
  const inv=await remote.inventory("g")
  assert.equal(inv.skin,"flashpoint");assert.equal(inv.owned.length,2);assert.equal(inv.coins,25-500-750)
  console.log("Passed repeat migration of users, receipts, credits and equipment. No remote requests.")
 }finally{global.fetch=oldFetch;db.close();fs.unlinkSync(file);fs.rmdirSync(tmp)}
}
;(async()=>{checkClient();await checkAccount(league,false);await require("./account-recovery.test.cjs")(league,false);await cloudFixture()})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>league.close())

