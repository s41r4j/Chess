# CHESS

Open **CHESS.html** in a browser to play on one device, challenge the computer or use the Battle Theater. No installation is needed.

Choose **Start Game** and pick Play Computer, Two Players on This Device or Create Online Game. Online rooms are available when the game is served over HTTP or HTTPS. The crown returns to the main menu. Resume continues the current session.

- **Camera** — Tap V to cycle your side, opponent, overhead and reversed overhead. Hold V for a temporary peek across the board. The View selector and Settings offer the same presets. In a shared game White is the default near side.
- **Play** — Drag a piece or select it and then a marked square. For an immediate battle, play e2–e4, d7–d5, e4 takes d5. Arrow keys and Enter also work. Escape clears a selection.
- **Review** — Select a history entry to show that position and replay its battle. The arrow buttons under the history, [ and ], and Home and End step through the game. Escape or End returns to the live position. The computer waits while you review.
- **Hints and saving** — Hint (H) marks a strong move in local and computer games. Local and computer games are saved in the browser, so Resume works after a reload. Game → Copy PGN or Download PGN exports the game. Press ? for every shortcut.
- **Playback** — Space or Skip jumps to the final position. View → Board Only hides the sidebar. Settings saves camera, sound, volume, animation speed, highlights and CRT preferences in the browser.
- **Computer** — Choose a side and a preset or adjust the target Elo from 1320 to 3190 in steps of 10. The strength target is approximate. Browser performance, time limits and the smaller engine affect actual playing strength. Beginner uses the original short-search opponent, which is also a fallback if Stockfish cannot load. Undo takes back the last human turn and any computer reply.
- **Highlights** — Stockfish 18 Lite evaluates the position before a capture in a separate worker with two principal variations and a 14,000-node budget. If the played capture ranks first by at least 150 centipawns, the scene gains impact rays, slow motion and a fanfare. Checkmate always gets a separate finale when animations are on. Try e4 e5 Qh5 Nc6 Qxe5+ Nxe5 for an example. The trigger is a game effect based on a short search. Playback never waits for engine analysis.

[Start screen](docs/title.png) · [Perspective](docs/game.png) · [Overhead](docs/top.png) · [Highlight](docs/great.png) · [Checkmate](docs/mate.png)

## Play from a second computer over SSH

If the project is already installed in the server account’s Battle Chess directory, run the following command on your own computer. Replace user@server with your SSH destination. This starts one server on demand.

```sh
ssh -t -o BatchMode=yes -o ExitOnForwardFailure=yes -L 127.0.0.1:4173:127.0.0.1:4173 user@server "cd 'Battle Chess' && npm start"
```

