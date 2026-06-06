# APK Android — ReparaTech PRO (F49)

## Requisitos

- Node 20+, JDK 17+, Android SDK (Android Studio o solo command-line tools).
- Archivo `android/local.properties` con `sdk.dir=C:\\Users\\...\\Android\\Sdk` (Windows).

## Firebase en la APK

1. Copia `.env.example` → `.env` en la raíz del proyecto.
2. Rellena las variables `VITE_FIREBASE_*` desde Firebase Console → Project settings → Web app.
3. El build de Vite **incrusta** esas variables en `dist/`; sin `.env` la app usa **modo local** (localStorage).

Verificación:

```powershell
node scripts/check-firebase-env.mjs
node scripts/check-firebase-env.mjs --strict   # falla si falta .env
```

## Generar APK de ensayo (debug)

```powershell
cd c:\Users\Admin\Desktop\reparatech-pro
npm run android:apk:ensayo
```

Salida: `dist-apk/ReparaTechPRO-debug-ensayo.apk`

Pasos internos: `build` → `cap sync android` → `assembleDebug` → copia a `dist-apk/`.

## Icono de la app

1. Fuente de marca: `play-assets/reparatech-icon-1024.png` (1024×1024).
2. Generar mipmaps:

```powershell
npm run android:icons
npx cap sync android
```

3. Alternativa manual: Android Studio → **Image Asset** → Launcher Icons.
4. Vuelve a generar la APK: `npm run android:apk:ensayo`.

## Instalar en el teléfono

- Activa **Depuración USB** o transfiere el `.apk` y abre con el gestor de archivos.
- Package: `com.reparatech.pro`

## Release (Play Store)

No automatizado en este repo. Flujo típico: keystore → `assembleRelease` → AAB. Usa el mismo `.env` antes de `npm run build`.
