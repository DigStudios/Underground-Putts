# Multiplayer
One Node web service hosts the game and its WebSocket rooms. The server is authoritative: clients send aim and power only.
It runs the same course and physics files as the browser (server/sim.js). Simulation runs at 60 Hz with 720 Hz physics steps and about 30 snapshots per second.

- Up to 12 players, public or private rooms, room codes and invite links.
- Stroke play over four nine-hole courses (par 17 each), chosen by the host, everyone putting at once, 2 minutes and 8 strokes per hole.
- Host can toggle ball collisions. Rematch and return to lobby after the last hole.
- A dropped player keeps their seat for 60 seconds. The host role passes on if the host leaves.
- Rooms are held in memory: run one instance. A restart ends all matches.