Open [CHESS](http://127.0.0.1:4173/) while the terminal stays open. Ctrl+C ends the server and its rooms. A second player needs their own route to the same server. If they already have SSH access, they can use `ssh -N -o BatchMode=yes -L 127.0.0.1:4173:127.0.0.1:4173 user@server` before opening the invitation.

## Network games

Use Node 22.12 or later and npm. From this directory run the following commands.

```sh
npm ci
npm run build
npm start
```

Open [the local server](http://127.0.0.1:4173). Select **Start Game → Create Online Game** and copy the invitation. Test the link in a separate browser profile. A localhost URL works on the host computer only.

For two devices on a trusted LAN, run `HOST=0.0.0.0 npm start` and open the server through its LAN address on port 4173 before creating the invitation. For internet play, host the Node process at a reachable HTTPS address and proxy WebSocket upgrades for `/play` with the original Host header. Use a single Node process. The default route downloads the engine on demand. The same server also serves the entire game at /CHESS.html, including a local engine copy. Opening CHESS.html from disk supports offline play only.

The creator plays White. The first guest claims Black. Each tab stores a private seat key in session storage. Reload that tab to recover the seat while the server is running. Keep the invitation private. No accounts or database are used. Empty rooms expire after 24 hours, or after 15 minutes if no guest ever joined. Each address can create 20 rooms per 10 minutes. Behind a reverse proxy, set TRUST_PROXY=1 so the limit uses the X-Forwarded-For address. Server restarts erase rooms. Both players must agree to a rematch, which swaps colors.

## Hosting

The default deployment uses one long-running Node process with the frontend and /play on the same origin. The hostname comes from the browser, so links work with the final domain without code changes. Terminate TLS at the reverse proxy and forward the original Host and WebSocket upgrade headers. Keep the Node port on loopback when proxying on the same host.

For a separate static host such as Vercel, vercel.json builds the Vite frontend into dist. Set VITE_ROOM_URL on the frontend build to the full secure socket URL, for example `wss://rooms.example.org/play`. Run the same Node server on a persistent host with CHESS_ORIGIN set to the exact frontend origin, for example `CHESS_ORIGIN=https://chess.example.org npm start`. Omit a trailing slash. Deploy dist or just serve the generated CHESS.html as index.html. Use the same frontend build for both players. The WebSocket endpoint still requires the room process. Keep a single instance for in-memory rooms.

## Development

- `npm run dev` starts Vite and the room server together.
- `npm run art` rebuilds the character reference, board, crest and [matchup matrix](docs/matrix.md).
- `npm run preview -- strike 3 1 preview.png pnk` draws a contact sheet of poses for art review.
- `npm test` checks rules, geometry, animation isolation, script uniqueness, atlas pixels and the room server's seats, origin check and creation limit.
- `npm run build` type-checks, bundles the server's web client into dist and assembles the single-file edition.
- `npm run verify` runs the built edition in an installed Chrome or Chromium (set CHROMIUM_PATH to choose one), starts a temporary server on port 4183 and regenerates screenshots. It exercises every timeline frame, local captures, private games, rejoining and rematches.

[Production plan and asset manifest](docs/production.md) · [Character reference](public/reference.png) · [Game preview](docs/game.png) · [Theater preview](docs/theater.png) · [Third-party notices](public/credits.txt)

### Animation and rules

Figures are drawn in code by src/figures.ts. Each actor is a jointed rig (hips, knees, shoulders, elbows) built from lit volumes: limbs are capsules, heads and armor plates are ellipsoids, robes are rounded polygons. Every pixel is lit from its surface normal and then ordered-dithered to one bit. Frames are drawn on demand at twice the board resolution and at half-frame steps, so motion runs at about 20 fps. Each character has ten primary clips and three rear-facing clips. Captures cut to a battle stage with scenery, a perspective floor, letterbox bars, camera shake and an inverted flash on the decisive blow. The 36 battle scripts combine reusable action beats, effects and finishing gestures. Six king-defender scenes are exhibitions because chess ends at checkmate. The game follows chess.js automatic end conditions for repetition and the fifty-move rule, and supports draw agreements.

The server validates moves with chess.js and sends the authoritative SAN history to each player. Both clients compute the same choreography from the move. Playback speed and skipping are local, so clients can be at different frames. A new connection rebuilds the position from history. No display frame changes the game state.

In **Battle Theater**, select the two roles and army, then pause or scrub. The Sprite Viewer isolates a single clip including rear poses. Guides show the center and ground line. Frame counts report loaded artwork and scripted encounters. The clip table lives in src/catalog.ts.

## Engine

The packaged browser engine is [Stockfish.js 18.0.8](https://github.com/nmrugg/stockfish.js/tree/93c994592dcf3b4b21052ab925e9b534df9c0918), the single-threaded Lite build. The prebuild step copies the original JavaScript, WebAssembly and [GPLv3 notice](public/stockfish.txt) from npm. The standalone file embeds them. The program sends UCI commands through Web Workers. [Stockfish strength settings](https://official-stockfish.github.io/docs/stockfish-wiki/Stockfish-FAQ.html) explain how the engine varies its play.
