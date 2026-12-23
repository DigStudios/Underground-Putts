// Authoritative game server: serves the game and runs every match. PORT env sets the port.
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { WebSocketServer } = require("ws");
const sim = require("./sim");
const ROOT = path.join(__dirname, ".."), MAX = 12, rooms = new Map();
const HOLE_MS = +process.env.HOLE_MS, COUNT_MS = +process.env.COUNT_MS || 3000, BREAK_MS = +process.env.BREAK_MS || 6000;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

const web = http.createServer((req, res) => {
  let u = req.url.split("?")[0];
  if (u == "/health") return res.end("ok");
  if (u == "/") u = "/index.html";
  if (!/^\/(index\.html|(js|css)\/[\w.-]+)$/.test(u)) return res.writeHead(404).end();
  fs.readFile(path.join(ROOT, u), (e, d) => (e ? res.writeHead(404).end() : res.writeHead(200, { "Content-Type": TYPES[path.extname(u)] }).end(d)));
});

const send = (p, m) => p.ws && p.ws.readyState == 1 && p.ws.send(JSON.stringify(m));
function all(r, m) {
  // Encode each broadcast once. Drop intermediate positions for slow receivers.
  const payload = JSON.stringify(m);
  for(const { ws } of r.players.values()) {
    if(ws?.readyState !== 1) continue;
    if(m.t === "s" && r.phase === "play" && ws.bufferedAmount > 65536) continue;
    ws.send(payload);
  }
}
function rules(sim, before, request) {
  const s = {...before};
  if(Number.isInteger(request.course) && request.course >= 0 && request.course < (sim.courseCount ?? 1)) s.course = request.course;
  if(typeof request.collide === "boolean") s.collide = request.collide;
  if([4,6,8,10,12].includes(request.limit)) s.limit = request.limit;
  if([45,60,90,120,180,240].includes(request.duration)) s.duration = request.duration;
  if(["both","roll","lob"].includes(request.shots)) s.shots = request.shots;
  if(["stroke","speed","party"].includes(request.mode)) s.mode = request.mode;
  if(s.mode!=="party") s.modifier="none";
  else if(["none","turbo","ice"].includes(request.modifier)) s.modifier=request.modifier;
  else if(before.mode!=="party") s.modifier="turbo";
  return s;
}
const defaults = { holes:9, course:0, limit:8, duration:120, shots:"both", mode:"stroke", modifier:"none", collide:true };
const openRoom = r => r.public && r.phase === "lobby" && r.players.size < MAX && r.players.get(r.host)?.ws;
function info(r) {
  // A room can survive a brief interval with everyone offline.
  if (!r.players.get(r.host)?.ws) r.host = [...r.players.values()].find(p => p.ws)?.id || r.host;
  all(r, { t: "room", code: r.code, public: r.public, host: r.host, set: r.set, phase: r.phase,
  players: [...r.players.values()].map((p) => ({ id: p.id, name: p.name, on: !!p.ws, sc: p.sc, ready: !!p.ready })) });
}
const holeMsg = (r) => ({ t: "hole", H: r.H, set: r.set, seed: r.seed, round: r.round, left: Math.max(0, r.end - Math.max(Date.now(), r.go)), wait: Math.max(0, r.go - Date.now()) });

