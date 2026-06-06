#!/usr/bin/env node
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'resources', 'login-sectors-source.png');
const outDir = path.join(root, 'public', 'icons', 'login-sectors');
const OUT_SIZE = 256;
const PAD_TARGET = 220;

if (!existsSync(src)) {
  console.error('Falta resources/login-sectors-source.png');
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

const meta = await sharp(src).metadata();
const w = meta.width ?? 1024;
const h = meta.height ?? 682;
const colW = w / 3;
const size = Math.min(Math.floor(colW * 0.92), Math.floor(h * 0.88));

/** Ajuste fino del recorte horizontal (px) por columna. */
const crops = [
  { id: 'electronicos', col: 0, shiftX: -14 },
  { id: 'taller-vehiculos', col: 1, shiftX: 0 },
  { id: 'electrodomesticos', col: 2, shiftX: 0 },
];

function knockOutBlack(data, threshold = 42) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    if (r <= threshold && g <= threshold && b <= threshold) {
      data[i + 3] = 0;
    }
  }
  return data;
}

async function centerOnCanvas(input) {
  const trimmed = await sharp(input).trim({ threshold: 8 }).png().toBuffer();
  const t = await sharp(trimmed).metadata();
  const tw = t.width ?? PAD_TARGET;
  const th = t.height ?? PAD_TARGET;
  const scale = Math.min(PAD_TARGET / tw, PAD_TARGET / th, 1);
  const rw = Math.max(1, Math.round(tw * scale));
  const rh = Math.max(1, Math.round(th * scale));
  const resized = await sharp(trimmed).resize(rw, rh, { fit: 'inside' }).png().toBuffer();
  const left = Math.floor((OUT_SIZE - rw) / 2);
  const top = Math.floor((OUT_SIZE - rh) / 2);
  const right = OUT_SIZE - rw - left;
  const bottom = OUT_SIZE - rh - top;
  return sharp(resized)
    .extend({
      top,
      bottom,
      left,
      right,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

for (const { id, col, shiftX = 0 } of crops) {
  const centerX = col * colW + colW / 2 + shiftX;
  const left = Math.max(0, Math.min(w - size, Math.round(centerX - size / 2)));
  const top = Math.max(0, Math.round((h - size) / 2));

  const { data, info } = await sharp(src)
    .extract({ left, top, width: size, height: size })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  knockOutBlack(data);

  const rawPng = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();

  const normalized = await centerOnCanvas(rawPng);
  const dest = path.join(outDir, `${id}.png`);
  await sharp(normalized).toFile(dest);
  console.log(`→ public/icons/login-sectors/${id}.png`);
}

console.log('Listo.');
