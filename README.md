# Underground Putt V10 for GitHub and Render

Upload all of these extracted files together at the repository root. Keep index.html, server.js, league.cjs, prepare.cjs and the ws-*.cjs files side by side. Do not commit a ZIP or private SQLite files.

Use a Render **Web Service** with the Node runtime. Select the branch containing these files. Leave Root Directory blank if they are at the repository root. Set NODE_VERSION to 26.15.1.

- Build command — `node prepare.cjs`
- Start command — `node server.js`
- Health check — `/health`

Replace the existing commands in Settings if you already have a service. Clear build cache and deploy. Open /health for an ok response, then open / and test a private room with a second browser. The process uses Render's PORT automatically.

All required ws 8.18.3 sources ship under flat names with local imports. The MIT license is in WS-LICENSE.txt. No npm download is needed. The build validates the game, WebSockets and SQLite in memory. Run npm test locally for a two-client match test.

Use one instance. Its rooms end on restart. Free ephemeral storage can lose standings on deploy or restart. For durable standings attach persistent storage and set PUTT_DB to a file on that disk.
