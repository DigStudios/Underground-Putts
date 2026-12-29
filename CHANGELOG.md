# Underground Putt V7 menu redesign

- New tiled main menu (Play Solo, Play Online, Tournaments, Shop, Settings, Quit). Daily descent is now inside Play Solo.
- Golf balls are plain white, without stripes.
- New files to upload: 30-menu.js, art-0.jpg to art-3.jpg, font-menu.woff2. server.js now serves them.

# Underground Putt V7

- Added spring bumpers, launch lanes and one-way portals on twelve holes. Retained four previous forks. A new low island on Deep Drift can be cleared in flight.
- Added map aiming, fine adjustment, estimated bank lines and a smoother camera that follows bends, lifts near carts and follows rolling balls.
- Added a three-hole Daily descent challenge, personal records, medals, a best-run ghost and read-only shot replays using the original obstacle clock.
- Added a rendered title scene, a dimpled ball, hazard lighting, distinct finish gates, animated portal rings and interaction sounds.
- Reduced smoothing across portal jumps. Deploy V7 clients together with the V7 server.
- Expanded the browser, route, simulation and WebSocket checks.

# Underground Putt V6

- Rebuilt four holes as Prism Pass, Switchyard Split, The Sun Gate and Lava Needle. Added a bypass mound on each and nine further elevation features on three courses.
- Built eight animated minecarts across seven Forgotten Mines holes. Added moving contact response, wheel rotation, rail sounds and a clear stopping area. Updated moving geometry at each physics step.
- Added course-specific ore piles, lit temple columns, volcanic spires, warning lights, detailed gates, hazard rings and illuminated turf. Mapped belt graphics directly to the terrain.
- Added a branch flyover with a menu replay, updated course maps, route advice and separate V6 local bests. Existing V5 bests are left intact.
- Added original looping music and cave ambience, speed and surface dependent rolling, cart joint panning, club and cup effects and a landscape mixer.
- Added tests for timed shots, both branches, geometry and clock consistency. Updated the 36 route checks, the 12-client scenario and the browser test.

# Underground Putt V5

- Added a guest ready check for starts and rematches, host-selected time and stroke caps, and server-clock recovery for moving obstacles.
- Added a terrain-following arrow, continuous power colors, a compact percentage label, visible cancellation, optional vibration, optional dots and a pull-back control scheme. Hold is the default.
- Tuned launch speed, side rebounds, moving-barrier impacts, and the padded end cushion. Added 12 patches of rough, sand or slick turf.
- Replaced fixed par 17 with individual hole pars. Added tied ranks, pickup and timeout markers, local bests, standalone hole practice, restart and replay.
- Updated landscape layouts and hole maps. Added local player removal.
- Added direct offline launch, local multiplayer dependency, and automated physics and room checks.
