// Twelve independent WebSocket clients on loopback. Delay commands explicitly.
// This exercises the room protocol, not a simulation of mobile radio conditions.
const assert = require("node:assert/strict");
const {spawn}=require("node:child_process");
const WebSocket=require("./ws-index.cjs");
const path=require("node:path");
const server=spawn(process.execPath,[path.join(__dirname,"server.js")],{
  env:{...process.env,HOST:"127.0.0.1",PORT:"8138",COUNT_MS:"300",HOLE_MS:"30000"}
});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const clients=[];
async function open(){
  const ws=new WebSocket("ws://127.0.0.1:8138");
  const client={ws,latest:{},send:m=>ws.send(JSON.stringify(m))};
  clients.push(client);
  ws.on("message",data=>{
    const message=JSON.parse(data);
    client.latest[message.t]=message;
  });
  await new Promise((resolve,reject)=>{ws.once("open",resolve);ws.once("error",reject);});
  return client;
}
async function expect(fn,description){
  const end=Date.now()+20000;
  while(!fn()){
    if(Date.now()>end)throw Error(description);
    await wait(25);
  }
}
async function test(){
  await new Promise(resolve=>server.stdout.once("data",resolve));
  const host=await open();
  host.send({t:"create",name:"Host",public:true});
  await expect(()=>host.latest.joined,"Creation");
  const {code}=host.latest.joined;
  const guests=await Promise.all(Array.from({length:11},()=>open()));
  guests[0].send({t:"list"});
  await expect(()=>guests[0].latest.list?.rooms.some(r=>r.code===code),"Public listing");
  guests.forEach((g,i)=>g.send({t:"join",code,name:"Guest "+(i+1)}));
  await expect(()=>guests.every(g=>g.latest.room?.players.length===12),"12 seats");
  const extra=await open();
  extra.send({t:"join",code,name:"Extra"});
  await expect(()=>extra.latest.error?.text==="Room is full","13th seat refused");
  host.send({t:"set",course:1,collide:true});
  await expect(()=>guests.every(g=>g.latest.room.set.course===1),"Minecart course");
  guests.forEach(g=>g.send({t:"ready",ready:true}));
  await expect(()=>host.latest.room.players.filter(p=>p.ready).length===11,"11 guests ready");
  host.send({t:"start"});
  const players=[host,...guests];
  await expect(()=>players.every(c=>c.latest.s?.b.length===12),"First snapshots");
  const hole=host.latest.hole;
  const command={t:"shot",a:0,pw:.65,k:1,H:0,round:hole.round};
  await Promise.all(players.map(async(c,i)=>{
    await wait((i%4)*90);
    c.send(command);c.send(command);
  }));
  await expect(()=>players.every(c=>c.latest.s.b.every(b=>b[7]===1)),"Twelve simultaneous shots");
  const reconnecting=guests[4];
  const {token,id}=reconnecting.latest.joined;
  reconnecting.ws.close();
  await expect(()=>host.latest.room.players.some(p=>p.id===id&&!p.on),"Disconnection");
  await wait(350);
  const replacement=await open();
  replacement.send({t:"resume",code,token});
  await expect(()=>replacement.latest.s?.b.some(b=>b[0]===id&&b[7]===1),"Resume and stroke history");
  assert.equal(replacement.latest.hole.go,hole.go);
  assert.equal(replacement.latest.joined.k,1);
  await expect(()=>host.latest.s.b.every(b=>!b[9]),"All balls reached rest");
  replacement.send({...command,k:1});
  replacement.send({...command,k:2,H:1});
  await wait(250);
  assert.ok(host.latest.s.b.every(b=>b[7]===1));
  console.log("12 players, public list, seat limit, 0–270 ms input delays, collisions enabled, duplicates, stale hole and reconnect passed.");
}
test().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{
  clients.forEach(c=>c.ws.terminate());
  server.kill();
});