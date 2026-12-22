# Underground Putt multiplayer

One Node web service hosts both the game and its WebSocket rooms. The server accepts aim, power and shot type. It runs the same shot and course files as the client. The 60 Hz server loop simulates motion at 720 Hz, checks enabled ball contacts at 240 Hz and normally sends 30 snapshots per second. Clients predict local motion and interpolate remote golfers.

All modes play one par-2 hole on Crystal Hollow. A host can change the scoring mode and toggle collisions. Everyone plays simultaneously. Each golfer gets eight shots within the two-minute round. The clock keeps running in the online menu. A disconnected player can attempt to reclaim a seat from the same tab. An explicit leave gives up the seat.

For a friends game, open Play online, create a private lobby and copy the invite. Wait until friends have joined before starting. Up to 12 golfers can share a room. Anyone with its code can join the lobby. A private lobby stays out of public discovery.

Use a single server instance. A restart or deployment ends in-memory matches. PORT and HOST control the listener. Run npm test from server after setup. The tests use local clients and need port 8099 available.
