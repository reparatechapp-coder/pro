#!/usr/bin/env node
/**
 * Verifica VITE_FIREBASE_* antes de empaquetar la app móvil.
 * Uso: node scripts/check-firebase-env.mjs [--strict]
 */
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const strict = process.argv.includes('--strict');

const keys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
];

/** Proyectos de otros productos — NO usar en ReparaTech PRO. */
const FORBIDDEN_PROJECT_IDS = new Set(['fincapro-f9e82']);

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i < 1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return out;
}

const fileEnv = loadEnvFile(resolve(root, '.env'));
const missing = keys.filter((k) => !(process.env[k] || fileEnv[k]));

const projectId = (process.env.VITE_FIREBASE_PROJECT_ID || fileEnv.VITE_FIREBASE_PROJECT_ID || '').trim();

if (missing.length === 0 && FORBIDDEN_PROJECT_IDS.has(projectId)) {
  const msg =
    `[reparatech] VITE_FIREBASE_PROJECT_ID=${projectId} es el proyecto de Lactia/El Manantial.\n` +
    `Crea un Firebase NUEVO solo para ReparaTech PRO y actualiza .env (ver docs/BACKEND-FIREBASE.md).`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(msg);
  process.exit(0);
}

if (missing.length === 0) {
  console.log(`[reparatech] Firebase .env OK (proyecto: ${projectId}).`);
  process.exit(0);
}

const msg =
  `[reparatech] Faltan variables Firebase en .env:\n  ${missing.join('\n  ')}\n` +
  `Copia .env.example → .env y rellena desde Firebase Console.\n` +
  `Sin ellas, la APK arranca en modo LOCAL (solo demo).`;

if (strict) {
  console.error(msg);
  process.exit(1);
}
console.warn(msg);
process.exit(0);
