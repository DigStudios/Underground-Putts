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
function netView(h,isHome=false){
  box.classList.toggle("onlineHome",isHome);
  box.firstChild.className=isHome?"onlineScreen":"card";
  box.firstChild.innerHTML=h;
  box.firstChild.scrollTop=0;
  box.hidden=false;
}
const out = (m) => net.ws && net.ws.readyState == 1 && net.ws.send(JSON.stringify(m));
const onlineName = () => (setupList[0] && setupList[0].name) || "Player";

function connect(first) {
  clearTimeout(net.retry);
  if (net.ws?.readyState === 1) return first && out(first);
  net.pending = first;
  if (net.ws?.readyState === 0) return;
  const ws = net.ws = new WebSocket(URL_WS);
  net.seen = Date.now();
  ws.onopen = () => {
    if (ws !== net.ws) return;
    net.seen = Date.now(); net.off = null; net.rtt=Infinity;
    out({t:"identity",key:leagueKey()});
    out({t:"ping",sent:performance.now()});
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
      net.retry = setTimeout(() => connect(), Math.min(8000,750*2**Math.min(4,net.failed=(net.failed||0)+1)));
    } else if (!box.hidden) netView('<h2>Cannot reach the server</h2><p>For local multiplayer, start the Node server from the extracted V12 folder and open its address in your browser. Hosted rooms may need a moment to wake up.</p><button data-a="home">Retry</button><button data-a="close">Back</button>');
  };
}
setInterval(() => {
  out({ t: "ping", sent:performance.now() });
  if (net.ws && Date.now() - net.seen > (net.ws.readyState === 0 ? 45000 : 10000)) {
    const ws = net.ws;
    ws.close();
    ws.onclose({}); // a sleeping mobile connection can stall during close
  }
}, 3000);

