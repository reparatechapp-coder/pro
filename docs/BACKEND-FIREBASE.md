# Backend — Firebase / Firestore (ReparaTech PRO)

## Proyecto separado (obligatorio)

**ReparaTech PRO y Lactia / El Manantial son productos distintos.** Cada uno usa su **propio** proyecto Firebase.

| Producto | Proyecto Firebase (ejemplo) |
|----------|-----------------------------|
| Lactia / El Manantial | `fincapro-f9e82` — **no usar aquí** |
| ReparaTech PRO | Crear uno nuevo, p. ej. `reparatech-pro-prod` |

Motivos: aislamiento de datos, reglas de seguridad, costos de lectura/escritura y métricas limpias.

El script `npm run check:firebase:strict` **falla** si detecta `VITE_FIREBASE_PROJECT_ID=fincapro-f9e82`.

---

## Modo local vs nube

| Modo | Cuándo | Riesgo en piloto real |
|------|--------|------------------------|
| **Sin `.env`** | Demos en PC | Datos solo en `localStorage` de ese navegador; sin sync entre dispositivos |
| **Con `.env`** | Taller, APK, producción | Firestore + Auth; sync multiusuario |

Para piloto en taller físico: **siempre** `.env` con proyecto ReparaTech exclusivo.

---

## Modelo de datos

- Cada taller = `organizations/{orgId}`.
- Cada usuario = `profiles/{uid}` con `organization_id` y rol.
- Datos de negocio con `organization_id` — el taller **no** ve otros talleres (reglas `firestore.rules`).

### Colecciones (taller autenticado)

| Colección | Uso |
|-----------|-----|
| `organizations`, `profiles` | Taller y usuarios |
| `customers`, `devices`, `repair_orders` | CRM y órdenes |
| `order_events`, `order_notes`, `reception_checklists`, `order_photos`, `signatures` | Trazabilidad y recepción |
| `order_payments`, `cash_sessions`, `cash_movements` | Caja |
| `order_tasks`, `order_part_requests` | Tareas y repuestos en orden |
| `inventory_sections`, `inventory_parts` | Inventario |
| `purchase_orders`, `purchase_order_lines` | Compras a proveedor |
| `part_rmas` | RMA de piezas |
| `workshop_branches` | Sucursales |
| `corporate_accounts` | Cuentas B2B (gestión en taller) |
| `maintenance_contracts` | Contratos de mantenimiento |
| `knowledge_articles` | KB interna; `visibility: public` → `#/kb` |

### Colecciones públicas (sin login)

| Colección | Doc id | Uso |
|-----------|--------|-----|
| `shares` | token | Portal cliente presupuesto / entrega |
| `shares/{token}/messages` | msgId | Chat orden↔cliente |
| `b2b_portals` | `portal_token` | Snapshot portal corporativo `#/b2b/...` |
| `knowledge_articles` | id | Solo lectura si `visibility == 'public'` |

El taller **actualiza** `b2b_portals/{token}` al guardar la cuenta corporativa, vincular clientes o llamar `refreshB2bPortalSnapshot`. El visitante del enlace solo hace `get` del snapshot (no lee toda la base).

---

## Configurar `.env`

1. [Firebase Console](https://console.firebase.google.com) → **Crear proyecto** (nombre ReparaTech, no reutilizar Lactia).
2. Authentication → **Correo/contraseña** activado.
3. Firestore → base en modo producción (región cercana a LATAM si aplica).
4. Project settings → app **Web** → copiar config a `.env` (plantilla `.env.example`).
5. `npm run dev` → login debe mostrar **Nube Firebase**.
6. Verificar: `npm run check:firebase:strict`

---

## PWA + Hosting (Firebase)

La app web instalable se construye con Vite + `vite-plugin-pwa` (manifest + service worker).

```bash
npm run pwa:icons      # genera public/icons/*.png desde favicon o play-assets
npm run build:pwa      # iconos + build → dist/
npm run preview        # probar dist local
```

### Primera vez — vincular proyecto Firebase

```bash
npm i -g firebase-tools
firebase login
copy .firebaserc.example .firebaserc
# Editar .firebaserc con el project id real (NO fincapro-f9e82)

firebase use --add
```

En Firebase Console → **Authentication** → Settings → **Authorized domains**: añadir  
`reparatech-pro-xxxxx.web.app` y `reparatech-pro-xxxxx.firebaseapp.com` (y dominio custom si aplica).

### Desplegar

```bash
npm run deploy:rules     # solo reglas + índices Firestore
npm run deploy:hosting   # solo PWA (dist/)
npm run deploy:firebase  # reglas + índices + hosting (requiere .env completo)
```

URL típica: `https://<project-id>.web.app`

Archivos: `firebase.json`, `firestore.rules`, `firestore.indexes.json`.

---

## Desplegar reglas (manual)

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Índices compuestos ya definidos para consultas `organization_id` + `order_id` en pagos, tareas y repuestos.

---

## Registrar taller

**Registrar taller** crea Auth + `organizations/{orgId}` + `profiles/{uid}` (rol `owner`). Empleados adicionales: flujo de invitación (pendiente).

---

## Notas técnicas

- Fotos/firma como data URL en Firestore (sin Storage). Muchas imágenes grandes → migrar a Firebase Storage.
- Aprobación del cliente en `shares/{token}`; sincronizar a `repair_orders` vía Cloud Function es mejora natural.
- Portal B2B: si las órdenes cambian mucho, conviene refrescar el snapshot tras cerrar órdenes de clientes corporativos (hoy: al guardar cuenta y al vincular cliente).
