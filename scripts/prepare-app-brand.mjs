#!/usr/bin/env node
/**
 * Marca in-app (header, portal): isotipo + wordmark logo2.
 * NO toca public/brand/wordmark.png (login).
 */
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wordSrc = path.join(root, 'resources', 'reparatech-app-wordmark-source.png');
const markSrc = path.join(root, 'resources', 'reparatech-app-mark-source.png');
const outDir = path.join(root, 'public', 'brand');

function isCanvasBlack(r, g, b) {
  return r <= 6 && g <= 6 && b <= 6;
}

function knockOutOuterBlack(rgba, width, height) {
  const n = width * height;
  const outBuf = Buffer.from(rgba);
  const visited = new Uint8Array(n);
  const queue = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (visited[i]) return;
    const o = i * 4;
    if (!isCanvasBlack(rgba[o], rgba[o + 1], rgba[o + 2])) return;
    visited[i] = 1;
    queue.push(i);
  };
  for (let x = 0; x < width; x++) {
    push(x, 0);
    push(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    push(0, y);
    push(width - 1, y);
  }
  while (queue.length) {
    const i = queue.pop();
    const o = i * 4;
    outBuf[o + 3] = 0;
    const x = i % width;
    const y = (i / width) | 0;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }
  return outBuf;
}

async function loadKnocked(pathname) {
  const { data, info } = await sharp(pathname).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const knocked = knockOutOuterBlack(data, info.width, info.height);
  return { knocked, info };
}

/** logo2 original — solo quita negro exterior, sin resize ni recolores */
async function exportAppWordmark(knocked, info, dest) {
  const { width, height } = info;
  await sharp(knocked, { raw: { width, height, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(dest);
  return { outW: width, outH: height };
}

if (!existsSync(wordSrc) || !existsSync(markSrc)) {
  console.error('Faltan resources/reparatech-app-wordmark-source.png o reparatech-app-mark-source.png');
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

const { knocked: wordRaw, info: wordInfo } = await loadKnocked(wordSrc);
const wordOut = path.join(outDir, 'app-wordmark.png');
const wordDims = await exportAppWordmark(wordRaw, wordInfo, wordOut);
console.log(`→ public/brand/app-wordmark.png (${wordDims.outW}×${wordDims.outH}, original)`);

const { knocked: markRaw, info: markInfo } = await loadKnocked(markSrc);
const markBuf = await sharp(markRaw, { raw: { width: markInfo.width, height: markInfo.height, channels: 4 } })
  .png()
  .toBuffer();

const trimmed = await sharp(markBuf).trim({ threshold: 12 }).toBuffer();
const tMeta = await sharp(trimmed).metadata();
// Isotipo arriba (~72%): llave + badge PRO; sin el wordmark inferior del icono fuente
const iconH = Math.round(tMeta.height * 0.72);
const side = Math.min(tMeta.width, iconH);
const left = Math.round((tMeta.width - side) / 2);
await sharp(trimmed)
  .extract({ left, top: 0, width: side, height: side })
  .resize(256, 256, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toFile(path.join(outDir, 'app-mark.png'));
console.log(`→ public/brand/app-mark.png (isotipo ${side}×${side}, centrado)`);
