# Local review, GitHub and Render

No live upload or deployment is part of this build. The intended destination remains the existing DigStudios/Underground-Putts repository and its single Render web service.

## Review first

1. Keep the previous ZIP, deployment identifier, service commands and last known-good commit.
2. Extract Underground-Putt.zip into an empty folder. The archive root contains index.html, prepare.cjs, server.js, sim.js, the numbered scripts, package.json, package-lock.json and render.yaml together.
3. Follow README.md and TEST-RESULTS.md. Run a multiplayer check with two devices before approving the update. Keep the local browser data because it holds the saved name and preferences.

## Upload only after approval

1. Check whether the linked branch automatically deploys. Disable automatic deployment on the existing service before changing that branch if you want a manual release. The YAML setting alone need not change an existing service.
2. Use a review branch in [DigStudios/Underground-Putts](https://github.com/DigStudios/Underground-Putts). Upload the extracted flat files together. Start from a fresh extraction to exclude the generated js, css, server, .prepared.json and node_modules paths. Do not upload the ZIP itself.
3. Review the diff. Check that 27-obstacles.js, 28-scenery.js, course-test.js, physics-test.js and online-test.js are present with the other files. Resolve any independently edited repository files before merging. Old generated folders with different contents can trip the prepare check. Keep the root source authoritative.
4. Merge into the branch linked to the existing service only once approved. No extra service or database is required.

## Service commands

Use the existing Node web service, one instance, repository root, Node 22 or 24. Keep the platform-assigned PORT. Leave HOST unset for the default listener. Leave HOLE_MS, COUNT_MS and BREAK_MS unset for ordinary play. Those overrides are only for local test runs.

Build command

```sh
node prepare.cjs && cd server && npm ci --omit=dev
```

Start command

```sh
node server/server.js
```

Health check path is `/health`. The expected response is `ok`. The existing render.yaml carries these commands. Static hosting alone cannot serve the live rooms.

## Release and rollback

A restart clears in-memory rooms. Schedule the change between matches. After approval, manually deploy the reviewed commit in the [existing Render service](https://dashboard.render.com/). Check the build log, health endpoint, four course previews and a private room on two devices. Check that a copied invitation opens over the public HTTPS origin. Confirm simultaneous shots, clock, scorecard, reconnect, progression and rematch.

If the check fails, restore the last known-good deployment and matching commands. Revert the release commit on the linked branch before resuming automatic deployments. Leave localStorage and sessionStorage intact. Old room tokens expire when the process is replaced.
