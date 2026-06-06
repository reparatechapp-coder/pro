# ReparaTech PRO — PWA + Firestore (checklist)

## 1. Proyecto Firebase (solo ReparaTech)

1. [Firebase Console](https://console.firebase.google.com) → **Crear proyecto** (ej. `reparatech-pro-prod`).
2. **Authentication** → Sign-in method → **Correo/contraseña** → **Activar** y **Guardar**.  
   Sin este paso verás `auth/configuration-not-found` al registrar.
3. (Opcional) Authentication → Templates → personalizar el correo de verificación en español.
4. **Firestore** → Crear base de datos (modo producción, región cercana).
5. **Project settings** → **Your apps** → icono Web → registrar app.
6. Copiar la config SDK a `.env`:

```powershell
copy .env.example .env
# Pegar VITE_FIREBASE_* desde la consola
```

7. Verificar:

```powershell
npm run check:firebase:strict
```

## 2. Vincular CLI

```powershell
copy .firebaserc.example .firebaserc
# Editar "default" con tu project id real

firebase login
firebase use --add
```

## 3. Dominios autorizados (Auth)

En Authentication → Settings → **Authorized domains**, añadir:

- `localhost` (ya viene)
- `<project-id>.web.app`
- `<project-id>.firebaseapp.com`

## 4. Desplegar reglas + índices + PWA

```powershell
npm run deploy:firebase
```

O por partes:

```powershell
npm run deploy:rules
npm run deploy:hosting
```

## 5. Probar

1. Abrir `https://<project-id>.web.app`
2. Login → debe decir modo **Nube Firebase** (no demo local).
3. **Registrar taller** → crea `organizations` + `profiles` en Firestore.
4. En móvil: menú del navegador → **Instalar app** / «Añadir a pantalla de inicio».

## Modo local (sin `.env`)

Solo para demos en PC: datos en `localStorage`, sin sync. **No usar en taller real.**
