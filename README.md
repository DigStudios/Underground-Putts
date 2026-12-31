# Underground Putt V23

## Golfer accounts

Run the included Node server. Use http://localhost:8080 for local testing and HTTPS for a public site. The frontend, account endpoints and game sockets share the same origin. File previews and static hosting support guest play only. Keep the server database private. Do not upload local SQLite files to the repository.

Use Log in on the main menu to sign up or return. Choose a unique username of 3–14 letters, numbers or underscores and a password of 15–128 characters. Usernames are public and case insensitive. Save your password in a password manager. There is no email or forgotten-password recovery in this release.

Sign up on the device with your guest golfer. This links the golfer, wallet and ball collection and moves the guest progress into the new account. To use a former golfer key, restore it through Online → Sync golfer before signing up. After linking, that key alone cannot access the account. Logging in to a different existing account keeps guest progress separate.

Career results and practice bests sync automatically. Account → Sync progress refreshes them manually. Coins and balls continue to come from the server. Replays and settings stay local. Sessions last up to 14 days. Choose Account → Log out on shared devices. Offline play uses a guest golfer.

The server adds up23_users and up23_sessions to the same SQLite or Turso database. Preserve your existing database and take a backup before updating. Deploy both client and server together. Players with an old tab should use Restart now.

## Playing camera


The default playing view rides low behind the ball. Pinch or use the mouse wheel to pull back for an overview. The V21 opening flyover still follows the full route and now lands in the closer view.

## Previous map fixes

Stopped balls settle on the nearer ferry bank. Moving obstacles already touching the ball at release can strike it again once clear. Island jumps carry farther with approach speed. Flag distances are marked direct. This build keeps the V20 flyovers, larger ball and original cup. Previous career shot proofs remain supported.

Extract the ZIP and upload all 50 files together at the repository root. Keep the full source ZIP separately. For multiplayer, deploy the repository to a Node web service. GitHub Pages alone can only serve the static game.

**Before deploying** — If players have earned coins on an existing local database, preserve a copy before pushing to GitHub. An automatic deploy may erase local data. See Existing SQLite balances below. This build requires both Turso variables on Render.

Open index.html after extraction. Career opens the Crystal Trail in Rookie Tour. Online supports up to 12 players. Tournaments shows Opening Soon. Shop opens the ball collection and store. Use Learn for the tutorial or Practice a hole. Settings contains display, sound and control options. For hosting, run node server.js and open http://localhost:8080.

## Course flyovers

The opening camera starts at the cup, follows the complete layout, then settles into your own aiming view. The flight takes about 5 to 11 seconds depending on the length of the route. Opening flights cannot be skipped by tapping. Reduce Motion remains available for solo play. Online, the server waits for connected golfers to load, starts the group flight, then waits for cameras to land before counting down. A stalled client gets up to 15 seconds to load and 8 extra seconds to land. Disconnected golfers do not block a start. COUNT_MS can extend the final countdown beyond three seconds.

## Larger balls

The ball diameter is now 31.85 cm. The cup and arrow retain their original dimensions. The arrow starts farther forward for visibility. Career progress and personal bests carry over. The server still verifies previous shots with the original ball size. New ghost recordings use a separate slot.

## Into the Deep

V18 rebuilds 44 holes around the scale of Furnace Spin, which retains its V17 layout. The four Career courses also appear in the Championship. Cavern Clash is available in Online and Practice.

| Course | Par | Longest route by hole |
| --- | --- | --- |
| Crystal Caves | 40 | 9 · The Mother Lode |
| Forgotten Mines | 46 | 7 · Switchback |
| The Lost Kingdom | 46 | 7 · The Aqueduct |
| The Molten Core | 51 | 9 · World's Heart |
| Cavern Clash | 41 | 7 · Portal Plunge |

Choose Learn → Practice a hole, select a course and number, then choose Just this hole. In Online, choose Create Lobby, then pick the course in Match rules. For the longest holes, allow enough time to plan several drives. Everyone in a room should use this release.

Try The Molten Core 9 for the longest route. World's Heart winds through lava tubes and past two huge rotors. Enter the blue rings to skip bends. Forgotten Mines 7 runs through four mine tunnels. Cavern Clash 3 has four separate islands. Try 80% power straight ahead for each of the three jumps. Cavern Clash 4 is Furnace Spin.

