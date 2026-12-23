// Spin up an unmodified server on an OS-assigned port. Use separate real
// WebSocket connections and only the same messages available in the game.
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const WebSocket = require("ws");

async function test(holeMs, body) {
  const proc = spawn(process.execPath, [require.resolve("./server")], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", COUNT_MS: "60", BREAK_MS: "70", HOLE_MS: String(holeMs) },
    stdio: ["ignore","pipe","inherit"],
    windowsHide: true
  });
  const sockets = new Set();
  try {
    const url = await new Promise((resolve,reject) => {
      proc.once("exit", code => reject(Error("Server exited " + code)));
      proc.once("error",reject);
      proc.stdout.once("data", bytes => resolve(String(bytes).trim().split(" ").pop()));
    });
    assert.equal(await (await fetch(url+"/health")).text(),"ok");
    async function client(msg) {
      const ws = new WebSocket(url.replace(/^http/,"ws"));
      sockets.add(ws);
      const inbox = [];
      let poll;
      ws.on("message",bytes => { inbox.push(JSON.parse(bytes)); poll?.(); });
      await once(ws,"open");
      const send = data => ws.send(JSON.stringify(data));
      if(msg) send(msg);
      return {
        send, close:()=>ws.close(),
        wait(type, match=()=>true,timeout=22000) {
          return new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error("Timed out waiting for "+type+" after "+JSON.stringify(inbox.at(-1)))),timeout);
            poll=()=>{
              const i=inbox.findIndex(m=>m.t===type && match(m));
              if(i<0)return;
              clearTimeout(timer); poll=null;
              resolve(inbox.splice(0,i+1).at(-1));
            };
            poll();
          });
        }
      };
    }
    await body(client);
  } finally {
    for(const ws of sockets)ws.terminate();
    proc.kill();
    if(proc.exitCode===null && !proc.signalCode) await once(proc,"exit");
  }
}

async function pair(client,options={}) {
  const a=await client({t:"create",name:"Quartz",...options}), seat=await a.wait("joined");
  const b=await client({t:"join",code:seat.code.toLowerCase(),name:"Mica"}), guest=await b.wait("joined");
  const room=await a.wait("room",r=>r.players.length===2);
  assert.equal(room.host,seat.id);
  return {a,b,seat,guest};
}

async function round(client,course=0) {
  let {a,b,seat,guest}=await pair(client,{course});
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  for(let i=0;i<9;i++){
    const h=await a.wait("hole"), h2=await b.wait("hole");
    assert.equal(h.H,i); assert.equal(h2.H,i);
    assert.equal(h.set.course,course); assert.deepEqual(h.set,h2.set);
    const first=await a.wait("s");
    assert.deepEqual(await b.wait("s"),first);
    assert.equal(first.b.length,2);
    const cart=course===1 && i===1;
    a.send({t:"shot",H:i,round:h.round,k:i+1,a:0,pw:.3});
    b.send({t:"shot",H:i,round:h.round,k:i+1,a:cart?.10:0,pw:cart?.88:.3});
    const moving=await a.wait("s",m=>m.b.every(ball=>ball[7]===1 && ball[9]));
    assert.deepEqual(await b.wait("s",m=>m.tick===moving.tick),moving);
    assert(moving.left<first.left && moving.b.every(ball=>ball[3]<0));
    if(cart){
      const hit=await a.wait("s",m=>m.b[1][6]>0 && m.b[1][3]<-3.5);
      assert.deepEqual(await b.wait("s",m=>m.tick===hit.tick),hit);
      const sim=require("./sim")(), p={x:.2,y:0,z:0,st:0};
      sim.course(i,h.seed,course,h.set);
      sim.hit(p,.10,.88);
      const steps=hit.b[1][10];
      sim.step(p,steps*12,(hit.tick-steps)/60);
      assert(Math.abs(p.z-hit.b[1][3])<=.00051);
      console.log("PASS timed minecart impact matches both clients and the shared simulation");
    }
    if(i===2) {
      a.close();
      await b.wait("room",r=>r.host===guest.id);
      a=await client({t:"resume",token:seat.token,code:seat.code});
      assert.equal((await a.wait("joined")).id,seat.id);
      assert.equal((await a.wait("hole")).H,i);
      assert.equal((await a.wait("s")).b[0][7],1);
    }
    const scores=await a.wait("room",r=>r.phase===(i===8?"end":"between"));
    assert.deepEqual(await b.wait("room",r=>r.phase===scores.phase),scores);
    assert(scores.players.every(p=>p.sc.length===i+1 && p.sc[i]===8));
    const result=await a.wait("result");
    assert.equal(result.last,i===8); assert.deepEqual(await b.wait("result"),result);
  }
  b.send({t:"start"});
  for(const c of [a,b]){
    assert((await c.wait("room")).players.every(p=>!p.sc.length));
    assert.equal((await c.wait("hole")).round,2);
    assert((await c.wait("s")).b.every(ball=>ball[7]===0));
  }
  console.log("PASS course",course+1,"nine timed holes, simultaneous shots, clock, scores, migration, resume and rematch");
}

