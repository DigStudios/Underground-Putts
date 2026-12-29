# Underground Putt V7 assets

The V7 gates, portals, bumpers, jump strips and golf ball materials are original game-code geometry and textures. The title scene uses the same engine as gameplay. The report shows captures from this build. No new external asset service was added.

The project builds on the supplied Underground Putt V4 game and its V5 revision. Existing project assets retain their original ownership. The V6 courses, minecart geometry, course props, particle colors, surface painting, signal lights and markers are created in game code. No external asset service is required at runtime.

The two original audio loops were generated with OpenAI Sound for this game. Their playback copies in 18-drift.js and 18-cavern.js are crossfaded 24 kHz mono PCM. The shipped loops are 47.5 seconds and 17.5 seconds long. Rolling, cart movement and impact effects are procedural Web Audio. No third-party song or recording was added.

Three.js is bundled under the MIT license in THREE-LICENSE.txt. The server uses ws 8.18.3 under the MIT license in node_modules/ws/LICENSE. Keep both notices when redistributing. Refer to the terms applicable to your supplied project and generated assets before publication.

- art-0.jpg to art-3.jpg: renders of the game courses.
- font-menu.woff2: Barlow Condensed Bold, SIL Open Font License 1.1.