The HUD measures straight to the cup. Use Map & Aim to see the bends and zoom in on a landing. Gold arrows at the edge of an island launch the ball. Dark pads with yellow arrows add speed. Cyan rings lead to violet exits. Ice carries a shot farther.

Course par and full-power range have been adjusted for the new layouts. Existing tour progress and coin rewards carry over. Practice records and replay ghosts use new storage keys. The server retains earlier simulations for pending Career rewards.

## Loading and player updates

The cave artwork stretches to the full viewport. The bar counts completed startup steps, including engine loading, graphics setup and drawing the first 3D scene. Optional audio and the offline copy can finish downloading in the background.

Deploy to the same HTTPS address to keep existing players connected to updates. Players coming from V13 need to reopen the game after the new worker installs. Already open V13 pages lack the prompt.

From V14 onward, visible tabs check about every 45 seconds and when players return or reconnect. On HTTPS and localhost, the game downloads the new release into a separate cache before offering **Restart now**. Players can choose **Later** to keep playing. On small screens the reminder returns when players pause or go back to the menu. Each tab restarts independently. Saved progress stays in browser storage. Finish the current hole first to avoid losing an unfinished attempt.

The Node build and server startup both generate matching versions of index.html, sw.js and version.json. For static hosting, run `node prepare.cjs` before publishing the complete folder. Serve sw.js and version.json without HTTP caching and revalidate other files. Browsers without service worker support use version.json and need a connection to restart. Opening the extracted index.html directly supports local play only and skips update checks.

## Career and Crystal Trail

Start on hole 1 in Rookie Tour. Make par or better for three stars on Rookie. From Amateur onward, beat par for three stars. Reaching the shot limit without sinking the ball earns no stars. Retry as often as you like. Replaying a completed hole keeps your best result.

Earn 27 stars in each nine-hole tour to open the next one. The order is Rookie in Crystal Caves, Amateur in Forgotten Mines, Professional in The Lost Kingdom and Elite in The Molten Core. Championship revisits these four courses in order, with its own progress for each nine-hole leg. Complete them all to earn Career champion.

Clearing holes 3, 6 and 9 in each set of nine earns 25 coins per checkpoint, once per golfer. Completing each named tour also earns 100 coins once. Rookie, Amateur, Professional and Elite each pay 175 coins in total. Championship pays 300 checkpoint coins over four legs and the 100-coin bonus after the last leg. All five tours together pay 1,100 coins.

Existing server-verified tour finishes qualify automatically. The server includes each bonus in the value of the unique final checkpoint when calculating balances and purchases. Keep the existing database. Offline rewards stay pending until the server verifies the shots. Reopen Career on the same server when online to sync. Career saves automatically in this browser. Online → Sync golfer → Upload progress also backs up your Career record and checkpoint shot inputs. Full replay footage stays on this device. Practice and online scores are separate.

## V12 menu update

The new Career and Online styling now extends to creating and joining lobbies, division matches, leaderboards, golfer sync, connection prompts, Learn, Practice, Settings, in-game menus, scores, replays and quick chat. On small screens, scroll vertically for additional controls and swipe across wide scorecards. In a lobby, open Match details for the scoring and prize rules. Public and private rooms support 12 players. Division rooms support four.

## Controls

Drag to turn. Hold and release to shoot, or select Pull. Slide up to cancel a hold. Keyboard controls use left and right, Space to charge and Escape to cancel or pause. Press M for the map. The power slider estimates an immediate shot without other players. Set aim leaves charging manual.

Use the pause menu for side spin and backspin. Spin resets each hole and is off in online games. Settings includes a one-hand aim wheel, button placement, opacity, zoom gestures, camera speed, vibration, contrast, palettes, reduced motion and audio levels. Standard gamepads use the left stick to aim, A to hold, B to cancel and Start to pause. In menus use D-pad up/down for focus, left/right to adjust values and A to select. Text entry needs a keyboard or touch input.

## Podium coins

