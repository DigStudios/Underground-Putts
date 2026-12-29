# V7 development

Edit the flat files beside index.html. The game loads those files directly. Run node server.js for the local web and WebSocket service. The release archive includes ws 8.18.3. To install from the lockfile in a fresh source checkout, run npm ci --ignore-scripts.

## New modules

27-map.js supplies the planner. The rail estimate uses shared restitution and slip functions from 10-rules.js, assumes flat ground and previews one rebound. 28-replay.js samples the path at about 20 Hz, interpolates between frames and skips abrupt discontinuities. The ghost is visual only. Replays omit aiming delays and use the saved obstacle clock. 29-art.js builds the new materials, landmarks and animated title scene.

Storage is browser-local. Private browsing, file mode, clearing storage or quota limits can prevent retention. The daily calendar uses the local UTC date and allows restarts. Daily scores are personal challenges without competitive verification.

## Tests

- Run node v7-test.js for spring response, launch height, alternate routes, portal captures, step grouping and 365 calendar dates.
- Run node round-test.js for a full nine-hole authoritative WebSocket score check on port 8139.

- `node route-test.js` replays all 36 recorded winning routes for a quick regression check.
- `node v6-test.js` checks both routes on four forks, blocking phases, track heights and 32 release times with two step groupings.
- `node rules-test.js` runs surface, ball, stroke-limit, hazard, and shot-power checks.
- `node mp-test.js` runs two real WebSocket clients against a local server with accelerated hole timers on port 8137.
- `node load-test.js` tests a full room on port 8138 with delayed commands, reconnect, duplicate shots and stale input.
- `node caves-test.js` searches for successful routes through all 36 holes with moving obstacle clocks. This can take several minutes. Pass a zero-based course and optional first hole, e.g. `node caves-test.js 2 7`.
- `npm test` runs all eight simulation and server suites. The last suite is the slower route search.
- `node browser-test.cjs` runs a separate touch and WebSocket check with a fresh headless Edge profile and a loopback server on port 8345. Run in the project root. Set BROWSER to a Chromium-family executable if Edge is elsewhere. The temporary profile contains screenshots. This test uses real-time gestures, so a very slow machine may need a longer wait.

## Design notes

Fork layouts are in 11-course-builder.js. The outline and island supply both the rendered turf and the contact segments. Check clearance along both branches before adding props. The moving cart uses CART in 10-rules.js, barAt in 15-physics.js and a batched model in 20-graphics.js. One world unit represents one metre. Physics uses a rectangular contact envelope rather than individual ore and wheel contacts. Rail joints and shadows are decorative. A stopped ball in the cart path moves to the nearest clear side of the rails before aiming resumes.

18-drift.js and 18-cavern.js embed mono PCM as base64 for direct offline playback. To replace a loop, use your own 24 kHz WAV file and pass its base64 payload to installBed with the same key. The mixer starts after user input. The loops share one audio context with rolling and contact sounds. Most scenery is batched with vertex shading, cached glows and turf light pools. The ball uses directional lights. There are no real-time scene shadows or global illumination.

## Engine

The browser and server share 10-rules.js, 11-course-builder.js, 14-controls.js, 15-physics.js and 23-pro-physics.js. sim.js wraps the shared functions per room. Use real-device playtests to calibrate par, input range and render settings. Keep the original V6 archive for rollback.
