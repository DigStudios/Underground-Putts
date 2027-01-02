// Authoritative game server: serves the game and runs every match. PORT env sets the port.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("./ws-index.cjs");
require("./build-offline.cjs");
const sim = require("./sim");
const turso=require("./turso.cjs");
const settings=turso.config();
const cloud=settings?turso.open(settings):null;
// In cloud mode the local module is used only for the shared payout calculation.
if(cloud)process.env.PUTT_DB=":memory:";
const league=require("./league.cjs"), storage=cloud||league;
// Queue final result rows before contacting Turso. Replaying the same rows
// uses the original event and entry IDs, including after a lost response.
// A hosted deployment must put PUTT_OUTBOX on a private persistent disk.
const pending=new Map(),inFlight=new Map();
let outbox;
function canDelete(golfer){
  if(inFlight.has(golfer))return false;
  for(const room of rooms.values())for(const p of room.players.values())if(p.account===golfer)return false;
  for(const rows of pending.values())if(rows.some(row=>row[2]===golfer||row[5]===golfer.slice(0,12)))return false;
  return true;
}
function openOutbox(){
  const {DatabaseSync}=require("node:sqlite");
  const db=new DatabaseSync(process.env.PUTT_OUTBOX||"putt-pending.sqlite");
  db.exec("CREATE TABLE IF NOT EXISTS pending_matches (id TEXT PRIMARY KEY, entries TEXT NOT NULL)");
  outbox={
    add:db.prepare("INSERT INTO pending_matches VALUES (?,?)"),
    remove:db.prepare("DELETE FROM pending_matches WHERE id=?")
  };
  for(const row of db.prepare("SELECT id,entries FROM pending_matches").all()){
    pending.set(row.id,JSON.parse(row.entries));
  }
}
// Apply aliases to guest players and other golfers on public leaderboards.
function publicName(tag){
  const number=parseInt(String(tag).slice(0,12),16);
  return "Golfer "+String((number||0)%10000000).padStart(7,"0");
}
const ROOT = fs.existsSync(path.join(__dirname,"index.html")) ? __dirname : path.join(__dirname,"..");
const MAX = 12, rooms = new Map();
const HOLE_MS = +process.env.HOLE_MS || 120000, COUNT_MS = +process.env.COUNT_MS || 3000, BREAK_MS = +process.env.BREAK_MS || 6000;
const TYPES = { ".json":"application/json", ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".webmanifest":"application/manifest+json",".png":"image/png",".webp":"image/webp" };

const auth=require("./accounts.cjs").open(storage,(digest,golfer)=>{
  for(const ws of wss.clients)if(digest&&ws.digest23===digest||golfer&&ws.golfer23===golfer)ws.close(4003,"Account changed");
},canDelete);
const admin=require("./admin.cjs").open(storage,auth,()=>({online:[...wss.clients].filter(w=>w.readyState===1).length,
  lobbies:[...rooms.values()].map(r=>({code:r.code,phase:r.phase,players:[...r.players.values()].map(p=>p.name)}))}),
  golfer=>{for(const ws of wss.clients)if(ws.golfer23===golfer)ws.close(4003,"Account changed")});
const {switches,muted}=require("./admin.cjs");
const assetTags=new Map();
const web = http.createServer((req, res) => {
  if(req.url==="/api/admin")return admin.handle(req,res);
  if(req.url.startsWith("/api/"))return auth.handle(req,res);
  let u = req.url.split("?")[0];
  if (u === "/health/storage"){
    const status=cloud?cloud.status():{storage:"local",connected:true};
    res.writeHead(status.connected?200:503,{"Content-Type":"application/json","Cache-Control":"no-store"});
    return res.end(JSON.stringify({...status,pendingSaves:pending.size}));
  }
  if (u == "/health") return res.end("ok");
  if (u == "/") u = "/index.html";
  if (!/^\/(index\.html|privacy\.html|support\.html|sw\.js|updates\.js|version\.json|game\.webmanifest|cave(?:960|1672)\.webp|icon(?:192|512)\.png|styles\.css|three\.min\.js|\d\d-[\w-]+\.js|art-\d\.jpg|font-menu\.woff2)$/.test(u)) return res.writeHead(404).end();
  res.setHeader("Cache-Control", u === "/version.json" || u === "/sw.js" ? "no-store" : "no-cache");
  if (u!=="/version.json" && u!=="/sw.js") {
    const tag=assetTags.get(u);
    if (tag && req.headers["if-none-match"]===tag) return res.writeHead(304,{ETag:tag}).end();
  }
  fs.readFile(path.join(ROOT,u),(e,d)=>{
    if(e) return res.writeHead(404).end();
    if(u!=="/version.json" && u!=="/sw.js"){
      const tag=assetTags.get(u)||'W/"'+crypto.createHash("sha256").update(d).digest("hex")+'"';
      assetTags.set(u,tag);
      res.setHeader("ETag",tag);
    }
    res.writeHead(200,{"Content-Type":TYPES[path.extname(u)]}).end(d);
  });
});

