# Ultimate Tic Tac Toe — Frontend (Group 4)

UTT FE: everything the player sees, in a spring blossom colour theme. Setup screens, the 9x9 board, turn and score panel, custom marks, sound effects, confetti, review, tutorial and demo. The game engine and API are built by Group 8 in their own repository.

## Run it

Needs Node 22.13 or newer, and Group 8's backend running on http://localhost:8787 (see their README).

```bash
npm install
cp .env.example .env     # optional, the defaults work locally
npm run dev              # open http://localhost:5173
```

During development Vite forwards every `/api` request to the backend, so the browser only sees one address.

If the backend is not running, the game still starts in offline mode using the engine package in `vendor/`.

## Check it

```bash
npm run typecheck
npm run build            # production files in dist/
npx playwright install chromium
npm run test:e2e         # 17 real browser tests (backend must be running)
npm run scorecard        # rebuilds docs/evidence/scorecard.md
```

## Settings (.env)

| Variable | Default | Meaning |
|---|---|---|
| `API_PROXY_TARGET` | `http://localhost:8787` | Where `npm run dev` and `npm run preview` forward `/api` |
| `VITE_API_BASE_URL` | empty | Backend address for a built app hosted on a different address, for example `https://uttt-api.onrender.com`. Empty means same address. |

## The engine package

`vendor/uttt-engine-1.0.0.tgz` comes from Group 8's GitHub Releases. It contains the same rules and AI the server runs, so offline games, the tutorial and the demo follow the exact same rules. To update it, download the new `.tgz` into `vendor/`, change the file name in `package.json`, and run `npm install`.

See `docs/team-ownership.md` for who owns which files.
