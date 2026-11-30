import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('static/art/tiles/derived', { recursive: true });
await sharp('static/art/tiles/mahjong-bakelite-atlas-v2.png')
  .webp({ lossless: true })
  .toFile('static/art/tiles/derived/mahjong-bakelite-atlas.webp');
console.log(
  'Prepared lossless WebP; source PNG and alpha retained. The Tile component currently consumes the reviewed source atlas.',
);
