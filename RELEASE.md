# Underground Putt V23.14 • Release notes

**Hold the App Store submission.** This is a complete game source ZIP with the web game, Node service, regression tests and an unsigned iPhone project. The public publisher, support address and HTTPS game origin are configured. The App Store upload still needs an Apple Bundle ID, device testing, signing and validation. No service was provisioned, no live player data was touched and no build was submitted.

## Ramps and island landings

All 19 jumps across nine holes have a curved wooden run-up and a flat landing. Each ramp rises about 2.2 metres over 6.4 metres and finishes at 38 degrees. Watch your approach speed. Too little power can send you back down the curve or into the gap. The ball bounces and keeps rolling after landing. The sides of intermediate islands are open, so leave room to slow down. High-power drives on jump holes have extra range to clear the widest gaps. Older Career shots are verified with their original physics.

## Underground Open standings

The live leaderboard displays a gold, silver or bronze trophy beside the top three golfers. The weekly course draw, placements and coin rewards are unchanged.

## World's Heart

Both spinners on hole 9 of The Molten Core turn 25% faster. Older Career shots keep their original timing during verification.

## Online course voting

After the match starts, tap a course or Mystery Map. Everyone sees live vote totals and can change their vote until all connected golfers have voted or 15 seconds have passed. The server breaks ties at random. Mystery Map and rounds with no votes pick a random eligible course. The selected card lights up for three seconds. In a Cup, vote twice before the first flyover. The second vote leaves out the first course. Voting applies to online matches, including Ranked and private rooms. Practice, Career and the weekly Open keep their own course selection.

## Weekly Underground Open

Tournaments opens one event card and a live leaderboard. A signed-in player gets one free entry each week. The week starts at 00:00 GMT on Monday and ends at the next Monday reset. Finish before that reset. Each week the server chooses three holes per map plus three more from the unused pool, shuffles them and saves the order for all players. The next hole is revealed only when it starts. Every new hole has a flyover. The normal 12-shot limit applies. Missing the cup after 12 scores 13.

The Open needs a connection. The server calculates the shot from your saved position and shot controls. The ball rolls immediately while the server verifies and saves the shot. You can aim again after the ball stops. If the server is slow, your next putt waits for confirmation of the previous stroke. If the connection drops, open Tournaments and resume with the same account. A second device shares that attempt. Completed scores and usernames appear in standings, which refresh approximately every 10 seconds while visible. The top 100 finishers and your own rank are shown. The separate online holes-in-one leaderboard is unchanged.

Lowest total wins. Ties use most aces, then eagles, then birdies, then lowest back nine, then scores from hole 18 backwards, then earliest finish. Prizes are coins only. First earns 750, second 500 and third 350. Top 10%, 25% and 50% earn 200, 150 and 100 respectively. Other finishers earn 75. Percentiles use completed entries only, rounded down. Each finisher earns the highest applicable prize once. Incomplete entries earn nothing.

Deploy all runtime files including open.cjs together. Keep your existing Turso credentials, database and outbox settings. Startup creates up_open_week, up_open_entry and up_open_award automatically. No manual SQL or new secrets are needed. The running server settles each closed week within its next five-second check and retries on startup after downtime. Coins appear at the next wallet sync. To check locally run npm test. Use test accounts for release checks because entering on a live account starts that week's attempt.

## V23.10 web updates, Sports and online names

V23.10 checks for updates on opening, on return, after reconnecting and every 10 seconds while visible and online. When a new release is live, refresh once or choose **Restart now**. The prompt can appear while offline files are still downloading. Use **Later** to finish your hole. If the server is unavailable, the last complete offline version can still load. Tabs running V23.9 or earlier use their old update process until this version has loaded once.

The shop has 17 unlockable balls. Tennis Ball, Volleyball and Cricket Ball cost 500 coins each. Tabs are accessible from category and ball views. Existing purchases and match payouts are unchanged.

Signed-in players appear by their verified username in lobbies, matches, quick chat and results. Guests have numbered labels. Your own leaderboard row shows your username when signed in. Other leaderboard entries stay numbered.

## V23.9 online podium rewards

New public and division finishes pay 35 coins for first place, 25 for second and 15 for third. Existing eligibility and tie rules still apply. Previously paid matches retain their original credits. The career total stays at 3,175 coins.