const send = (p, m) => p.ws && p.ws.readyState == 1 && p.ws.send(JSON.stringify(m));
const all = (r, m) => r.players.forEach((p) => send(p, m));
function info(r) {
  // A room can survive a brief interval with everyone offline.
  if (!r.players.get(r.host)?.ws) r.host = [...r.players.values()].find(p => p.ws)?.id || r.host;
  all(r, { t: "room", code: r.code, public: r.public, matched:!!r.match, host: r.host, set: r.set, phase: r.phase, ballot:voteSummary(r), podium:r.phase==="end"?r.podium:undefined,
  players: [...r.players.values()].map((p) => ({ id: p.id, name: p.name, skin:p.skin||"classic", series:p.series||0,tag:p.tag,on: !!p.ws, ready: !!p.ready, vote:r.ballot?.choices.get(p.id), sc: p.sc, outcomes:p.outcomes })) });
}
const holeMsg = (r) => ({ t: "hole", stage:r.stage23, flightAt:r.flightAt, now:Date.now(), go:r.go, H: r.H, set: r.set, seed: r.seed, round: r.round, left: Math.max(0, r.end - Math.max(Date.now(), r.go)), wait: Math.max(0, r.go - Date.now()) });

// The server owns the ballot, deadlines and final map. Room updates include
// enough information to rejoin either a vote or its three-second reveal.
function openVote(r,slot=1){
  r.phase="vote";r.podium=null;
  r.ballot={id:crypto.randomUUID(),slot,until:Date.now()+15000,blocked:slot===2?r.firstCourse:null,choices:new Map()};
  info(r);
}
function voteSummary(r){
  const b=r.ballot;
  if(!b)return;
  const counts=[0,0,0,0,0,0];
  for(const choice of b.choices.values())counts[choice]++;
  return {id:b.id,slot:b.slot,blocked:b.blocked,now:Date.now(),until:b.until,counts,chosen:b.chosen,via:b.via};
}
function voteStep(r,now){
  const b=r.ballot;
  if(r.phase==="reveal"){
    if(now<b.until)return;
    if(r.set.mode==="cup"&&b.slot===1)return openVote(r,2);
    r.ballot=null;
    return beginRound(r,false);
  }
  const online=[...r.players.values()].filter(p=>p.ws?.readyState===1);
  if(now<b.until&&(!online.length||online.some(p=>!b.choices.has(p.id))))return;
  const pick=items=>items[crypto.randomInt(items.length)];
  const counts=voteSummary(r).counts,max=Math.max(...counts);
  const eligible=[0,1,2,3,4].filter(i=>i!==b.blocked&&!switches.off.includes(i));
  const most=eligible.concat(5).filter(i=>counts[i]===max);
  const winner=max?pick(most):5;
  const chosen=winner===5?pick(eligible):winner;
  b.via=!max?"random":winner===5?"mystery":most.length>1?"tie":"votes";
  b.chosen=chosen;b.until=now+3000;r.phase="reveal";
  if(b.slot===1){r.set.course=chosen;r.firstCourse=chosen}
  else r.set.second=chosen;
  info(r);
}
function beginRound(r,second){
  if(r.set.mode==="cup"){
    r.leg=second?2:1;r.set.leg=r.leg;
    r.set.course=second?r.set.second:r.firstCourse;
    if(!second)r.players.forEach(p=>p.series=0);
  }else r.set.leg=0;
  if(!second){
    r.coinEvent=crypto.randomUUID();
    r.players.forEach(p=>p.firstComplete=false);
  }
  r.podium=null;
  r.round=(r.round||0)+1;
  r.seed=0;
  r.players.forEach(p=>{p.sc=[];p.outcomes=[];p.ready=false});
  loadHole(r,0);
}

