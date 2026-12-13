# CHESS

Open **CHESS.html** in a browser to play on one device, challenge the computer or use the Battle Theater. No installation is needed.

Choose **Start Game**, pick a clock if you want one, then Play Computer, Two Players on This Device or Create Online Game. Online play needs the game to be opened from a website (see below). The crown returns to the main menu. Resume continues the current session.

- **Camera** — Tap V to cycle your side, opponent, overhead and reversed overhead. Hold V for a temporary peek across the board. The View selector and Settings offer the same presets. In a shared game White is the default near side.
- **Play** — Drag a piece or select it and then a marked square. For an immediate battle, play e2–e4, d7–d5, e4 takes d5. Arrow keys and Enter also work. Escape clears a selection.
- **Review** — Select a history entry to show that position and replay its battle. The arrow buttons under the history, [ and ], and Home and End step through the game. Escape or End returns to the live position. The computer waits while you review.
- **Hints and saving** — Hint (H) marks a strong move in local and computer games. Local and computer games are saved in the browser, so Resume works after a reload. Game → Copy PGN or Download PGN exports the game. Press ? for every shortcut.
- **Playback** — Space or Skip jumps to the final position. View → Board Only hides the sidebar. Settings saves camera, sound, volume, animation speed, highlights and CRT preferences in the browser.
- **Computer** — Choose a side and a preset or adjust the target Elo from 1320 to 3190 in steps of 10. The strength target is approximate. Browser performance, time limits and the smaller engine affect actual playing strength. Beginner uses the original short-search opponent, which is also a fallback if Stockfish cannot load. Undo takes back the last human turn and any computer reply.
- **Highlights** — Stockfish 18 Lite evaluates the position before a capture in a separate worker with two principal variations and a 14,000-node budget. If the played capture ranks first by at least 150 centipawns, the scene gains impact rays, slow motion and a fanfare. Checkmate always gets a separate finale when animations are on. Try e4 e5 Qh5 Nc6 Qxe5+ Nxe5 for an example. The trigger is a game effect based on a short search. Playback never waits for engine analysis.

[Start screen](docs/title.png) · [Perspective](docs/game.png) · [Overhead](docs/top.png) · [Highlight](docs/great.png) · [Checkmate](docs/mate.png)

## Battlefields

Choose a battlefield from **View → Battlefields…**, the New Game dialog or the Battle Theater. Each one has its own army of six characters for both sides, its own landscape, battle effects and sounds. The choice is saved in the browser; online, each player sees their own choice.

| Battlefield | Pawn | Knight | Bishop | Rook | Queen | King |
|---|---|---|---|---|---|---|
| Medieval | Footman | Knight | Bishop | Tower | Sorceress | King |
| World War | Rifleman | Cavalry Officer | Signaller | Tank | Commander | General |
| Animal Kingdom | Rabbit | Stallion | Owl Sage | Elephant | Lioness | Lion King |
| Samurai | Ashigaru | Samurai | Warrior Monk | Pagoda | Onna-musha | Shogun |
| Robots | Droid | Mech | Android | Turret | AI Queen | Emperor |

Each battlefield fights in its own style. The 36 battle scripts are shared, but every theme swaps their moves for its own:

| Battlefield | Fighting style | Finishing move |
|---|---|---|
| Medieval | Sword clashes, shield bashes, lightning spells | Frog, ghost, tumbling armour |
| World War | Rifle volleys, bayonet charges, thrown grenades, artillery shells, ducking under fire | Blown sky-high by an explosion |
| Animal Kingdom | Bites, pounces, head-butts, stomps, roars, stampedes and the dust-cloud brawl | The loser runs off in a panic |
| Samurai | Quick-draw cuts that pass straight through, locked blades, leaping strikes, whirlwind and wind slashes | A clean diagonal cut that slides apart |
| Robots | Rocket fists, teleport strikes, energy sabres, force fields, lasers and EMP bursts | Glitches apart into scan lines and bolts |

Debris, gags, sounds and the victory fanfare change with the theme too.

## Publish on GitHub Pages (recommended)

The game is a static site, so GitHub Pages hosts it for free, online play included.

1. Create a GitHub repository and push this project to its `main` or `master` branch.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included workflow (.github/workflows/pages.yml) tests, builds and publishes on every push. The address appears under Settings → Pages, for example `https://<user>.github.io/<repo>/`.

**Vercel** works the same way: import the repository and keep the settings from vercel.json (build `npm run build`, output `dist`).

## Online play

Choose **Start Game**, pick a clock, then **Create Online Game** and send the invitation link to one friend.

