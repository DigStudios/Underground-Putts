# Underground Putt V23.14

**Windows and Render** — The public game address, publisher Underground Putt and contact undergroundputthelp@gmail.com are already set in release.json. The web build is ready to upload. Open START-HERE.html for GitHub instructions. Keep your existing Render service, Turso database and private settings. The hosting example in tools is for reference only. After deploying, use npm run check-web to compare the hosted game with this build.

Open START-HERE.html for the Windows or Mac walkthrough. Store-listing.txt contains draft App Store fields. RELEASE.md records the earlier audit fixes and limitations. Run npm test from the extracted root using Node 26.15.1. The test suite uses local fixtures. No package download is needed.

Use npm run setup for public configuration. This also sets the Bundle ID and build number and runs the iPhone resource generator. npm run preflight checks local consistency. npm run check-live contacts the configured service to check public pages, storage status, release version and socket opening. It expects the supplied hosted Turso configuration. Do not run it on a domain you do not operate. Neither command signs, uploads or submits the game.

## Upload to GitHub and Render

For a web-only update, extract Underground-Putt-V23.14-Render.zip into a fresh folder. On a branch of DigStudios/Underground-Putts, upload all extracted files together where package.json already lives. Keep existing Render configuration, database settings and secrets unchanged. Merge to main when ready. Live games end during restart. Use node prepare.cjs for the build and node server.js for startup. Verify https://underground-putts.onrender.com/version.json shows 95179017817bc1fc237b. Use the full GitHub ZIP for development, tests, iOS or the complete repository. Preserve its directory structure.

If Render reports that recovery.cjs cannot find ../accounts.cjs, the test may have replaced the server module. The correct recovery.cjs has an additive schema comment near the top and exports schema, open, delivery and address. The test has been renamed to avoid another collision.

## itch.io

Keep the current itch.io launcher if already installed. For a new listing after Render is live, create an HTML game at https://itch.io/game/new and upload Underground-Putt-V23.5-itch.zip intact. Mark it for browser play. Select Mobile Friendly and Click to launch in fullscreen. Preview before making the page public. Include https://underground-putts.onrender.com/ in the description for account access and controller support if blocked in the embed. Guest progress may stay separate.

The launcher loads the same Render site and needs a connection. New releases at the same URL load without another itch upload. To recreate the itch ZIP, copy tools/itch-launcher.html to an empty folder as index.html and zip that file at the top level. If your Render address changes, update both links in the launcher and upload the new ZIP.

## Golfer accounts

Run the included Node server. Use http://localhost:8080 for local testing and HTTPS for a public site. The frontend, account endpoints and game sockets share the same origin. File previews and static hosting support guest play only. Keep the server database private. Do not upload local SQLite files to the repository.

On the welcome screen, choose Log in, Create account or Play as guest. Signed-in players can continue as their golfer, switch accounts or play separately as a guest. Choose a unique username of 3–14 letters, numbers or underscores and a password of 8–128 characters. Sign-in names are case insensitive. Signed-in players appear by their verified username in lobbies, matches, quick chat and results. Guests have numbered labels. Your own leaderboard row shows your username when signed in. Other leaderboard entries stay numbered. Save your password in a password manager. Save your one-time recovery code when it appears. If you have an existing session, open Account and choose Get recovery code. Forgot password? accepts your saved code or, when configured, a code sent to a previously verified email. See RECOVERY.md for setup and limitations.

Sign up on the device with your guest golfer. This links the golfer, wallet and ball collection and moves the guest progress into the new account. To use a former golfer key, restore it through Online → Sync golfer before signing up. After linking, that key alone cannot access the account. Logging in to a different existing account keeps guest progress separate.

Career results and practice bests sync automatically. Account → Sync progress refreshes them manually. Coins and balls continue to come from the server. Replays and settings stay local. Sessions last up to 14 days. Choose Account → Log out on shared devices. When the server is unreachable, retry or explicitly continue as a guest. To permanently erase the account, finish or leave active games and wait for pending results, then use Account → Delete account and confirm with the password.

The server adds up23_users, up23_sessions and up24_recovery to the same SQLite or Turso database. Preserve your existing database and take a backup before updating. Deploy both client and server together. Players with an old tab should use Restart now.

## Playing camera


The default playing view rides low behind the ball. Pinch or use the mouse wheel to pull back for an overview. The V21 opening flyover still follows the full route and now lands in the closer view.

## Previous map fixes

