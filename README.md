# Underground Putt V12

Open index.html after extraction. Career opens five locked tours. Online supports up to 12 players. Tournaments and Shop show Opening Soon. Use Learn for the tutorial or Practice a hole. Settings contains display, sound and control options. For hosting, run node server.js and open http://localhost:8080.

## Controls

Drag to turn. Hold and release to shoot, or select Pull. Slide up to cancel a hold. Keyboard controls use left and right, Space to charge and Escape to cancel or pause. Press M for the map. The power slider estimates an immediate shot without other players. Set aim leaves charging manual.

Use the pause menu for side spin and backspin. Spin resets each hole and is off in online games. Settings includes a one-hand aim wheel, button placement, opacity, zoom gestures, camera speed, vibration, contrast, palettes, reduced motion and audio levels. Standard gamepads use the left stick to aim, A to hold, B to cancel and Start to pause. In menus use D-pad up/down for focus, left/right to adjust values and A to select. Text entry needs a keyboard or touch input.

## Online and backups

Choose Find a Match for a ranked lobby near your division. Create Lobby lets you host a public or private room. Join using the five-character code, an invite link or a public listing. Refresh updates the list while keeping a partially typed code. A host starts the game after guests ready up. The host selects both courses for a Cup. Tap a player on the live scoreboard to spectate after finishing. The server allows 60 seconds for reconnection. Leaderboards and accounts belong to one server. A finished ranked or Cup nine posts the nickname and score, including private matches. Use a nickname suitable for public display.

Monthly divisions use the last 12 qualifying rounds relative to par. Follow players to filter the results. Use Sync golfer to upload your golfer name and best scores. On another device open the same server and enter your private golfer key to restore. Treat the key like a password. The server stores uploaded progress. Use a trusted HTTPS host. Upload replaces the previous server copy. Free hosting may lose progress on restart.

## GitHub and Render

Upload all of these extracted files together at the repository root. Keep index.html, server.js, league.cjs, prepare.cjs and the ws-*.cjs files side by side. Do not commit a ZIP or private SQLite files.

Use a Render **Web Service** with the Node runtime. Select the branch containing these files. Leave Root Directory blank if they are at the repository root. Set NODE_VERSION to 26.15.1.

- Build command — `node prepare.cjs`
- Start command — `node server.js`
- Health check — `/health`

Replace the existing commands in Settings if you already have a service. Clear build cache and deploy. Open /health for an ok response, then open / and test a private room with a second browser. The process uses Render's PORT automatically.

All required ws 8.18.3 sources ship under flat names with local imports. The MIT license is in WS-LICENSE.txt. No npm download is needed. The build validates the game, WebSockets and SQLite in memory. Use npm test for 13 suites. Additional commands include npm run test:stress, npm run test:endurance, npm run test:search and npm run test:browser. Browser tests use Windows Edge by default. Override BROWSER for Chrome. After physics edits rebuild with node build-preview.cjs and then node build-offline.cjs. Rebuild offline files after any client changes.

Use one instance. Its rooms end on restart. Free ephemeral storage can lose standings on deploy or restart. For durable standings attach persistent storage and set PUTT_DB to a file on that disk.

