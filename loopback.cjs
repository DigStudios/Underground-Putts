const {spawn}=require('child_process'),assert=require('assert/strict')
process.chdir(require('node:path').join(__dirname,'..'))
let srv=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'18651',PUTT_DB:':memory:',RENDER:'',RENDER_SERVICE_ID:'',TURSO_DATABASE_URL:'',TURSO_AUTH_TOKEN:''},stdio:['ignore','pipe','inherit']})
const delay=n=>new Promise(r=>setTimeout(r,n))
const client=async(key)=>{
 let s=new WebSocket("ws://127.0.0.1:18651"),log=[]
 await new Promise((r,b)=>{s.onopen=r;s.onerror=b})
 let post=(t,data={})=>s.send(JSON.stringify({t,...data}))
 s.onmessage=e=>{let m=JSON.parse(e.data);log.push(m);if(m.t==='hole')post('loaded23',{round:m.round,H:m.H})}
 let until=async(fn)=>{for(let n=0;n<240;n++){let val=log.find(fn);if(val)return val;await delay(50)}throw Error('Timed out '+fn+' '+log.slice(-2).map(m=>m.t))}
 post('identity',{key});post('balance')
 await until(m=>m.t==='balance')
 return {s,post,log,until}
}
srv.stdout.once('data',async()=>{
try{
const status=await (await fetch("http://127.0.0.1:18651/health/storage")).json()
assert.deepEqual(status,{storage:"local",connected:true,pendingSaves:0})
for(const name of ["privacy.html","support.html"]){
 const r=await fetch("http://127.0.0.1:18651/"+name)
 assert.equal(r.status,200)
 assert.ok(await r.text()===require("node:fs").readFileSync(name,"utf8"))
}
console.log("Both public policy and support pages served successfully")
const id=()=>require('crypto').randomBytes(24).toString('hex')
const key=id(),a=await client(key),b=await client(id())
a.post("shop",{action:"buy",skin:"eyeball"})
await a.until(m=>m.t==="error"&&m.code==="SHOP_PRICE")
a.post("shop",{action:"buy",skin:"eyeball",price:750})
assert.equal((await a.until(m=>m.t==="inventory")).coins,0)
a.post('create',{public:false,name:"LocalOne"})
const room=await a.until(m=>m.t==='joined')
b.post('join',{name:'LocalTwo',code:room.code})
await b.until(m=>m.t==='joined');b.post('ready',{ready:true})
await a.until(m=>m.t==='room'&&m.players.length===2&&m.players[1].ready)
a.post('start')
const fly=await a.until(m=>m.t==='fly23')
const hole=a.log.find(m=>m.t==='hole')
console.log('private two-player ready, load and flight OK',hole.H,fly.H)
await delay(Math.max(0,fly.flightAt-Date.now())+5500)
for(let p of [a,b])p.post('landed23',{H:0,round:1})
let go=await a.until(m=>m.t==='go23')
await delay(Math.max(0,go.go-Date.now())+160)
for(let p of [a,b])p.post('shot',{H:0,round:1,k:1,a:0,pw:.25})
await a.until(m=>m.t==='s'&&m.b.every(x=>x[7]===1&&!x[9]))
console.log('two actual socket shots settled')
a.s.close()
await b.until(m=>m.t==='room'&&m.host!==room.id)
let resume=await client(key)
resume.post("resume",{code:room.code,token:room.token})
let msg=await resume.until(m=>m.t==='joined')
let snap=await resume.until(m=>m.t==='s')
assert.equal(room.id,msg.id);assert.equal(snap.b.find(x=>x[0]===room.id)[7],1)
console.log('rejoined with 1 stroke and host changed')
resume.s.close();b.s.close()
} catch(e){console.error(e);process.exitCode=1}finally{srv.kill();process.exit(process.exitCode||0)}
})
setTimeout(()=>{srv.kill();process.exit(2)},49000)
