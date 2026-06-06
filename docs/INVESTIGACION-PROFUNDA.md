# Investigación profunda — ¿qué falta para ser la mejor app del mercado?

Documento estratégico-técnico. Responde 4 preguntas del dueño:
1. ¿Cómo queda todo **guardado**?
2. ¿Cómo se **envía la info por WhatsApp**?
3. ¿Qué **falta** para ser la mejor del mercado?
4. ¿Cómo corre en **Android (Play Store)** y **PC**?

---

## 1. Persistencia — cómo queda todo guardado

### Estado actual (ya funciona)

La app es **offline-first** con dos motores intercambiables:

| Modo | Cuándo | Dónde se guarda |
|------|--------|-----------------|
| **Local (demo)** | Sin `.env` | `localStorage` del navegador/dispositivo |
| **Nube (Supabase)** | Con `.env` configurado | Postgres en Supabase + RLS por taller |

El código nunca llama a Supabase “a pelo”: cada servicio (`orders.ts`, `customers.ts`, `reception.ts`, `workshopSettings.ts`) hace `getSupabase()` → si hay nube, escribe en Postgres; si no, escribe en `localStorage`. **El mismo código sirve para los dos.**

### Lo que se guarda hoy

- Clientes, equipos, órdenes, checklist de recepción, fotos (data URL en local / Storage en nube), firma, eventos de auditoría, datos del taller, tiempos de recepción y feedback.
- Migraciones SQL: `001`…`005` en `supabase/migrations/`.

### Lo que falta para que sea “de verdad” robusto (recomendado)

1. **Cola de sincronización (outbox)** — hoy si se cae internet a mitad de guardado, el dato queda solo local. Falta una cola que reintente subir a Supabase cuando vuelva la red (patrón *outbox*). 🔴 Prioridad alta para Android.
2. **Fotos en Supabase Storage** — en nube las fotos deberían subirse a un bucket (`order-photos/<org>/<order>/front.jpg`) y guardar solo la URL, no el data URL gigante. 🔴
3. **IDs estables y “updated_at”** para resolver conflictos (last-write-wins simple al inicio).
4. **Exportar/backup** — botón “Exportar todo a JSON/Excel” por si el taller quiere su copia. 🟡
5. **Borrado lógico** (`deleted_at`) en vez de borrar filas (trazabilidad). 🟡

### Recomendación de arquitectura de datos

```
Dispositivo (Android/PC)
   │  escribe SIEMPRE primero en IndexedDB/localStorage  (respuesta instantánea = Optimistic UI)
   │
   └─► Outbox (cola) ──(hay red)──► Supabase Postgres + Storage
                                         │
                                         └─ Realtime → otros dispositivos del taller
```

- **IndexedDB** (vía `localForage` o `Dexie`) en lugar de `localStorage` para fotos y volumen (localStorage ~5 MB, IndexedDB cientos de MB). 🔴
- **Supabase Realtime** para que si hay 2 personas (recepción + técnico) vean los cambios al instante.

---

## 2. WhatsApp — cómo se envía la información

### Hoy (ya implementado, gratis, sin API)

`services/whatsapp.ts` arma un mensaje y abre **`https://wa.me/<numero>?text=<mensaje>`**. Funciona en PC (WhatsApp Web/Desktop) y en Android (abre la app). El usuario solo pulsa “Enviar”. **Cero costo, cero configuración.** Ideal para el piloto.

Limitación: **no adjunta el PDF automáticamente** (wa.me solo manda texto). Hoy el flujo es: descargar PDF → adjuntarlo manualmente. Y requiere pulsar “Enviar” a mano.

### Opciones para subir de nivel (post-piloto)

| Opción | Manda PDF solo | Automático | Costo | Complejidad |
|--------|----------------|-----------|-------|-------------|
| **wa.me (actual)** | ❌ (texto) | ❌ | Gratis | Mínima |
| **Link al PDF en la nube** | ✅ (como link) | ❌ | ~Gratis | Baja |
| **WhatsApp Cloud API (Meta oficial)** | ✅ | ✅ | Gratis hasta N + por conversación | Media-alta |
| **Proveedor (Twilio, Whapi, 360dialog)** | ✅ | ✅ | Mensual + por mensaje | Media |

**Camino recomendado:**

