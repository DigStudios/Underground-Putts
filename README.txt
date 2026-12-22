UNDERGROUND PUTT

For exact GitHub and Render instructions, open UPLOAD.md.
For local play with Node.js 22 or 24 installed, open a terminal in this folder.

  cd server
  npm ci
  npm start

Open http://localhost:8080 in your browser. Keep the terminal running during the match.
Stop it with Ctrl+C. Use two separate browser windows for a local room test.

Hold the left button or Space to charge. Release to strike. Drag to aim and tilt.
Pinch or scroll to zoom. Arrow keys or A/D turn. L toggles lob. Camera switches viewpoints.
Try a straight 50% roll on the first standard hole to see the ball roll back.

Run npm test in server/ to exercise physics, private matches and 12 local clients.
The tests need an available loopback port 8099. They use disposable room data.

The Three.js r128 runtime ships locally under its included MIT license.
Local saves remain in browser storage. Online matches run in memory.
