# CHESS production plan

1. Block the scene in a 544 × 396 perspective pixel grid and a 544 × 468 overhead grid. Establish facing poses, contrasting materials, feet anchors and equipment on the reference sheet. Test the pawn mirror duel and armored knight in motion.
2. Expand the template to both courts. Bake transparent frames, outline and shade at native resolution, and verify in the theater.
3. Score each ordered pair with timed actions, sound cues, props and a finishing gag. Preview all 36 per battlefield before testing on occupied boards.
4. Share a move protocol and validation between hot seat and a private Node room. Each client plays the same score from its own queue.
5. Check input, invitation and recovery paths, small screens and legibility.

## Asset manifest

| Source | Artifact | Purpose |
| --- | --- | --- |
| src/figures.ts | Frames drawn at runtime | Rigged, lit figures with optional one-bit dithering for every pose |
| tools/actors.ts | public/reference.png | Both courts in pawn, knight, bishop, rook, queen and king order |
| tools/scenery.ts | public/land-*.png and public/top-*.png (one per battlefield), public/crest.png | Landscape and heraldry |
| src/duels.ts | docs/matrix.md | Scores and ordered matchup index |
| src/palette.ts and src/terrain.ts | Material colors and board tiles | Army and battlefield palettes |
| src/combat.ts and src/signatures.ts | Character motion and effects | On-board captures and theater |
| [Title illustration](title-art.md) | public/citadel.png | Color title scene |
| src/audio.ts | Web Audio buffers | Generated sound effects |
| Fontsource | Latin font subsets | Title and period typography |

White wears polished steel with a diamond charge. Black wears dark steel with a pale rim and split chevron. Preserve each actor's profile and pivot through all poses. A king's defeat is a theatrical exhibition only.

## Provenance

[Interplay](https://www.interplay.com/) lists the classic game and businessdevelopment@interplay.com for inquiries. [GOG](https://www.gog.com/en/game/battle_chess) lists a commercial edition. Neither page supplied a reusable sprite license in this review. No contact was made. The [Macintosh edition listing](https://www.macintoshrepository.org/3971-battle-chess), [contemporary catalog](https://mocagh.org/miscgame/macplay-catalog.pdf#page=23) and preview images from the supplied video informed the scale and front-to-back orientation. No original sprites or audio were imported. The title illustration was generated for this project. The board scenery, characters, choreography and sound effects use custom code.

The primary atlas and rear animations share anchors, costume patterns and equipment pivots. There are 1,140 key frames per battlefield, each with a transparent margin. The character reference shows both armies in each of the five themes. The code creates the board and sprites at native resolution.