function loadHole(r, i) {
  r.H = i; r.phase = "play";
  r.sim.course(i, r.seed, r.set.course, r.set.limit);
  // The shot clock starts only after the shared flyover and tee countdown.
  r.stage23="load";r.flightAt=0;r.flightMs=Math.ceil(r.sim.flySeconds()*1000);
  r.loadUntil=Date.now()+15000;
  r.playMs=process.env.HOLE_MS?HOLE_MS:r.set.seconds*1000;
  r.go=r.loadUntil+r.flightMs+8500+Math.max(3000,COUNT_MS);
  r.end=r.go+r.playMs;
  r.players.forEach((p) => Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, loaded23:false, landed23:false, sweepAt:Infinity, guard21: 0, jumped: false, skip:false, done: false, outcome:null, moving: false, cup: false, air: false, rest: 0, time: 0, out: 0, shot: { x: 0, z: 0 } }));
  let k = 0; // spread the balls out on the tee, two rows of six
  r.players.forEach((p) => { p.x = (k % 6 - (Math.min(r.players.size, 6) - 1) / 2) * .4; p.z = Math.floor(k / 6) * .36; p.shot = { x: p.x, z: p.z }; k++; });
  info(r); all(r, holeMsg(r));
}
function finishHole(r) {
  r.phase = "between";
  r.players.forEach(p=>{
    if(!p.outcome) p.outcome="timeout";
    p.sc[r.H]=r.sim.score(p,r.set.limit);
    p.outcomes[r.H]=p.outcome;
    p.moving=false;
    p.ready=false;
  });
  snapshot(r);
  const last = r.H >= r.set.holes - 1;
  if(last){
    r.phase="end";
    if(r.set.mode==="cup"){
      for(const p of r.players.values())p.series=(p.series||0)+p.sc.reduce((a,b)=>a+b,0);
    }
    if(cloud){
      const podium=league.podium(r,false);
      const entries=cloud.snapshot(r,podium);
      r.phase="saving";
      info(r);
      void persistMatch(r,podium,entries);
      return;
    }
    league.record(r);
    r.podium=league.podium(r);
    for(const row of r.podium){
      if(!row.coins)continue;
      const player=r.players.get(row.id);
      send(player,{t:"balance",coins:league.balance(player.account)});
    }
  }
  r.next = Date.now() + BREAK_MS;
  info(r); all(r, { t: "result", H: r.H, last });
}
// Freeze the match before starting any network I/O. Other rooms keep ticking.
async function saveEntries(entries,r){
  if(!entries.length)return;
  const id=entries[0][0];
  let queued=pending.has(id),saved=false,delay=1500;
  pending.set(id,entries);
  for(;;){
    if(!queued){
      try{outbox.add.run(id,JSON.stringify(entries));queued=true}
      catch{console.warn("Cannot persist pending match locally. Check PUTT_OUTBOX disk space and permissions.")}
    }
    try{
      if(!saved){await cloud.write(entries);saved=true}
      if(queued)outbox.remove.run(id);
      pending.delete(id);
      return;
    }
    catch{
      console.warn("Match save pending. Retrying the same match.");
      if(r)all(r,{t:"error",text:"Connection interrupted. Still saving results…"});
      await new Promise(resolve=>setTimeout(resolve,delay));
      delay=Math.min(60000,delay*2);
    }
  }
}
async function persistMatch(r,podium,entries){
  await saveEntries(entries,r);
  r.podium=podium;
  // A failed wallet refresh cannot undo or replay the already confirmed credits.
  const winners=podium.filter(row=>row.coins).map(row=>r.players.get(row.id)).filter(Boolean);
  await Promise.all(winners.map(async player=>{
    try{send(player,{t:"balance",coins:await cloud.balance(player.account)})}
    catch{send(player,{t:"error",text:"Coins saved. Open Online again to refresh the balance."})}
  }));
  r.phase="end";
  info(r);all(r,{t:"result",H:r.H,last:true});
}
// Equal-mass sphere contacts. Resolve penetration separately from the
// normal impulse so repeated ticks don't add energy to separating balls.
function collide(r) {
  const balls=[...r.players.values()].filter(p=>!p.done && !p.cup && !p.out && p.st>0);
  const diameter=r.sim.BALL*2;
  for(let i=0;i<balls.length;i++) for(let j=i+1;j<balls.length;j++){
    const a=balls[i], b=balls[j];
    if(!a.moving && !b.moving) continue;
    // Players share the launch spot. Let the first ball clear the tee.
    if(a.shot && b.shot && a.st===1 && b.st===1 && Math.hypot(a.x,a.z)<1.1 && Math.hypot(b.x,b.z)<1.1) continue;
    const dx=b.x-a.x,dz=b.z-a.z,dy=(r.sim.height(b.x,b.z)+(b.y||0))-(r.sim.height(a.x,a.z)+(a.y||0));
    const d=Math.hypot(dx,dy,dz);
    if(d>=diameter) continue;
    const nx=d>1e-9?dx/d:1, ny=d>1e-9?dy/d:0, nz=d>1e-9?dz/d:0;
    const closing=(a.vx-b.vx)*nx+((a.vy||0)-(b.vy||0))*ny+(a.vz-b.vz)*nz;
    const sep=(diameter-d+.00001)*.5;
    const impulse=closing>0 ? .91*closing : 0;
    for(const [p,sign] of [[a,-1],[b,1]]){
      if(!p.moving){
        p.shot={x:p.x,z:p.z}; p.moving=true;
        p.time=p.rest=p.still=0;
      }
      p.x+=sign*sep*nx; p.z+=sign*sep*nz;
      p.y=Math.max(0,(p.y||0)+sign*sep*ny);
      p.vx+=sign*impulse*nx;p.vz+=sign*impulse*nz;
      p.vy=(p.vy||0)+sign*impulse*ny;
      if(p.y<=0 && p.vy<0) p.vy=0;
      if(p.y>0 || p.vy>0) p.air=true;
      if(impulse>.06) p.still=0;
      r.sim.constrain?.(p);
    }
  }
}