async function aces(client) {
  let {a,b}=await pair(client);
  a.send({t:"set",collide:false});
  await b.wait("room",r=>!r.set.collide);
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  const h=await a.wait("hole");
  await a.wait("s");
  for(const [p,sign] of [[a,1],[b,-1]]) p.send({t:"shot",H:0,round:h.round,k:1,a:sign*Math.atan2(.2,10.35),pw:.53});
  for(const p of [a,b]){
    const result=await p.wait("room",r=>r.phase==="between");
    assert(result.players.every(q=>q.sc[0]===1));
    assert.equal((await p.wait("hole")).H,1);
  }
  console.log("PASS two simultaneous aces, automatic advance before timeout");
}

async function lobby(client) {
  const {a,b,seat}=await pair(client);
  const seeker=await client({t:"list"});
  assert.equal((await seeker.wait("list")).rooms.length,0);
  seeker.send({t:"quick",name:"Amber"});
  const open=await seeker.wait("joined");
  assert.notEqual(open.code,seat.code);
  const group=[seeker];
  for(let n=1;n<12;n++) {
    const golfer=await client({t:"quick",name:"G"+n});
    assert.equal((await golfer.wait("joined")).code,open.code);group.push(golfer);
  }
  const full=await seeker.wait("room",r=>r.players.length===12);
  assert.equal(full.public,true);
  const visitor=await client({t:"join",code:open.code});
  assert.match((await visitor.wait("error")).text,/full/i);
  for(const q of group.slice(1))q.send({t:"ready",ready:true});
  await seeker.wait("room",r=>r.players.slice(1).every(p=>p.ready));
  seeker.send({t:"start"});
  await Promise.all(group.map(q=>q.wait("s")));
  for(const [i,q] of group.entries()){
    q.send({t:"shot",H:0,round:1,k:1,type:i%2?"lob":"roll",a:(i%6-2.5)*-.045,pw:.52});
  }
  const running=await seeker.wait("s",m=>m.b.length===12&&m.b.every(b=>b[7]===1 && b[9]));
  const views=await Promise.all(group.slice(1).map(q=>q.wait("s",m=>m.tick===running.tick)));
  for(const view of views)assert.deepEqual(view,running);
  const resting=await seeker.wait("s",m=>m.b.every(b=>!b[9]),45000);
  assert(resting.b.every(b=>b[7]===1 && b.slice(1,7).every(Number.isFinite)));
  console.log("PASS 12 simultaneous connected golfers, shared motion and settled stroke counts");


  a.send({t:"start"});
  assert.match((await a.wait("error")).text,/ready/);
  b.send({t:"set",duration:45,limit:4});
  b.send({t:"ready",ready:true});
  const initial=await a.wait("room",r=>r.players[1].ready);
  assert.equal(initial.set.duration,120); assert.equal(initial.set.limit,8);
  a.send({t:"set",course:0,shots:"lob",duration:90,limit:4});
  const set=await b.wait("room",r=>r.set.shots==="lob");
  assert.equal(set.players[1].ready,false);
  assert.equal(set.set.duration,90); assert.equal(set.set.limit,4);
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  const h=await a.wait("hole");
  assert.equal(h.left,90000);
  await a.wait("s");
  const shot={t:"shot",H:0,round:1,k:1,a:0,pw:.5};
  a.send({...shot,type:"roll"});
  assert.equal((await a.wait("s",m=>m.b[0][11]===1)).b[0][7],0);
  a.send({...shot,type:"lob",k:2});
  const flight=await b.wait("s",m=>m.b[0][11]===2);
  assert(flight.b[0][2]>0 && flight.b[0][14]===1 && flight.b[0][7]===1);
  b.send({t:"leave"});
  assert.equal((await a.wait("room",r=>r.players.length===1)).players[0].id,seat.id);
  console.log("PASS quick match, private visibility, 12 seats, guests, ready, options, shot types and leave");
}