## V23.8 career coins

Rookie remains at 175 coins. Amateur pays 400, Professional 600, Elite 800 and Championship 1,200. The last four tours pay 3,000 combined. Each checkpoint still pays 25 coins. Existing verified finishes receive the higher bonuses automatically on the next wallet sync. No replay or import is needed.

## V23.7 cups, results and pricing

Putts slow slightly sooner at low speeds. Softer rail hits retain less rebound speed. The cup diameter grows by 20% from 46.6 cm to 55.92 cm. The liner and base are white with cool shadows. Once the ball drops below the rim, play waits one second before showing the golf result in a white cloud. Older career shots retain their original cup size for verification.

Sports and Arcade cost 500 coins each. Anime and Spooky cost 750 coins each. Previous Eyeball purchases stay at their original cost. Restart older tabs after the update.

## V23.6 shop update

Spooky introduces Eyeball for 500 coins. Dartball now wraps the board across both hemispheres. Previously purchased Dartballs keep the same ID and require no repurchase. Both designs roll with the ball. The shop has 14 unlockable balls plus Classic. The existing itch.io launcher still works.

## V23.5 phone controllers and Render uploads

The controller can occupy any gamepad slot. Menus support the left stick and D-pad. Controller shots cancel on disconnect. Touch remains available if the browser denies gamepad access. See README.md for controls and the itch.io launcher.

The server still uses recovery.cjs. Its test is now test/account-recovery.test.cjs. This avoids a filename collision on upload. A build check catches stale test code at the root. No storage migration or change to the Render commands is required for this fix.

## V23.4 menu update

Restored the original locked Tournaments button between Online and Shop. It opens the Opening Soon panel. Tournaments are unavailable. Review the placeholder before App Store submission. On the itch.io embed, account buttons open the main site in a separate tab. Guest saves may be separate.

## V23.3 gameplay fixes

Spinning obstacles remain opaque. A blade can deflect a ball already touching it at release or strike a resting ball when it reaches it. You can play again as soon as the ball stops. An automatic impact adds no stroke. The camera moves closer and higher when an obstacle is behind the ball. The finish decorations sit beyond the back rail and move out of view when the camera is behind them.

The playing ball is 12.5% smaller in diameter, approximately 27.87 cm. The cup size and shot power are unchanged. The game, shot preview and multiplayer service use the same radius. Older Career shot records are verified using their original physics. Existing progress carries over. Replay ghosts use a separate slot so older trajectories do not appear in the new game.

Publish the game and server together. Restart all older clients before playing multiplayer. Test putting from behind the cup and timing the arms on Crystal Hollow and Furnace Spin.

## Welcome screen and account recovery

Players choose Log in, Create account or Play as guest before reaching the main menu. Returning players with a session can continue as their golfer or switch. Choosing guest keeps progress separate. Log out first on shared devices.

Passwords now accept 8–128 characters. Save the single-use code at signup or when logging in to an existing account without a code. An already signed-in player can get a code in Account with the current password. Forgot password? works with that saved code immediately. Optional email recovery requires a configured sender and a previously verified address. See RECOVERY.md. Accounts already locked out without recovery proof cannot be reset by username alone.

Deploy the client and Node service together. Keep the same Turso database. Back up before deployment and record the current commit for rollback. Check the revised privacy disclosures against your actual configuration.

## App Store kit

Open START-HERE.html for the updated walkthrough. It includes the optional Windows cloud build route. Follow steps 1–3 for GitHub and Render. The web game needs no additional setup command. Step 5 is for the Apple Bundle ID and build number. Store-listing.txt includes proposed English metadata and review notes.

This kit adds /support.html, a shared Xcode scheme, a preliminary Product Interaction disclosure for saved progress, public configuration checks, a server verification command and an optional cloud build template. It omits the redundant browser fullscreen control from the iPhone resources. The template is inactive until explicitly generated and used on a configured third-party service. It has not been tested on a macOS runner. Review its upload settings before running.

## Before release