const f = (v) => +v.toFixed(3);
function snapshot(r) {
  all(r, { t: "s", now: Date.now(), go:r.go, round:r.round, H: r.H, left: Math.max(0, r.end - Math.max(Date.now(), r.go)),
    b: [...r.players.values()].map((p) => [p.id, f(p.x), f(p.y), f(p.z), f(p.vx), f(p.vy), f(p.vz), p.st, +p.done, +p.moving, p.n, p.k, f(p.h), +p.cup, +p.air, p.time, p.rest, p.shot.x, p.shot.z,p.outcome, f(p.out||0), +!!p.skip,p.guard21||0,+!!p.jumped]) });
}
function step(r, now) {
  if(r.ballot)return voteStep(r,now);
  if (r.phase == "between" && now >= r.next) return loadHole(r, r.H + 1);
  if(r.phase!=="play")return;
  if(r.stage23){
    const active=[...r.players.values()].filter(p=>p.ws);
    if(r.stage23==="load"&&(now>=r.loadUntil||active.length&&active.every(p=>p.loaded23))){
      r.stage23="flight";r.flightAt=Date.now()+500;
      all(r,{t:"fly23",round:r.round,H:r.H,now:Date.now(),flightAt:r.flightAt});
    }
    if(r.stage23==="flight"&&now>=r.flightAt+r.flightMs&&
      (active.every(p=>p.landed23)||now>=r.flightAt+r.flightMs+8000)){
      r.stage23=null;r.go=Date.now()+Math.max(3000,COUNT_MS);r.end=r.go+r.playMs;
      all(r,{t:"go23",round:r.round,H:r.H,now:Date.now(),go:r.go});
      snapshot(r);
    }
    return;
  }
  if(now<r.go)return;
  // At the deadline only confirmed drops may finish their one-second descent and result.
  if(now>=r.end){
    let pendingDrop=false;
    for(const p of r.players.values()){
      if(p.cup&&p.rest>0&&p.moving){
        r.sim.step(p,12);
        p.n++;
        if(p.moving)pendingDrop=true;
      }else p.moving=false;
    }
    if(!pendingDrop)finishHole(r);
    else if(++r.ticks%2===0)snapshot(r);
    return;
  }
  // Check contacts at 240 Hz when collisions are enabled. Two full-power
  // shots can otherwise cross an entire ball diameter in one server tick.
  const parts=r.set.collide && r.players.size>1 ? 4 : 1;
  for(const p of r.players.values()){
    if(!p.moving&&p.sweepAt<=(now-r.go)/1000)r.sim.wake(p,(now-r.go)/1000);
    if(p.moving) p.n++;
  }
  for(let i=0;i<parts;i++){
    r.sim.clock((now-r.go)/1000+i/(60*parts));
    let active=false;
    for(const p of r.players.values()) if(p.moving) {
      r.sim.step(p,12/parts);
      active=true;
    }
    if(active && parts>1) collide(r);
  }
  if (++r.ticks % 2 == 0) snapshot(r);
  // a disconnected player never holds up the others
  const live = [...r.players.values()].filter((p) => p.ws);
  if (live.length && live.every((p) => p.done && !p.moving)) finishHole(r);
}
let due = Date.now();
setInterval(() => {
  for (let n = 0; due <= Date.now() && n < 10; n++, due += 1000 / 60) rooms.forEach(room=>step(room,due));
  if (due < Date.now()) due = Date.now();
}, 8);