function loadHole(r, i) {
  r.H = i; r.phase = "play"; r.go = Date.now() + COUNT_MS;
  r.end = r.go + (HOLE_MS > 0 ? HOLE_MS : r.set.duration * 1000);
  r.ticks = 0;
  r.sim.course(i, r.seed, r.set.course, r.set);
  r.players.forEach((p) => Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, st: 0, n: 0, done: false, moving: false, cup: false, air: false, rest: 0, time: 0, shot: { x: 0, z: 0 } }));
  let k = 0; // spread the balls out on the tee, two rows of six
  r.players.forEach((p) => { p.x = (k % 6 - (Math.min(r.players.size, 6) - 1) / 2) * .4; p.z = Math.floor(k / 6) * .36; p.shot = { x: p.x, z: p.z }; p.still = p.time0 = 0; p.ready = false; k++; });
  info(r); all(r, holeMsg(r));
}
function finishHole(r) {
  r.phase = "between";
  r.players.forEach((p) => {
    p.sc[r.H] = r.set.mode==="speed" ? speedScore(r,p,true) : p.done ? p.st : r.set.limit;
    p.moving = false;
  });
  snapshot(r);
  const last = r.H >= r.set.holes - 1;
  if (last) r.phase = "end";
  r.next = Date.now() + BREAK_MS;
  info(r); all(r, { t: "result", H: r.H, last });
}
// Times are integer tenths of a second. A picked-up ball did not reach
// cup depth, so intentionally burning strokes cannot beat an actual finish.
function speedScore(r,p,final=false){
  const limit=Math.ceil((r.end-r.go)/100);
  if((final || p.done) && !(p.done && p.y < -r.sim.BALL)) return limit;
  return Math.min(limit,p.time0);
}
// Equal-mass sphere contacts. Resolve penetration separately from the
// normal impulse so repeated ticks don't add energy to separating balls.
function collide(r) {
  const balls=[...r.players.values()].filter(p=>!p.done && !p.cup && p.st>0);
  const diameter=r.sim.BALL*2;
  for(let i=0;i<balls.length;i++) for(let j=i+1;j<balls.length;j++){
    const a=balls[i], b=balls[j];
    if(!a.moving && !b.moving) continue;
    // Players share the launch spot. Let the first ball clear the tee.
    if(a.shot && b.shot && a.st===1 && b.st===1 && Math.hypot(a.x,a.z)<1.1 && Math.hypot(b.x,b.z)<1.1) continue;
    const dx=b.x-a.x,dz=b.z-a.z;
    if(Math.abs(dx)>=diameter || Math.abs(dz)>=diameter)continue;
    const dy=(b.y||0)-(a.y||0)+r.sim.height(b.x,b.z)-r.sim.height(a.x,a.z);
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
  all(r, { t: "s", now: Date.now(), H: r.H, round:r.round, tick:r.ticks, left: Math.max(0, r.end - Math.max(Date.now(), r.go)),
    b: [...r.players.values()].map((p) => [p.id, f(p.x), f(p.y), f(p.z), f(p.vx), f(p.vy), f(p.vz), p.st, +p.done, +p.moving, p.n, p.k, f(p.h), +p.cup, +p.air, f(p.time), f(p.rest), f(p.shot.x), f(p.shot.z), f(p.still), r.set.mode==="speed"?speedScore(r,p):0]) });
}
function step(r) {
  const now = Date.now();
  if (r.phase == "between" && now >= r.next) return loadHole(r, r.H + 1);
  if (r.phase != "play" || now < r.go) return;
  // Check contacts at 240 Hz when collisions are enabled. Two full-power
  // shots can otherwise cross an entire ball diameter in one server tick.
  const parts=r.set.collide && r.players.size>1 ? 4 : 1;
  let motion = false;
  for(const p of r.players.values()){
    if(!p.done && r.set.mode==="speed") p.time0=Math.ceil((now-r.go)/100);
    if(p.moving) { p.n++; motion=true; }
  }
  for(let i=0;i<parts;i++){
    let active=false;
    for(const p of r.players.values()) if(p.moving) {
      // All balls in this slice see exactly the same obstacle transforms.
      r.sim.step(p,12/parts,(r.ticks+i/parts)/60);
      active=true;
    }
    if(active && parts>1) collide(r);
  }
  r.ticks++;
  if (r.ticks===1 || r.ticks%(motion?2:10)===0 || (r.motion && !motion)) snapshot(r);
  r.motion=motion;
  // a disconnected player never holds up the others
  const live = [...r.players.values()].filter((p) => p.ws);
  if (now >= r.end || (live.length && live.every((p) => p.done && !p.moving))) finishHole(r);
}
let due = Date.now();
setInterval(() => {
  for (let n = 0; due <= Date.now() && n < 10; n++, due += 1000 / 60) rooms.forEach(step);
  if (due < Date.now()) due = Date.now();
}, 8);

function drop(r, p) {
  r.players.delete(p.id);
  if (!r.players.size) return rooms.delete(r.code);
  if (r.host == p.id) r.host = ([...r.players.values()].find((q) => q.ws) || r.players.values().next().value).id;
  info(r);
}
const wss = new WebSocketServer({ server: web, maxPayload: 1024 });
let nextId = 1;
wss.on("connection", (ws) => {
  let r = null, p = null;
  ws.alive = true;
  ws.on("pong", () => (ws.alive = true));
  ws.on("error", () => {});
  const err = (text, gone) => ws.readyState == 1 && ws.send(JSON.stringify({ t: "error", text, gone }));
  const enter = (room, name) => {
    r = room;
    p = { id: nextId++, token: crypto.randomBytes(12).toString("hex"), name: typeof name == "string" && name.trim() ? name.trim().slice(0, 14) : "Player", ws, sc: [], k: 0 };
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
    if (m.t == "ping") return ws.send('{"t":"pong"}');
    if (m.t == "list") return ws.send(JSON.stringify({ t: "list", rooms: [...rooms.values()].filter(openRoom)
      .map((q) => ({ code: q.code, n: q.players.size, host: q.players.get(q.host).name, course:q.set.course, mode:q.set.mode })) }));
    if (!r && (m.t === "create" || m.t === "quick")) {
      if(m.t === "quick") {
        const match=[...rooms.values()].filter(openRoom).sort((a,b)=>b.players.size-a.players.size)[0];
        if(match) return enter(match,m.name);
      }
      if (rooms.size >= 200) return err("Server is full");
      let code;
      do code = Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[crypto.randomInt(31)]).join(""); while (rooms.has(code));
      const engine=sim();
      const room = { code, public: m.t==="quick" || !!m.public, players: new Map(), phase: "lobby", set: rules(engine,defaults,m), sim: engine, ticks: 0 };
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
      if (q.players.size >= MAX) return err("Room is full");
      return enter(q, m.name);
    }
    if (!p) return;
    const host = p.id == r.host;
    if (m.t == "shot") {
      if (m.H !== r.H || m.round !== r.round) return;
      if (!Number.isSafeInteger(m.k) || m.k <= p.k) return;
      p.k = m.k;
      const type=m.type ?? "roll";
      if (r.phase === "play" && Date.now() >= r.go && Date.now() < r.end && !p.done && !p.moving && p.st<r.set.limit &&
          (type==="roll" || type==="lob") && (r.set.shots==="both" || type===r.set.shots) &&
          Number.isFinite(m.a) && Number.isFinite(m.pw) && m.pw >= 0.04 && m.pw <= 1) {
        p.n = 0; p.time = 0; r.sim.hit(p, m.a, m.pw, type);
      }
    } else if (m.t == "set" && host && r.phase == "lobby") {
      const updated=rules(r.sim,r.set,m);
      if(JSON.stringify(r.set)!==JSON.stringify(updated)){
        r.set=updated;
        r.players.forEach(q=>q.ready=false);
      }
      info(r);
    } else if (m.t === "ready" && !host && r.phase === "lobby") {
      p.ready=m.ready===true;
      info(r);
    } else if (m.t == "start" && host && (r.phase == "lobby" || r.phase == "end")) {
      if(r.phase==="lobby" && [...r.players.values()].some(q=>q!==p && q.ws && !q.ready)) return err("Waiting for golfers to ready up");
      r.round = (r.round || 0) + 1;
      r.seed = 0;
      r.players.forEach((x) => { x.sc = []; });
      loadHole(r, 0);
    } else if (m.t == "lobby" && host && r.phase == "end") {
      r.phase = "lobby"; r.players.forEach((x) => (x.sc = [])); info(r);
    } else if (m.t == "leave") { drop(r, p); r = p = null; }
  });
  ws.on("close", () => {
    if (!p || p.ws !== ws) return;
    const room = r, me = p;
    me.ws = null; me.ready = false;
    me.timer = setTimeout(() => drop(room, me), 60000); // grace period to reconnect
    info(room);
  });
});
setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);
module.exports = { collide };
web.listen(process.env.PORT || 8080, process.env.HOST || "0.0.0.0", () => console.log("Golf server on http://" + web.address().address + ":" + web.address().port));