Stopped balls settle on the nearer ferry bank. Island jumps carry farther with approach speed. Flag distances are marked direct. This build keeps the V20 flyovers and original cup. Previous career shot proofs remain supported.

Extract the complete ZIP with its subdirectories. Keep the full source ZIP separately. For multiplayer, deploy the repository to a Node web service. GitHub Pages alone can only serve the static game.

**Before deploying** — If players have earned coins on an existing local database, preserve a copy before pushing to GitHub. An automatic deploy may erase local data. See Existing SQLite balances below. This build requires both Turso variables on Render.

Open index.html after extraction. Career opens the Crystal Trail in Rookie Tour. Online supports up to 12 players. Shop opens the ball collection and store. Use Learn for the tutorial or Practice a hole. Settings contains display, sound and control options. For hosting, run node server.js and open http://localhost:8080.

## Course flyovers

The opening camera starts at the cup, follows the complete layout, then settles into your own aiming view. The flight takes about 5 to 11 seconds depending on the length of the route. Opening flights cannot be skipped by tapping. Reduce Motion remains available for solo play. Online, the server waits for connected golfers to load, starts the group flight, then waits for cameras to land before counting down. A stalled client gets up to 15 seconds to load and 8 extra seconds to land. Disconnected golfers do not block a start. COUNT_MS can extend the final countdown beyond three seconds.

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

## Ball size and obstacles

The playing ball is 12.5% smaller in diameter, approximately 27.87 cm. The cup size and shot power are unchanged. The game, shot preview and multiplayer service use the same radius. Older Career shot records are verified using their original physics. Existing progress carries over. Replay ghosts use a separate slot so older trajectories do not appear in the new game.

Spinning obstacles remain opaque. A blade can deflect a ball already touching it at release or strike a resting ball when it reaches it. You can play again as soon as the ball stops. An automatic impact adds no stroke. The camera moves closer and higher when an obstacle is behind the ball. The finish decorations sit beyond the back rail and move out of view when the camera is behind them.

## Into the Deep

V18 rebuilds 44 holes around the scale of Furnace Spin, which retains its V17 layout. The four Career courses also appear in the Championship. Cavern Clash is available in Online and Practice.

| Course | Par | Longest route by hole |
| --- | --- | --- |
| Crystal Caves | 40 | 9 · The Mother Lode |
| Forgotten Mines | 46 | 7 · Switchback |
| The Lost Kingdom | 46 | 7 · The Aqueduct |
| The Molten Core | 51 | 9 · World's Heart |
| Cavern Clash | 41 | 7 · Portal Plunge |

Choose Learn → Practice a hole, select a course and number, then choose Just this hole. In Online, choose Create Lobby, then start the match to vote on a course. For the longest holes, allow enough time to plan several drives. Everyone in a room should use this release.

Try The Molten Core 9 for the longest route. World's Heart winds through lava tubes and past two huge rotors. Enter the blue rings to skip bends. Forgotten Mines 7 runs through four mine tunnels. Cavern Clash 3 has four separate islands. Start around 85% power on the first jump. Adjust for each run-up. Cavern Clash 4 is Furnace Spin.

The HUD measures straight to the cup. Use Map & Aim to see the bends and zoom in on a landing. The curved wooden ramps carry your ball into the air at the angle of the lip. Dark pads with yellow arrows add speed. Cyan rings lead to violet exits. Ice carries a shot farther.

Course par and full-power range have been adjusted for the new layouts. Existing tour progress and coin rewards carry over. Practice records and replay ghosts use new storage keys. The server retains earlier simulations for pending Career rewards.

## Loading and player updates

The cave artwork stretches to the full viewport. The bar counts completed startup steps, including engine loading, graphics setup and drawing the first 3D scene. Optional audio and the offline copy can finish downloading in the background.

Deploy to the same HTTPS address to keep existing players connected to updates. Players coming from V13 need to reopen the game after the new worker installs. Already open V13 pages lack the prompt.

The game checks for updates on opening, on return, after reconnecting and every 10 seconds while visible and online. When a new release is live, refresh once or choose **Restart now**. The prompt can appear while offline files are still downloading. Use **Later** to finish your hole. If the server is unavailable, the last complete offline version can still load. Tabs running V23.9 or earlier use their old update process until this version has loaded once.

The Node build and server startup both generate matching versions of index.html, sw.js and version.json. For offline guest web builds, run `node prepare.cjs` and publish only the public assets listed in sw.js, sw.js itself and version.json. Serve sw.js and version.json without HTTP caching and revalidate other files. Browsers without service worker support use version.json and need a connection to restart. Opening the extracted index.html directly supports local play only and skips update checks.

