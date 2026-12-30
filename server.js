// Authoritative game server: serves the game and runs every match. PORT env sets the port.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("./ws-index.cjs");
const sim = require("./sim");
const league=require("./league.cjs");
const ROOT = fs.existsSync(path.join(__dirname,"index.html")) ? __dirname : path.join(__dirname,"..");
const MAX = 12, rooms = new Map();
const HOLE_MS = +process.env.HOLE_MS || 120000, COUNT_MS = +process.env.COUNT_MS || 3000, BREAK_MS = +process.env.BREAK_MS || 6000;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".webmanifest":"application/manifest+json",".png":"image/png",".webp":"image/webp" };

const web = http.createServer((req, res) => {
  let u = req.url.split("?")[0];
  if (u == "/health") return res.end("ok");
  if (u == "/") u = "/index.html";
  if (!/^\/(index\.html|sw\.js|game\.webmanifest|cave(?:960|1672)\.webp|icon(?:192|512)\.png|styles\.css|three\.min\.js|\d\d-[\w-]+\.js|art-\d\.jpg|font-menu\.woff2)$/.test(u)) return res.writeHead(404).end();
  res.setHeader("Cache-Control","no-cache");
  fs.readFile(path.join(ROOT, u), (e, d) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": TYPES[path.extname(u)] }).end(d)));
});

const send = (p, m) => p.ws && p.ws.readyState == 1 && p.ws.send(JSON.stringify(m));
const all = (r, m) => r.players.forEach((p) => send(p, m));
function info(r) {
  // A room can survive a brief interval with everyone offline.
  if (!r.players.get(r.host)?.ws) r.host = [...r.players.values()].find(p => p.ws)?.id || r.host;
  all(r, { t: "room", code: r.code, public: r.public, matched:!!r.match, host: r.host, set: r.set, phase: r.phase,
  players: [...r.players.values()].map((p) => ({ id: p.id, name: p.name, series:p.series||0,tag:p.tag,on: !!p.ws, ready: !!p.ready, sc: p.sc, outcomes:p.outcomes })) });
}
const holeMsg = (r) => ({ t: "hole", now:Date.now(), go:r.go, H: r.H, set: r.set, seed: r.seed, round: r.round, left: Math.max(0, r.end - Math.max(Date.now(), r.go)), wait: Math.max(0, r.go - Date.now()) });

function loadHole(r, i) {
  r.H = i; r.phase = "play"; r.go = Date.now() + COUNT_MS; r.end = r.go + (process.env.HOLE_MS ? HOLE_MS : r.set.seconds*1000);
  r.sim.course(i, r.seed, r.set.course, r.set.limit);
  r.players.forEach((p) => Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: false, outcome:null, moving: false, cup: false, air: false, rest: 0, time: 0, out: 0, shot: { x: 0, z: 0 } }));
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
    league.record(r);
  }
  r.next = Date.now() + BREAK_MS;
  info(r); all(r, { t: "result", H: r.H, last });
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
    b: [...r.players.values()].map((p) => [p.id, f(p.x), f(p.y), f(p.z), f(p.vx), f(p.vy), f(p.vz), p.st, +p.done, +p.moving, p.n, p.k, f(p.h), +p.cup, +p.air, p.time, p.rest, p.shot.x, p.shot.z,p.outcome, f(p.out||0)]) });
}
function step(r, now) {
  if (r.phase == "between" && now >= r.next) return loadHole(r, r.H + 1);
  if (r.phase != "play" || now < r.go) return;
  // Check contacts at 240 Hz when collisions are enabled. Two full-power
  // shots can otherwise cross an entire ball diameter in one server tick.
  const parts=r.set.collide && r.players.size>1 ? 4 : 1;
  for(const p of r.players.values()){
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
  if (now >= r.end || (live.length && live.every((p) => p.done && !p.moving))) finishHole(r);
}
let due = Date.now();
setInterval(() => {
  for (let n = 0; due <= Date.now() && n < 10; n++, due += 1000 / 60) rooms.forEach(room=>step(room,due));
  if (due < Date.now()) due = Date.now();
}, 8);

function drop(r, p) {
  r.players.delete(p.id);
  if (!r.players.size) return rooms.delete(r.code);
  if (r.host == p.id) r.host = ([...r.players.values()].find((q) => q.ws) || r.players.values().next().value).id;
  info(r);
}
const wss = new WebSocketServer({ server: web, maxPayload: 98304 });
let nextId = 1;
wss.on("connection", (ws) => {
  let account=null,lastSave=0,r = null, p = null,tag=crypto.randomBytes(6).toString("hex");
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  ws.on("error", () => {});
  const err = (text, gone) => ws.readyState == 1 && ws.send(JSON.stringify({ t: "error", text, gone }));
  const enter = (room, name) => {
    r = room;
    p = { tag,id: nextId++, token: crypto.randomBytes(12).toString("hex"), name: typeof name == "string" && name.trim() ? name.trim().slice(0, 14) : "Player", ws, ready:false, sc: [], outcomes:[], k: 0 };
    Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: true, moving: false, shot: { x: 0, z: 0 } });
    r.players.set(p.id, p);
    r.host = r.host || p.id;
    send(p, { t: "joined", id: p.id, token: p.token, code: r.code });
    info(r);
  };
  ws.on("message", (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || (p && p.ws !== ws)) return;
    if(m.t==="identity"&&!p&&typeof m.key==="string"&&/^[a-f0-9]{48}$/.test(m.key)){
      account=crypto.createHash("sha256").update(m.key).digest("hex");tag=account.slice(0,12);return;
    }
    if(!p&&account&&m.t==="profile"){
      if(m.action==="store"&&typeof m.data==="string"&&m.data.length<=80000){
        if(Date.now()-lastSave<3000)return err("Please wait before saving again");
        lastSave=Date.now();league.store(account,m.data);
        return ws.send(JSON.stringify({t:"saved11"}))
      }
      if(m.action==="load")return ws.send(JSON.stringify({t:"profile11",data:league.retrieve(account)||null}));
      return
    }
    if(m.t==="standings"){
      if(!Number.isInteger(m.course)||m.course<0||m.course>3||!["ranked","cup"].includes(m.mode))return;
      const tags=Array.isArray(m.friends)?m.friends.slice(0,35):null;
      const rows=league.board(m.course,m.mode,!!m.season).filter(x=>!tags||x.player===tag||tags.includes(x.player)).slice(0,50);
      return ws.send(JSON.stringify({t:"standings",rows,tag,division:league.division(tag)}))
    }
    if(p&&m.t==="emote"&&Number.isInteger(m.index)&&m.index>=0&&m.index<6&&Date.now()-(p.lastEmote||0)>2200){
      p.lastEmote=Date.now();all(r,{t:"emote",name:p.name,index:m.index});return;
    }
    if (m.t == "ping") return ws.send(JSON.stringify({t:"pong",now:Date.now(),sent:m.sent}));
    if (m.t == "list") return ws.send(JSON.stringify({ t: "list", rooms: [...rooms.values()].filter((q) => q.public && q.phase == "lobby" && q.players.size < MAX)
      .map((q) => ({ code: q.code, n: q.players.size, mode:q.set.mode,host: q.players.get(q.host).name })) }));
    if(!r&&m.t==="match11"){
      const div=league.division(tag);
      const lobby=[...rooms.values()].filter(q=>q.match&&q.phase==="lobby"&&q.players.size<4&&Math.abs(q.div-div)<=1&&![...q.players.values()].some(x=>x.tag===tag)).sort((a,b)=>Math.abs(a.div-div)-Math.abs(b.div-div))[0];
      if(lobby)return enter(lobby,m.name);
      m={t:"create",name:m.name,match:true,public:false}
    }
    if (!r && m.t == "create") {
      if (rooms.size >= 200) return err("Server is full");
      let code;
      do code = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[crypto.randomInt(31)]).join(""); while (rooms.has(code));
      const room = { code, public: !!m.public, players: new Map(), phase: "lobby", set: { holes: 9, mode: "stroke", collide: true, course: 0, limit:8, seconds:120 }, sim: sim(), ticks: 0 };
      if(m.match){room.match=true;room.div=league.division(tag);room.set.mode="ranked";room.set.collide=false;room.set.course=new Date().getUTCMonth()%4}
      rooms.set(code, room);
      return enter(room, m.name);
    }
    if (!r && (m.t == "join" || m.t == "resume")) {
      const q = typeof m.code == "string" && rooms.get(m.code.trim().toUpperCase());
      if (!q) return err("Room not found (it may have closed or the server restarted)", true);
      if (m.t == "resume") {
        const old = [...q.players.values()].find((x) => x.token === m.token);
        if (!old) return err("Your place in that room expired", true);
        if (old.ws) old.ws.close(4001, 'Resumed elsewhere');
        r = q; p = old; p.ws = ws; clearTimeout(p.timer);
        send(p, { t: "joined", id: p.id, token: p.token, code: r.code, k: p.k });
        info(r);
        if (r.phase != "lobby") { send(p, holeMsg(r)); snapshot(r); }
        if (r.phase == "between" || r.phase == "end") send(p, { t: "result", H: r.H, last: r.phase == "end" });
        return;
      }
      if (q.phase != "lobby") return err("That match has already started");
      if(q.match&&(q.players.size>=4||Math.abs(q.div-league.division(tag))>1))return err("Outside match bracket");
      if (q.players.size >= MAX) return err("Room is full");
      return enter(q, m.name);
    }
    if (!p) return;
    const host = p.id == r.host;
    if (m.t == "shot") {
      if (m.H !== r.H || m.round !== r.round) return;
      if (!Number.isSafeInteger(m.k) || m.k <= p.k) return;
      p.k = m.k;
      if (r.phase == "play" && Date.now() >= r.go && Date.now() < r.end && !p.done && !p.moving && Number.isFinite(m.a) && Number.isFinite(m.pw) && m.pw >= 0.04 && m.pw <= 1) {
        p.n = 0; p.time = 0; r.sim.hit(p, m.a, m.pw);
      }
    } else if(m.t==="ready" && !host && (r.phase==="lobby" || r.phase==="end")){
      p.ready=m.ready===true;
      info(r);
    } else if (m.t === "set" && host && r.phase === "lobby") {
      const allowed=(choices,value,previous)=>choices.includes(value)?value:previous;
      if(r.match)return err("Matched competition rules are fixed");
      r.set = {...r.set,second:allowed([0,1,2,3],m.second,r.set.second), collide:typeof m.collide==="boolean"?m.collide:r.set.collide,
        mode:allowed(["stroke","ranked","cup"],m.mode,r.set.mode),course:allowed([0,1,2,3],m.course,r.set.course),
        limit:allowed([6,8,10,12],m.limit,r.set.limit),
        seconds:allowed([60,90,120,180],m.seconds,r.set.seconds)};
      if(r.set.mode!=="stroke")Object.assign(r.set,{collide:false,limit:8,seconds:120});
      r.players.forEach(q=>q.ready=false);
      info(r);
    } else if (m.t == "start" && host && (r.phase == "lobby" || r.phase == "end")) {
      if([...r.players.values()].some(q=>q.ws && q!==p && !q.ready)) return err("Waiting for players to ready up");
      if(r.set.mode==="cup"){
        if(r.phase==="lobby"||r.leg===2){r.leg=1;r.players.forEach(p=>p.series=0)}
        else {r.leg=2;r.set.course=r.set.second??(r.set.course+1)%4}
        r.set.leg=r.leg;
      }else r.set.leg=0;
      r.round = (r.round || 0) + 1;
      r.seed = 0;
      r.players.forEach((x) => { x.sc = []; x.outcomes=[]; x.ready=false; });
      loadHole(r, 0);
    } else if (m.t == "lobby" && host && r.phase == "end") {
      r.phase = "lobby";r.leg=0;r.set.leg=0; r.players.forEach(x=>{x.sc=[];x.outcomes=[];x.ready=false;}); info(r);
    } else if (m.t == "leave") { drop(r, p); r = p = null; }
  });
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
web.listen(process.env.PORT || 8080, process.env.HOST || "0.0.0.0", () => console.log("Golf server on http://" + web.address().address + ":" + web.address().port));