// This view uses the existing connection, room codes and league account.
function home() {
  $("setup").hidden=true;
  $("toast").style.opacity=0;
  netView(`
    <svg width="0" height="0" style="position:absolute"><defs>
<symbol id="people" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="4"/><path d="M1 20v-2c0-7 16-7 16 0v2ZM15 5c6-1 6 8 0 7q3-3 0-7M17 14q6 0 6 5v1h-4q1-3-2-6"/></symbol>
<symbol id="sync" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M21 10a9 9 0 0 0-16-4L3 9m0-6v6h6M3 14a9 9 0 0 0 16 4l2-3m0 6v-6h-6"/></symbol>
<symbol id="rank" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21V10h6v11ZM9 21V3h6v18ZM17 21v-8h6v8Z"/></symbol>
<symbol id="cloud" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18a5 5 0 1 1 .3-10A6.1 6.1 0 0 1 18 9a4.6 4.6 0 0 1 0 9M12 21V11m-4 4 4-4 4 4"/></symbol>
</defs></svg>
    <div id="onlineLayout">
    <header>
      <button class="back" data-a="close"><svg><use href="#arrow"/></svg>Back</button>
      <h1 aria-label="Play online"><span>PLAY</span><span>ONLINE</span></h1>
      <img alt="Underground Putt">
    </header>
    <div id="onlinePlay"><section id="onlineActions" aria-label="Play options">
      <button class="action find" data-a="match"><span class="inside"><span class="shine"></span>
        <svg aria-hidden="true" class="badge" viewBox="0 0 180 122">
<defs><pattern id="netCheck" width="19" height="19" patternUnits="userSpaceOnUse"><rect width="19" height="19" fill="#fff3cd"/><path fill="#361d38" d="M0 0h9.5v9.5H0zM9.5 9.5H19V19H9.5z"/></pattern>
<g id="netFlag"><path d="M56 19 120 104" stroke="#561b15" stroke-width="11"/><path d="M56 19 120 104" stroke="url(#gold)" stroke-width="7"/><path d="M58 22Q32 28 19 48L40 76Q55 54 80 52Z" fill="url(#netCheck)" stroke="#ffd269" stroke-linejoin="round" stroke-width="3"/><circle cx="54" cy="16" r="6" fill="url(#gold)"/></g></defs>
<use href="#netFlag"/><use href="#netFlag" transform="translate(180 0) scale(-1 1)"/><circle cx="90" cy="67" r="24" fill="#ac2835" stroke="url(#gold)" stroke-width="5"/><use href="#star" transform="translate(90 66) scale(.98)"/></svg>
        <span class="copy"><span class="title">Find a match</span><span class="sub">Match by division</span></span>
        <svg class="arr"><use href="#arrow"/></svg></span></button>
      <button class="action create" data-a="create"><span class="inside"><span class="shine"></span>
        <svg class="badge" viewBox="0 0 140 120"><path d="M68 22L16 71l53 36 55-36z" fill="#193d49" stroke="#ffb94a" stroke-width="6"/><path d="M69 17L16 64l53 33 55-33z" fill="#41cc86" stroke="#fff2aa" stroke-width="4"/><ellipse cx="61" cy="68" rx="14" ry="6" fill="#172934"/><path d="M61 68V9" stroke="#fff" stroke-width="6"/><path d="M63 8l42 15-42 16z" fill="#ff3756" stroke="#ffaf68" stroke-width="2"/><circle cx="105" cy="84" r="23" fill="url(#gold)" stroke="#62233b" stroke-width="3"/><path d="M105 71v26M92 84h26" stroke="#612332" stroke-width="7"/></svg>
        <span class="copy"><span class="title">Create lobby</span><span class="sub">Public or private</span></span>
        <svg class="arr"><use href="#arrow"/></svg></span></button>
      <form class="roomCode">
        <label><span>Join by code</span><input id="jc" required maxlength="5" pattern="[a-zA-Z0-9]{5}" title="Enter a five-character room code" autocapitalize="characters" autocomplete="off" enterkeyhint="go" spellcheck="false" placeholder="Room code"></label>
        <button type="submit" data-a="join">Join <svg><use href="#arrow"/></svg></button>
      </form>
    </section>
    <section class="lobbies" aria-label="Public lobbies">
      <div class="roomsHead"><h2>Public lobbies <small id="roomCount" aria-live="polite">…</small></h2>
      <button class="refresh" data-a="refresh"><svg><use href="#sync"/></svg>Refresh</button></div>
      <div id="rl" class="rooms" aria-busy="true"><p role="status">Connecting…</p></div>
    </section></div>
    <footer>
      <button class="utility" id="boards10" data-a="board"><svg><use href="#rank"/></svg>Leaderboards</button>
      <button class="utility" data-a="sync"><svg><use href="#cloud"/></svg>Sync golfer</button>
    </footer>
    </div>`,true);
  box.querySelector("header img").src=document.querySelector("#hub .logo").src;
  box.querySelector("form").onsubmit=e=>{
    e.preventDefault();
    connect({t:"join",code:$("jc").value.trim().toUpperCase(),name:onlineName()});
  };
  box.querySelector(".find").focus({preventScroll:true});
  connect({t:"list"});
}
function refreshRooms12(){
  if(!$("rl")||box.hidden||net.sess)return;
  $("rl").setAttribute("aria-busy","true");
  connect({t:"list"});
}
function publicRooms12(rooms){
  const list=$("rl");
  if(!list)return;
  list.setAttribute("aria-busy","false");
  const signature=JSON.stringify(rooms);
  if(list.lastRooms===signature)return;
  list.lastRooms=signature;
  $("roomCount").textContent=rooms.length;
  const scroll=list.scrollTop, active=list.contains(document.activeElement)?document.activeElement.dataset.code:null;
  const colors=[["#66ffd2","#0f9578"],["#ffdb71","#d5591f"],["#d4abff","#7c36ce"],["#8adaff","#136da2"]];
  list.innerHTML=rooms.map((r,i)=>{
    const mode=({stroke:"Casual",ranked:"Ranked",cup:"Cup"})[r.mode]||"Casual";
    const [light,dark]=colors[i%colors.length];
    return `<button class="room" data-code="${r.code}" style="--c:${light};--d:${dark}">
      <i class="orb"></i><span class="host"><span dir="auto">${esc(r.host)}’s lobby</span><small>${mode}</small></span>
      <span class="seats"><svg><use href="#people"/></svg>${r.n} / 12</span><span class="join">Join</span>
    </button>`;
  }).join("") || '<p role="status">No public lobbies yet.<br>Create a public lobby or join by code.</p>';
  list.scrollTop=scroll;
  if(active)([...list.children].find(b=>b.dataset.code===active)||box.querySelector(".refresh")).focus({preventScroll:true});
}
function chooseLobby12(){
  netView(`<div class="visibility12"><h2>Create lobby</h2>
    <button class="go" data-a="pub">Create public lobby<small>Anyone can find your room</small></button>
    <button data-a="priv">Create private lobby<small>Invite friends by link or room code</small></button>
    <button data-a="home">Back</button></div>`);
  box.querySelector("[data-a=pub]").focus({preventScroll:true});
}
box.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!net.sess&&!box.hidden){
    e.preventDefault();
    box.querySelector("[data-a=home],[data-a=close]")?.click();
  }
});