async function contacts(client) {
  const {a,b}=await pair(client);
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  await a.wait("s");
  for(const [p,sign] of [[a,1],[b,-1]]) {
    p.send({t:"shot",H:0,round:1,k:1,a:sign*Math.atan2(.2,4),pw:.45});
  }
  await a.wait("s",m=>m.b[0][4]>0 && m.b[1][4]<0);
  const rebound=await a.wait("s",m=>m.b[0][4]<0 && m.b[1][4]>0);
  assert.deepEqual(await b.wait("s",m=>m.tick===rebound.tick),rebound);
  assert(rebound.b.every(q=>q[7]===1 && q[3]<-1.1));
  console.log("PASS crossing shots change direction on both clients without extra strokes");
}

async function cap(client) {
  const a=await client({t:"create",limit:4});
  await a.wait("joined");
  a.send({t:"start"});
  await a.wait("s");
  for(let k=1;k<=4;k++){
    const shot={t:"shot",k,H:0,round:1,pw:.04,a:0};
    a.send(shot); a.send(shot);
    const after=await a.wait("s",m=>m.b[0][11]===k && !m.b[0][9]);
    assert.equal(after.b[0][7],k);
    assert.equal(after.b[0][8],+(k===4));
  }
  assert.equal((await a.wait("room",r=>r.phase==="between")).players[0].sc[0],4);
  console.log("PASS custom stroke limit, pickup and duplicate input handling");
}

async function speed(client) {
  const {a,b}=await pair(client,{mode:"speed",modifier:"turbo",limit:4,duration:60,collide:false});
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  const h=await a.wait("hole");
  assert.equal(h.set.mode,"speed"); assert.equal(h.set.modifier,"none");
  await a.wait("s");
  a.send({t:"shot",H:0,round:1,k:1,a:Math.atan2(.2,10.35),pw:.53});
  for(let k=1;k<=4;k++){
    b.send({t:"shot",k,H:0,round:1,pw:.04,a:0});
    await b.wait("s",m=>m.b[1][11]===k && !m.b[1][9]);
  }
  const sunk=await a.wait("s",m=>m.b[0][8]);
  const result=await a.wait("room",r=>r.phase==="between");
  assert.deepEqual(await b.wait("room",r=>r.phase==="between"),result);
  const times=result.players.map(p=>p.sc[0]);
  assert.equal(sunk.b[0][20],times[0]);
  assert(times[0]>10 && times[0]<600); assert.equal(times[1],600);
  console.log("PASS Speed uses server tenths at capture and full-duration pickup penalty");
}