1. **Ahora (piloto):** seguir con `wa.me` + **subir el PDF a Supabase Storage** y mandar el **link** en el texto (“Aquí está tu acta: https://…”). Así el cliente recibe el documento sin adjuntar nada manual. 🟢 Rápido de implementar.
2. **Cuando haya talleres pagando:** **WhatsApp Cloud API** (de Meta). Permite plantillas aprobadas (“Su equipo #00042 fue recibido”), enviar PDF como documento y notificaciones automáticas (recibido / listo / entregado). Necesita: número de empresa, verificación de Meta Business y una Function backend que llame a la API. La base ya existe (`functions/` patrón del proyecto Manantial).

> Nota legal: WhatsApp exige **plantillas pre-aprobadas** para mensajes iniciados por el negocio y consentimiento del cliente. Hay que diseñarlas (recibido, presupuesto, listo).

---

## 3. Qué falta para ser la mejor del mercado

Comparado con líderes (RepairDesk, RepairShopr, mHelpDesk):

### A. Núcleo de operación (lo próximo, en orden)
1. **Diagnóstico → Presupuesto → Aprobación del cliente** (el cliente aprueba por WhatsApp/link). 🔴 *Es el segundo gran problema del taller: convertir recepciones en reparaciones aprobadas.*
2. **Estados con historial** y notificación automática en cada cambio (recibido → diagnóstico → listo → entregado).
3. **Búsqueda global** (orden, cliente, IMEI) instantánea.
4. **Cola de sync offline** (ver punto 1). 🔴

### B. Dinero
5. **Caja diaria / arqueo**, métodos de pago, abonos y saldos (ya hay base financiera).
6. **Comprobante de pago** y, a futuro, **factura electrónica** (DIAN en Colombia) — diferenciador fuerte en LATAM. 🟡
7. **Reportes**: ingresos, ticket promedio, reparaciones por técnico.

### C. Inventario / repuestos
8. **Inventario de repuestos** con descuento automático al usar en una orden.
9. **Consulta de precio de repuestos** (lo que pediste antes: catálogo propio + proveedores). 🟡 *Documentado en `FUTURO-REPUESTOS.md`.*

### D. Equipo y multi-usuario
10. **Roles** (dueño, recepción, técnico) — ya hay `UserRole` en tipos.
11. **Multi-sucursal** (cuando crezca).
12. **Asignar orden a técnico** + carga de trabajo.

### E. Experiencia de clase mundial (lo que estás pidiendo)
13. **Keyboard-first** completo (Tab lógico ✅ inicio, Ctrl+Enter ✅; falta Ctrl+K “command palette”, Esc cierra modales).
14. **Optimistic UI** en todos los guardados (reflejar antes de confirmar la nube). 🔴
15. **Validación en vivo** (campos en rojo antes de guardar) — empezado con teléfono/marca.
16. **Impresión de etiqueta/ticket** (impresora térmica 58/80 mm) y **código QR** por orden para seguimiento del cliente.
17. **Portal del cliente** (link público para ver estado de su reparación).
18. **Modo oscuro** ✅, **PWA instalable**, **multi-idioma** (es/en).

### F. Confianza
19. **Garantía**: registrar vencimiento y avisar reclamos dentro de garantía.
20. **Auditoría** ✅ (ya hay eventos) → mostrar línea de tiempo por orden.

---

## 4. Android (Play Store) + PC

### Una sola base de código, 3 destinos

| Destino | Tecnología | Estado |
|---------|-----------|--------|
| **Web / PWA** | Vite build → hosting | ✅ ya compila (`npm run build`) |
| **Android (Play Store)** | **Capacitor** envuelve la web en app nativa | ⬜ por configurar |
| **PC (Windows)** | **Electron** (instalador .exe) o PWA instalable | ⬜ por configurar |

> Es el mismo enfoque del proyecto hermano (Lactia/Manantial): web → Capacitor (Android) + Electron (PC). Aquí se replica.

### Pasos Android (Capacitor) — resumen

1. `npm i @capacitor/core @capacitor/cli @capacitor/android`
2. `npx cap init "ReparaTech PRO" com.reparatech.pro`
3. `npm run build` → genera `dist/`
4. `npx cap add android` y `npx cap sync`
5. Abrir en Android Studio, generar **AAB firmado** → subir a **Play Console**.

**Requisitos Play Store:** ícono, splash, política de privacidad (obligatoria si maneja datos de clientes), permisos declarados (cámara para las fotos), versión `versionCode`, y cuenta de desarrollador (USD 25 única vez).

**Permisos clave:** Cámara (fotos de recepción). Capacitor `@capacitor/camera` mejora la captura nativa vs `<input capture>`.

### Pasos PC

- **Opción simple:** PWA instalable (añadir `manifest.json` + service worker) → se instala desde el navegador. Gratis, multiplataforma.
- **Opción robusta:** Electron → instalador `.exe` con autoupdate, como Lactia.

### Lo que hay que ajustar para que funcione bien en móvil

1. **IndexedDB + cola offline** (las fotos pesan; localStorage no aguanta). 🔴
2. **Cámara nativa** (Capacitor Camera) y compresión antes de guardar (ya hay `imageCompress.ts`). 🟢
3. **Áreas táctiles ≥ 44px** (el patrón nuevo ya cumple). ✅
4. **Funcionar sin red** y sincronizar al volver. 🔴
5. **Safe areas** (notch) y orientación.

---

## Hoja de ruta sugerida (sin perder el foco del piloto)

| Fase | Entregable | Por qué |
|------|-----------|---------|
| **Ahora** | Pulir pantalla de Recepción (este sprint) | Es el corazón; lo más usado |
| **+1** | Outbox offline + IndexedDB + fotos a Storage | Para que Android sea confiable |
| **+2** | PDF a la nube + link por WhatsApp | Cliente recibe acta sin fricción |
| **+3** | Diagnóstico → Presupuesto → Aprobación | Segundo gran dolor del taller |
| **+4** | Capacitor Android + AAB a Play Store | Distribución |
| **+5** | WhatsApp Cloud API (notificaciones automáticas) | Escala |
| **Después** | Inventario, repuestos, factura electrónica, reportes | Diferenciación |

🔴 = crítico para Android/confiabilidad · 🟡 = diferenciador · 🟢 = rápido/alto impacto

---

## Resumen en una frase

Ya tienes el **corazón** (recepción blindada offline). Para ser “la mejor”: **(1)** sync offline real con IndexedDB + outbox, **(2)** PDF en la nube + WhatsApp con link/API, **(3)** flujo de presupuesto-aprobación, y **(4)** empaquetar con Capacitor (Android) y Electron/PWA (PC). Todo sobre **una sola base de código**.