function drop(r, p) {
  r.players.delete(p.id);
  if(r.phase==="vote")r.ballot.choices.delete(p.id);
  if (!r.players.size) return rooms.delete(r.code);
  if (r.host == p.id) r.host = ([...r.players.values()].find((q) => q.ws) || r.players.values().next().value).id;
  info(r);
}
const wss = new WebSocketServer({ server: web, maxPayload: 98304 });

// Validate the three under-par finishes for a checkpoint using the game's
// actual shot inputs. Break simulation into small slices between online ticks.
let verifying=0;
async function verifyTrail(group,runs,ws){
 if(!Array.isArray(runs)||runs.length!==3)return false;
 if(verifying>=3)return "busy";
 verifying++;
 try{
  const checks=[];
  for(let j=0;j<3;j++){
   const k=group*3+j,shots=runs[j],legacy=shots?.[0]?.length===5;
   const version=legacy?1:shots?.[0]?.[5];
   if(!legacy && version!==2 && version!==3 && version!==4 && version!==5 && version!==6 && version!==7 && version!==8 && version!==9 && version!==10 && version!==11 && version!==12)return false;
   const test=checks[version]??=sim(legacy,version),h=test.course(k%9,0,Math.floor(k/9)%4);
   const goldLimit=h.par-(k<9?0:1);
   if(!Array.isArray(shots)||shots.length<1||shots.length>goldLimit)return false;
   const ball={...h.tee,y:0,st:0,th:0,banks:0,out:0,done:false};
   let prev=-1;
   for(const [index,shot] of shots.entries()){
    if(ball.done||!Array.isArray(shot)||(legacy?shot.length!==5:shot.length!==6||shot[5]!==version)||!shot.every(Number.isFinite))return false;
    const [angle,power,spin,brake,start]=shot;
    if(start<0||start<=prev||start>1e8||power<.04||power>1||Math.abs(spin)>1||brake<0||brake>1)return false;
    prev=start;
    test.clock(start);test.hit(ball,angle,power,spin,brake);
    // A waiting ball can be struck again without spending a stroke.
    const until=shots[index+1]?.[4]??Infinity;
    let slices=0;
    do{
      while(ball.moving){
        if(++slices>360||ws.readyState!==1)return false;
        test.step(ball,360,true);
        await new Promise(resolve=>setImmediate(resolve));
      }
      if(version>=9 && test.time()>until+1e-6)return false;
    }while(version>=9 && test.wake(ball,until));
   }
   if(ball.outcome!=="holed"||ball.st!==shots.length||ball.st>goldLimit)return false;
  }
  return true;
 }finally{verifying--}
}

