#!/usr/bin/env node
/**
 * Icono oficial ReparaTech PRO desde resources/reparatech-app-icon-source.png
 * — quita el letterboxing negro y exporta PWA, Play Store, favicon y Android.
 */
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'resources', 'reparatech-app-icon-source.png');

if (!existsSync(src)) {
  console.error('Falta resources/reparatech-app-icon-source.png');
  process.exit(1);
}

const BLACK_MAX = 18; // r,g,b por debajo → candidato a fondo negro
const PLAY_BG = '#4f46e5'; // púrpura del icono (adaptive Android / maskable)

/** Flood-fill desde bordes: negro conectado al exterior → transparente */
function knockOutOuterBlack(rgba, width, height) {
  const n = width * height;
  const out = Buffer.from(rgba);
  const visited = new Uint8Array(n);
  const queue = [];

  const isBlack = (i) => {
    const o = i * 4;
    return rgba[o] <= BLACK_MAX && rgba[o + 1] <= BLACK_MAX && rgba[o + 2] <= BLACK_MAX;
  };

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const i = y * width + x;
    if (visited[i] || !isBlack(i)) return;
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
    out[o + 3] = 0;
    const x = i % width;
    const y = (i / width) | 0;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  return out;
}

async function loadKnockedOut() {
  const { data, info } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const knocked = knockOutOuterBlack(data, info.width, info.height);
  return sharp(knocked, {
    raw: { width: info.width, height: info.height, channels: 4 },
  });
}

function squarePng(pipeline, size, fit = 'contain', bg = null) {
  let img = pipeline.clone();
  if (fit === 'contain' && bg) {
    const hex = bg.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    img = img.resize(size, size, { fit: 'contain', background: { r, g, b, alpha: 1 } });
  } else if (fit === 'cover') {
    img = img.resize(size, size, { fit: 'cover', position: 'centre' });
  } else {
    img = img.resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }
  return img.png({ compressionLevel: 9, palette: false });
}

async function main() {
  const base = await loadKnockedOut();
  const meta = await base.metadata();
  console.log(`Fuente ${meta.width}×${meta.height} → sin letterboxing negro`);

  const playDir = path.join(root, 'play-assets');
  const iconsDir = path.join(root, 'public', 'icons');
  const assetsDir = path.join(root, 'assets');
  for (const d of [playDir, iconsDir, assetsDir]) mkdirSync(d, { recursive: true });

  const master1024 = path.join(playDir, 'reparatech-icon-1024.png');
  await squarePng(base, 1024, 'contain', PLAY_BG).toFile(master1024);
  console.log('→ play-assets/reparatech-icon-1024.png');

  const play512 = path.join(playDir, 'reparatech-play-store-512.png');
  await squarePng(base, 512, 'contain', PLAY_BG).toFile(play512);
  console.log('→ play-assets/reparatech-play-store-512.png');

  const pwaSizes = [
    { name: 'pwa-192.png', size: 192 },
    { name: 'pwa-512.png', size: 512 },
    { name: 'pwa-512-maskable.png', size: 512, maskable: true },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'favicon-32.png', size: 32 },
    { name: 'favicon-64.png', size: 64 },
  ];

  for (const { name, size, maskable } of pwaSizes) {
    const dest = path.join(iconsDir, name);
    if (maskable) {
      // Zona segura ~80 % para iconos maskable (PWA / Android)
      const inner = Math.round(size * 0.82);
      const pad = Math.round((size - inner) / 2);
      const innerBuf = await squarePng(base, inner, 'contain', PLAY_BG).toBuffer();
      await sharp({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: PLAY_BG,
        },
      })
        .composite([{ input: innerBuf, left: pad, top: pad }])
        .png()
        .toFile(dest);
    } else if (name.startsWith('favicon')) {
      await squarePng(base, size, 'cover').toFile(dest);
    } else {
      await squarePng(base, size, 'contain', PLAY_BG).toFile(dest);
    }
    console.log(`→ public/icons/${name}`);
  }

  copyFileSync(master1024, path.join(assetsDir, 'icon.png'));
  console.log('→ assets/icon.png');

  const faviconIco = path.join(root, 'public', 'favicon.ico');
  const favicon32Path = path.join(iconsDir, 'favicon-32.png');
  copyFileSync(favicon32Path, faviconIco);
  console.log('→ public/favicon.ico (desde favicon-32.png)');

  writeFileSync(
    path.join(playDir, 'README.md'),
    `# Play Store / iconos maestros

- \`reparatech-icon-1024.png\` — maestro (sin letterboxing negro)
- \`reparatech-play-store-512.png\` — subir a Google Play Console

Regenerar: \`npm run app:icons\`
`,
  );

  console.log('\nListo. Siguiente: npm run android:icons && npx cap sync android');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
