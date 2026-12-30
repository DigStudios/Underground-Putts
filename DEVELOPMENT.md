# Underground Putt V10

Use Node 22.13–26. A fresh checkout can run npm ci --ignore-scripts. The release ZIP includes ws 8.18.3. Start with node server.js. Use the flat folder as shipped.

After changes to shared physics, run node build-preview.cjs to rebuild the isolated browser simulation. Rebuild the cache after all changes with node build-offline.cjs. Increment the record revision in 28-replay.js and backup matching rules if a future version changes layout or physics incompatibly.

- node alternate-test.js replays a second solution for every hole. Each opening angle differs from the original by more than 0.08 radians.
- npm test runs the regression, rules, WebSocket, Cup, database and prediction checks. Ports 8137–8139 and 8144 must be available.
- npm run test:search independently searches all courses. It may take several minutes.
- npm run test:browser exercises file and HTTP play in a fresh Edge profile, including offline caching, at port 8345.
- node endurance.cjs measures frame pacing and 108 transitions in a fresh profile at port 8349.
- Set BROWSER to a Chromium-family executable to override the Windows Edge default.

v6-test.js and v7-test.js retain historical filenames and run with current physics. Refer to CHECKLIST.md for real-world device validation.
