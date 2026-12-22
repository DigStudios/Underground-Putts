# Underground Putt · Put your game online

Use a computer for the upload. Friends only need a browser once the game is live. One Render **Web Service** runs both the website and the multiplayer server. GitHub stores the source. No separate database, game client, WebSocket address or API key is required.

This guide uses a new private GitHub repository and a new Render service to preserve existing builds. GitHub is used for this workflow. If you already use a supported Git host with Render, you can connect that repository instead. A private repository keeps source access restricted. The deployed game URL is public. Anyone with a private room code can join its lobby.

## 1 · Extract and inspect

1. Right-click **Underground-Putt.zip** in Windows and choose **Extract All**.
2. Open the extracted folder. Check that you see **index.html**, **render.yaml**, **css**, **js** and **server** together. Inside **server**, check for **server.js**, **sim.js**, **package.json** and **package-lock.json**.
3. Upload the extracted contents. Do not upload the ZIP itself, an extra containing folder, the Studio workspace, personal files, local backups or node_modules.

## 2 · Upload to GitHub

1. Sign into [GitHub](https://github.com) and open [New repository](https://github.com/new).
2. Choose your owner account. Enter **underground-putt** or a new unused repository name. Select **Private**. Turn on **Add README** to create the first branch. Leave license and .gitignore templates unselected. Click **Create repository**.
3. On the repository's **Code** tab, select **Add file → Upload files**. In File Explorer, open the extracted game folder, select the contents inside it, and drag them onto the upload area. On Windows use Ctrl+A inside the folder. If a hidden .gitignore is skipped, it is optional for running the game.
4. Verify you see **server/server.js**, **server/package-lock.json**, **js/three.min.js**, **css/styles.css**, **index.html** and **render.yaml**. If paths start with **Underground-Putt/**, cancel and drag the inner files and folders instead.
5. Enter a commit message such as **Add Underground Putt multiplayer build**. Choose **Commit directly to the main branch** for this new repository and select **Commit changes**. Note your actual default branch name if it differs from main.

See GitHub's [repository creation](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository) and [file upload](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) instructions.

## 3 · Create the Render Web Service

1. Sign in to the [Render Dashboard](https://dashboard.render.com/). Choose **New → Web Service**. Use this manual Web Service path once. The supplied render.yaml is a matching Blueprint option. Do not create both.
2. Choose **Git Provider → GitHub**. If prompted, connect GitHub and grant Render access to **only the underground-putt repository**. Select it and click **Connect** where shown.
3. Enter the settings below. Keep the repository root as the working directory so the server can also serve the game files.

| Field | Enter or choose |
|---|---|
| Name | underground-putt or an available variation |
| Language / Runtime | Node |
| Branch | main or the branch you committed to |
| Region | Closest to most players |
| Root Directory | Leave empty |
| Build Command | `cd server && npm ci --omit=dev` |
| Start Command | `node server/server.js` |
| Instance Type | Free |
| Instances | One |
| Health Check Path | `/health` |
| Auto-Deploy | Off |
| Environment variables | None required. Render supplies PORT. Leave HOST unset. |

4. Look under **Advanced** for health checks and deployment settings. If Auto-Deploy is only shown after creation, immediately set **Settings → Auto-Deploy → Off** before making another commit. Keep the free plan and review your account's usage and spending limits. Stop if Render requests a paid upgrade. No paid add-ons are necessary for a small test.
5. When ready to make the game public, click **Deploy Web Service** or **Create Web Service**. Wait for the deployment to show **Live**. The first deploy is public even with future automatic deployments off.
6. Copy the exact **https://…onrender.com** address shown by Render. Open it with **/health** appended. Expect **ok**. Then open the base address and look for the Underground Putt title screen. The game automatically uses secure WebSockets on the same host.

See Render's [Web Services](https://render.com/docs/web-services), [Node runtime](https://render.com/docs/node-version), [deployment controls](https://render.com/docs/deploys), [WebSockets](https://render.com/docs/websocket) and [free service limits](https://render.com/docs/free).

## 4 · Play together

1. Host opens the Render URL, enters a golfer name and taps **Play now → Play online → Create private lobby**.
2. Tap **Copy invite** or **Share** and send it to friends. The invitation ends in **#r-** followed by your five-character code. Share only with intended players.
3. Friends open the link in Safari or Chrome, enter a name and tap **Join room**. Alternatively they open the same Render URL, tap **Play now → Play online**, type the code, then **Join**.
4. Wait until everyone appears in the room. Choose course, holes, mode and whether balls collide. Tap **Start match**. After the countdown everyone can shoot independently. Players cannot join a running match for the first time.
5. Hold the yellow button on the **left** to charge. Drag the playfield with your **right** thumb to aim or tilt. Aim more precisely while holding. Release the left thumb to shoot. Slide up well past the button and release to cancel. Tap **ROLL / LOB** for shot type, pinch the course to zoom, and drag during a shot to orbit the ball.
6. Up to 12 players can play. The timer allows two minutes per hole. Unfinished players receive eight strokes. Once finished, tap the live board to switch players. At the end the host can rematch or return to the lobby.

## 5 · If something goes wrong

- **Page takes a minute to open** — A free Render service can sleep after 15 minutes without incoming traffic. Open the game before inviting friends. An idle lobby with live connections can continue using free hours.
- **Missing package.json or server.js** — Check the GitHub root, blank Root Directory and both commands above. The build runs inside server. The start command runs from the repository root.
- **Online will not connect** — Both devices must use the same live Render URL. GitHub Pages, a static site and opening index.html directly cannot run the Node match server. Check /health and Render Logs. Try a normal browser outside a messaging app.
- **Room disappeared** — Refreshing in the same tab can rejoin for up to 60 seconds while the server still holds the room. Rooms are in memory. Restarts, new deployments, or a sleeping instance can end them. Create a new room if needed.
- **Updating later** — Commit changes in GitHub only after review. During downtime, choose **Manual Deploy → Deploy latest commit** on the existing service. Preserve the previous working revision. If you need to roll back, redeploy the previously tested commit and verify /health and a two-player match. Never deploy during a game.
- **Player progress** — Local profiles belong to a browser and site address. A new domain or browser has separate local storage. Keep your previous game address and data intact. Online rooms do not provide cloud account storage.
