process.env.HOST="127.0.0.1";
// Starts the server and drives real WebSocket clients against it.
process.env.PORT = 8099; process.env.HOLE_MS = 4000; process.env.COUNT_MS = 200; process.env.BREAK_MS = 200;
const { collide } = require("./server");
const WebSocket = require("ws"), assert = require("node:assert/strict");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const client = () => new Promise((res) => {
  const ws = new WebSocket("ws://127.0.0.1:8099"), c = { ws, got: {}, send: (m) => ws.send(JSON.stringify(m)) };
  ws.on("message", (d) => { const m = JSON.parse(d); c.got[m.t] = m; });
  ws.on("open", () => res(c));
});
const ok = (s) => console.log("PASS", s);
const BALL = 0.13;
const ball = (fields) => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, st: 1, moving: false, ...fields });
const contact = (a, b) => collide({ players: new Map([[1, a], [2, b]]), sim: { BALL } });

function testCollisions() {
  {
    const a = ball({ vx: 2, moving: true });
    const b = ball({ x: 0.2 });
    contact(a, b);
    assert(b.vx > a.vx && b.moving);
    assert(Math.abs(a.vx + b.vx - 2) < 1e-9);
    ok("head-on contact transfers momentum and wakes the target");
  }
  {
    const a = ball({ vx: 2, vz: 1, moving: true });
    const b = ball({ x: 0.2 });
    contact(a, b);
    assert(b.vx > 0);
    assert.equal(a.vz, 1);
    assert.equal(b.vz, 0);
    ok("glancing contact preserves tangential velocity");
  }
  {
    const a = ball({ y: 3 * BALL, vx: 2, moving: true });
    const b = ball({ x: 0.2 });
    const before = [{ ...a }, { ...b }];
    contact(a, b);
    assert.deepEqual([a, b], before);
    ok("vertical clearance leaves both balls unaffected");
  }
  {
    const a = ball({ vx: -1, moving: true });
    const b = ball({ x: 0.2, vx: 1, moving: true });
    contact(a, b);
    assert.equal(a.vx, -1);
    assert.equal(b.vx, 1);
    ok("separating balls receive no new impulse");
  }
  {
    const a = ball({ vx: 2, moving: true });
    const b = ball({ x: BALL });
    contact(a, b);
    assert(Math.hypot(b.x - a.x, b.z - a.z) > BALL, "contact should reduce penetration");
    ok("contact reduces ball overlap");
  }
}

(async () => {
  testCollisions();
  const C = [await client()];
  C[0].send({ t: "create", public: true, name: "P0" }); await wait(100);
  const code = C[0].got.joined.code;
  for (let i = 1; i < 13; i++) { C.push(await client()); C[i].send({ t: "join", code, name: "P" + i }); await wait(30); }
  await wait(100);
  assert.equal(C[0].got.room.players.length, 12); assert(C[12].got.error); ok("12 join, 13th refused");
  C[12].send({ t: "list" }); await wait(100); assert.equal(C[12].got.list.rooms.length, 0); ok("full room hidden from browser");
  C.pop().ws.close();
  C[0].send({ t: "set", holes: 3, mode: "stroke", collide: true, course: 2 }); C[0].send({ t: "start" }); await wait(400);
  const settings = { holes: 1, mode: "stroke", collide: true, course: 0 };
  for (const c of C) {
    assert.equal(c.got.hole.H, 0);
    assert.equal(c.got.hole.seed, 0);
    assert.deepEqual(c.got.hole.set, settings);
  }
  ok("all 12 clients load the fixed cave despite legacy host settings");
  C.forEach((c, i) => c.send({ t: "shot", k: 1, a: (i - 5.5) * 0.02, pw: 0.3 + i * 0.02, lob: false }));
  await wait(1000);
  const s = C[0].got.s.b;
  assert(s.every((b) => b[7] >= 1 && (Math.hypot(b[1], b[3]) > 0.5 || b[7] > 1))); ok("12 simultaneous shots move");
  assert(C.every((c) => c.got.s.b.length == 12)); ok("every client receives all 12 balls");
  const token = C[1].got.joined.token; C[1].ws.close(); await wait(100);
  C[1] = await client(); C[1].send({ t: "resume", code, token }); await wait(300);
  assert(C[1].got.joined && C[1].got.hole && C[1].got.s); ok("reconnect restores place");
  C[0].ws.close(); await wait(100); assert.notEqual(C[1].got.room.host, C[0].got.joined.id); ok("host migrates");
  await wait(3000);
  assert.equal(C[1].got.room.phase, "end");
  assert.equal(C[1].got.result.H, 0);
  assert.equal(C[1].got.result.last, true);
  assert(C[1].got.room.players.every((p) => p.sc.length === 1));
  ok("the timer ends the round after one hole");
  const h = C.find((c) => c.ws.readyState == 1 && c.got.joined.id == C[1].got.room.host);
  h.send({ t: "lobby" }); await wait(100); assert.equal(C[1].got.room.phase, "lobby"); ok("return to lobby");
  h.send({ t: "start" }); await wait(400);
  for (const c of C.slice(1)) {
    assert.equal(c.got.hole.round, 2);
    assert.equal(c.got.hole.H, 0);
    assert.equal(c.got.hole.seed, 0);
  }
  ok("the new host starts a rematch on the same cave");
  process.exit(0);
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
