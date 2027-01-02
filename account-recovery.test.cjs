"use strict"
const assert=require("node:assert/strict"),crypto=require("node:crypto"),{Readable}=require("node:stream")
const accounts=require("../accounts.cjs"),{delivery}=require("../recovery.cjs")
const hash=v=>crypto.createHash("sha256").update(v).digest("hex")
const now=()=>new Promise(resolve=>setImmediate(resolve))
module.exports=async function checkRecovery(storage,cloud){
 const revoked=[],messages=[]
 const auth=accounts.open(storage,(d,g)=>{if(g)revoked.push(g)},()=>true,async (email,code,verify)=>{messages.push({email,code,verify})})
 const sql=async(q,...args)=>(await storage.accountQuery([[q,args]]))[0]
 await auth.ready();await auth.ready()
 function device(){
  let cookie=""
  return async function post(action,data={}){
   const req=Readable.from([Buffer.from(JSON.stringify(data))])
   req.method="POST";req.url="/api/"+action
   req.headers={host:"localhost",origin:"http://localhost",cookie,"content-type":"application/json"}
   req.socket={remoteAddress:"127.0.0.1"}
   return new Promise(done=>auth.handle(req,{setHeader(k,v){if(k==="Set-Cookie")cookie=v.split(";")[0]},writeHead(status){this.status=status},end(b){done({status:this.status,...JSON.parse(b)})}}))
  }
 }
 const a=device(),b=device(),anon=device(),guest=crypto.randomBytes(24).toString("hex"),g=hash(guest)
 const name="GolfTester",password="Test1234",next="NEXTp@ss",email="golfer@example.invalid"
 const credentials={name,password,issueBackup:true}
 for(const bad of ["", "1234567"," ".repeat(8),"b".repeat(129)])assert.equal((await a("signup",{...credentials,guest,password:bad})).status,400)
 const user=await a("signup",{...credentials,guest,progress:{best:{"3.3":4}}})
 assert.equal(user.status,200);assert.equal(user.backupCode.length,29)
 const owner={id:user.id,name,password}
 const session=await a("session")
 assert.equal(session.hasCode,true);assert.equal(session.backupCode,undefined)
 assert.equal((await b("login",credentials)).backupCode,undefined)
 assert.equal((await anon("backup",owner)).status,401)
 assert.equal((await a("backup",{...owner,password:"Wrong111"})).status,401)
 const rotated=await a("backup",owner)
 assert.ok(rotated.backupCode&&rotated.backupCode!==user.backupCode)
 const check=async()=> (await sql("SELECT * FROM up24_recovery WHERE golfer=?",g))[0]
 assert.ok(!JSON.stringify(await check()).includes(rotated.backupCode))
 const reset=(code,p=next)=>anon("reset",{name,password:p,code})
 assert.equal((await reset(user.backupCode)).status,400)
 assert.equal((await reset(rotated.backupCode,"1234567")).status,400)
 assert.equal((await anon("reset",{name:"NotTester",code:rotated.backupCode,password:next})).status,400)
 await storage.awardTrail(g,"trail12-0")
 const both=await Promise.all([reset(rotated.backupCode.toLowerCase().replaceAll("-"," ")),reset(rotated.backupCode)])
 assert.deepEqual(both.map(r=>r.status).sort(),[200,400])
 assert.ok(revoked.includes(g))
 for(const device of [a,b,anon])assert.equal((await device("session")).id,null)
 assert.equal((await reset(rotated.backupCode)).status,400)
 assert.equal((await a("login",credentials)).status,401)
 const again=await a("login",{...credentials,password:next})
 assert.equal(again.id,user.id);assert.ok(again.backupCode);assert.equal(again.progress.best["3.3"],4)
 assert.equal(again.coins,25)
 const m={...owner,password:next,email}
 assert.equal((await a("link",m)).status,200)
 assert.equal(messages.length,1);assert.equal(messages[0].verify,true)
 const verify={...m,code:messages[0].code}
 assert.equal((await a("verify",{...verify,email:"other@example.invalid"})).status,400)
 assert.equal((await a("verify",verify)).status,200)
 assert.equal((await a("verify",verify)).status,400)
 assert.equal((await a("session")).hasEmail,true)
 assert.equal((await reset(verify.code)).status,400)
 const request=async (n,e)=>{const r=await anon("forgot",{name:n,email:e});await now();return r}
 assert.deepEqual(await request("UnknownName",email),await request(name,"other@example.invalid"))
 assert.equal(messages.length,1)
 assert.deepEqual(await request(name,email),{status:200,ok:true})
 assert.equal(messages.length,2);assert.equal(messages[1].verify,false)
 assert.equal((await request(name,email)).status,200);assert.equal(messages.length,2)
 await sql("UPDATE up24_recovery SET reset_until=0 WHERE golfer=?",g)
 assert.equal((await reset(messages[1].code)).status,400)
 await request(name,email)
 assert.equal((await request(name,email)).status,429)
 const finalPass="a".repeat(128)
 assert.equal((await reset(messages[2].code,finalPass)).status,200)
 assert.equal((await reset(messages[2].code)).status,400)
 assert.equal((await reset(again.backupCode)).status,400)
 assert.equal((await a("session")).id,null)
 const member=await b("login",{...credentials,password:finalPass})
 assert.ok(member.hasEmail&&member.hasCode)
 assert.equal((await b("unlink",{...owner,password:finalPass})).status,200)
 assert.equal((await check()).email,null)
 assert.equal((await b("delete",{...owner,password:finalPass})).status,200)
 assert.equal(await check(),undefined)
 // Simulate an older account with neither a recovery record nor an email address.
 const legacy={name:"OldGolfer",password:crypto.randomUUID(),guest:crypto.randomBytes(24).toString("hex")}
 const old=await a("signup",legacy)
 assert.equal(old.hasCode,false)
 const upgraded=await b("login",{...legacy,issueBackup:true})
 assert.equal(upgraded.backupCode.length,29)
 assert.equal((await b("delete",{...legacy,id:old.id})).status,200)
 assert.equal(delivery({}),null)
 let calls=0
 const send=delivery({RESEND_API_KEY:"fixture",PUTT_RECOVERY_FROM:"hello@example.invalid"},async (url,options)=>{
   assert.equal(url,"https://api.resend.com/emails")
   assert.equal(options.redirect,"error")
   const body=JSON.parse(options.body)
   assert.deepEqual(body.to,[email]);assert.ok(body.text.includes("example-code"))
   return {ok:++calls===1}
 })
 await send(email,"example-code",false)
 await assert.rejects(send(email,"example-code",true))
 console.log("Passed recovery on "+(cloud?"simulated Turso":"SQLite")+" including boundaries, simultaneous redemption, session revocation, verification, expiry, rate limits, old accounts and deletion.")
}
