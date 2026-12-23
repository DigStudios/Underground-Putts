# Underground Putt

A self-hosted Three.js miniature golf game for one to twelve golfers. This is a local release candidate for playtesting. It keeps the flat GitHub upload format, the single Node service and the existing browser storage keys.

## Start locally

Extract the whole archive into a fresh folder. Use Node.js 22 or 24 with npm. From the folder containing this file, run the following commands in order.

```sh
node prepare.cjs
cd server
npm ci
npm test
npm start
```

Open [the local game](http://localhost:8080) in a WebGL-capable browser. Leave the terminal running. Stop it with Ctrl+C. The [health endpoint](http://localhost:8080/health) returns `ok`. Opening index.html directly will skip the server and generated folder layout.

To play on the same network, use the host computer's LAN address and port 8080 on each device. A localhost invite points back to the device that opens it. Use the room code if sharing from localhost. A restart clears all rooms.

## Play

Select a course with the arrows below the live preview. Enter a display name or use the default Golfer.

- **Play online** opens public quick match, public and private hosting, the room browser and code entry. The host selects settings. Each connected guest readies up. The host then starts the round.
- **Local & practice** opens the nine hole maps. Practice repeats one hole at a time without a clock. Play all 9 holes starts a full local round. Open Pass & play to add up to five friends on the same device.
- **Classic** rewards fewest strokes. **Speed** rewards lowest total time and charges the full time limit for unfinished holes. **Party** adds a shared Turbo, Ice or standard rule. Host controls include collisions, Roll or Lob restrictions, time and stroke limits.
- **Settings** includes music, effects, ambience, render resolution, detail, high pixel density, high contrast, larger text and reduced motion. Try Low and 75% scale on a slower phone. Detail changes take effect when the next scene loads.

| Course | Difficulty | Par | What to watch for |
| --- | --- | ---: | --- |
| Crystal Caves | Beginner | 17 | Bank shots, fringe, hills and a side passage |
| Forgotten Mines | Intermediate | 25 | Carts, belts, a lift and timed gates |
| The Lost Kingdom | Advanced | 27 | Rotating decks, crosswinds and shortcut channels |
| The Molten Core | Expert | 29 | Steam, lava, ramps and precision jumps |

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Aim and tilt | Drag on the course or steer with A/D or arrows. Hold Shift for fine aim | Drag across the course, including while charging |
| Zoom | Wheel | Pinch |
| Shoot | Hold Space or press and hold the yellow button, then release | Hold the yellow button and release |
| Cancel | Escape while charging, or slide above the button before release | Slide at least 48 pixels above the button and release |
| Read the hole | M or click the hole name | Tap the hole name |
| Switch shot | L or the Roll/Lob button | Tap the shot button |
| Follow another golfer after finishing | Tab or click standings | Tap standings |
| Scores, camera, pause | Use the trophy, camera and menu buttons | Same buttons |

Power fills along the aiming ribbon. The number below the ball shows the charge. Try about 52% on Crystal Hollow. Lob previews the first arc over open ground. Banks, moving props and landings can change the outcome. Purple seals move the ball to a mint exit. Sand and dark rough slow it. Water, lava or a shot beyond the rail returns you to your previous position and costs that shot.

Online clocks continue while menus are open. Local play pauses for settings or scores. Online rounds advance automatically. The host can rematch or return everyone to the lobby.

## Files and testing

- [Multiplayer](MULTIPLAYER.md) describes timing, settings, recovery and extended tests.
- [Testing and limitations](TEST-RESULTS.md) distinguishes automated coverage from open device checks.
- [Upload and rollback](UPLOAD.md) describes GitHub and Render. No deployment is needed for local testing.
- [Development](DEVELOPMENT.md) and [changelog](CHANGELOG.md) record the milestones.

Edit the numbered scripts at the root. Run `node prepare.cjs` from that folder again after edits, then restart the server. The script tracks generated copies in .prepared.json. If someone edited a generated file, merge the changes manually or start from a fresh extraction. Keep the flat source files as the upload.

Three.js r128 is bundled under [its MIT licence](THREE-LICENSE.txt). The server installs the locked ws dependency. The game draws its textures and generates its sound locally. No font, image, audio or account service is required.
