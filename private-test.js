const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { on, once } = require("node:events");
const path = require("node:path");
const readline = require("node:readline");
const test = require("node:test");
const WebSocket = require("ws");

const timeout = () => AbortSignal.timeout(3500);
const send = (ws, packet) => ws.send(JSON.stringify(packet));

async function message(ws, type, matches = () => true) {
  try {
    for await (const [raw] of on(ws, "message", { signal: timeout(), close: ["close"] })) {
      const packet = JSON.parse(raw);
      if (packet.t === "error") throw new Error(packet.text);
      if (packet.t === type && matches(packet)) return packet;
    }
  } catch (error) {
    if (error.name !== "AbortError") throw error;
  }
  throw new Error(`Did not receive expected ${type} message`);
}

async function listening(server) {
  const output = readline.createInterface({ input: server.stdout });
  try {
    for await (const [line] of on(output, "line", { signal: timeout(), close: ["close"] })) {
      const ready = line.match(/Golf server on http:\/\/[^\s]+:(\d+)$/);
      if (ready && Number(ready[1]) > 0) return Number(ready[1]);
    }
  } finally {
    output.close();
  }
  throw new Error("Server exited before announcing a bound port");
}

test("private room supports code join, synchronized strokes, reconnect and lobby return", async (t) => {
  const server = spawn(process.execPath, [path.join(__dirname, "server.js")], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", HOLE_MS: "2000", COUNT_MS: "50", BREAK_MS: "50" },
    stdio: ["ignore", "pipe", "inherit"],
    windowsHide: true,
  });
  const closed = once(server, "close");
  const sockets = new Set();
  try {
    const port = await Promise.race([listening(server), closed.then(([code]) => {
      throw new Error(`Server stopped before readiness (exit code ${code})`);
    })]);
    async function connect() {
      const ws = new WebSocket(`ws://127.0.0.1:${port}`);
      sockets.add(ws);
      ws.on("error", () => {}); // Awaited events surface errors while cleanup may terminate a socket.
      await once(ws, "open", { signal: timeout() });
      return ws;
    }

    const [host, guest, browser] = await Promise.all([connect(), connect(), connect()]);
    const hostJoined = message(host, "joined");
    const hostRoom = message(host, "room");
    send(host, { t: "create", public: false, name: "Host" });
    const [owner, privateRoom] = await Promise.all([hostJoined, hostRoom]);
    assert.match(owner.code, /^[A-Z2-9]{5}$/);
    assert.equal(privateRoom.public, false);

    const publicJoined = message(browser, "joined");
    send(browser, { t: "create", public: true, name: "Public control" });
    const publicRoom = await publicJoined;
    const list = message(guest, "list");
    send(guest, { t: "list" });
    assert.deepEqual((await list).rooms.map((room) => room.code), [publicRoom.code]);

    const guestJoined = message(guest, "joined");
    const joinedRooms = [host, guest].map((ws) => message(ws, "room", (room) => room.players.length === 2));
    send(guest, { t: "join", code: owner.code, name: "Guest" });
    const [player, ...rooms] = await Promise.all([guestJoined, ...joinedRooms]);
    assert.equal(player.code, owner.code);
    assert.notEqual(player.id, owner.id);
    for (const room of rooms) {
      assert.equal(room.host, owner.id);
      assert.deepEqual(room.players.map((p) => p.id), [owner.id, player.id]);
    }
    t.diagnostic("Private room omitted from a working public list and joined by code");

    const settings = { holes: 1, mode: "match", collide: false, course: 0 };
    const settingsEcho = [host, guest].map((ws) => message(ws, "room"));
    send(host, { t: "set", holes: 3, mode: "match", collide: false, course: 2 });
    for (const room of await Promise.all(settingsEcho)) assert.deepEqual(room.set, settings);
    const guestBarrier = message(guest, "pong");
    send(guest, { t: "set", holes: 9, mode: "stroke", collide: true, course: 0 });
    send(guest, { t: "ping" });
    await guestBarrier;

    const course = [host, guest].map((ws) => message(ws, "hole"));
    const ready = [host, guest].map((ws) => message(ws, "s", (s) => s.H === 0));
    send(host, { t: "start" });
    for (const hole of await Promise.all(course)) {
      assert.equal(hole.H, 0);
      assert.equal(hole.seed, 0);
      assert.deepEqual(hole.set, settings);
    }
    await Promise.all(ready);
    t.diagnostic("Both clients received the fixed cave and the host's mode and collision settings");

    const strokes = (s) => s.H === 0 && s.b.length === 2 && s.b.every((b) => b[7] === 1);
    const moving = (s) => strokes(s) && s.b.every((b) => Math.hypot(b[1], b[3]) > 0.01);
    const shots = [host, guest].map((ws) => message(ws, "s", moving));
    send(host, { t: "shot", k: 1, a: -0.12, pw: 0.4, lob: false });
    send(guest, { t: "shot", k: 1, a: 0.16, pw: 0.5, lob: false });
    const [hostState, guestState] = await Promise.all(shots);
    assert.deepEqual(hostState, guestState);
    assert.deepEqual(hostState.b.map((ball) => ball[0]), [owner.id, player.id]);

    const offline = message(host, "room", (room) => room.players.some((p) => p.id === player.id && !p.on));
    const guestClosed = once(guest, "close", { signal: timeout() });
    guest.close();
    await Promise.all([offline, guestClosed]);
    const resumed = await connect();
    const rejoined = message(resumed, "joined");
    const currentHole = message(resumed, "hole");
    const restored = message(resumed, "s", strokes);
    send(resumed, { t: "resume", code: owner.code, token: player.token });
    const [identity, hole, state] = await Promise.all([rejoined, currentHole, restored]);
    assert.equal(identity.id, player.id);
    assert.equal(identity.k, 1);
    assert.equal(hole.H, 0);
    assert.equal(hole.seed, 0);
    assert.deepEqual(state.b.map((ball) => ball[0]), [owner.id, player.id]);
    t.diagnostic("Both strokes replicated in the same snapshot and survived a reconnect");

    const results = [host, resumed].map((ws) => message(ws, "result"));
    const ended = [host, resumed].map((ws) => message(ws, "room", (room) => room.phase === "end"));
    for (const result of await Promise.all(results)) {
      assert.equal(result.H, 0);
      assert.equal(result.last, true);
    }
    for (const room of await Promise.all(ended)) assert.deepEqual(room.players.map((p) => p.sc.length), [1, 1]);
    const lobby = [host, resumed].map((ws) => message(ws, "room", (room) => room.phase === "lobby"));
    send(host, { t: "lobby" });
    for (const room of await Promise.all(lobby)) {
      assert.deepEqual(room.set, settings);
      assert.deepEqual(room.players.map((p) => p.sc), [[], []]);
    }
    const replay = [host, resumed].map((ws) => message(ws, "hole", (hole) => hole.round === 2));
    send(host, { t: "start" });
    for (const hole of await Promise.all(replay)) {
      assert.equal(hole.H, 0);
      assert.equal(hole.seed, 0);
      assert.deepEqual(hole.set, settings);
    }
    t.diagnostic("Both clients received one result, a lobby reset and a rematch on the same cave");
  } finally {
    sockets.forEach((ws) => ws.terminate());
    server.kill();
    await closed;
  }
});
