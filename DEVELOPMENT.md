# Status (22 Dec 2026)
Based on the owner's 8-phase brief. Lob stays removed (owner's later request overrides the brief).

## Done
- Phase 1 (audit and stabilise): partial. Crash and wall faults fixed, baseline tests added.
- Phase 2 (ball, camera, controls): partial. Wall camera fixed; aim dots, power arc, touch aim already existed.
- Phase 3 (multiplayer): partial. Rooms, codes, invites, collisions, reconnect, host handover, spectating and rematch exist.
- Nine Caves holes, stroke play, practice, basic settings and sound.

## Still to do
1. Phase 1/2: test on real phones (iOS and Android), measure frame rate and memory over repeated rounds, tune ball feel.
2. Phase 3: ready-up, more host settings (timer, stroke limit), test with 12 players and on a slow network.
3. Phase 4: Caves visual and layout overhaul: elevation, slopes, branching routes (holes are flat now).
4. Phase 5: live 3D menu background, course select, loading screens, transitions, ambience volume, richer audio.
5. Phase 6: Forgotten Mines, Lost Kingdom, Molten Core (27 holes); reusable synced obstacles and hazards.
6. Phase 7: Speed Golf, Party Golf, custom match options.
7. Phase 8: graphics presets, optimisation, full QA.

## Next step
Real-device playtest, then ready-up and host settings, then one Caves hole with a slope as a prototype
(physics already reads `hole.hills`; the floor and rails are still drawn flat).

## Working on it
Source is flat in the repo root; prepare.cjs builds js/, css/ and server/ at deploy time. Edit the root files only.
Rollback: keep this ZIP and the last good Git commit.

## Local test
Use a fresh copy of the folder (prepare.cjs adds subfolders):
    node prepare.cjs
    cd server && npm ci && npm test   (about 3 minutes)
    npm start                         then open http://localhost:8080
