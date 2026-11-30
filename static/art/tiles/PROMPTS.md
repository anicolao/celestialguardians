# Tile generation prompts

Generated November 30, 2026 with the built-in image generation tool, with transparent background requested. No CLI/API fallback was used. Source PNGs preserve the returned alpha channel.

## Initial atlas — v1

Output: `mahjong-bakelite-atlas-v1.png`. Review found incorrect counts on seven and eight bamboo; retained as an art-direction source, not production-approved sprites.

```text
Use case: stylized-concept
Asset type: initial Mahjong tileset art-direction atlas for Celestial Guardians.
Primary request: a complete reference sheet of classic glossy white bakelite Mahjong tile faces, consistent and legible, designed as game sprites.
Composition: exactly 42 individual portrait rectangular tiles, evenly aligned in a strict 9-column by 5-row grid, face-on orthographic camera, consistent dimensions and generous transparent gutters; last row has six tiles with three empty grid positions. No overlapping tiles. Read left to right.
Rows 1-3: nine circles tiles numbered 1 through 9 using precise traditional circular pip arrangements; nine bamboo tiles 1 through 9 with bird on one bamboo; nine characters tiles 1 through 9 with correct Chinese numerals 一 二 三 四 五 六 七 八 九 above red 萬.
Row 4: East 東, South 南, West 西, North 北, red dragon 中, green dragon 發, white dragon with blue rectangular border, plum blossom, orchid.
Row 5: bamboo plant, chrysanthemum, spring 春, summer 夏, autumn 秋, winter 冬.
Material: warm ivory-white glossy bakelite, gently rounded corners, softly beveled thick bodies visible subtly at bottom edge, clean polished highlights, engraved traditional red green and cobalt-blue markings with slight ink depth, consistent soft studio light from upper left. Traditional elegant familiar Mahjong appearance, maximum visual consistency.
Background: genuine transparency, no board, no text labels outside tiles, no title, no watermark. This is an initial art-direction atlas for review; prioritize visual cohesion and individual legible tile markings.
```

## Targeted correction — v2

Input: v1 above. Request preserves the atlas while correcting two bamboo faces. Output and verification status are recorded in README.md.

```text
Edit this Mahjong atlas only to correct two tiles in the second row. Keep all geometry, transparency, lighting, colors, and every other tile unchanged. Second row column 7 must be SEVEN bamboo: exactly seven bamboo stalk glyphs, three green across the top, one red centered in the middle, three green across the bottom. Second row column 8 must be EIGHT bamboo: exactly eight green bamboo stalk glyphs, four across the top and four across the bottom. Count carefully. Do not change any other tile or layout. Preserve the glossy ivory white bakelite finish and transparent background.
```
