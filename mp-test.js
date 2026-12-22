// Two real WebSocket clients: join, shoot, all nine holes, reconnect, rematch.
const assert=require("assert"), {spawn}=require("child_process"), path=require("path"), WebSocket=require("ws");
const PORT=8137;
const server=spawn(process.execPath,[path.join(__dirname,"server.js")],{env:{...process.env,PORT,HOLE_MS:"900",COUNT_MS:"100",BREAK_MS:"100"}});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function client(){
  const c={log:[],ws:new WebSocket("ws://127.0.0.1:"+PORT)};
  c.ws.on("message",d=>c.log.push(JSON.parse(d)));
  c.send=m=>c.ws.send(JSON.stringify(m));
  c.last=t=>c.log.filter(m=>m.t===t).pop();
  c.until=async(f,ms=20000)=>{const end=Date.now()+ms;let v;while(!(v=f())){assert(Date.now()<end,"timed out");await wait(20);}return v;};
  return new Promise((ok,no)=>{c.ws.on("open",()=>ok(c));c.ws.on("error",no);});
}
(async()=>{
  await new Promise(r=>server.stdout.once("data",r));
  const a=await client(), b=await client();
  a.send({t:"create",public:false,name:"A"});
  const {code,id}=await a.until(()=>a.last("joined"));
  b.send({t:"join",code,name:"B"});
  const jb=await b.until(()=>b.last("joined"));
  b.send({t:"start"}); await wait(100); assert(!b.last("hole"),"only the host can start");
  a.send({t:"start"});
  const hole=await b.until(()=>b.last("hole")); await wait(200);
  a.send({t:"shot",H:0,round:hole.round,a:0,pw:.3,k:1});
  const snap=await b.until(()=>b.log.find(m=>m.t==="s"&&m.b.some(x=>x[0]===id&&x[7]===1)));
  const xs=snap.b.map(x=>x[1]); assert(Math.abs(xs[0]-xs[1])>.26,"balls spaced apart");
  console.log("join, host start, spacing, shot seen by other player: ok");
  b.ws.close(); const b2=await client();
  b2.send({t:"resume",code,token:jb.token});
  await b2.until(()=>b2.last("hole")); console.log("reconnect: ok");
  await a.until(()=>a.log.find(m=>m.t==="result"&&m.last));
  const sc=a.last("room").players.map(p=>p.sc.length); assert.deepStrictEqual(sc,[9,9]);
  console.log("nine holes progress and score: ok");
  a.send({t:"start"}); await a.until(()=>a.last("hole").H===0&&a.last("hole").round===2); console.log("rematch: ok");
  a.send({t:"leave"});
  await b2.until(()=>{const r=b2.last("room");return r.players.length===1&&r.host===jb.id;}); console.log("host handover: ok");
})().then(()=>{server.kill();process.exit(0);},e=>{console.error(e.message);server.kill();process.exit(1);});
