// 26-multiplayer.js - Online play: lobby, prediction of your ball, interpolation of everyone else's
const net = { on: false, ws: null, id: 0, room: null, me: null, buf: [], off: null, goAt: 0, left: 0, acc: 0, spec: 0, seen: 0, sess: null };
const URL_WS = location.protocol.startsWith("http") ? location.origin.replace(/^http/, "ws") : "ws://localhost:8080";
const soloPhysics = physics, soloNext = nextTurn, netTick = tick;
let stepping = false;
physics = (dt) => (!net.on || stepping) && soloPhysics(dt);
nextTurn = () => (net.on ? net.me && (net.me.moving = false) : soloNext());

const box = document.createElement("div");
box.id = "netBox"; box.className = "ov"; box.hidden = true;
box.innerHTML = '<div class="card"></div>';
const countdown = document.createElement("div");
countdown.style.cssText = "position:fixed;top:30%;left:0;right:0;text-align:center;z-index:11;pointer-events:none;font:800 22px system-ui;text-shadow:0 2px 4px #000";
document.body.append(box, countdown);
function netView(h) { box.firstChild.innerHTML = h; box.hidden = false; }
const out = (m) => net.ws && net.ws.readyState == 1 && net.ws.send(JSON.stringify(m));
const onlineName = () => (setupList[0] && setupList[0].name) || "Player";
const onlineModes={stroke:"Classic",speed:"Speed",party:"Party"};

function connect(first) {
  clearTimeout(net.retry);
  if (net.ws?.readyState === 1) return first && out(first);
  net.pending = first;
  if (net.ws?.readyState === 0) return;
  const ws = net.ws = new WebSocket(URL_WS);
  net.seen = Date.now();
  ws.onopen = () => {
    if (ws !== net.ws) return;
    net.seen = Date.now(); net.off = null;
    out(net.sess ? { t: "resume", ...net.sess } : net.pending || { t: "list" });
    net.pending = null;
  };
  ws.onmessage = (e) => {
    if (ws !== net.ws) return;
    net.seen = Date.now();
    onMsg(JSON.parse(e.data));
  };
  ws.onclose = (e) => {
    if (ws !== net.ws) return;
    net.ws = null;
    if (e.code === 4001) { quit(); return toast("Match continued in another tab"); }
    if (net.sess) {
      resetControls();
      if (net.on) state = "watch";
      $("panel").hidden = true;
      netView('<h2>Reconnecting…</h2><button data-a="close">Leave</button>');
      net.retry = setTimeout(() => connect(), 1500);
    } else if (!box.hidden) netView('<h2>Cannot reach the server</h2><p>It may be waking up. Try again in a minute.</p><button data-a="home">Retry</button><button data-a="close">Back</button>');
  };
}
setInterval(() => {
  out({ t: "ping" });
  if (net.ws && Date.now() - net.seen > (net.ws.readyState === 0 ? 45000 : 10000)) {
    const ws = net.ws;
    ws.close();
    ws.onclose({}); // a sleeping mobile connection can stall during close
  }
}, 3000);