1. **Back up the existing database before any push that could deploy automatically.** Keep the same production domain and database where possible. Back up any local pending-result database too. Wait for pending saves to drain. If switching from SQLite, use the README procedure against a clean staging database. Verify sign-in, Career, credits, spending, ownership and equipped balls against the backup. Sessions are deliberately excluded from import. Avoid overlapping writes during cutover.
2. **Check release.json.** The service is https://underground-putts.onrender.com, the publisher is Underground Putt and the email is undergroundputthelp@gmail.com. Verify inbox access. Never put tokens or passwords in that file. Review policy.cjs against your real hosting, support process, log and backup retention, deletion and data use. Rebuild with `npm run build`. Verify the public /privacy.html page and the in-game Privacy screen when logged out. Use the policy URL and a working support URL in App Store Connect.
3. **Stage the entire service.** The included tools/render.example.yaml would use a paid Starter service and a 1 GB disk. Review pricing before applying it. Use one always-on instance with HTTPS and secure WebSockets. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN privately on the server. Mount persistent storage for PUTT_OUTBOX. Test first with a separate Turso database. Run `node turso.cjs check` there. Verify /health and /health/storage, expecting turso, connected true and zero pending saves. Exercise registration, login, sync, prizes, purchases, deletion, a database outage and restart. Confirm a queued result settles exactly once and deleted data stays deleted. Keep rollback backups. Live games are in memory and end at server restart. Simultaneous disk and database failure can lose unconfirmed results.
4. **Build the iPhone app on a Mac.** Use Node 26.15.1, run `npm test` and then `npm run ios` from the extracted root. This generates ios/Game.html, Notices.txt and Origin.txt. Origin.txt already points to https://underground-putts.onrender.com. Open ios/UndergroundPutt.xcodeproj. Set your Apple team, replace com.example.undergroundputt with your registered bundle ID and set the correct version and unique build number. The supplied target is iPhone only, iOS 16+, version 23.14 build 1. It uses the existing icon resized to 1024 pixels. Check the launch screen, icon, generated plist, privacy manifest and signing. Use a currently accepted Xcode and iOS SDK. Archive, validate and upload to TestFlight. Regenerate the bundled resources whenever client code or release settings change.
5. **Test a signed build on real iPhones.** Cover first launch, a complete round, small and notched screens in both orientations, left and right controls, Hold, Pull, aim wheel and a controller. Check audio, motion, heat and frame rate. Test airplane mode, a slow server, cookies through force quit and relaunch, logout, failed and successful deletion, switching accounts, guest backup and restore. Test invitations, two phones in one game, backgrounding, reconnect and Cup rematch. Verify same-origin account calls and WebSockets from WKWebView. Browser tests cannot prove that the native client works.
6. **Complete App Store Connect.** Review the privacy answers and manifest against actual data collection, including linked identifiers and gameplay, and confirm age rating, support, screenshots, rights, export compliance and any moderation obligations. Provide review instructions and working access to account-only areas. Confirm Apple's minimum functionality and other review requirements. Allow time for review.

