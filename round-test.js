// One real client and the packaged server. Every score must come from play.
const fs=require("node:fs"),assert=require("node:assert/strict"),{spawn}=require("node:child_process");
const WebSocket=require("./ws-index.cjs");
const rounds=JSON.parse(fs.readFileSync("route-test.js","utf8").split("const routes=")[1].split(";")[0]).slice(0,9).map(r=>r[2]);
const server=spawn(process.execPath,["server.js"],{env:{...process.env,HOST:"127.0.0.1",PORT:"8139",COUNT_MS:"105",BREAK_MS:"160",HOLE_MS:"35000"}});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let table,ws,room,current,snap,seq=0,result,joined;
async function wait(fn){
  const end=Date.now()+45000;
  while(!fn()){assert.ok(Date.now()<end,"timed out on hole "+current?.H);await delay(16);}
}
const send=m=>ws.send(JSON.stringify(m));
async function play(){
  await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("error",reject);server.once("exit",()=>reject(Error("Server did not start")));});
  ws=new WebSocket("ws://127.0.0.1:8139");
  ws.on("message",raw=>{
    const m=JSON.parse(raw);
    if(m.t==="room")room=m;
    if(m.t==="joined")joined=m;
    if(m.t==="hole")current=m;
    if(m.t==="s")snap=m;
    if(m.t==="standings")table=m;
    if(m.t==="result")result=m;
  });
  await new Promise((resolve,reject)=>{ws.once("open",resolve);ws.once("error",reject);});
  send({t:"create",name:"Verifier",public:false});
  await wait(()=>joined&&room);send({t:"set",mode:"ranked",seconds:60,limit:12});await wait(()=>room.set.mode==="ranked");assert.equal(room.set.seconds,120);assert.equal(room.set.limit,8);assert.equal(room.set.collide,false);send({t:"start"});
  for(const [H,shots] of rounds.entries()){
    await wait(()=>current?.H===H&&Date.now()>current.go+50);
    for(const [j,[a,pw]] of shots.entries()){
      send({t:"shot",a,pw,k:++seq,H,round:current.round});
      await wait(()=>snap?.H===H&&snap.b[0][7]===j+1&&(!snap.b[0][9]||snap.b[0][8]));
    }
    await wait(()=>result?.H===H);
    assert.equal(room.players[0].outcomes[H],"holed");
    assert.equal(room.players[0].sc[H],shots.length);
    console.log("Server verified hole",H+1,"in",shots.length);
  }
  assert.ok(result.last);
  send({t:"standings",course:0,mode:"ranked"});await wait(()=>table);assert.equal(table.rows[0].strokes,11);assert.equal(table.tag,table.rows[0].player);console.log("Ranked rules and leaderboard verified");
  assert.deepEqual(room.players[0].sc,rounds.map(r=>r.length));
  console.log("Nine authoritative finishes, all Crystal Caves holes, passed.");
}
play().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ws?.terminate();server.kill();});
