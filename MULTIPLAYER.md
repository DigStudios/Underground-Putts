# Underground Putt multiplayer

## Starting a game

Start one Node server as described in README.md. Open its page and choose Play online. Every golfer needs a separate browser tab or device and a connection to that same server. For two devices on a LAN, open the host machine’s LAN address on both devices. A localhost invitation only works on the host computer.

- **Quick match** puts you into the fullest open public lobby with an available seat. If there is none, you host a public lobby. The host starts the game.
- **Host public** creates a listed room. **Host private** creates an unlisted room. People with its code can join while the lobby is open.
- Use **Copy invite**, the device share sheet where available, or send the five-character room code to friends. Opening an invite joins that room. Each room holds up to twelve golfers, including disconnected players whose seats are reserved.
- The host chooses a nine-hole course, game, stroke limit, time per hole, permitted shots and ball collisions. Each connected guest selects **Ready up**. Changing the rules clears readiness. The host can start alone.
- After the three-second countdown, play simultaneously. Drag to aim, hold to charge and release to shoot. The server clock continues while menus are open. Once finished, follow the remaining golfers by tapping the standings or pressing Tab.
- Between holes, everyone sees the same scorecard for six seconds. After the ninth hole, the host can start a rematch with the same rules or return to the lobby to change settings and admit new golfers.

## Scoring

| Game | Winner | Unfinished hole |
| --- | --- | --- |
| Classic | Fewest total strokes | Full stroke limit |
| Speed | Lowest sum of hole times | Full hole duration |
| Party | Fewest total strokes under the chosen modifier | Full stroke limit |

Speed measures elapsed time from the end of the countdown to cup capture, rounded up to the next tenth of a second. The ball settling animation adds no time. Running out of strokes costs the full time allowance. Party defaults to Turbo, which increases launch speed by 18%. Ice reduces the surface resistance term by 40%. None uses the standard physics. All golfers share one modifier.

The default limit is 8 shots and 120 seconds per hole. The host can choose 4, 6, 8, 10 or 12 shots and 45, 60, 90, 120, 180 or 240 seconds. Roll and Lob are both available by default. Restricting shot types or lowering the cap can make some routes harder. A reset returns you to the previous shot position and counts the attempted stroke.

## Connection and recovery

The browser retries automatically after an interruption. Reloading the same tab can also reclaim your seat. A disconnected golfer has 60 seconds after server detection to return. Their absence does not hold up other golfers. A missed hole gets the unfinished score. A connected golfer takes over if the host goes offline. Returning does not automatically transfer the host role back. Leaving explicitly releases the seat immediately.

The front end and WebSocket endpoint use the same origin. Serve both from a single Node instance. Rooms are in memory. Server restarts or deployments end all matches. A browser may suspend a background tab, especially on mobile. For a local test, use two visible windows.

## Simulation and protocol

The host controls settings. The server validates each shot’s type, hole, round, sequence number, direction and power. Positions, collisions, clocks, strokes, scores and hole changes are authoritative. Local prediction provides immediate feedback. Server corrections reconcile with a bounded history and remote balls interpolate between snapshots.

The server advances at 60 ticks per second with twelve physics steps per tick, subdividing for optional 240 Hz ball contacts. All balls in a room use the same simulation tick for obstacle motion. The server normally broadcasts 30 position snapshots per second during motion and 6 while idle. It skips intermediate positions when a connection is backed up. These are configured rates. Actual throughput depends on load.

## Testing

After preparing the project and installing the locked server dependency, run from the project root.

```sh
node server/online-test.js
node server/online-test.js --all-courses
```

The tests launch temporary loopback servers on OS-assigned ports and use independent WebSocket connections. They cover lobby visibility, quick matching, twelve seats, readiness, host settings, launch types, ball contact, duplicate input, pickup, Speed, Party, simultaneous aces, shared timers, round transitions, reconnect, host transfer and rematch.

The default full-round check plays shots on all nine Crystal Caves holes. The extended check repeats that sequence on every course and validates a timed minecart rebound against the shared simulation. Short clocks force timeout scoring during these progression checks. Separate checks sink both balls on Crystal Hollow before its deadline. The network tests do not establish that humans have finished every hole, or that a real mobile network will have low latency.

For a device check, join a private room from a phone and desktop. Watch both balls move, compare the clocks, finish one ball early, cycle spectators, reload the host tab during the next hole and verify that the new host can rematch. Test portrait and landscape before publishing.

To verify every actual cup capture on Crystal Caves, run the optional full match below. Two separate clients use recorded angle and power inputs from their assigned tee positions. Player collisions are off so the routes are repeatable. This uses the standard 120-second allowance and shortens only the countdown and between-hole break. The test checks both scorecards after every hole.

```sh
node server/online-test.js --full-caves
```

## Two-player capture tour on all four courses

Run the longer test from the root after setup.

```sh
node server/online-test.js --tour
```

The test opens eight independent WebSockets and plays four two-person Classic matches concurrently. The clients use the shared simulator to plan from authoritative snapshots, then submit ordinary Roll and Lob shots. No test sets a live ball position or score. It checks cup depth, stroke counts and matching score tables on each hole. It uses short countdowns and breaks with the usual 120-second allowance. Collisions are off to keep the paths independent. Separate tests exercise contacts and a twelve-player simultaneous launch. Allow several minutes and keep the local machine awake.