function home() {
  $("setup").hidden = true;
  netView(`<h2>Play online</h2><p>Join an open lobby or host a new game for up to 12 golfers.</p>
  <button class="go" data-a="quick">Quick match</button>
  <div class="row"><button data-a="priv">Host private</button><button data-a="pub">Host public</button></div>
  <div class="row"><input id="jc" aria-label="Room code" autocapitalize="characters" autocomplete="off" placeholder="Room code" maxlength="5"><button data-a="join">Join</button></div>
  <h2>Public lobbies</h2><div id="rl"><p>Connecting…</p></div><div class="row"><button data-a="home">Refresh</button><button data-a="close">Back</button></div>`);
  $("jc").onkeydown=e=>{if(e.key==="Enter") box.querySelector("[data-a=join]").click();};
  connect({ t: "list" });
}
function lobbyView() {
  const R = net.room, s = R.set, host = R.host == net.id, dis = host ? "" : "disabled";
  const ready=R.players.find(p=>p.id===net.id)?.ready;
  const waiting=R.players.filter(p=>p.id!==R.host && p.on && !p.ready).length;
  const course=COURSES[s.course];
  const field=(key,label,items)=>`<label>${label}<select data-rule="${key}" ${dis}>${items.map(i=>{
    const [v,text]=Array.isArray(i)?i:[i,i];
    return `<option value="${v}" ${v===s[key]?"selected":""}>${text}</option>`;
  }).join("")}</select></label>`;
  if(typeof previewCourse==="function" && net.preview!==s.course){previewCourse(s.course); net.preview=s.course;}
  netView(`<h2>Room ${R.code}</h2><p>${R.public ? "Public" : "Private"} · ${R.players.length}/12</p>
  <div class="roomRoster">${R.players.map(p=>`<div><b>${esc(p.name)}${p.id===net.id?" · You":""}</b> · ${!p.on?"Reconnecting":p.id===R.host?"Host":p.ready?"Ready":"Waiting"}</div>`).join("")}</div>
  <div class="row"><button data-a="copy">Copy invite</button>${navigator.share ? '<button data-a="share">Share</button>' : ""}</div>
  <div class="courseName"><b>${course.difficulty}</b><span>9 holes · Par ${course.holes.reduce((a,h)=>a+h.par,0)}</span></div>
  <div class="roomRules">
  ${field("course","Course",COURSES.map((c,i)=>[i,c.name]))}
  ${field("mode","Game",Object.entries(onlineModes))}
  ${field("limit","Strokes",[4,6,8,10,12])}
  ${field("duration","Time per hole",[45,60,90,120,180,240].map(n=>[n,n+" s"]))}
  ${field("shots","Shot types",[["both","Roll + Lob"],["roll","Roll"],["lob","Lob"]])}
  ${s.mode==="party"?field("modifier","Modifier",[["turbo","Turbo"],["ice","Ice"],["none","None"]]):""}
  <label><input type="checkbox" id="sc" data-rule="collide" style="width:auto" ${s.collide ? "checked" : ""} ${dis}> Ball collisions</label></div>
  <p>${s.mode==="speed"?"Lowest total time wins. Unfinished holes cost the full time.":"Fewest strokes wins."}
  ${s.modifier==="turbo"?"Turbo adds 18% launch speed.":s.modifier==="ice"?"Ice cuts rolling resistance by 40%.":""}</p>
  ${host ? `<button class="go" data-a="start" ${waiting?"disabled":""}>${waiting?"Waiting for "+waiting:"Start match"}</button>` : `<button class="go" data-a="ready">${ready?"Ready ✓ · Undo":"Ready up"}</button>`}
  <button data-a="leave">Leave</button>`);
  for(const el of box.querySelectorAll("[data-rule]")) el.onchange=()=>{
    const k=el.dataset.rule;
    out({t:"set",[k]:el.type==="checkbox"?el.checked:typeof s[k]==="number"?+el.value:el.value});
  };
}
box.onclick = (e) => {
  const a = e.target.dataset.a, code = e.target.dataset.code;
  if (code) connect({ t: "join", code, name: onlineName() });
  else if (a == "pub" || a == "priv" || a == "quick") connect({ t: a==="quick"?"quick":"create", public: a == "pub", course: courseIndex, name: onlineName() });
  else if (a === "ready") out({t:"ready",ready:!net.room.players.find(p=>p.id===net.id).ready});
  else if (a == "join") connect({ t: "join", code: $("jc").value.trim(), name: onlineName() });
  else if (a == "home") home();
  else if (a == "start") out({ t: "start" });
  else if (a == "close") quit();
  else if (a == "copy" || a == "share") sendInvite(net.room.code, a == "share");
  else if (a == "leave") leave();
};
function clearBalls() { P.forEach((p) => p.g && disposeTree(p.g)); P = []; }
function quit() {
  clearTimeout(net.retry); net.ws?.close(); net.ws = null; net.pending = null;
  charging = false; pw = 0; box.hidden = true;
  resetControls();
  net.on = false; net.sess = net.room = net.me = net.preview = null; net.buf=[]; keep(null);
  matchRules=defaultRules();
  clearBalls(); countdown.textContent = ""; $("panel").hidden = true;
  $("hud").hidden = $("lb").hidden = $("ctl").hidden = true;
  showSetup();
}
function leave() { out({ t: "leave" }); quit(); }