async function party(client) {
  const {a,b}=await pair(client,{mode:"party"});
  const lobby=await b.wait("room");
  assert.equal(lobby.set.modifier,"turbo");
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  const h=await a.wait("hole");
  await a.wait("s");
  a.send({t:"shot",H:0,round:1,k:1,a:0,pw:.5});
  const s=await b.wait("s",m=>m.b[0][7]===1);
  const sim=require("./sim")();
  sim.course(0,h.seed,h.set.course,h.set);
  const p={x:-.2,y:0,z:0,st:0};
  sim.hit(p,0,.5);
  assert(Math.abs(p.vz+(4.25*.5+7.25*.5**1.65)*1.18)<1e-6);
  sim.step(p,12*s.b[0][10]);
  assert(Math.abs(p.vz-s.b[0][6])<=.00051);
  console.log("PASS Party turbo launch and shared velocity match the remote snapshot");
}

// Optional real-time Classic match. Both players shoot from their actual
// separate tee positions. Each input pair represents angle and Roll power.
async function fullCaves(client){
  const paths=[
    [[[0.019321,0.5534]],[[0.54112,0.9188]],[[0.338332,0.9419]],[[0.421771,0.8687]],[[-0.604175,0.9431]],[[-0.282257,0.8703]],[[0.087167,0.946],[0.574898,0.1796]],[[-0.656302,0.7432]],[[-0.68721,0.9566],[-0.578152,0.2497]]],
    [[[-0.019321,0.5534]],[[0.050275,0.9377]],[[-0.528339,0.7933]],[[-0.73892,0.8187]],[[0.186009,0.9512]],[[0.511681,0.9055]],[[0.032874,0.9604],[1.192158,0.258]],[[0.338724,0.5755]],[[-0.33993,0.9423],[-1.603814,0.1532]]]
  ];
  const {a,b}=await pair(client,{collide:false});
  b.send({t:"ready",ready:true});
  await a.wait("room",r=>r.players[1].ready);
  a.send({t:"start"});
  const sequence=[0,0];
  for(let H=0;H<9;H++){
    const cards=await Promise.all([a,b].map(async(golfer,i)=>{
      const h=await golfer.wait("hole");
      assert.equal(h.H,H);
      await golfer.wait("s");
      for(const [angle,pw] of paths[i][H]){
        const k=++sequence[i];
        golfer.send({t:"shot",H,round:h.round,k,a:angle,pw});
        await golfer.wait("s",s=>s.b[i][11]===k && !s.b[i][9]);
      }
      return golfer.wait("room",r=>r.phase===(H===8?"end":"between"));
    }));
    assert.deepEqual(cards[0],cards[1]);
    cards[0].players.forEach((p,i)=>assert.equal(p.sc[H],paths[i][H].length));
    console.log("PASS both golfers finished Crystal Caves hole",H+1,"strokes",cards[0].players.map(p=>p.sc[H]));
  }
}
// Optional long test. Two independent clients per course plan shots against
// public snapshots using the same physics as the local practice player.
// A predicted finish is never accepted as a result. Both clients must see
// the server place both balls below the cup rim and publish identical scores.
async function planShot(h,sim,ball,tick,seed){
  const rand=()=> (seed=seed*48271%2147483647)/2147483647;
  function cost(p){
    if(p.done && p.y<-.25)return -100;
    if(p.done || p.moving || p.reset)return 1e6;
    let near=Infinity,idx=0;
    for(let j=0;j<h.way.length;j++){
      const q=h.way[j],d=(p.x-q.x)**2+(p.z-q.z)**2;
      if(d<near){near=d;idx=j;}
    }
    const d=Math.hypot(h.cup.x-p.x,h.cup.z-p.z);
    return d<2.7?d:(h.way.length-idx)*.45+Math.sqrt(near)*.5+Math.min(1,d*.08);
  }
  const x=ball[1],z=ball[3],d=Math.hypot(h.cup.x-x,h.cup.z-z);
  const direct=Math.atan2(h.cup.x-x,z-h.cup.z);
  const nearest=h.way.reduce((prev,q)=>Math.hypot(q.x-x,q.z-z)<Math.hypot(prev.x-x,prev.z-z)?q:prev);
  const run=(s,extra)=>{
    const p={x,y:0,z,st:ball[7]};
    h.elapsed=(s.when+extra)/60;
    sim.hit(p,s.a,s.pw,s.type);
    for(let j=0;j<100&&p.moving;j++)sim.step(p,120);
    return cost(p);
  };
  let best=Infinity,choice;
  for(let j=0;j<72;j++){
    if(j%6===5)await new Promise(resolve=>setImmediate(resolve));
    const a=j<12?direct:nearest.a+(rand()-.5)*(j>60?6.28:1.4);
    const pw=j<12?Math.max(.05,Math.min(1,.25*d**.34*(1+(j%2?1:-1)*Math.ceil(j/2)*.08))):.32+rand()*.68;
    const type=j>=12&&j%3===0?"lob":"roll";
    const when=tick+(j<12?48:135)+(j<12?0:Math.floor(rand()*135));
    const s={a,pw,type,when};
    let score=run(s,0);
    if(score>=best)continue;
    // Prefer routes tolerant of several frames of launch-time variation.
    score=Math.max(score,run(s,5),run(s,-2));
    if(score<best){best=score;choice=s;}
    if(best===-100)break;
  }
  return choice;
}
async function liveCourse(client,course){
  const {a,b}=await pair(client,{course,collide:false});
  b.send({t:"ready",ready:true});
  await a.wait("room",m=>m.players[1].ready);
  a.send({t:"start"});
  const seq=[0,0],engine=[require("./sim")(),require("./sim")()];
  for(let H=0;H<9;H++){
    const cards=await Promise.all([a,b].map(async(c,i)=>{
      const start=await c.wait("hole");
      assert.equal(start.H,H);assert.equal(start.set.course,course);
      const sim=engine[i],h=sim.course(H,start.seed,course,start.set);
      let snap=await c.wait("s",s=>s.H===H && s.tick>0);
      while(!snap.b[i][8]){
        const shot=await planShot(h,sim,snap.b[i],snap.tick,77+course*91+H*111+i*33+seq[i]);
        assert(shot,"no route on "+h.name);
        const lag=(Date.now()-snap.now)*.06;
        if(shot.when>snap.tick+lag)await new Promise(resolve=>setTimeout(resolve,(shot.when-snap.tick-lag)*1000/60));
        c.send({t:"shot",a:shot.a,pw:shot.pw,type:shot.type,H,round:start.round,k:++seq[i]});
        snap=await c.wait("s",s=>s.H===H&&s.b[i][11]===seq[i]&&!s.b[i][9],45000);
      }
      assert(snap.b[i][2]<-.25,"pickup on "+h.name);
      if(snap.b.some(p=>!p[8]||p[9]))snap=await c.wait("s",s=>s.H===H&&s.b.every(p=>p[8]&&!p[9]),125000);
      assert(snap.b.every(p=>p[2]<-.25),"both balls must be in the cup");
      const table=await c.wait("room",r=>r.phase===(H===8?"end":"between"));
      table.players.forEach((p,j)=>assert.equal(p.sc[H],snap.b[j][7]));
      return table.players.map(p=>p.sc);
    }));
    assert.deepEqual(cards[0],cards[1]);
    console.log("PASS course",course+1,"hole",H+1,"both cups, strokes",cards[0].map(r=>r[H]));
  }
}

(async()=>{
  if(process.argv.includes("--tour"))return test(0,client=>Promise.all([0,1,2,3].map(i=>liveCourse(client,i))));
  if(process.argv.includes("--full-caves")) return test(0,fullCaves);
  await test(0,lobby);
  await test(0,contacts);
  await test(0,cap);
  await test(0,speed);
  await test(0,party);
  await test(10000,aces);
  const courses=process.argv.includes("--all-courses")?require("./sim")().courseCount:1;
  for(let c=0;c<courses;c++) await test(c===1?1200:900,client=>round(client,c));
})().catch(e=>{console.error(e);process.exitCode=1;});


