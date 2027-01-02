// No install or directory changes. Validate exactly the files served by this build.
const fs=require("node:fs");
require("./build-offline.cjs");

const files=["admin.cjs","build-preview.cjs","build-offline.cjs","privacy.html","support.html","release.json","policy.cjs","recovery.cjs","accounts.cjs","open.cjs","updates.js","version.json","18-cavern.js","18-drift.js","18-mine.js","18-molten.js","18-temple.js","18-tour.js","18-win.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","cave1672.webp","cave960.webp","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","league.cjs","prepare.cjs","server.js","shop-store.cjs","sim.js","styles.css","sw.js","three.min.js","turso.cjs","ws-buffer-util.cjs","ws-constants.cjs","ws-event-target.cjs","ws-extension.cjs","ws-index.cjs","ws-limiter.cjs","ws-permessage-deflate.cjs","ws-receiver.cjs","ws-sender.cjs","ws-stream.cjs","ws-subprotocol.cjs","ws-validation.cjs","ws-websocket-server.cjs","ws-websocket.cjs"];
const missing=files.filter(f=>!fs.existsSync(f)||!fs.statSync(f).size);
if(missing.length)throw Error("Incomplete upload. Missing "+missing.join(", "));
// Detect a flattened GitHub upload before loading account modules.
if(fs.readFileSync("recovery.cjs","utf8").includes('require("../accounts.cjs")'))
 throw Error("The root recovery.cjs is a test file. Replace it with recovery.cjs from the Render upload ZIP beside accounts.cjs.");
require("./accounts.cjs");
process.env.PUTT_DB=":memory:";
require("./league.cjs").close();
require("./turso.cjs").config();
require("./ws-index.cjs");
const h=require("./sim")().course(0,0,0);
console.log("Verified",files.length,"files, SQLite, WebSockets and",h.name,"on",process.version);