function tag(text) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const x = c.getContext("2d"); x.font = "700 34px sans-serif"; x.textAlign = "center"; x.lineWidth = 6;
  x.strokeText(text, 128, 44,244); x.fillStyle = "#fff"; x.fillText(text, 128, 44,244);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  s.scale.set(0.9, 0.23, 1); s.position.y = 0.4;
  return s;
}
function sync() { // ball list always matches the room's player list
  P.forEach(p => {
    if (!net.room.players.some(q => q.id === p.id)) disposeTree(p.g);
  });
  P = net.room.players.map((q) => {
    let p = P.find((x) => x.id == q.id);
    if (!p) {
      p = { id: q.id, name: q.name, col: COL[(q.id-1)%COL.length], tr: "none", h: 0, x: 0, y: 0, z: 0, st: 0, th: 0, n: 0, k: 0, done: false, moving: false, hist: [], ox: 0, oz: 0, g: ball(COL[(q.id-1)%COL.length], "classic") };
      if (q.id != net.id) p.g.add(tag(q.name));
      scene.add(p.g);
    }
    p.sc = q.sc.slice(); p.connected = q.on;
    return p;
  });
  net.me = P.find((p) => p.id == net.id);
  net.board = null; turn = P.indexOf(net.me);
}
function onMsg(m) {
  if (!net.sess && ["room", "hole", "result", "s"].includes(m.t)) return;
  if (m.t == "s") return onSnap(m);
  if (m.t == "list" && $("rl")) $("rl").innerHTML = m.rooms.map((r) => `<button data-code="${r.code}">${esc(r.host)} · ${COURSES[r.course].name} · ${onlineModes[r.mode]} · ${r.n}/12</button>`).join("") || "<p>No open games. Quick match will open a new public lobby.</p>";
  if (m.t == "joined") { net.id = m.id; net.sess = { code: m.code, token: m.token }; net.lastK = m.k || 0; keep(net.sess); }
  if (m.t == "error") {
    if (m.gone && net.sess) { quit(); home(); }
    toast(m.text, 3500);
  }
  if (m.t == "room") {
    net.room = m;
    $("setup").hidden = true;
    if (net.on && m.phase !== "lobby") sync();
    if (m.phase == "lobby") { if (net.on) { net.on = false; clearBalls(); countdown.textContent = ""; $("panel").hidden = true; state = "menu"; $("intro").hidden=true; $("hud").hidden = $("lb").hidden = $("ctl").hidden = true; } lobbyView(); }
    else if (net.on && m.phase == "end" && !$("panel").hidden) results(true);
  }
  if (m.t == "hole") {
    net.on = true; net.round = m.round; net.left = m.left; net.spec = 0; net.shown = null;
    resetControls(); box.hidden = true; $("panel").hidden = true;
    clearBalls(); H = m.H; N = m.set.holes;
    net.preview=null; net.buf=[]; net.goAt=performance.now()+m.wait; net.acc=0;
    selectCourse(m.set.course); matchRules=m.set; setShotType("roll");
    hole = mkHole(H); build(hole); sync();
    net.me.k = net.lastK || 0;
    P.forEach((q, i) => { q.x = (i % 6 - (Math.min(P.length, 6) - 1) / 2) * .4; q.z = Math.floor(i / 6) * .36; q.ox = q.oz = 0; });
    turn = P.indexOf(net.me); state = "watch"; aim = camHead = ang(net.me);
    hud(); $("setup").hidden = true; $("lb").hidden = $("hud").hidden = $("ctl").hidden = false;
  }
  if(m.t==="result"){playResult(m.last);results(m.last);}
}
function results(last) {
  resetControls(); state = "watch"; countdown.textContent = "";
  const host = net.room.host == net.id;
  $("pc").innerHTML = (last ? `<h2>${COURSES[courseIndex].name} complete</h2>` : holeTitle()) + card(P) +
    (!last ? "<p>Next hole starts shortly…</p>" : host ? '<button class="go" data-n="start">Rematch</button><button data-n="lobby">Return to lobby</button>' : "<p>Waiting for the host…</p>") +
    '<button data-n="leave">Leave</button>';
  $("panel").hidden = false;
  $("pc").querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => (b.dataset.n == "leave" ? leave() : out({ t: b.dataset.n }))));
}
function adopt(p, s) { // take the server's state and ease the visible jump away
  p.ox += p.x - s.x; p.oz += p.z - s.z;
  Object.assign(p, s, { hist: [] });
}
function onSnap(m) {
  if (!net.on || m.H !== H || m.round!==net.round) return;
  const off = m.now - performance.now();
  net.off = net.off == null || off > net.off ? off : net.off - 0.5;
  net.left = m.left;
  net.simAt=m.tick/60; net.frameAt=m.now;
  if(m.tick>0)net.goAt=0;
  const map = {};
  for (const [id, x, y, z, vx, vy, vz, st, done, moving, n, k, h, cup, air, time, rest, sx, sz, still, elapsed] of m.b) {
    const p = P.find((q) => q.id == id), s = { x, y, z, vx, vy, vz, st, done: !!done, moving: !!moving, n, h, cup: !!cup, air: !!air, time, rest, still };
    if (!p) continue;
    p.elapsed=elapsed;
    map[id] = s;
    if (p != net.me) { if (s.done && !p.done) toast(p.name + " finished", 1200); p.st = st; p.done = !!done; p.moving = !!moving; continue; }
    if (k < p.k && net.buf.length && net.room.phase === "play") continue;
    if (!net.buf.length) net.lastK = p.k = k;
    p.serverMoving = s.moving;
    p.serverDone = s.done;
    p.serverSt = s.st;
    const at = p.hist[n%120];
    const good = at && at[0]===n && Math.hypot(at[1] - x, at[2] - z, at[3] - y) < 0.04 &&
      Math.hypot(at[4] - vx, at[5] - vy, at[6] - vz) < 0.1 && at[7] === st && at[8]===s.done;
    if (!s.moving || !good || !p.moving) {
      if (!net.buf.length) {
        aim = camHead = s.moving ? h : ang(s);
        p.x = x; p.z = z;
      }
      adopt(p, s);
      shot = { x: sx ?? x, z: sz ?? z };
    }
  }
  net.buf.push({ now: m.now, map });
  if (net.buf.length > 30) net.buf.shift();
}
function interpolate() {
  const t = performance.now() + net.off - 85, B = net.buf;
  if (!B.length) return;
  let i = B.length - 1;
  while (i > 0 && B[i].now > t) i--;
  const a = B[i], b = B[i + 1] || a, f = b.now === a.now ? 0 : Math.max(0, Math.min(1, (t - a.now) / (b.now - a.now)));
  P.forEach((p) => {
    const u = a.map[p.id], v = b.map[p.id] || u;
    if (p == net.me || !u) return;
    const jump = Math.hypot(v.x - u.x, v.z - u.z) > 1 ? Math.round(f) : f;
    p.x = u.x + (v.x - u.x) * jump; p.z = u.z + (v.z - u.z) * jump; p.y = u.y + (v.y - u.y) * f; p.h = v.h; p.vx=v.vx; p.vz=v.vz; p.cup=v.cup; p.air=v.air;
  });
}
function predict(dt) {
  const p = net.me;
  // Derive world phase from the server's fixed-step clock, including while
  // nobody is moving. Never run a second independent timer for obstacles.
  const elapsed=net.buf.length && net.goAt<=performance.now()
    ? net.simAt+Math.max(0,Math.min(.25,(performance.now()+net.off-net.frameAt)/1000)) : 0;
  for (net.acc += dt; net.acc >= 1 / 60; net.acc -= 1 / 60) {
    if (!p.moving) continue;
    const was = turn; turn = P.indexOf(p); vx = p.vx; vy = p.vy; vz = p.vz; stepping = true;
    hole.elapsed=Math.max(0,elapsed-net.acc);
    for (let i = 0; i < 12 && p.moving; i++) {physics(STEP); hole.elapsed+=STEP;}
    stepping = false; turn = was; p.vx = vx; p.vy = vy; p.vz = vz;
    p.n++;
    p.hist[p.n%120] = [p.n, p.x, p.z, p.y, vx, vy, vz, p.st, p.done];
  }
  hole.elapsed=elapsed;
  const ease=Math.exp(-dt*13);
  p.ox *= ease; p.oz *= ease;
  if (Math.hypot(p.ox, p.oz) > 1) p.ox = p.oz = 0;
}
// Capture the input at release, before a snapshot or another pointer can change it.
const localRelease = release;
release = function () {
  if (!net.on) return localRelease();
  const p = net.me;
  if (state !== "aim" || net.ws?.readyState !== 1 || p.serverMoving || p.serverDone || P[turn] !== p || net.room.phase !== "play") {
    charging = false; pw = 0; return;
  }
  const input = { t: "shot", round: net.round, H, a: aim, pw, type: shotType };
  localRelease();
  if (state !== "roll") return;
  Object.assign(p, { moving: true, serverMoving: true, n: 0, hist: [], vx, vy, vz });
  net.lastK = ++p.k;
  out({ ...input, k: p.k });
  pw = 0;
};
function updateBoard(watching) {
  const seconds = Math.ceil(net.left / 1000);
  const key = [seconds, watching, ...P.map(p => (p.serverSt ?? p.st) * 2 + +(p.serverDone ?? p.done)), ...P.map(p=>p.elapsed)].join();
  if (key === net.board) return;
  net.board = key;
  liveBoard(P.map(q=>({name:q.name+(q.connected?"":" (offline)"),sc:q.sc,st:q.serverSt??q.st,elapsed:q.elapsed??0,done:q.serverDone??q.done,me:q===net.me})),` · ⏱ ${seconds}s${watching?" · tap to switch":""}`);
}
tick = function (dt) {
  if (!net.on || !net.me) return netTick(dt);
  if (!box.hidden || net.room.phase !== "play"){if(rolling)rolling.g.setTargetAtTime(0,AC.currentTime,.06);return;}
  const p = net.me, wait = net.goAt - performance.now();
  predict(dt);
  interpolate();
  const watching = p.serverDone && !p.serverMoving;
  let who = p;
  if (watching) {
    const rest = P.filter((q) => q !== p && !q.done && q.connected);
    if (rest.length) { who = rest[net.spec % rest.length]; aim = who.h; }
  }
  turn = P.indexOf(who);
  const next = watching || wait > 0 || !net.buf.length ? "watch" : p.serverMoving ? "roll" : "aim";
  if (next !== state) {
    if (next === "aim") aim = ang(p);
    cancelShot(); state = next;
  }
  const shown = [who.id, who.st, state].join();
  if (net.shown !== shown) { net.shown = shown; hud(); }
  const label = wait > 0 && !reveal ? String(Math.ceil(wait / 1000)) : "";
  if (countdown.textContent !== label) countdown.textContent = label;
  updateBoard(watching);
  if(!$("panel").hidden)updateRoute();
  // draw own ball with the smoothing offset, then restore the true position
  const x = p.x, z = p.z;
  p.x += p.ox; p.z += p.oz;
  netTick(dt);
  p.x = x; p.z = z;
};
$("lb").onclick = () => net.spec++;
addEventListener("keydown", (e) => { if (e.key == "Tab" && net.on && $("panel").hidden) { e.preventDefault(); net.spec++; } });
$("playOnline").onclick = () => { takeName(); home(); };
function keep(s) {
  try {
    if (s) sessionStorage.setItem("golfRoom", JSON.stringify(s));
    else sessionStorage.removeItem("golfRoom");
  } catch (e) {}
}
addEventListener("load", () => {
  if (!renderer) return;
  $("lb").style.pointerEvents = "auto";
  try { net.sess = JSON.parse(sessionStorage.getItem("golfRoom")); } catch (e) {}
  if (inviteCode() && inviteCode() !== net.sess?.code) { net.sess = null; keep(null); }
  if (net.sess) {
    if (inviteCode()) history.replaceState(null, "", location.pathname + location.search);
    $("setup").hidden = true;
    netView('<h2>Rejoining your match…</h2><button data-a="close">Cancel</button>');
    connect();
  } else if (inviteCode()) {
    toast("Joining room " + inviteCode()); joinInvite();
  }
});