## Career and Crystal Trail

Start on hole 1 in Rookie Tour. Make par or better for three stars on Rookie. From Amateur onward, beat par for three stars. Reaching the shot limit without sinking the ball earns no stars. Retry as often as you like. Replaying a completed hole keeps your best result.

Earn 27 stars in each nine-hole tour to open the next one. The order is Rookie in Crystal Caves, Amateur in Forgotten Mines, Professional in The Lost Kingdom and Elite in The Molten Core. Championship revisits these four courses in order, with its own progress for each nine-hole leg. Complete them all to earn Career champion.

Clearing holes 3, 6 and 9 in each set of nine earns 25 coins per checkpoint, once per golfer. The completion bonus is paid once on the last checkpoint of each tour.

| Tour | Checkpoints | Completion bonus | Total |
|---|---:|---:|---:|
| Rookie | 75 | 100 | 175 |
| Amateur | 75 | 325 | 400 |
| Professional | 75 | 525 | 600 |
| Elite | 75 | 725 | 800 |
| Championship (all four legs) | 300 | 900 | 1,200 |

Amateur through Championship pay 3,000 coins combined. The full career pays 3,175 coins including Rookie.

Existing server-verified tour finishes qualify automatically. The server includes each bonus in the value of the unique final checkpoint when calculating balances and purchases. Keep the existing database. Offline rewards stay pending until the server verifies the shots. Reopen Career on the same server when online to sync. Career saves automatically in this browser. Online → Sync golfer → Upload progress also backs up your Career record and checkpoint shot inputs. Full replay footage stays on this device. Practice and online scores are separate.

## V12 menu update

The new Career and Online styling now extends to creating and joining lobbies, division matches, leaderboards, golfer sync, connection prompts, Learn, Practice, Settings, in-game menus, scores, replays and quick chat. On small screens, scroll vertically for additional controls and swipe across wide scorecards. In a lobby, open Match details for the scoring and prize rules. Public and private rooms support 12 players. Division rooms support four.

## Controls

Drag to turn. Hold and release to shoot, or select Pull. Slide up to cancel a hold. Keyboard controls use left and right, Space to charge and Escape to cancel or pause. Press M for the map. The power slider estimates an immediate shot without other players. Set aim leaves charging manual.

Use the pause menu for side spin and backspin. Spin resets each hole and is off in online games. Settings includes a one-hand aim wheel, button placement, opacity, zoom gestures, camera speed, vibration, contrast, palettes, reduced motion and audio levels. Standard gamepads use the left stick to aim, A to hold, B to cancel and Start to pause. In menus use D-pad up/down for focus, left/right to adjust values and A to select. Text entry needs a keyboard or touch input.

### Playing with a PS5 DualSense on a phone

With the controller off and unplugged, hold Create and PS together until the light flashes. Select the controller in the phone’s Bluetooth menu. Open the live site in a browser with standard gamepad support. Tap inside the game and press a button once to wake the controller. Use touch for account text and room codes.

- Use the D-pad or left stick in menus. Cross selects and Circle goes back.
- Aim with the left stick. Hold L1 for finer aim or use D-pad left and right.
- Hold Cross to charge and release to shoot. Circle cancels before release.
- Square opens the map. Triangle switches the camera. Right stick up and down zooms on the course. Options opens or closes the pause menu. Online timers keep running.
- After a disconnect, release the controls and reconnect. Try the direct Render link if the itch.io frame doesn't see the controller.

