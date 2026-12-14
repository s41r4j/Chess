# CHESS

Open **CHESS.html** in a browser to play on one device, challenge the computer or use the Battle Theater. No installation is needed.

Choose **Start Game**, pick a clock if you want one, then Play Computer, Two Players on This Device or Create Online Game. Online play needs the game to be opened from a website (see below). The crown returns to the main menu. Resume continues the current session.

- **Camera** — Tap V to cycle your side, opponent, overhead and reversed overhead. Hold V for a temporary peek across the board. The View selector and Settings offer the same presets. In a shared game White is the default near side.
- **Play** — Drag a piece or select it and then a marked square. For an immediate battle, play e2–e4, d7–d5, e4 takes d5. Arrow keys and Enter also work. Escape clears a selection.
- **Arrows and premoves** — Drag with the right mouse button to draw an arrow, or right-click a square to circle it. A left click or the next move clears them. While the computer or your online opponent is to move, choose a move for your next turn: it is tinted on the board and plays as soon as your turn comes, if it is still legal. In timed games it plays at once; otherwise after the opponent's move has played out. Escape cancels it.
- **Player cards** — A card above and below the board shows each side's name, captured pieces, material lead and clock. Your opponent's card is always on the far side. The card of the side to move is marked, and it also shows Thinking…, Check!, Away, Not joined or Winner. On phones the board fills the width, the move history becomes one scrolling line and the buttons sit beneath it. On short landscape screens the cards stand beside the board.
- **Review** — Select a history entry to show that position and replay its battle. The arrow buttons under the history, [ and ], and Home and End step through the game. Escape or End returns to the live position. The computer waits while you review.
- **Hints and saving** — Hint (H) marks a strong move in local and computer games. Local and computer games are saved in the browser, so Resume works after a reload. Game → Copy PGN or Download PGN exports the game. Press ? for every shortcut.
- **Playback** — Space or Skip jumps to the final position. When it is your turn, tapping or dragging one of your pieces during a fight skips it, so you never have to wait for an animation. View → Board Only hides the sidebar. Open **Settings → Playback** to turn off all animations or adjust their speed. Disable **On-board fights** to keep ordinary moves, or **Idle movement** for still pieces between turns. The footer speed control includes Off. Your previous speed returns when you turn animations back on.
- **Feel** — Hits in a fight briefly freeze the action and shake the board, and a checkmate shakes it harder. Phones also vibrate on checkmate. Turn off **Settings → Playback → Screen shake on hits** if you prefer a still board (it starts off when your system asks for reduced motion). Each battlefield has its own background sound: wind and distant bells, far-off artillery, birdsong, a koto, or a machine hum. **Settings → Audio → Battlefield ambience** turns it off. It falls silent while the tab is in the background.
- **Game summary** — When a game ends, a summary shows battles won, material taken, checks and Great Moves for each side, and the best battle of the game, which you can replay. **Share** uses your device's share sheet, or copies a one-line result to the clipboard.
- **Appearance** — **Color pixels** starts on. Switch it off for one-bit pieces and scenery. Camera, scanlines, effects and audio settings are saved in this browser.
- **Computer** — Choose a side and a preset or adjust the target Elo from 1320 to 3190 in steps of 10. The strength target is approximate. Browser performance, time limits and the smaller engine affect actual playing strength. Beginner uses the original short-search opponent, which is also a fallback if Stockfish cannot load. Undo takes back the last human turn and any computer reply.
- **Highlights** — Stockfish 18 Lite evaluates the position before a capture in a separate worker with two principal variations and a 14,000-node budget. If the played capture ranks first by at least 150 centipawns, the scene gains impact rays, slow motion and a fanfare. With on-board fights enabled, checkmate ends with a short king animation on the board. Try e4 e5 Qh5 Nc6 Qxe5+ Nxe5 for an example. The trigger is a game effect based on a short search. Playback never waits for engine analysis.

[Start screen](docs/title.png) · [Perspective](docs/game.png) · [Overhead](docs/top.png) · [Highlight](docs/great.png) · [Checkmate](docs/mate.png)

