UNDERGROUND PUTT   /   CRYSTAL HOLLOW

One flat par-2 in a quartz mine. Aim down the centre or bank off the timber
cushions. A lob that clears the border returns to its starting point and
counts as one shot. A hard putt can skim across the cup or kick back out.

Hold the left button to charge. Drag on the right to aim. Release the left
button to strike or slide up off it to cancel. Tap Roll or Lob to switch.
Pinch to zoom. Keyboard controls are Space, arrows or A/D, L and Escape.

The menu pauses local play. Online the clock keeps running. Leave returns
to setup and gives the host role to another player if needed.

For GitHub and Render, read UPLOAD.md. For local testing install Node 22 or
24 and run these lines in a terminal in a fresh extraction.

  node prepare.cjs
  cd server
  npm ci
  npm test
  npm start

Open http://localhost:8080 and keep the terminal running. Ctrl+C stops it.
Use a fresh extraction for each update. Folder preparation protects edited
files. Upload the original extracted files before running local setup.

The Three.js r128 runtime ships locally with its MIT licence.
Local saves stay in browser storage. Online matches run in memory.