Public and division matches pay 25 coins for first, 15 for second and 10 for third. Two distinct finishers pay the winner. Three pay the top two and four or more pay all three. Private games, practice and solo play earn no podium prizes. Career checkpoints pay separately. A stroke-limit pickup counts as completing a hole. A timeout does not. Finish both Cup courses to qualify for a single payout on the combined score. Ties split the prizes for the occupied places, rounded down to whole coins. Only one award per account per event is possible.

The name bar shows the last confirmed balance. Opening Online refreshes it. Only verified server rewards can increase a balance. Registered players log in to retrieve their golfer. Guests can back up their private key using Online → Sync golfer → Show my key.

## Online and backups

Choose Find a Match for a ranked lobby near your division. Create Lobby lets you host a public or private room. Join using the five-character code, an invite link or a public listing. Refresh updates the list while keeping a partially typed code. A host starts the game after guests ready up. The host selects both courses for a Cup. Tap a player on the live scoreboard to spectate after finishing. The server allows 60 seconds for reconnection. Leaderboards and accounts belong to one server. A finished ranked or Cup nine posts the nickname and score, including private matches. Use a nickname suitable for public display.

Monthly divisions use the last 12 qualifying rounds relative to par. Follow players to filter results. Guest golfers can still transfer progress by uploading it and entering the private key on another device before signing up. Keep guest keys private.

## GitHub and Render

Do not commit a ZIP or private SQLite files.

Use a Render **Web Service** with the Node runtime. Select the branch containing these files. Leave Root Directory blank if they are at the repository root. Set NODE_VERSION to 26.15.1.

- Build command — `node prepare.cjs`
- Start command — `node server.js`
- Health check — `/health`

Use the commands above with your existing service. Deploy after confirming any required backups and saving the two environment variables. Open /health for an ok response, then open / and test a private room with a second browser. The process uses Render's PORT automatically.

All required ws 8.18.3 sources ship under flat names with local imports. License notices are in ASSETS.md. No npm download is needed. Run `node prepare.cjs` to check the upload. The server reads the same physics from the scripts in index.html. Keep the data-source attributes intact. Use the full source archive for development and regression testing.

## Turso cloud storage

Use a single Render instance. Games in progress still end if it restarts. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in the web service's Environment page before deploying. Copy the database URL exactly (libsql://, turso:// or https:// with your .turso.io host). Use a database token with permission to create tables, read and write. Keep credentials out of GitHub, browser code, chats and screenshots.

On Render, both settings are required. The server verifies the connection and creates up12_profiles and up12_results before accepting players. No package installs or manual SQL are required. A normal local launch without either variable still uses local SQLite. Run node turso.cjs check with both settings in the process environment to initialize and check the database separately.

After deployment open /health/storage. Expect storage "turso", connected true and pendingSaves 0. This shows the last database request status. Use Account → Sync progress and check for a confirmation. Reopen Online after a restart to verify the same wallet. The service does not send or store raw golfer keys in Turso. Local replays, settings and friend lists stay on the device.

A podium is confirmed only after the match write succeeds. The server retries interrupted match saves while it runs. Avoid redeploying when pendingSaves is above zero. If Turso is unavailable, pending writes cannot survive a server restart until they have been confirmed. Monitor your Turso usage and keep database backups.

### Existing SQLite balances

Deploying a new version can erase the old local database on a free Render service. If you already have players, preserve the original putt-v12.sqlite file before redeploying. Use a consistent backup of the database. Do not upload it to GitHub. Run this from a trusted computer with both Turso variables configured and Node 22.13 or newer.

    node turso.cjs import "PATH_TO_BACKUP"

The import reads a trusted V12 SQLite backup, preserves credits and qualifying leaderboard entries, and skips newer cloud profiles. Running the same import again is safe. A browser balance is a display cache and cannot be used as proof of credits. If you do not have old records to preserve, skip the import.



## Ball Shop

Basketball, Football, Baseball, Dartball, 8 Ball and Bowling Ball each cost 500 coins. Classic is free. Purchases are cosmetics. Open Shop, select a ball and confirm Buy & equip. Use My collection to switch at no charge. The server checks your balance and stores ownership and equipment by golfer. If Turso is configured, keep the same database and credentials on redeploy. The server creates up12_balls and up12_equipped on startup. The existing credit history stays intact. Use the same login to restore the collection on another device.
