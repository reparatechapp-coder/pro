#!/usr/bin/env node
/**
 * Genera iconos PWA (192, 512, apple-touch) desde play-assets o favicon.svg.
 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'icons');
const pngSrc = path.join(root, 'play-assets', 'reparatech-icon-1024.png');
const svgSrc = path.join(root, 'public', 'favicon.svg');

mkdirSync(outDir, { recursive: true });

const src = existsSync(pngSrc) ? pngSrc : svgSrc;
if (!existsSync(src)) {
  console.error('Falta play-assets/reparatech-icon-1024.png o public/favicon.svg');
  process.exit(1);
}

const sizes = [
  { name: 'pwa-192.png', size: 192 },
  { name: 'pwa-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
];

for (const { name, size } of sizes) {
  const dest = path.join(outDir, name);
  await sharp(src)
    .resize(size, size, { fit: 'contain', background: { r: 15, g: 23, b: 42, alpha: 1 } })
    .png()
    .toFile(dest);
  console.log(`→ public/icons/${name}`);
}

console.log('Iconos PWA listos.');