- **Peer to peer.** On GitHub Pages, Vercel or any static host, the two browsers connect directly over WebRTC. The free PeerJS service only introduces them; moves travel between the browsers. The creator's browser hosts the game and checks every move, so **the creator's tab must stay open** until the game ends.
- **Ten-minute windows.** An invitation expires if nobody joins within 10 minutes. If a player drops during a game, the board shows a countdown; returning within 10 minutes resumes the game (reload or reopen the same link in the same tab), otherwise the absent player forfeits. Clocks pause while a player is away.
- **Seats.** The creator plays White and the first guest Black. A third visitor is turned away. Rematches swap colors.
- **Limits.** A few strict networks (some offices, schools and mobile carriers) block direct connections. If the friend cannot connect, try another network or use the room server below.

### Room server (optional)

The included Node server relays games instead, which works on every network. When the page is served by it, the game uses it automatically.

```sh
npm ci
npm run build
npm start            # http://127.0.0.1:4173
```

For two devices on a trusted LAN, run `HOST=0.0.0.0 npm start`. For internet play, run the Node process on a host with long-lived processes (not GitHub Pages or Vercel), terminate TLS at a reverse proxy and forward WebSocket upgrades for `/play` with the original Host header. Set `TRUST_PROXY=1` behind a proxy. To use it from a static frontend, build that frontend with `VITE_ROOM_URL=wss://your-server/play` and start the server with `CHESS_ORIGIN=https://your-frontend`. Rooms live in memory: use one instance, and note that restarts end games. Each address can create 20 rooms per 10 minutes.

## Install as an app

Served over HTTPS, the game can be installed from the browser (Add to Home Screen, or the install icon in the address bar) and keeps working offline for computer and local games.

## Development

- `npm run dev` starts Vite and the room server together. `npx vite preview` serves the build as a static site, which tests peer-to-peer play.
- `npm run art` rebuilds the character reference, the five battlefields (public/land-*.png, public/top-*.png), crest, app icons and [matchup matrix](docs/matrix.md).
- `npm run preview -- strike 3 1 preview.png pnk samurai` draws a contact sheet of poses for art review (the last argument picks the battlefield).
- `npm test` checks rules, geometry, animation isolation, script uniqueness, atlas pixels and the room server's seats, origin check and creation limit.
- `npm run build` type-checks, bundles the server's web client into dist and assembles the single-file edition.
- `npm run verify` runs the built edition in an installed Chrome or Chromium (set CHROMIUM_PATH to choose one), starts a temporary server on port 4183 and regenerates screenshots. It exercises every timeline frame, local captures, private games, rejoining and rematches.

[Production plan and asset manifest](docs/production.md) · [Character reference](public/reference.png) · [Game preview](docs/game.png) · [Theater preview](docs/theater.png) · [Third-party notices](public/credits.txt)

### Animation and rules

Figures are drawn in code: src/sprite.ts lights and dithers the shapes, and src/figures.ts holds the shared rig and a costume per theme and role. Each actor is a jointed rig (hips, knees, shoulders, elbows) built from lit volumes: limbs are capsules, heads and armor plates are ellipsoids, robes are rounded polygons. Every pixel is lit from its surface normal and then ordered-dithered to one bit. Frames are drawn on demand at twice the board resolution and at half-frame steps, so motion runs at about 20 fps. Each character has ten primary clips and three rear-facing clips. Captures cut to a battle stage with scenery, a perspective floor, letterbox bars, camera shake and an inverted flash on the decisive blow. The 36 battle scripts combine reusable action beats, effects and finishing gestures. Six king-defender scenes are exhibitions because chess ends at checkmate. The game follows chess.js automatic end conditions for repetition and the fifty-move rule, and supports draw agreements.

The server validates moves with chess.js and sends the authoritative SAN history to each player. Both clients compute the same choreography from the move. Playback speed and skipping are local, so clients can be at different frames. A new connection rebuilds the position from history. No display frame changes the game state.

In **Battle Theater**, select the two roles and army, then pause or scrub. The Sprite Viewer isolates a single clip including rear poses. Guides show the center and ground line. Frame counts report loaded artwork and scripted encounters. The clip table lives in src/catalog.ts.

## Engine

The packaged browser engine is [Stockfish.js 18.0.8](https://github.com/nmrugg/stockfish.js/tree/93c994592dcf3b4b21052ab925e9b534df9c0918), the single-threaded Lite build. The prebuild step copies the original JavaScript, WebAssembly and [GPLv3 notice](public/stockfish.txt) from npm. The standalone file embeds them. The program sends UCI commands through Web Workers. [Stockfish strength settings](https://official-stockfish.github.io/docs/stockfish-wiki/Stockfish-FAQ.html) explain how the engine varies its play.
