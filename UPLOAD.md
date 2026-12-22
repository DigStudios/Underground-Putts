# Underground Putt · Crystal Hollow

Use the existing DigStudios/Underground-Putts repository and Node web service. Keep a note of the last working commit for rollback. Wait for current rounds to end before updating. A deployment restarts rooms.

## Upload when ready to publish

1. If you want to review before going live, turn off automatic deployment on your Render service before committing to its linked branch.
2. Use **Extract All** on Underground-Putt-Crystal-Hollow.zip. In a fresh extraction you should see index.html, server.js, sim.js, styles.css, prepare.cjs and package-lock.json together. The flat layout matches your earlier upload.
3. Open [DigStudios/Underground-Putts](https://github.com/DigStudios/Underground-Putts) on main, then choose **Add file → Upload files**. Open the extracted folder, select every file inside and drag them together into the upload area. Do not upload the ZIP or outer folder. Do not include local test folders or node_modules.
4. Check the list includes prepare.cjs, 15-physics.js, 20-graphics.js and server.js at the root. Commit all files together with the message **Add Crystal Hollow and in-game menu**. If using a review branch, merge into main when ready.

## Render settings

Open the existing Web Service in the [Render Dashboard](https://dashboard.render.com/) and open Settings. Use the main branch and leave Root Directory empty. Use one instance.

**Build Command**

```sh
node prepare.cjs && cd server && npm ci --omit=dev
```

**Start Command**

```sh
node server/server.js
```

Use **/health** for the health check. Save changes. If your existing build command starts with `mkdir -p server js css` and copies the game files as previously instructed, it also works with this flat upload. The old command that starts with `cd server` alone will fail on a flat upload.

When ready, use **Manual Deploy → Deploy latest commit** if the new commit is not already deploying. Confirm the commit matches the upload. Do not create a second service. No database or additional environment variables are needed.

## Verify and recover

1. Open the service URL with /health appended. Expect **ok**.
2. Reload the original service URL in a new tab. Check for Crystal Hollow, one hole and par 2.
3. Create a private lobby, share the invitation and join from another device. Start the round, take shots on both phones and check that each sees the other move.
4. Open the in-game menu, change a setting, resume and leave. Check the remaining player can finish and rematch.
5. If a release fails, restore the previous working deployment and its matching build command. Keep the earlier ZIP and Git history. Avoid clearing browser storage because it contains local saves.
