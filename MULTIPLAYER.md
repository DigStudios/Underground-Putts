# Underground Putt online play

See [the upload and multiplayer guide](UPLOAD.md) for hosting, invitations and troubleshooting.

One Node.js process serves the client and runs all matches. The same course generation, shot model and 720 Hz simulation are used for client prediction and server authority. The server advances 60 ticks per second, checks player collisions in four substeps when enabled, and normally broadcasts 30 snapshots per second. Players can take simultaneous shots. Remote balls use buffered interpolation and player labels. All balls are white.

Rooms support four seeded courses, 3 or 9 holes, stroke, match, skins, speed and daily modes. Daily always uses 3 holes. Rooms hold up to 12 golfers. A refresh in the same tab can resume an existing seat within 60 seconds. A room code is a shared invitation. Private rooms are excluded from public discovery. Matches and reconnection state are ephemeral.

Use one server instance. The optional HOST and PORT environment variables select the listening address. Render provides PORT. The local tests use temporary match durations and loopback only. Run npm test in server/ before packaging a change.
