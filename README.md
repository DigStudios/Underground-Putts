# Underground Putt V12 for GitHub

Extract the ZIP and upload all 45 files together at the repository root. Keep the full source ZIP separately. For multiplayer, deploy the repository to a Node web service. GitHub Pages alone can only serve the static game.

Extract all files together and open index.html. Choose Play Online, Pass & Play or Daily Descent. Practice alone is available inside Pass & Play. Career opens Career Tours. Swipe or use the arrows to browse Rookie, Amateur, Professional, Elite and Championship. All five tours, Tournaments and Shop display Opening Soon. Back returns to the previous screen. For hosting, run node server.js and open http://localhost:8080.

## Controls

Drag to turn. Hold and release to shoot, or select Pull. Slide up to cancel a hold. Keyboard controls use left and right, Space to charge and Escape to cancel or pause. Press M for the map. The power slider estimates an immediate shot without other players. Set aim leaves charging manual.

Use the pause menu for side spin and backspin. Spin resets each hole and is off in Daily and online games. Settings includes a one-hand aim wheel, button placement, opacity, zoom gestures, camera speed, vibration, contrast, palettes, reduced motion and audio levels. Standard gamepads use the left stick to aim, A to hold, B to cancel and Start to pause. In menus use D-pad up/down for focus, left/right to adjust values and A to select. Text entry needs a keyboard or touch input.

## Online and backups

Start a private room or use Match by division to join a compatible ranked lobby. A host starts the game after guests ready up. The host selects both courses for a Cup. Tap a player on the live scoreboard to spectate after finishing. The server allows 60 seconds for reconnection. Leaderboards and accounts belong to one server. A finished ranked or Cup nine posts the nickname and score, including private matches. Use a nickname suitable for public display.

Monthly divisions use the last 12 qualifying rounds relative to par. Follow players to filter the results. Use Sync golfer to upload your golfer name and best scores. On another device open the same server and enter your private golfer key to restore. Treat the key like a password. The server stores uploaded progress. Use a trusted HTTPS host. Upload replaces the previous server copy. Free hosting may lose progress on restart.

## GitHub and Render

Do not commit a ZIP or private SQLite files.

Use a Render **Web Service** with the Node runtime. Select the branch containing these files. Leave Root Directory blank if they are at the repository root. Set NODE_VERSION to 26.15.1.

- Build command — `node prepare.cjs`
- Start command — `node server.js`
- Health check — `/health`

Replace the existing commands in Settings if you already have a service. Clear build cache and deploy. Open /health for an ok response, then open / and test a private room with a second browser. The process uses Render's PORT automatically.

All required ws 8.18.3 sources ship under flat names with local imports. License notices are in ASSETS.md. No npm download is needed. Run `node prepare.cjs` to check the upload. The game scripts are embedded in index.html in their original order. The server reads the same physics from those scripts. Keep the data-source attributes intact. Run `node build-offline.cjs` after editing the game and upload the updated sw.js too. Use the full source archive for development and regression testing.

Use one instance. Its rooms end on restart. Free ephemeral storage can lose standings on deploy or restart. For durable standings attach persistent storage and set PUTT_DB to a file on that disk.
