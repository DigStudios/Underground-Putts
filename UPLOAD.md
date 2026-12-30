# Optional web hosting

For local practice, extract the ZIP and open index.html. Publishing is optional.

For a fresh Node deployment, upload the flat game source and lockfile. Exclude node_modules, the ZIP and the review report. Set the build command to `npm ci --omit=dev --ignore-scripts` and the start command to `node server.js`. Use one instance, WebSocket support and the platform's PORT. The health path is /health. For private LAN testing `node server.js` listens on port 8080 by default.

The original prepare.cjs is retained for compatibility with the previous flat upload workflow. Prefer the root commands above. When using the older prepare step, use a clean checkout to avoid generated files from earlier builds.

Verify the V10 menu, open a room, join from another device, ready up and start. A service restart ends in-memory matches. Preserve the previous deployment for rollback.

Use HTTPS for installation and offline caching. Run a single Node 22.13–26 process. Set PUTT_DB on a persistent disk to retain results. Do not upload personal databases. A free ephemeral instance may lose standings on restart.