## Battlefields

Choose a battlefield in [New Game](docs/setup.png), the Battle Theater, or by clicking the battlefield name above the turn indicator. **View → Battlefields…** shows all five armies. Each one has its own army of six characters for both sides, its own landscape, battle effects and sounds. The choice is saved in the browser; online, each player sees their own choice.

| Battlefield | Pawn | Knight | Bishop | Rook | Queen | King |
|---|---|---|---|---|---|---|
| Medieval | Footman | Knight | Bishop | Tower | Sorceress | King |
| World War | Rifleman | Cavalry Officer | Signaller | Tank | Commander | General |
| Animal Kingdom | Rabbit | Stallion | Owl Sage | Elephant | Lioness | Lion King |
| Samurai | Ashigaru | Samurai | Warrior Monk | Pagoda | Onna-musha | Shogun |
| Robots | Droid | Mech | Android | Turret | AI Queen | Emperor |

The [180 matchups](docs/matrix.md) combine a signature attack for each character with a response from the defender. Every capture plays out on the board. The Battle Theater lets you inspect individual matchups and poses.

| Battlefield | Fighting style | Finishing move |
|---|---|---|
| Medieval | Shield clashes, royal seals and falling columns of light | Frog, ghost, tumbling armour |
| World War | Rifle volleys, bayonet charges, thrown grenades, artillery shells, ducking under fire | Blown sky-high by an explosion |
| Animal Kingdom | Burrowing, pounces, whirlwinds, stomps, roars and dust-cloud brawls | The loser runs off in a panic |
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
- **Instant moves.** Your move appears as soon as you make it. The host confirms it in the background. A move that is never confirmed, for example because the connection dropped, is taken back after six seconds.
- **Clocks and battles.** After a capture, the player who must reply gets a 4-second delay to watch the fight before their clock starts. Unused delay is not banked. Local and computer clocks stand still while the board animates.
- **Background tabs.** When the game needs you while its tab is in the background (your move, a draw offer, a rematch, your opponent joining or returning, the result), the tab title flashes and a bell rings.
- **Seats and spectators.** The creator plays White and the first guest Black. Rematches swap colors. Anyone else who opens the link watches: they see the game and the players' names but cannot act, and the players see how many are watching. The room server allows 20 spectators per game and a peer-to-peer host allows 8.
- **Names, reactions and battlefields.** A first-time guest is asked for a name, and the invitation dialog and **Settings → Online** set yours. Names appear on the player cards. The speech-bubble button on your card sends one of eight fixed reactions (Hello!, Good move!, Wow!, Oops…, Hmm…, Well played, Thanks!, Good game), shown as a bubble beside your card on both screens. One reaction every 1.5 seconds. Each player fights on their own battlefield, and your opponent's card names theirs.
- **Limits.** A few strict networks (some offices, schools and mobile carriers) block direct connections. If the browsers cannot reach each other within 15 seconds, the game says so and keeps retrying. Try another network (a phone hotspot often works), use the room server below, or build with your own TURN relay: `VITE_ICE_SERVERS='[{"urls":"turn:turn.example.com:3478","username":"…","credential":"…"}]' npm run build`. These servers are tried before the PeerJS defaults.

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

Figures are drawn in code: src/sprite.ts lights and dithers the shapes, and src/figures.ts holds the shared rig and a costume per theme and role. Each actor is a jointed rig (hips, knees, shoulders, elbows) built from lit volumes: limbs are capsules, heads and armor plates are ellipsoids, robes are rounded polygons. Surface lighting drives material-specific color ramps or a one-bit dither. Frames are drawn on demand at twice the board resolution, with half-frame steps for about 20 fps of character motion. The two combatants grow slightly while nearby pieces remain visible. The winner settles on the target square. The theater includes six king-defender exhibitions per battlefield because chess ends at checkmate. The game follows chess.js automatic end conditions for repetition and the fifty-move rule, and supports draw agreements.
