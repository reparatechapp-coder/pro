#!/usr/bin/env node

/** Copia exacta resources/logo4.png → public/brand/logo4.png */

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'resources', 'logo4.png');
const out = path.join(root, 'public', 'brand', 'logo4.png');

if (!existsSync(src)) {
  console.error('Falta resources/logo4.png');
  process.exit(1);
}

mkdirSync(path.dirname(out), { recursive: true });
copyFileSync(src, out);
console.log('→ Copia exacta → public/brand/logo4.png');