[Pairing instructions](https://www.playstation.com/en-us/support/hardware/pair-dualsense-controller-bluetooth/) · [itch.io HTML guide](https://itch.io/docs/creators/html5) · [Render deployments](https://render.com/docs/deploys)

## Podium coins

Public and division matches pay 35 coins for first, 25 for second and 15 for third. Two distinct finishers pay the winner. Three pay the top two and four or more pay all three. Private games, practice and solo play earn no podium prizes. Career checkpoints pay separately. A stroke-limit pickup counts as completing a hole. A timeout does not. Finish both Cup courses to qualify for a single payout on the combined score. Ties split the prizes for the occupied places, rounded down to whole coins. Only one award per account per event is possible.

The name bar shows the last confirmed balance. Opening Online refreshes it. Only verified server rewards can increase a balance. Registered players log in to retrieve their golfer. Guests can back up their private key using Online → Sync golfer → Show my key.

## Online and backups

Choose Ranked Match for a ranked lobby near your division. Create Lobby lets you host a public or private room. Join using the five-character code, an invite link or a public listing. Refresh updates the list while keeping a partially typed code. A host starts the game after guests ready up. Everyone votes for both courses at the start of a Cup. Tap a player on the live scoreboard to spectate after finishing. The server allows 60 seconds for reconnection. Leaderboards and accounts belong to one server. Ranked and Cup games can publish a numbered golfer label and hole-in-one count, including in private matches.

Monthly divisions use the last 12 qualifying rounds relative to par. The separate online leaderboard shows holes in one from Ranked and Cup play. Guest golfers can still transfer progress by uploading it and entering the private key on another device before signing up. Keep guest keys private.

## GitHub and Render

Do not commit a ZIP or private SQLite files.

The supplied tools/render.example.yaml is a paid example with one always-on Starter service and a 1 GB persistent disk. Review pricing and backups before applying it. For another host, provide equivalent storage. Mount the private volume at /var/data and set PUTT_OUTBOX to /var/data/putt-pending.sqlite. Use a Render **Web Service** with the Node runtime. Select the branch containing these files. Leave Root Directory blank if they are at the repository root. Set NODE_VERSION to 26.15.1.

- Build command — `node prepare.cjs`
- Start command — `node server.js`
- Health check — `/health`

Use the commands above with your existing service. Deploy after confirming any required backups and saving the two environment variables. Open /health for an ok response, then open / and test a private room with a second browser. The process uses Render's PORT automatically.

All required ws 8.18.3 sources ship under flat names with local imports. License notices are in ASSETS.md. No npm download is needed. Run `node prepare.cjs` to check the upload. The server reads the same physics from the scripts in index.html. Keep the data-source attributes intact. Use the full source archive for development and regression testing.

## Turso cloud storage

Use a single Render instance. Games in progress still end if it restarts. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the web service's Environment page before deploying. Copy the database URL exactly (libsql://, turso:// or https:// with your .turso.io host). Use a database token with permission to create tables, read and write. Keep credentials out of GitHub, browser code, chats and screenshots.

On Render, both settings are required. The server verifies the connection and creates up12_profiles and up12_results before accepting players. No package installs or manual SQL are required. A normal local launch without either variable still uses local SQLite. Run node turso.cjs check with both settings in the process environment to initialize and check the database separately.

After deployment open /health/storage. Expect storage "turso", connected true and pendingSaves 0. This shows the last database request status. Use Account → Sync progress and check for a confirmation. Reopen Online after a restart to verify the same wallet. The service does not send or store raw golfer keys in Turso. Local replays, settings and friend lists stay on the device.

A podium is confirmed only after the match write succeeds. The server retries interrupted match saves while it runs. Avoid redeploying when pendingSaves is above zero. The queue replays unconfirmed results on restart from PUTT_OUTBOX. Without a writable persistent disk a restart can lose those results. A disk warning in the server log calls for immediate action. Live rooms are still held in memory. Monitor your Turso usage and keep database backups.

### Existing SQLite balances

Deploying a new version can erase the old local database on a free Render service. If you already have players, preserve the original putt-v12.sqlite file before redeploying. Use a consistent backup of the database. Do not upload it to GitHub. Run this from a trusted computer with both Turso variables configured and Node 22.13 or newer.

    node turso.cjs import "PATH_TO_BACKUP"

Use a clean staging database for import. V12 and V23 backups can supply credits, leaderboard entries, guest profiles, accounts, purchases and equipped balls. V23.2 recovery digests and verified email addresses are included when present. Sessions, pending verifications and temporary email codes are omitted. Expect to sign in again. Test a repeat import before switching and reconcile accounts and balances against the backup. Do not merge active player databases with this tool. A browser balance is a display cache and cannot be used as proof of credits. If you do not have old records to preserve, skip the import.



## Ball Shop

Basketball, Football, Baseball, Tennis Ball, Volleyball, Cricket Ball, Dartball, 8 Ball, Bowling Ball and King Smiley each cost 500 coins. Flashpoint, Riptide, Nightfall, Sun Koi, Frost Moth, Ember Wing and Eyeball each cost 750 coins. Existing owners keep their original receipts. Classic is free. Purchases are cosmetics. Open Shop, select a ball and confirm Buy & equip. Use My collection to switch at no charge. The server checks your balance and stores ownership and equipment by golfer. If Turso is configured, keep the same database and credentials on redeploy. The server creates up12_balls, up12_anime_balls and up12_equipped on startup. The existing credit history stays intact. Use the same login to restore the collection on another device.
