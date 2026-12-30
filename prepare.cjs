// No install or directory changes. Validate exactly the files served by this build.
const fs=require("node:fs");
const files=["cave960.webp","cave1672.webp","01-helpers.js","03-state.js","04-login-and-setup.js","05-ui-panels.js","06-game-modes.js","10-rules.js","11-course-builder.js","12-ball.js","13-rounds-and-scores.js","14-controls.js","15-physics.js","16-main-loop.js","17-audio-weather.js","18-cavern.js","18-drift.js","18-mine.js","18-molten.js","18-temple.js","18-tour.js","18-win.js","19-settings.js","20-graphics.js","21-mobile.js","22-cup.js","23-pro-physics.js","24-course-life.js","25-fit-invite.js","26-multiplayer.js","27-map.js","28-replay.js","29-art.js","30-menu.js","31-simulation.js","32-learn.js","33-precision.js","34-world.js","35-league.js","36-audio.js","37-placeholders.js","38-access.js","39-season.js","art-0.jpg","art-1.jpg","art-2.jpg","art-3.jpg","font-menu.woff2","game.webmanifest","icon192.png","icon512.png","index.html","styles.css","three.min.js","sw.js","server.js","sim.js","league.cjs","ws-buffer-util.cjs","ws-constants.cjs","ws-event-target.cjs","ws-extension.cjs","ws-index.cjs","ws-limiter.cjs","ws-permessage-deflate.cjs","ws-receiver.cjs","ws-sender.cjs","ws-stream.cjs","ws-subprotocol.cjs","ws-validation.cjs","ws-websocket-server.cjs","ws-websocket.cjs"];
const missing=files.filter(f=>!fs.existsSync(f)||!fs.statSync(f).size);
if(missing.length)throw Error("Incomplete upload. Missing "+missing.join(", "));
process.env.PUTT_DB=":memory:";
require("./league.cjs").close();
require("./ws-index.cjs");
const h=require("./sim")().course(0,0,0);
console.log("Verified",files.length,"files, SQLite, WebSockets and",h.name,"on",process.version);
