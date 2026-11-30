# Glossy bakelite Mahjong tiles — initial art direction

The current review candidate is [mahjong-bakelite-atlas-v2.png](mahjong-bakelite-atlas-v2.png), generated with the built-in image generation tool on November 30, 2026. It explores warm ivory-white bakelite, polished highlights, softly rounded rectangular bodies, and traditional engraved red, green, and cobalt markings.

![Initial glossy white bakelite Mahjong tileset](mahjong-bakelite-atlas-v2.png)

## Files and provenance

- [v2 atlas](mahjong-bakelite-atlas-v2.png): corrected seven/eight bamboo counts; current art-direction candidate.
- [v1 source](mahjong-bakelite-atlas-v1.png): initial generation retained for comparison. Seven and eight bamboo had too few stalks.
- [PROMPTS.md](PROMPTS.md): exact original and targeted correction prompts. Both calls requested actual transparency and used the built-in tool, with no CLI/API fallback.

## Face ordering

The atlas contains 42 unique faces in nine columns and five rows, read left to right. The last row contains six faces and three empty positions.

| Row | Contents |
| --- | --- |
| 1 | Circles 1–9 |
| 2 | Bamboo 1–9; bird for one bamboo |
| 3 | Characters 1–9 |
| 4 | East, South, West, North, red dragon, green dragon, white dragon, plum, orchid |
| 5 | Bamboo plant, chrysanthemum, spring, summer, autumn, winter |

The 34 ordinary faces each appear four times in the physical deck; the eight flower/season faces appear once, for 144 tiles. Asset face identity and physical tile identity must remain separate in code.

## Review and production gates

Visual review confirms the requested ivory/glossy material direction and the corrected seven/eight bamboo counts in v2. This remains an initial concept atlas, not a production-approved sprite manifest. Generated spacing and body dimensions vary slightly, and no deterministic cell crops are supplied yet.

Before production: approve all 42 markings and their small-screen legibility; review traditional characters and flower/season associations; check transparent edges on both light and dark surfaces; normalize crop/body bounds without distorting faces; then generate a typed face manifest and web derivatives. Request a tile back and component states separately. Preserve the original PNGs and alpha channel.

Any tile state overlays must keep pips/characters readable and expose a semantic tile name for keyboard and screen-reader play. The game engine must never infer ranks or suits from the image.
