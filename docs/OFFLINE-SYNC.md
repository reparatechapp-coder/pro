# Modo offline (F35)

Requiere **Firebase configurado** (`.env` con `VITE_FIREBASE_*`). El modo demo sin Firebase sigue usando solo `localStorage`.

## Comportamiento

1. **Sin red:** las escrituras (`fbCreate`, `fbUpdate`, `fbSet`, `fbDelete`) se guardan en un espejo local y en una **cola** (`reparatech-offline-queue`).
2. **Lecturas:** `fbGet` / `fbListWhere` leen del espejo si no hay conexión o Firestore falla por red.
3. **Al volver online:** la app vacía la cola automáticamente (evento `online` + cada 45 s si hay pendientes).
4. **Cabecera:** badge «Sin conexión» o «N cambios pendientes» — clic para forzar sync.

## Probar

1. Inicia sesión con Firebase.
2. Abre DevTools → Network → **Offline**.
3. Cambia el estado de una orden en el Tablero.
4. Vuelve **Online** — el badge debe sincronizar y la cola quedar en 0.

## Limitaciones MVP

- Servicios que no pasan por `firestore.ts` (inventario local con otra clave, KB local, etc.) no usan la cola.
- No hay resolución de conflictos si dos dispositivos editan el mismo doc offline.
- El espejo no sustituye `enableIndexedDbPersistence` de Firestore (futuro).
