# Test report • local release candidate

Tested on Windows with Node 24.22.3, npm 10.9.2, bundled Three.js r128 and the locked ws 8.18.3 dependency. The input was Underground-Putt-FINAL-upload.zip. No production traffic, database, GitHub push or Render deployment was involved.

## Automated results

| Area | Observed result | Scope |
| --- | --- | --- |
| Packaging | Passed | Prepared a fresh extraction, installed the locked production dependency from the local npm cache, ran npm test, started the Render entry point on loopback and checked /health, index.html and all 24 linked scripts and styles. A second prepare changed zero files. |
| Input baseline | Passed | Original solver plus separate nine-hole replay checking physical cup depth. Two live sockets played a timed nine-hole round and sank simultaneous first-hole aces. |
| Physics | Passed | Launch, wall bank, loft, out-of-bounds return, pickup, deterministic motion and independent room state |
| Course completion | 72 of 72 captures | One Roll-only and one Lob-only route per hole. Every replay reaches cup depth. Each valid release adds exactly one stroke. |
| Obstacles | Passed | Moving barriers and cart, rotor, closed and open crossings, lift, bridge, rotating deck, fluids, rough, fairway, sand, wind, boost, belt, vent and tunnel |
| Lobby | Passed | Public quick match, private visibility, 12 actual socket seats taking simultaneous shots, consistent motion and single strokes, full room, guest permissions, readiness and host rule changes |
| Classic online | 18 of 18 captures | Two independent ws clients sank all nine Crystal Caves cups using their assigned tee positions and recorded inputs. Both scored 11. Collisions off, 120 seconds per hole, abbreviated countdown and break. |
| Full online tour | 72 of 72 captures | Four simultaneous Classic rooms with two independent WebSocket clients each. The unmodified game server confirmed both balls below the rim and identical cards on all 36 holes. Normal 120-second limit and 8 shots, collisions disabled. |
| Four timed online rounds | Passed | Two clients sent shots on every hole and compared authoritative clock, motion, scores, host changes, resume, progression and rematch. Accelerated timeouts ended these holes. This is separate from the 18 captures. |
| Contacts and modes | Passed | Live crossing shots changed direction without extra strokes. Duplicate shot suppression, stroke caps, Speed capture and pickup penalty, Party Turbo velocity, Ice resistance and a timed minecart collision were checked. |
| Browser scenes | 36 of 36 rendered | Headless Edge with software WebGL. Practice build and draw on every hole. Checked the loading counter, screen rotation, settings and render scale. |
| Browser networking | Passed | Independent desktop and touch-emulated sessions joined by code, readied, started a Speed match and agreed on both first-hole times. Reload restored the phone seat. A cancelled touch left the count at zero and the following shot reached the desktop. |
| Layouts and browser flows | Passed | Checked main controls for overlap and clipping at 14 sizes from 320 × 568 to 1920 × 1080. Checked map, practice retry, invite URL, spectating two remaining players, host handoff, Party Ice results and a rematch with cleared scores. |
| Repeated builds | Stable sampled counts | Low detail at 60% resolution. Three nine-hole Molten Core cycles returned to the same first-hole view with 20 geometries, 9 textures and 20 draw calls each time. A single instanced burst took the frame to 21 calls, then back to 20 with no active particles. |

The full online tour planned from each client's assigned position and the shared obstacle clock. Two complete cards were checked on every course. Recorded totals are below. Different release timing can change the result.

| Course | Golfer 1 | Golfer 2 |
| --- | ---: | ---: |
| Crystal Caves | 14 | 12 |
| Forgotten Mines | 16 | 16 |
| The Lost Kingdom | 20 | 19 |
| The Molten Core | 20 | 23 |

The first full-tour run timed out while synchronous planning delayed the clients. After yielding between candidate shots and reducing simulation overhead, the repeated run completed. The protocol and default stroke and time limits are unchanged. The automated tests use abbreviated countdowns and breaks.

The course solver uses precise angle, power and delay values with default gravity and a centre tee. Roll used 1–3 strokes and Lob 1–4. This checks possibility, not human difficulty or every spawn and modifier combination. The live tests run against temporary Node servers. Scripted inputs drive the real clients. There are no in-game opponents pretending to be online golfers.

The first two-browser simultaneous-ace check timed out with player contacts enabled. The repeatable ace fixture now disables contacts so the balls can follow converging lines. The separate collision test exercises contacts with both clients. The smartphone session uses browser emulation, including touch start, move and release. It does not represent a physical phone.

## Repeat the checks

First prepare and install according to README.md. From the project root, run the following.

```sh
cd server
npm test
cd ..
node server/online-test.js --all-courses
node server/online-test.js --full-caves
node server/online-test.js --tour
```

The standard test runs physics, all course routes, obstacle fixtures and a local socket suite. The extended network tests use wall time. Allow a minute or two for most checks and several minutes for the tour. Keep the system awake. To run only Caves replays use `node server/caves-test.js`.

The optional browser harness is separate from the production installation. It requires Playwright resolvable by Node and a Chromium-family browser. Use a development environment with Playwright and its Chromium installed, or set GOLF_BROWSER to the local Edge or Chromium executable. Run `node browser-check.cjs scenes` and `node browser-check.cjs clients` from the project root. Set GOLF_SCREENSHOTS to an existing folder for screenshots. The scenes command checks graphics settings and repeated Molten Core loads. The clients command checks desktop and touch-emulated online play. Run the following extra checks from the same directory for the route guide, viewport bounds, invite, spectating, results and rematch.

```sh
node browser-check.cjs layouts
node browser-check.cjs spectate
node browser-check.cjs rematch
```

## Visual review and open issues

Captured views were inspected for the desktop and phone menus, practice maps, landscape play and lobby, shot meter, rising terrain, Speed scores and volcanic course. Short screens use scrollable menus. Scorecards scroll horizontally on narrow phones. The ball camera retracts near rails. Extreme camera angles and the view behind moving obstacles still need device testing.

- Human playtesting of all layouts, jump timing and progression remains open. The new routes use continuous raised lanes, split lanes, shortcut portals, moving supports and shaped hills. They do not implement stacked, intersecting floors. Moving platforms use a support window with gentle assistance near rest. Decorative props use simple collision envelopes.
- Confirm on real Android and iOS phones and tablets, including safe areas, multitouch, fullscreen availability, audio mix, browser suspension and battery use. Verify invitation sharing on the intended HTTPS domain.
- No sustained frame-rate target, long-session memory guarantee or production capacity claim is made. The measurements above are renderer counters. Check real GPU frame time and sustained heap usage with a 12-player room. Run mixed-network tests with latency and brief packet loss. Verify spectator switching, Ice balance and rematches with human players.
- Rooms live in one server process. Deployments end matches. Automatic recovery depends on the same tab reconnecting before its seat expires. The online service and GitHub integration were not changed.
- All four online courses were completed by scripted clients. The full tour is a diagnostic test sensitive to timing and machine load. Human playthroughs and final balance testing remain open.
