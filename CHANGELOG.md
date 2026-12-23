# Changelog


## Phase 1
- Audited the flat upload, original nine holes, multiplayer, storage and deployment. Added a capture assertion and fixed rebuilds with tracking that protects edits to generated files.
- Baseline passed physical replays and a two-client network run. Outstanding at this point were Lob, real terrain, expanded lobbies, art, menu, audio, courses, modes and device QA.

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

## Phase 8
- Consolidated render sizing, added quality and resolution controls, batched celebration geometry, limited cached textures and provided optional browser checks. Repeated Molten Core scene cycles returned to the same sampled resource counts. Two browser sessions agreed on Speed scores and survived reload.
- Updated README, multiplayer protocol notes, hosting and rollback instructions, test evidence and outstanding QA. Physical-device, latency, sustained performance, public hosting and human difficulty validation are still open.

## Follow-up verification
- Added the top-down route guide with live online positions, obstacle timing, cup, current aiming direction and per-hole tip. Added mobile practice, map, invitation, spectator, layout and rematch checks. The public room test now verifies twelve simultaneous launches.
- Reduced shared simulation overhead and made live shot planning yield between samples. Four concurrent two-person rooms completed all 36 holes with matching scorecards. See TEST-RESULTS.md for observed scores and remaining hardware and human testing.
