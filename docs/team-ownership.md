# Who owns what (Frontend, Group 4)

Each member commits their own files from their own GitHub account and must be able to explain them in the viva.

## Zara Fatima (Team Lead, Interface Build)

Builds the look of the game: the page shell and icon, the spring blossom colour theme, the 9x9 board, and the visual effects (floating shapes, confetti, sound button). Writes the README.

| File | What it does |
|---|---|
| `index.html` | The HTML page the app loads into, with the page icon and theme colour |
| `public/icon.svg` | App icon |
| `public/manifest.webmanifest` | Lets the game be installed as an app (name, colours, icon) |
| `src/styles.css` | The spring blossom colour theme: all colours, fonts, layout, animations and the phone layout |
| `src/components/Board.tsx` | The 9x9 board: marks, highlights, won and drawn boards, last move, hint, keyboard |
| `src/effects.tsx` | Floating background shapes, the confetti burst and the round sound on/off button |
| `README.md` | How to install, run, test and update the engine |
| `docs/team-ownership.md` | Who owns which files |

## Rahat Raza Bhatti (Game Engine and Architecture)

Sets up the project, brings in the engine package from Group 8, builds the connection to the backend (with offline fallback), the main game flow and the offline cache.

| File | What it does |
|---|---|
| `package.json` | Project name, libraries (React, Vite, the engine) and npm commands |
| `package-lock.json` | Exact versions of every library |
| `tsconfig.json` | TypeScript settings for the React app |
| `.gitignore` | Files Git never saves (node_modules, dist, .env, test results) |
| `vite.config.ts` | Vite dev and preview server, and the /api proxy to the backend |
| `.env.example` | Example settings: API_PROXY_TARGET, VITE_API_BASE_URL |
| `vendor/uttt-engine-1.0.0.tgz` | The engine package released by Group 8 (rules and AI, for offline play) |
| `.github/workflows/ci.yml` | Makes GitHub type-check and build the app on every push and pull request |
| `src/service.ts` | Talks to the backend API (timeouts, retries) or to the engine in the browser when offline |
| `src/App.tsx` | The main game flow: screens, moves, computer turns, score, sounds, errors and the result |
| `src/main.tsx` | Starts React and puts the app, backdrop, sound button and confetti on the page |
| `public/sw.js` | Service worker: caches the app so the installed game opens without internet |

## Maha Mazhar (Data and Integration)

Builds the marks (X, O, emoji, stickers, pictures), the sound effects, the review screen with the analysis chart and replay sharing, the computer-vs-computer demo, and the measured results.

| File | What it does |
|---|---|
| `src/marks.tsx` | What a mark can be (X, O, emoji, sticker, picture), how it is drawn, and how it is shared safely |
| `src/sound.ts` | Sound effects and background music made in code with the Web Audio API, and the mute setting |
| `src/components/Review.tsx` | Move-by-move replay, the winning-chance chart, turning points and share link |
| `src/components/Demo.tsx` | Computer against computer on chosen levels |
| `tools/scorecard.ts` | Builds the frontend scorecard from the measured results |
| `docs/evidence/data/frontend.json` | Measured frontend speed and memory results |

## Laiba Ali (Quality and Records)

Builds the setup screen, the mark picker and the rules tutorial, writes the 17 browser tests and the usability test kit.

| File | What it does |
|---|---|
| `docs/usability-test.md` | Kit for testing the game with 5 to 8 students |
| `src/components/MarkPicker.tsx` | The tabs to choose a mark: classic, emoji, stickers, your picture |
| `src/components/Setup.tsx` | The setup screen: mode, difficulty, names, and checks for different names and marks |
| `src/components/Tutorial.tsx` | The six-step rules lesson on a real board |
| `playwright.config.ts` | Settings for the browser tests |
| `e2e/game.spec.ts` | 17 browser tests: playing, offline, errors, keyboard, sound, layout, accessibility |
