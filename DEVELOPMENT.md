# Underground Putt development log

The editable source is the flat repository root. The browser loads numbered classic scripts in index order. They share lexical globals. The server creates one simulation per room from those same course, control and physics scripts. Keep the current script order and add any simulation dependencies to sim.js. Use node prepare.cjs after edits before testing. The server, js and css directories are generated locally. Keep them out of the flat upload.

## Phase 1 • Baseline and stabilization

Source was Underground-Putt-FINAL-upload.zip. Preserve the original ZIP for rollback. Node 24.22.3, npm 10.9.2, Three r128, ws 8.18.3. All nine original holes were sunk by a waypoint replay in 1/2/2/2/1/2/2/3/3 strokes. Two independent sockets shared a nine-hole timed round and a second race to two aces. The original solver conflated pickup with capture. Regeneration failed when a generated copy differed from a root edit. Single-hole instructions were stale. No Lob, no non-green surface, no populated hills, no ready check. Multiple resize handlers overrode each other. Per-hole sign canvases persisted, and each celebration added up to 70 individual meshes. Hidden overlays and a global touch-action rule need phone checks. Physics uses a 720 Hz fixed step on both sides, with interpolated remote positions and client prediction. Dynamic interactions need a single shared match clock.

## Phase 2
- Added Roll and Lob launch, an in-world power ribbon and loft guide, fine aim with Shift, cancellation with Escape, camera clearance and isolated room simulation clocks. Physics regression tests, nine Caves replays and browser charge, cancel and release checks passed. Verify phone framing and online shot restrictions next.

## Phase 3
- Classic now includes Quick match, guest readiness, host-set limits, shot validation, shared obstacle time, terrain-aware contacts and lower idle network traffic. Local server tests passed for 12 seats, two-player contacts, pickup, 9 timed holes, resume, migration, rematch and automatic advancement. Browser-to-browser testing and additional modes remain.

## Phase 4
- Crystal Caves retains the original nine routes and par 17. Added contoured mesh terrain, friction patches, banking stone, side passage, batched cavern dressing, waterfall, animated lake and coloured ball enamel. All 9 captures passed. Headless Edge built and rendered all 9, with a captured charging view on Twin Bends. More courses and device checks remain.

## Phase 5
- Added original vector lettering and live 3D main menu, hole selection, individual practice, pass-and-play, result cues, timed introductions interrupted by input, real script progress and synthesised ambience, music and impacts. Headless Edge showed 23/23 script loads, a 16-draw menu frame, touch practice, settings and private room launch. Phone and landscape screenshots reviewed. Physical touch devices and audio balance still need playtesting.

## Phase 6
- Added Forgotten Mines, The Lost Kingdom, The Molten Core and shared moving mechanisms. All 36 loaded and rendered in headless Edge. Tests recorded 72 captures from the centre tee and verified obstacle responses. Difficulty tuning with human players and all spawn positions remains open.

## Phase 7
- Added server-scored Speed and Party, shared rank handling, one-decimal time cards and mode-aware standings. Passed two-client Speed finish and pickup, Party launch, timed minecart comparison, simultaneous aces, and progression and rematch on all four courses. Network quality over the public internet remains unmeasured.

## Phase 8 • Local release candidate

- Merged the resize paths, bounded pixel density, added Low, Medium and High settings, instanced celebrations, reduced per-hole sign caching, kept audio loops reusable and measured repeated scene loads. Standard, extended and full Caves tests were exercised against local servers. See TEST-RESULTS.md for limits and open checks.
- Keep the exported phase archives separate from the deployment tree. To recover, extract a checkpoint into an empty folder. Never mix generated files across milestones. The supplied original archive is the pre-change fallback. The phase 8 archive retains the first release candidate. The final ZIP includes the follow-up verification below.
- The project still uses the flat upload, original package versions, one server and no extra runtime services. Browser settings are read with defaults merged over the same bg_set key, with quality, resolution and ambience added. The saved name uses bg_name. The same sessionStorage golfRoom key holds the resumable room.

## Final verification and route guide

The clean extraction and npm checks passed. An additional live tour confirmed both golfers sunk every hole on all four courses. The server compiles only the fixed local shared script list with vm.compileFunction. Each room still gets private state. The long test yields during shot selection to keep all connections responsive. The route guide uses the same obstacle poses as the scene. Press M or tap the hole name. Local simulation pauses while the route guide is open. A network game continues, including the positions and timer shown on the map.

## Where to resume

1. Start from the final flat root. Run node prepare.cjs, install with npm ci in server, then use npm test. The extra commands in TEST-RESULTS.md run the 36-hole socket progression, the two-golfer Caves capture run and the optional browser checks.
2. Play a mixed physical phone and desktop room with collisions enabled. Check portrait, landscape, menu scrolling, tap to spectate, background recovery, audio and rematch. Record device, browser, frame times and connection conditions. Run a human playthrough across all four courses, comparing difficulty with the automated tour results.
3. Tune hard gates and jumps from human results. Change layouts and parameters in 11-course-builder.js. The angle and power replays in course-test.js will reveal route changes. Keep a replay only if actual cup depth qualifies. For a new mechanism, update 24-course-life.js and 27-obstacles.js together. Render and collision share obstaclePose and hole.elapsed. Keep the ball resting envelope clear of moving solids and the tee and cup clear of slopes.
4. Use the staging checklist in UPLOAD.md after owner approval. Preserve the previous production commit and settings. Never update a room simulation separately from its matching client files.

## Code map

| System | Files |
| --- | --- |
| Browser entry, player name, menu, local setup | index.html, styles.css, 01, 03, 04, 05, 06 |
| Course definitions, surfaces, contacts | 11, 15, 23, 24 |
| Course draw, ball, cup, moving props and scenery | 12, 20, 22, 27, 28 |
| Turns, scoring, input and frame loop | 13, 14, 16, 21 |
| Audio, preferences, viewport and invites | 17, 19, 25 |
| Rooms, authoritative physics wrapper, prediction | server.js, sim.js, 26 |
| Generation and service configuration | prepare.cjs, package.json, package-lock.json, render.yaml |