Useful references include [Apple submission requirements](https://developer.apple.com/support/upcoming-requirements/), [review guidelines](https://developer.apple.com/app-store/review/guidelines/), [account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/), [privacy disclosures](https://developer.apple.com/app-store/app-privacy-details/), [privacy manifest keys](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacycollecteddatatypes/nsprivacycollecteddatatype), [scene lifecycle](https://developer.apple.com/documentation/technotes/tn3187-migrating-to-the-uikit-scene-based-life-cycle) and [Render disks](https://render.com/docs/disks).

## Original audit follow-up

All 34 findings are tracked below. Items requiring service or Apple verification remain open until the steps above pass. No new courses, game modes, music, prices or scoring rules were added.

| ID | Change and verification |
|---|---|
| A1 | Added unsigned iPhone source, launch configuration, icon and initial privacy manifest. Checked project references and resources. Native compile, signing and review are outstanding. |
| A2 | Packaged scripts, images, font and audio locally and configured the server origin for online play. Tested the packaged page on a loopback server in Edge. Verify the native WebKit origin and sessions on device. |
| A3 | Added password-confirmed account deletion including saves, sessions, purchases, rankings and credits. Tested rejection, successful removal and login refusal. Active games and pending results delay deletion. A failed attempt now resumes saving. |
| A4 | Added an in-game policy and public page. Checked both render. The requested publisher and contact are set. Review the retention details and confirm inbox access. |
| A5 | Signed-in players appear by their verified username in lobbies, matches, quick chat and results. Guests have numbered labels. Your own leaderboard row shows your username when signed in. Other leaderboard entries stay numbered. |
| A6 | The original locked Tournaments entry and Opening Soon notice are restored in V23.4 by request. |
| A7 | Updated the hosting example to always-on with persistent storage. Checked configuration and recovery locally. Live availability remains untested. |
| S1 | Merge stored Career progress before writes and handle other tabs. Tested overlapping saves with a shared store. |
| S2 | Corrected guest backup keys. All 45 current practice bests survived a round trip. |
| S3 | Added session memory and a warning when storage fails. Tested blocked storage and retry after quota exhaustion. Temporary data can still be lost on close. |
| S4 | Unreachable session lookup now offers retry or explicit guest play. Tested offline fallback and reconnection. |
| S5 | Server confirms guest ownership before moving saves. Tested an interruption after signup and recovery with a subsequent sync. |
| S6 | Linked keys, timeouts and cancellations now end restore cleanly. Simulated each response. |
| S7 | Online results no longer update practice records. Checked the online result call path. |
| S8 | Keep the best score separately from qualifying shot evidence. Tested repair without losing the earlier best. |
| S9 | Extended import to accounts, receipts and equipment. Repeated a simulated import with credits and checked balances. Use staging before any real migration. |
| S10 | Separate guest records, names, follows, replays and cached wallet data. Tested key and account switching. |
| M1 | Award podium places among distinct eligible golfers. Tested timeouts, duplicates, tied payouts and repeated writes. |
| M2 | Players can leave a pending result. Persist unconfirmed cloud writes and retry with stable IDs. Tested leaving, disk queue recovery, deletion guard and clean next restart. |
| M3 | Block duplicate golfers joining the same division via room code. Tested rejection. |
| M4 | Restore the first Cup course on rematch and lobby return. Tested repeated legs and one payout per Cup. |
| M5 | Require a connected opponent for a division start. Tested solo rejection and disconnected rooms. |
| M6 | Compare current layouts on raw stroke boards. Old records remain in history. Tested old and current entries. |
| M7 | Filter friends before limiting results. Tested a golfer outside the first 1,000 rows. |
| M8 | Preserved existing public ranking for eligible private Ranked and Cup rounds. Added and checked an explicit lobby warning. Casual rooms do not post standings. |
| P1 | Repositioned the aim wheel around the scaled controls. Checked a range of sizes and lift settings and the reported 667 × 375 landscape overlap in Edge. |
| P2 | Reapply saved Low graphics on reload and resize. Checked browser reload and simulated pixel ratios. |
| P3 | Use elapsed time for controller aim. Simulated 30, 60 and 120 frames per second. |
| P4 | Made the existing wrecking-ball collision radius visible at turf level. Checked all four bases. Physics and stored shot rules stay unchanged. |
| P5 | Busy checkpoint verification retries with backoff. Tested server busy response, client retry and confirmation. |
| P6 | Added one-time recovery codes and optional verified email. Tested limits, expiration, replay rejection, simultaneous reset attempts, session revocation and score preservation with local fixtures. |
| P7 | Corrected the README to cover all 13 paid ball cosmetics and both earned-coin prices. Checked shop documentation and purchase logic. |
| P8 | Replaced the upload-only test with gameplay, account, database, multiplayer, packaging and recovery checks. |
| P9 | Trigger the existing ace cue once for the local online golfer. Tested the event and reconnect with simulated audio. Listen on a phone before release. |

## Reproduce the local tests

Run from the extracted root. The Node tests use built-in modules and the bundled game files.

- `npm test` checks the core suite, including a simulated 12-player room and rejection of a 13th participant. Database tests use local SQLite and a simulated Turso transport. No production credentials are needed.
- `node test/rotors.cjs` checks the moving arms, rounded tips, hubs, initial contact and resting balls.
- `node test/courses.cjs` runs 945 paired shots across all 45 holes and one short putt per hole. It can take several minutes.
- `node test/loopback.cjs` uses local port 18651 for two real WebSocket clients, settled shots, host transfer and reconnect. It uses an in-memory database.

Additional browser checks used isolated Edge profiles, a mobile viewport and local test accounts. The packaged page was served locally for those checks. The browser harness paused continuous animation for deterministic UI checks. These checks do not measure device performance or cover every possible play sequence. Email tests used simulated delivery. Real delivery, production availability, live Turso behavior, native compilation and App Review remain unverified.