let nextId = 1;
wss.on("connection", (ws,req) => {
  if(req.headers.origin && req.headers.origin!=="null" && !auth.origin(req))return ws.close(1008,"Origin not allowed");
  ws.digest23=auth.origin(req)?auth.cookie(req):null;
  let member=null;
  let trailRequest=false,skin="classic",account=null,lastSave=0,r = null, p = null,tag=crypto.randomBytes(6).toString("hex");
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  ws.on("error", () => {});
  const err = (text, gone,extra) => ws.readyState == 1 && ws.send(JSON.stringify({ t: "error", text, gone,...extra }));
  const enter = room => {
    if(ws.readyState!==1||auth.deleting?.(account))return;
    // Re-check after any asynchronous lookup, just before claiming the seat.
    if([...room.players.values()].some(q=>q.account===account))return err("This golfer is already in that room.");
    r = room;
    p = { tag,account,skin,id: nextId++, token: crypto.randomBytes(12).toString("hex"), name:member?.username||publicName(tag), ws, ready:false, sc: [], outcomes:[], k: 0 };
    Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: true, moving: false, shot: { x: 0, z: 0 } });
    r.players.set(p.id, p);
    r.host = r.host || p.id;
    send(p, { t: "joined", id: p.id, token: p.token, code: r.code });
    info(r);
  };
  // Keep each socket's actions ordered across asynchronous database requests.
  // Heartbeats are independent of database latency.
  let chain=Promise.resolve(),queued=0;
  ws.on("message", raw=>{
    let m;
    try{m=JSON.parse(raw)}catch{return}
    if(!m||typeof m!=="object")return;
    if(m.t==="ping")return ws.send(JSON.stringify({t:"pong",now:Date.now(),sent:m.sent}));
    if(queued>=64)return ws.close(1008,"Too many pending requests");
    queued++;
    chain=chain.then(async()=>{
      const owner=account;
      if(owner)inFlight.set(owner,(inFlight.get(owner)||0)+1);
      try{await handle(m)}
      finally{
        if(owner){
          const count=inFlight.get(owner)-1;
          if(count)inFlight.set(owner,count);else inFlight.delete(owner);
        }
      }
    }).catch(()=>{
      if(ws.readyState===1)err("Cloud storage unavailable. Please try again.",false,{code:"STORAGE_BUSY",retryable:true,retryAfterMs:3000});
      if(m.t==="identity")ws.close(1013,"Try again later");
    }).finally(()=>queued--);
  });
  async function handle(m){
    if(ws.readyState!==1)return;

    if (!m || (p && p.ws !== ws)) return;
    if(account&&auth.deleting?.(account))return ws.close(4003,"Account changed");
    if(member&&member.expires<=Date.now())return ws.close(4003,"Session expired");
    if(m.t==="identity"&&!p){
      if(account||typeof m.key!=="string")return ws.close(1008,"Invalid golfer");
      if(/^[a-f0-9]{48}$/.test(m.key)){
        const id=crypto.createHash("sha256").update(m.key).digest("hex");
        ws.golfer23=id;
        if(await auth.claimed(id))return ws.close(4003,"Log in to use this golfer");
        account=id;
      }else{
        member=await auth.session(ws.digest23);
        if(!member||auth.idFor(member.golfer)!==m.key)return ws.close(4003,"Log in again");
        account=ws.golfer23=member.golfer;
      }
      if(auth.deleting?.(account))return ws.close(4003,"Account changed");
      skin="classic";tag=account.slice(0,12);return;
    }
    if(!account)return ws.close(1008,"Golfer required");
    if(p&&r&&m.H===r.H&&m.round===r.round){
      if(m.t==="loaded23"){p.loaded23=true;return}
      if(m.t==="landed23"&&r.stage23==="flight"&&Date.now()>=r.flightAt+r.flightMs-200){p.landed23=true;return}
    }
    if(!p&&m.t==="trail"){
      const {group,runs}=m;
      if(!account||!Number.isInteger(group)||group<0||group>=24||trailRequest)return err("Invalid checkpoint.");
      trailRequest=true;
      const event="trail12-"+group;
      if(!await storage.hasTrail(account,event)){
        if(group>0&&!await storage.hasTrail(account,"trail12-"+(group-1)))return err("Previous checkpoint required.");
        const checked=await verifyTrail(group,runs,ws);
        if(checked==="busy"){
          trailRequest=false;
          return err("Checkpoint verification is busy. Retrying shortly.",false,{code:"VERIFIER_BUSY",retryable:true,retryAfterMs:2000});
        }
        if(!checked)return err("Could not confirm these shots.");
        if(auth.deleting?.(account))return ws.close(4003,"Account changed");
        await storage.awardTrail(account,event);
      }
      const inv=await storage.inventory(account);
      if(ws.readyState===1)ws.send(JSON.stringify({t:"trail",group,...inv}));
      return;
    }
    if(!p&&m.t==="shop"&&(!account||!["buy","equip"].includes(m.action)||!(require("./shop-store.cjs").skins.includes(m.skin)||m.action==="equip"&&m.skin==="classic")))return err("Invalid shop request.");
    // A cached V23.6 client still advertises Eyeball for 500. Never debit a higher price silently.
    if(!p&&m.t==="shop"&&m.action==="buy"&&(m.price!==undefined||m.skin==="eyeball")&&m.price!==require("./shop-store.cjs").priceOf(m.skin))
      return err("Price updated. Please restart the game.",false,{code:"SHOP_PRICE"});
    if(!p&&account&&(m.t==="balance"||m.t==="shop")){
      const inv=m.t==="shop"?await storage.inventory(account,m.action,m.skin):await storage.inventory(account);
      skin=inv.skin;
      return ws.send(JSON.stringify({t:m.t==="shop"?"inventory":"balance",...inv}));
    }
    if(!p&&account&&m.t==="profile"){
      if(m.action==="store"&&typeof m.data==="string"&&m.data.length<=80000){
        if(Date.now()-lastSave<3000)return err("Please wait before saving again");
        lastSave=Date.now();await storage.store(account,m.data);
        return ws.send(JSON.stringify({t:"saved11"}))
      }
      if(m.action==="load"){
        const profile=cloud?await cloud.profile(account):{...await league.inventory(account),data:league.retrieve(account)||null};
        return ws.send(JSON.stringify({t:"profile11",...profile}));
      }
      return
    }
    if(m.t==="standings"){
      const scores=await storage.board();
      const rows=scores.map(x=>({...x,name:member&&x.player===tag?member.username:publicName(x.player)}));
      return ws.send(JSON.stringify({t:"standings",rows,tag}))
    }
    if(p&&m.t==="emote"&&Number.isInteger(m.index)&&m.index>=0&&m.index<6&&Date.now()-(p.lastEmote||0)>2200){
      if(muted.has(account))return err("You have been muted.");
      p.lastEmote=Date.now();all(r,{t:"emote",name:p.name,index:m.index});return;
    }
    if (m.t == "list") return ws.send(JSON.stringify({ t: "list", rooms: [...rooms.values()].filter((q) => q.public && q.phase == "lobby" && q.players.size < MAX)
      .map((q) => ({ code: q.code, n: q.players.size, mode:q.set.mode,course:q.set.course,host: q.players.get(q.host).name })) }));
    if(!r&&switches.closed&&["match11","create","join"].includes(m.t))return err("Online play is closed for maintenance. Try again soon.",true);
    let matchedDivision;
    if(!r&&m.t==="match11"){
      const div=matchedDivision=await storage.division(tag);
      if(ws.readyState!==1)return;
      const lobby=[...rooms.values()].filter(q=>q.match&&q.phase==="lobby"&&q.players.size<4&&Math.abs(q.div-div)<=1&&
        [...q.players.values()].some(x=>x.ws?.readyState===1)&&![...q.players.values()].some(x=>x.account===account))
        .sort((a,b)=>Math.abs(a.div-div)-Math.abs(b.div-div))[0];
      if(lobby)return enter(lobby);
      m={t:"create",match:true,public:false}
    }
    if (!r && m.t == "create") {
      if (rooms.size >= 200) return err("Server is full");
      let code;
      do code = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[crypto.randomInt(31)]).join(""); while (rooms.has(code));
      const room = { code, public: matchedDivision===undefined, players: new Map(), phase: "lobby", set: { holes: 9, mode: "stroke", collide: true, course: 0, limit:12, seconds:120 }, sim: sim(), ticks: 0 };
      if(matchedDivision!==undefined){room.match=true;room.div=matchedDivision;room.set.mode="ranked";room.set.collide=false}
      rooms.set(code, room);
      return enter(room);
    }
    if (!r && (m.t == "join" || m.t == "resume")) {
      const q = typeof m.code == "string" && rooms.get(m.code.trim().toUpperCase());
      if (!q) return err("Room not found (it may have closed or the server restarted)", true);
      if (m.t == "resume") {
        const old = [...q.players.values()].find((x) => x.token === m.token);
        if (!old || old.account!==account) return err("Your place in that room expired", true);
        if (old.ws) old.ws.close(4001, 'Resumed elsewhere');
        r = q; p = old; p.ws = ws; clearTimeout(p.timer);
        send(p, { t: "joined", id: p.id, token: p.token, code: r.code, k: p.k });
        info(r);
        if (r.phase != "lobby" && !r.ballot) { send(p, holeMsg(r)); snapshot(r); }
        if (r.phase == "between" || r.phase == "end") send(p, { t: "result", H: r.H, last: r.phase == "end" });
        return;
      }
      if (q.phase != "lobby") return err("That match has already started");
      if(q.match){
        const div=await storage.division(tag);
        if(ws.readyState!==1)return;
        if(rooms.get(q.code)!==q||q.phase!=="lobby")return err("Room no longer open");
        if(q.players.size>=4||Math.abs(q.div-div)>1)return err("Outside match bracket");
      }
      if (q.players.size >= MAX) return err("Room is full");
      return enter(q);
    }
    if (!p) return;
    const host = p.id == r.host;
    if(m.t==="vote"){
      const b=r.ballot,now=Date.now();
      if(switches.off.includes(m.course))return err("That map is switched off right now.");
      if(r.phase!=="vote"||m.id!==b.id||now>=b.until||!Number.isInteger(m.course)||
         m.course<0||m.course>5||m.course===b.blocked||switches.off.includes(m.course)||b.choices.get(p.id)===m.course)return;
      b.choices.set(p.id,m.course);
      voteStep(r,now);
      if(r.phase==="vote")info(r);
      return;
    }
    if (m.t == "shot") {
      if (m.H !== r.H || m.round !== r.round) return;
      if (!Number.isSafeInteger(m.k) || m.k <= p.k) return;
      p.k = m.k;
      if (r.phase == "play" && !r.stage23 && Date.now() >= r.go && Date.now() < r.end && !p.done && !p.moving && Number.isFinite(m.a) && Number.isFinite(m.pw) && m.pw >= 0.04 && m.pw <= 1) {
        p.n = 0; p.time = 0; r.sim.hit(p, m.a, m.pw);
      }
    } else if(m.t==="ready" && !host && (r.phase==="lobby" || r.phase==="end")){
      p.ready=m.ready===true;
      info(r);
    } else if (m.t === "set" && host && r.phase === "lobby") {
      const allowed=(choices,value,previous)=>choices.includes(value)?value:previous;
      if(r.match)return err("Matched competition rules are fixed");
      r.set = {...r.set,collide:typeof m.collide==="boolean"?m.collide:r.set.collide,
        mode:allowed(["stroke","ranked","cup"],m.mode,r.set.mode),
        limit:allowed([6,8,10,12],m.limit,r.set.limit),
        seconds:allowed([60,90,120,180],m.seconds,r.set.seconds)};
      if(r.set.mode!=="stroke")Object.assign(r.set,{collide:false,limit:12,seconds:120});
      r.players.forEach(q=>q.ready=false);
      info(r);
    } else if (m.t == "start" && host && (r.phase == "lobby" || r.phase == "end")) {
      const connected=[...r.players.values()].filter(q=>q.ws?.readyState===1);
      if(r.match&&connected.length<2)return err("Waiting for another golfer to join this division match.");
      if(connected.some(q=>q!==p&&!q.ready))return err("Waiting for players to ready up");
      if(r.set.mode==="cup"&&r.phase==="end"&&r.leg===1)return beginRound(r,true);
      delete r.set.second;
      openVote(r);
    } else if (m.t == "lobby" && host && r.phase == "end") {
      delete r.set.second;r.set.course=0;
      r.phase = "lobby";r.leg=0;r.set.leg=0; r.players.forEach(x=>{x.series=0;x.sc=[];x.outcomes=[];x.ready=false;}); info(r);
    } else if (m.t == "leave") { drop(r, p); r = p = null; }
  }
  ws.on("close", () => {
    if (!p || p.ws !== ws) return;
    const room = r, me = p;
    me.ws = null; me.ready=false;
    me.timer = setTimeout(() => drop(room, me), 60000); // grace period to reconnect
    info(room);
  });
});
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);
module.exports = { collide };
async function start(){
  if(cloud){
    await cloud.ready();
    openOutbox();
    const backlog=[...pending.values()];
    // Limit concurrent replay requests after a long outage.
    for(let i=0;i<Math.min(3,backlog.length);i++){
      void (async()=>{while(backlog.length)await saveEntries(backlog.shift())})();
    }
    console.log("Turso connected. V12 cloud storage ready.");
  }
  await auth.ready();
  await admin.ready();
  setInterval(()=>auth.weekly.roll().catch(()=>console.warn("Weekly Open settlement will retry.")),5000).unref();
  web.listen(process.env.PORT || 8080, process.env.HOST || "0.0.0.0", () => console.log("Golf server on http://" + web.address().address + ":" + web.address().port));
}
start().catch(error=>{
  console.error("Storage setup failed.",error.message);
  process.exit(1);
});
