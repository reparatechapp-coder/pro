#!/usr/bin/env node
/**
 * Genera mipmaps Android (easy mode) desde play-assets/reparatech-icon-1024.png
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'play-assets', 'reparatech-icon-1024.png');
const assetsDir = path.join(root, 'assets');
const iconDest = path.join(assetsDir, 'icon.png');

if (!existsSync(src)) {
  console.error('Falta play-assets/reparatech-icon-1024.png');
  process.exit(1);
}

mkdirSync(assetsDir, { recursive: true });
copyFileSync(src, iconDest);
console.log('Copiado → assets/icon.png');

const args = [
  '@capacitor/assets',
  'generate',
  '--android',
  '--iconBackgroundColor',
  '#4f46e5',
  '--iconBackgroundColorDark',
  '#312e81',
  '--splashBackgroundColor',
  '#f8fafc',
  '--splashBackgroundColorDark',
  '#0f172a',
];

console.log('Generando con @capacitor/assets…');
const r = spawnSync('npx', args, { cwd: root, stdio: 'inherit', shell: true });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log('Listo. Ejecuta: npx cap sync android');
