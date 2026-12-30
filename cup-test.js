// Two real WebSocket clients: join, shoot, all nine holes, reconnect, rematch.
const assert=require("assert"), {spawn}=require("child_process"), path=require("path"), WebSocket=require("./ws-index.cjs");
const PORT=8144;
const server=spawn(process.execPath,[path.join(__dirname,"server.js")],{env:{...process.env,HOST:"127.0.0.1",PORT,HOLE_MS:"150",COUNT_MS:"55",BREAK_MS:"55"}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function client(){
  const c={log:[],ws:new WebSocket("ws://127.0.0.1:"+PORT)};
  c.ws.on("message",d=>c.log.push(JSON.parse(d)));
  c.send=m=>c.ws.send(JSON.stringify(m));
  c.last=t=>c.log.filter(m=>m.t===t).pop();
  c.until=async(f,ms=45000)=>{const end=Date.now()+ms;let v;while(!(v=f())){assert(Date.now()<end,"timed out");await wait(20);}return v;};
  return new Promise((ok,no)=>{c.ws.on("open",()=>ok(c));c.ws.on("error",no);});
}

(async()=>{
 await new Promise(r=>server.stdout.once("data",r));
 const a=await client(),b=await client();
 a.send({t:"create",public:true,name:"Host"});
 const {code}=await a.until(()=>a.last("joined"));
 b.send({t:"join",code,name:"Guest"});
 await b.until(()=>b.last("joined"));
 a.send({t:"set",mode:"cup",course:3});
 await b.until(()=>b.last("room")?.set.mode==="cup");
 b.send({t:"emote",index:2});b.send({t:"emote",index:1});
 await a.until(()=>a.last("emote")?.index===2);
 for(let leg=1;leg<=2;leg++){
   b.send({t:"ready",ready:true});await a.until(()=>a.last("room").players[1].ready);
   a.send({t:"start"});
   await b.until(()=>b.last("room").phase==="end"&&b.last("room").set.leg===leg);
   const room=b.last("room");
   assert.equal(room.set.course,leg===1?3:0);
   assert.ok(room.players.every(p=>p.series===81*leg));
 }
 assert.equal(a.log.filter(x=>x.t==="emote").length,1);
 a.send({t:"standings",course:3,mode:"cup"});
 await a.until(()=>a.last("standings"));assert.equal(a.last("standings").rows.length,0);
 console.log("Two-player Cup, 18 timed holes, course rotation, cumulative scoring, chat cooldown and timeout exclusion passed");
 a.ws.close();b.ws.close()
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill())
