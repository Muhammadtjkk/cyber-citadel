# Cyber Citadel

An interactive WebGL castle showing eight defensive cybersecurity controls.
Concept inspired by GREYCORTEX's “Cybersecurity as a castle.”
The traffic trace is illustrative; the site does not connect to a network or monitor devices.

## Files

- `index.html` — page structure
- `style.css` — visual design and responsive layout
- `castle.mjs` — castle geometry, camera controls, explanations and traffic animation
- `three.mjs` and `THREE-LICENSE.txt` — bundled Three.js renderer and its license
- `.nojekyll` — serve these files directly on GitHub Pages

## Run on your computer

Extract the ZIP, then open a terminal in that folder and run `python3 -m http.server 8000 --bind 127.0.0.1`.
Visit `http://127.0.0.1:8000`. Use a local server rather than double-clicking the HTML, since browsers can block JavaScript modules opened directly from a local file.

## Deploy on GitHub Pages

1. Commit all the extracted files to the repository root on `main`.
2. Go to **Settings → Pages**. Choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
3. Open the URL GitHub displays after deployment. A repository named `cyber-citadel` normally deploys at `https://YOUR-USERNAME.github.io/cyber-citadel/`.

Only publish if you want the demo to be publicly accessible. GitHub Free requires a public repository for Pages. No API keys, package install, or build step are needed.
