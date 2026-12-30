const assert=require("node:assert/strict"),{spawn}=require("child_process"),WS=require("./ws-index.cjs");
const port=8171;
const server=spawn(process.execPath,['server.js'],{windowsHide:true,env:{...process.env,PORT:port,HOST:"127.0.0.1",PUTT_DB:":memory:"}});
server.stderr.pipe(process.stderr);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const clients=[];
async function client(key){
 const w=new WS('ws://127.0.0.1:'+port);clients.push(w);
 const log=[];
 w.on("message",b=>log.push(JSON.parse(b)));
 await new Promise((ok,no)=>{w.once("open",ok);w.once("error",no)});
 const send=(t,opt={})=>w.send(JSON.stringify({t,...opt}));
 send("identity",{key:key.repeat(48)});
 const wait=async(t,fn=()=>true)=>{
  const until=Date.now()+6000;
  while(Date.now()<until){let i=log.findIndex(m=>m.t===t&&fn(m));if(i!==-1)return log.splice(i,1)[0];await pause(20)}
  throw Error("Missing "+t)
 };
 return {send,wait}
}
(async()=>{
 await new Promise((ok,no)=>{server.stdout.once("data",ok);server.once("exit",no)});
 const a=await client("a"),b=await client("b"),other=await client("a");
 a.send("profile",{action:"store",data:'{"xp":500}'});
 await a.wait("saved11");b.send("profile",{action:"load"});other.send("profile",{action:"load"});
 assert.equal((await b.wait("profile11")).data,null);assert.equal((await other.wait("profile11")).data,'{"xp":500}');
 a.send("match11",{name:"First"});const code=(await a.wait("joined")).code;
 b.send("match11",{name:"Second"});assert.equal((await b.wait("joined")).code,code);
 await a.wait("room",m=>m.matched&&m.players.length===2&&m.set.mode==="ranked");
 a.send("set",{mode:"stroke"});await a.wait("error");
 other.send("create",{name:"Third"});await other.wait("joined");
 other.send("set",{mode:"cup",second:3});await other.wait("room",m=>m.set.second===3);
 console.log("Sync across two sockets, account isolation, matched room, fixed rules and Cup course selection passed");
 process.env.PUTT_DB=":memory:";const db=require("./league.cjs"),p={tag:"test",name:"Champ",outcomes:Array(9).fill("holed"),sc:Array(9).fill(1)},r={set:{course:0,mode:"ranked"},players:new Map([[0,p]])};
 db.record(r);assert.equal(db.division("test"),4);p.sc[0]=0;db.record(r);assert.equal(db.board(0,"ranked",true)[0].rounds,1);db.close();
 console.log("Monthly division and score validation passed")
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{for(const c of clients)c.terminate();server.kill()})
