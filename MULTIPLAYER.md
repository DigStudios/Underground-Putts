# V10 multiplayer

Use Node 22.13 or later in the supported 22–26 range. Casual rooms support custom rules. Ranked and Cup use eight shots, 120 seconds, Pro maps and no ball collisions. Cup totals carry into the next course. The host starts leg two after guests ready up. Use the live leaderboard or Tab to cycle spectators. Chat sends six preset phrases with a cooldown.

Server-verified nine-hole scores are stored in putt-v10.sqlite. Override PUTT_DB with a writable database path. Use persistent storage for hosting. A host restart disconnects live players but preserves stored scores on that volume. Public and private describe discoverability. Ranked and Cup qualifying results, including nicknames, are visible on the same server. Everyone displays the top 50. Follow a player to add them to your browser's friends filter. Identity uses local browser keys with no account recovery. Clearing data changes your identifier.

One Node process serves the browser game and in-memory rooms. The ZIP contains the ws runtime and license. The included three.min.js uses the accompanying THREE-LICENSE.txt.

1. Start the service with `node server.js`. Open the same service URL in each player's browser. A local file can play offline without the service.
2. The host picks one of the four courses, collisions on or off, 6/8/10/12 strokes, and 60/90/120/180 seconds per hole. Guests select Ready. A rule change clears readiness. The host's Start action counts as their own confirmation.
3. Public lobbies appear in the list until full or in play. Private lobbies use a five-character room code or a link. For localhost, share the LAN address and room code with friends. A public HTTPS host can share its invite URL.
4. All players shoot simultaneously. The server checks shot order, round, hole, time, motion state and power, simulates ball movement, then assigns scores. The match clock continues while the online menu is open.
5. After finishing, tap the live leaderboard or use Tab to change the player being watched. After hole nine the guests can ready up for a rematch, or the host can return everyone to the lobby.

The simulation ticks at 60 Hz with 720 Hz ball integration and approximately 30 snapshots per second. Minecart and gate positions are sampled at each physics substep. Clients reconstruct their motion from the shared clock. Network delay can still cause corrections on close calls. The server sends the original start timestamp on reconnect. A ping estimates the client clock offset. Remote balls interpolate with a short delay. Local prediction is corrected by the server.

A reconnecting player retains their seat for 60 seconds. The host role transfers when the host disconnects. A disconnected player does not block the other players. Refreshing a tab uses session storage to resume. A server restart clears all rooms.