function readiness(room) {
  const host=room.host===net.id;
  const others=room.players.filter(p=>p.on&&p.id!==room.host);
  const ready=others.filter(p=>p.ready).length;
  if(host) {
    const action=room.phase==="end"?'data-n="start"':'data-a="start"';
    return '<button class="go" '+action+(ready<others.length?' disabled>Waiting · '+ready+'/'+others.length+' ready':room.phase==="end"?'>Rematch':'>Start match')+'</button>';
  }
  const mine=others.find(p=>p.id===net.id);
  return '<button class="go" data-a="ready">'+(mine?.ready?'Ready ✓ · Undo':'Ready up')+'</button>';
}
function toggleReady(){
  out({t:"ready",ready:!net.room.players.find(p=>p.id===net.id)?.ready});
}
function matchOption(id,label,values,value,disabled) {
  return '<label>'+label+'<select id="'+id+'" '+disabled+'>'+values.map(n=>
    '<option '+(value===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
}
function lobbyView() {
  const R = net.room, s = R.set, host = R.host == net.id, dis = host ? "" : "disabled";
  netView(`<div class="lobbyGrid"><div><h2>Room ${R.code}</h2><p>${R.public ? "Public" : "Private"} · ${R.players.length}/12</p>
  <div class="roomPlayers">${R.players.map((p) => `<div>${esc(p.name)}${p.id == R.host ? " (host)" : ""}${!p.on ? " · reconnecting" : p.ready && p.id!==R.host ? " · Ready ✓" : ""}</div>`).join("")}
  </div><div class="row"><button data-a="copy">Copy invite</button>${navigator.share ? '<button data-a="share">Share</button>' : ""}</div>
  </div><div><div class="courseName"><select id="cs" ${dis}>${COURSES.map((c,i)=>`<option value="${i}" ${i===(s.course||0)?"selected":""}>${c.name}</option>`).join("")}</select><span>9 holes · Par ${coursePar(s.course)}</span></div>
  <div class="row">${matchOption("limit","Strokes",[6,8,10,12],s.limit,dis)}${matchOption("timer","Seconds",[60,90,120,180],s.seconds,dis)}</div>
  <p>Pickup or timeout scores ${s.limit+1}.</p>
  <label><input type="checkbox" id="sc" style="width:auto" ${s.collide ? "checked" : ""} ${dis}> Ball collisions</label>
  </div></div><div class="row">${readiness(R)}<button data-a="leave">Leave</button></div>`);
  competitionOptions(s,host&&!R.matched);if(R.matched){$("cs").disabled=true;box.querySelector("h2").textContent="Division match · "+R.code}
  $("sc").onchange=$("cs").onchange=$("limit").onchange=$("timer").onchange=()=>out({t:"set",mode:$("ruleMode").value,collide:$("sc").checked,course:+$("cs").value,limit:+$("limit").value,seconds:+$("timer").value});
}
box.onclick = (e) => {
  const target=e.target.closest("button");
  if(!target||!box.contains(target))return;
  const {a,code}=target.dataset;
  if (code) connect({ t: "join", code, name: onlineName() });
  else if (a == "pub" || a == "priv") connect({ t: "create", public: a == "pub", name: onlineName() });
  else if(a==="create")chooseLobby12();
  else if(a==="match")connect({t:"match11",name:onlineName()});
  else if(a==="board")openBoard();
  else if(a==="sync")profile11();
  else if(a==="refresh")refreshRooms12();
  else if (a == "home") home();
  else if (a==="ready") toggleReady();
  else if (a == "start") out({ t: "start" });
  else if (a == "close") { quit(); $("playOnline").focus({preventScroll:true}); }
  else if (a == "copy" || a == "share") sendInvite(net.room.code, a == "share");
  else if (a == "leave") leave();
};
function clearBalls() { P.forEach((p) => p.g && disposeTree(p.g)); P = []; }
function quit() {
  clearTimeout(net.retry); net.ws?.close(); net.ws = null; net.pending = null;
  charging = false; pw = 0; box.hidden = true;
  resetControls();
  net.on = false; net.sess = net.room = net.me = null; keep(null);
  clearBalls(); countdown.textContent = ""; $("panel").hidden = true;
  $("hud").hidden = $("lb").hidden = $("ctl").hidden = true;
  showSetup();
}
function leave() { out({ t: "leave" }); quit(); }

function tag(text) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const x = c.getContext("2d"); x.font = "700 34px sans-serif"; x.textAlign = "center"; x.lineWidth = 6;
  x.strokeText(text, 128, 44); x.fillStyle = "#fff"; x.fillText(text, 128, 44);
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
    p.sc = q.sc.slice(); p.outcomes=q.outcomes.slice(); p.connected = q.on;
    return p;
  });
  net.me = P.find((p) => p.id == net.id);
  net.board = null; turn = P.indexOf(net.me);
}
// Convert server epoch time into a stable local monotonic time. On resume
// the original start is in the past and must stay there.
function syncClock(m){
  const now=performance.now();
  if(m.t==="pong" && Number.isFinite(m.sent)){
    const rtt=now-m.sent;
    if(rtt<=net.rtt){
      net.rtt=rtt;
      net.off=m.now-(now+m.sent)/2;
    }
  } else if(net.off==null) net.off=m.now-now;
  if(Number.isFinite(m.go)) net.go=m.go;
  if(Number.isFinite(net.go)) net.goAt=net.go-net.off;
}
function onMsg(m) {
  if(leagueMessage(m))return;
  if(m.t==="pong"){syncClock(m);return;}
  if (!net.sess && ["room", "hole", "result", "s"].includes(m.t)) return;
  if (m.t == "s") return onSnap(m);
  if (m.t === "list") return publicRooms12(m.rooms);
  if (m.t == "joined") { net.failed=0; net.id = m.id; net.sess = { code: m.code, token: m.token }; net.lastK = m.k || 0; keep(net.sess); }
  if (m.t == "error") {
    if (m.gone && net.sess) { quit(); home(); }
    toast(m.text, 3500);
  }
  if (m.t == "room") {
    net.room = m;
    $("setup").hidden = true;
    if (net.on && m.phase !== "lobby") sync();
    if (m.phase == "lobby") { if (net.on) { net.on = false; clearBalls(); countdown.textContent = ""; $("panel").hidden = true; state = "menu"; $("hud").hidden = $("lb").hidden = $("ctl").hidden = true; } lobbyView(); }
    else if (net.on && m.phase == "end" && !$("panel").hidden) results(true);
  }
  if (m.t == "hole") {
    resetControls();
    net.on = true; net.round = m.round; net.left = m.left; net.spec = 0; net.shown = null;
    charging = false; pw = 0; box.hidden = true; $("panel").hidden = true;
    clearBalls(); H = m.H; N = m.set.holes; 
    strokeLimit=m.set.limit; setCourse(m.set.course||0); hole = mkHole(H); build(hole); applyWeather(); sync();
    net.me.k = net.lastK || 0;
    net.buf = []; syncClock(m); net.acc = 0;
    P.forEach((q, i) => { q.x = (i % 6 - (Math.min(P.length, 6) - 1) / 2) * .4; q.z = Math.floor(i / 6) * .36; q.ox = q.oz = 0; });
    turn = P.indexOf(net.me); state = "watch"; aim = camHead = ang(net.me);
    hud(); $("setup").hidden = true; $("lb").hidden = $("hud").hidden = $("ctl").hidden = false;
  }
  if (m.t == "result") results(m.last);
}
function results(last) {
  recordBest(net.me);
  $("ctl").hidden=true;
  charging = false; state = "watch"; pw = 0; countdown.textContent = "";
  const host = net.room.host == net.id;
  $("pc").innerHTML = (last ? `<h2>${COURSES[COURSE].name} complete</h2>` : holeTitle()) + card(P) +
    (!last ? "<p>Next hole starts shortly…</p>" : readiness(net.room)+(host ? '<button data-n="lobby">Return to lobby</button>' : "")) +
    (last ? '<button data-n="leave">Leave</button>' : "");
  $("panel").hidden = false;
  standingsPanel(last);
  const readyButton=$("pc").querySelector("[data-a=ready]");
  if(readyButton) readyButton.onclick=toggleReady;
  $("pc").querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => (b.dataset.n == "leave" ? leave() : out({ t: b.dataset.n }))));
}
function adopt(p, s) { // take the server's state and ease the visible jump away
  p.ox += p.x - s.x; p.oz += p.z - s.z;
  if(Math.hypot(p.ox,p.oz)>2) p.ox=p.oz=0; // Never glide across a portal.
  Object.assign(p, s, { hist: [] });
}
function onSnap(m) {
  if (!net.on || m.H !== H || m.round!==net.round) return;
  syncClock(m);
  net.left = m.left;
  const map = {};
  for (const [id, x, y, z, vx, vy, vz, st, done, moving, n, k, h, cup, air, time = 0, rest = 0, sx, sz, outcome, gone = 0] of m.b) {
    const p = P.find((q) => q.id == id), s = { x, y, z, vx, vy, vz, st, done: !!done, moving: !!moving, n, h, cup: !!cup, air: !!air, time, rest, outcome, out: gone };
    if (!p) continue;
    map[id] = s;
    if (p != net.me) { if (s.done && !p.done) toast(p.name + (outcome==="holed"?" finished":" reached the limit"), 1200); p.outcome=outcome; p.st = st; p.done = !!done; p.moving = !!moving; continue; }
    if (k < p.k && net.buf.length && net.room.phase === "play") continue;
    if (!net.buf.length) net.lastK = p.k = k;
    p.outcome=outcome;
    p.serverMoving = s.moving;
    p.serverDone = s.done;
    p.serverSt = s.st;
    const at = p.hist[n];
    const good = at && Math.hypot(at[0] - x, at[1] - z, at[2] - y) < 0.04 &&
      Math.hypot(at[3] - vx, at[4] - vz) < 0.1 && at[5] === st;
    if (!s.moving || !good || !p.moving) {
      if (!net.buf.length) {
        aim = camHead = s.moving ? h : ang(s);
        p.x = x; p.z = z;
      }
      if (s.out && !p.out) toast(OOB, 1200); // the prediction missed it
      const back = p.out && !s.out;
      adopt(p, s);
      if (back) p.ox = p.oz = 0; // respawn instantly, don't glide back
      shot = { x: sx ?? x, z: sz ?? z };
    }
  }
  net.buf.push({ now: m.now, map });
  if (net.buf.length > 30) net.buf.shift();
}
function interpolate() {
  const t = performance.now() + net.off - 120, B = net.buf;
  if (!B.length) return;
  let i = B.length - 1;
  while (i > 0 && B[i].now > t) i--;
  const a = B[i], b = B[i + 1] || a, f = b.now === a.now ? 0 : Math.max(0, Math.min(1, (t - a.now) / (b.now - a.now)));
  P.forEach((p) => {
    const u = a.map[p.id], v = b.map[p.id] || u;
    if (p == net.me || !u) return;
    const jump = (u.out && !v.out) || Math.hypot(v.x - u.x, v.z - u.z) > 3 ? Math.round(f) : f; // water resets don't glide
    p.x = u.x + (v.x - u.x) * jump; p.z = u.z + (v.z - u.z) * jump; p.y = u.y + (v.y - u.y) * jump; p.out = jump && !v.out ? 0 : u.out; p.h = v.h; p.cup=v.cup; p.air=v.air;
  });
}
function predict(dt) {
  const elapsed=Math.max(0,(performance.now()-net.goAt)/1000);
  obsNow=elapsed;
  const p = net.me;
  for (net.acc += dt; net.acc >= 1 / 60; net.acc -= 1 / 60) {
    if (!p.moving) continue;
    obsNow=Math.max(0,elapsed-net.acc);
    const was = turn; turn = P.indexOf(p); vx = p.vx; vy = p.vy; vz = p.vz; stepping = true;
    for(let i=0;i<12&&p.moving;i++){obsNow+=STEP;physics(STEP);}
    stepping = false; turn = was; p.vx = vx; p.vy = vy; p.vz = vz;
    p.hist[++p.n] = [p.x, p.z, p.y, vx, vz, p.st];
  }
  obsNow=elapsed;
  p.ox *= 0.85; p.oz *= 0.85;
  if (Math.hypot(p.ox, p.oz) > 3) p.ox = p.oz = 0;
}
// Capture the input at release, before a snapshot or another pointer can change it.
const localRelease = release;
release = function () {
  if (!net.on) return localRelease();
  const p = net.me;
  if (state !== "aim" || net.ws?.readyState !== 1 || p.serverMoving || p.serverDone || P[turn] !== p || net.room.phase !== "play") {
    charging = false; pw = 0; return;
  }
  const input = { t: "shot", round: net.round, H, a: aim, pw };
  localRelease();
  if (state !== "roll") return;
  Object.assign(p, { moving: true, serverMoving: true, n: 0, hist: [], vx, vy, vz });
  net.lastK = ++p.k;
  out({ ...input, k: p.k });
  pw = 0;
};
function updateBoard(watching) {
  const seconds = Math.ceil(net.left / 1000);
  const key = [seconds, watching, ...P.map(p => (p.serverSt ?? p.st) * 2 + +(p.serverDone ?? p.done))].join();
  if (key === net.board) return;
  net.board = key;
  liveBoard(P.map(q=>({name:q.name+(q.connected?"":" (offline)"),sc:q.sc,st:q.serverSt??q.st,done:q.serverDone??q.done,outcome:q.outcome,me:q===net.me})),` · ⏱ ${seconds}s${watching?" · tap a player":""}`);
}
tick = function (dt) {
  if (!net.on || !net.me) return netTick(dt);
  if (!box.hidden || net.room.phase !== "play") return;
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
    cancelShot();
    if (next === "aim") aim = ang(p);
    charging = false; pw = 0; state = next;
  }
  const shown = [who.id, who.st, state].join();
  if (net.shown !== shown) { net.shown = shown; hud(); }
  const label = wait > 0 ? String(Math.ceil(wait / 1000)) : "";
  if (countdown.textContent !== label) countdown.textContent = label;
  updateBoard(watching);
  // draw own ball with the smoothing offset, then restore the true position
  const x = p.x, z = p.z;
  p.x += p.ox; p.z += p.oz;
  netTick(dt);
  p.x = x; p.z = z;
};
$("lb").onclick = e => {const row=e.target.closest(".lbRow");const idx=[...$("lb").querySelectorAll(".lbRow")].indexOf(row),list=P.filter(p=>p!==net.me&&!p.done&&p.connected),k=list.indexOf(P[idx]);net.spec=k>=0?k:net.spec+1};
addEventListener("keydown", (e) => { if (e.key == "Tab" && net.on && $("panel").hidden) { e.preventDefault(); net.spec++; } });
$("playOnline").onclick = () => { takeName(); home(); };
function keep(s) {
  try {
    if (s) sessionStorage.setItem("up10.room", JSON.stringify(s));
    else sessionStorage.removeItem("up10.room");
  } catch (e) {}
}
addEventListener("load", () => {
  if (!renderer) return;
  $("lb").style.pointerEvents = "auto";
  try { net.sess = JSON.parse(sessionStorage.getItem("up10.room")); } catch (e) {}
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
