# Plan de trabajo por fases — 50 funciones de clase mundial

> Objetivo: llevar **ReparaTech PRO** del MVP actual a una plataforma de nivel
> internacional, adaptando las 50 funciones de los 5 líderes del mercado
> (RepairShopr, Shop‑Ware, Fixably, ServiceNow, RemOnline) **a la realidad de un
> taller LATAM** (Colombia, WhatsApp, pesos, equipos sin encender, multi‑vertical
> celular/moto/carro/bici/electrodoméstico).

Norte (definición de "clase mundial" del proyecto):

1. Recepción completa en **< 90 segundos**.
2. El cliente recibe **seguimiento sin llamar**.
3. El técnico **sabe qué hacer sin preguntarle al dueño**.

Regla de priorización: **lo que vende + lo que retiene antes que lo que impresiona.**
No se construye una función "enterprise" hasta que el flujo diario esté cerrado.

---

## 0. Qué ya tiene ReparaTech hoy (no reconstruir)

| # | Función del mercado | Estado en ReparaTech |
|---|---------------------|----------------------|
| 1 | Tickets / órdenes con estados | ✅ Órdenes + flujo de estados por perfil |
| 5 | Portal del cliente | ✅ Portal público `#/s/<token>` |
| 6 | Firmas digitales de términos | ✅ Firma en recepción + PDF |
| 11 | Inspección digital (fotos) | ✅ Fotos obligatorias en recepción (video ⬜) |
| 12 | Aprobación en un clic | ✅ Aprobar/Rechazar desde el celular |
| 28 | Campos dinámicos por tipo de equipo | ✅ Motor de **perfiles** (celular, moto, carro, bici…) |
| 40 | Auditoría de cambios | ✅ `order_events` (quién, qué, cuándo) |
| — | Recibo de entrega con **QR + confirmación + garantía** | ✅ **recién implementado** |
| 3 | Seguimiento por mensajes | ✅ WA manual + automático (Mi taller) en tablero/estado |
| 16 | Historial por dispositivo | ✅ Historial IMEI/serie + menú Activos (F34) |
| 29 | Internacionalización | ✅ Multimoneda LATAM + IVA ref.; idioma fijo es |
| 37 | Dashboards | ✅ Tablero + Panel ejecutivo + métricas piloto |
| 39 | Encuesta CSAT | ✅ Portal al entregar + WA CSAT opcional (Mi taller) |
| 41 | Kanban | ✅ Vista Kanban en tablero |
| 46 | Plantillas de documentos | ✅ Editor por bloques en Mi taller |

Leyenda: ✅ hecho · 🔶 parcial · ⬜ pendiente.

---

## 1. Mapa de las 50 funciones → fases

Cada función se etiqueta con **Valor comercial (V)** y **Esfuerzo (E)** de 1‑5.
"Prioridad" = alto valor / bajo esfuerzo primero.

### Fase A — Cerrar el flujo diario (mostrador completo) · *casi cerrada*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| F0.1 | QR de entrega + confirmación + garantía (mix) | 5 | 2 | ✅ |
| F0.2 | **Modo recepción rápida** (estado "incompleta") | 5 | 2 | ✅ Estado `recepcion_incompleta` + tablero |
| 3 | Seguimiento **automático** por WhatsApp al cambiar estado (RepairShopr) | 5 | 2 | ✅ Tablero/Kanban + toggle en Mi taller |
| 39 | Encuesta **CSAT** automática al entregar (ServiceNow) | 4 | 2 | ✅ Portal ⭐ + WA encuesta (Mi taller) + banner en orden |

### Fase B — Centro Técnico (retención del técnico, el usuario diario) · *en curso*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| 41 | Planeador **Kanban** + vista lista (RemOnline) | 4 | 3 | ✅ |
| — | **Envejecimiento** de órdenes + panel de **bloqueos / capital retenido** | 5 | 2 | ✅ + bloqueo recepción incompleta |
| 15 | Asignación de técnicos (drag&drop) (Shop‑Ware) | 4 | 3 | ✅ Lista + Kanban + equipo en Mi taller |
| 19 | Notas técnicas / **base de conocimiento** interna (Shop‑Ware) | 3 | 2 | ✅ Artículos por sector + búsqueda + Mi taller / muro |
| 16 | **Historial clínico** del dispositivo por IMEI/serie (Shop‑Ware) | 4 | 3 | ✅ Muro técnico (IMEI/serie/placa/VIN por perfil) |
| 48 | Tareas internas entre empleados (RemOnline) | 3 | 2 | ✅ Por orden en Muro técnico |

### Fase C — Confianza y comunicación con el cliente · *en curso*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| 11 | DVI con **video** además de fotos (Shop‑Ware) | 3 | 3 | ✅ Enlace + clip local en recepción; portal cliente |
| 13 | **Chat** orden↔cliente en el portal (Shop‑Ware) | 4 | 4 | ✅ Taller (pestaña Chat) + portal cliente |
| 47 | Recordatorio de **retraso de recogida** + bodegaje (RemOnline) | 4 | 2 | ✅ Días + COP/día en Mi taller + mensaje WA |
| 22 | Validación de **garantía** por nº de serie (Fixably) | 2 | 4 | 🔶 Banner historial taller (sin API fabricante) |

### Fase D — Dinero (lo que el dueño paga con gusto) · *en curso*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| 2 | **Facturación / POS** (cobro de reparación + accesorios) (RepairShopr) | 5 | 4 | ✅ Cobros por orden + pestaña POS (vocabulario por perfil) |
| 43 | **Control de caja** / arqueos / cierre de turno (RemOnline) | 4 | 3 | ✅ Apertura/cierre + movimientos + arqueo |
| 17 | **Margen bruto en vivo** al cotizar (Shop‑Ware) | 4 | 2 | ✅ Costo en líneas de repuesto (excepto garantías) |
| 9 | Reportes financieros (rentabilidad por técnico/reparación) (RepairShopr) | 4 | 3 | ✅ Hub + export CSV |
| 44 | Comisiones / nómina por reparación finalizada (RemOnline) | 3 | 3 | ✅ % por perfil en reportes financieros (entregados) |

### Fase E — Inventario y repuestos · *cerrada (MVP)*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| 4 | Inventario de repuestos + **alertas de stock** (RepairShopr) | 4 | 4 | ✅ Catálogo grid + secciones usuario + buscador |
| — | **Panel de repuestos pendientes** (por comprar / pedido / recibido) | 4 | 2 | ✅ Por orden + tablero taller |
| 7 | Órdenes de **compra a proveedores** (RepairShopr) | 3 | 3 | ✅ OC por proveedor + enviada/recibida + tab Compras |
| 24 | **RMA** / devoluciones de repuesto defectuoso (Fixably) | 3 | 3 | ✅ Tab RMA en inventario (borrador → enviado → resuelto/rechazado) |
| 45 | Etiquetas con **código de barras** (RemOnline) | 3 | 3 | ✅ QR imprimible orden + SKU en catálogo |

### Fase F — Inteligencia y escala · *en curso*
| Cód | Función (origen) | V | E | Estado |
|----|------------------|---|---|--------|
| 37 | **Dashboard ejecutivo** en vivo (ServiceNow) | 4 | 3 | ✅ Menú Panel — KPIs 30d + bloqueos + capital |
| 18 | Analíticas de eficiencia por técnico (Shop‑Ware) | 3 | 3 | ✅ Tabla en Panel |
| 32 | **SLAs** con temporizadores (ServiceNow) | 3 | 3 | ✅ Plazos por perfil + Panel + tablero + **ficha de orden** (barra + badge) |
| 14 | Tiempos estándar de reparación (Shop‑Ware) | 3 | 3 | ✅ Sugerencia en Diagnóstico según falla/trabajo |
| 36 | **IA** de predicción de fallas / sugerencias (ServiceNow) | 4 | 4 | ✅ Sugerencias por historial en Diagnóstico |
| 33 | Base de conocimiento pública + privada (ServiceNow) | 2 | 3 | ✅ Visibilidad público/interno + `#/kb` |
| 21 | **Macros** / flujos automatizados al cambiar de estado (Fixably) | 3 | 3 | ✅ Macros en Mi taller + tablero/orden |
| 49 | **App móvil del dueño** (ventas/órdenes del día) (RemOnline) | 3 | 3 | ✅ Móvil + APK + icono (`npm run android:icons`) |
| 50 | Importar/Exportar datos (Excel) en un clic (RemOnline) | 3 | 2 | ✅ Export + import clientes CSV |
| 25 | UI de **alta densidad** para monitores grandes (Fixably) | 2 | 2 | ✅ Toggle «Vista compacta» en Mi taller |

### Fase G — Plataforma y enterprise (solo con tracción / multi‑taller)
| Cód | Función (origen) | V | E |
|----|------------------|---|---|
| 30 | **Roles y permisos** granulares (Fixably) | 4 | 4 | ✅ Menú por rol; rol en `profiles.role` |
| 10 | **Multi‑sucursal** (RepairShopr) | 3 | 5 | ✅ Sucursales + filtro en cabecera |
| 29 | Multimoneda / multi‑idioma / impuestos (Fixably) | 2 | 4 | ✅ Moneda + IVA % en Mi taller |
| 27 | Portal **B2B** / facturación corporativa (Fixably) | 2 | 4 | ✅ `docs/PORTAL-B2B.md` |
| 34 | Gestión de **activos** / ciclo de vida (ServiceNow) | 2 | 4 | ✅ `docs/ACTIVOS-CICLO-VIDA.md` |
| 38 | Contratos de **mantenimiento** recurrente (ServiceNow) | 2 | 3 | ✅ `docs/CONTRATOS-MANTENIMIENTO.md` |
| 46 | **Editor** de plantillas de documento (RemOnline) | 3 | 4 | ✅ Bloques título + texto |
| 35 | App móvil **offline** + sync (ServiceNow) | 4 | 5 | ✅ Cola Firestore + espejo local + badge sync |
| 20 | Arquitectura API cloud nativa (Shop‑Ware) | 2 | 4 |
| 8 | Widget de **cotización web / leads** (RepairShopr) | 2 | 3 |
| 26 | Logística de **envíos** / transportadoras (Fixably) | 2 | 4 |
| 31 | **Despacho inteligente** por ubicación/skill (ServiceNow) | 1 | 5 |
| 42 | Telefonía **IP** integrada (pop de orden) (RemOnline) | 1 | 5 |
| 23 | Anti‑fraude IMEI duplicado (red entre talleres) (Fixably) | 3 | 5 |
| 25 | UI de **alta densidad** para monitores grandes (Fixably) | 2 | 2 |

> **No construir todavía** (bajo ROI para taller pequeño LATAM): 31 Despacho
> inteligente, 42 Telefonía IP, 26 Logística de envíos, 20 API pública.
> Se reevalúan cuando existan **multi‑sucursal** o **clientes B2B** reales.

---

## 2. Detalle por fase (objetivo + entregables)

### Fase A — Cerrar el mostrador *(1–2 semanas)*
- **Meta**: que una orden nazca, se comunique y se entregue **sin papel**.
- Entregables:
  - ✅ QR de entrega (PDF/PNG) + confirmación del cliente + mensaje de garantía.
  - ✅ **Recepción rápida** → `QuickReceptionForm` + estado `recepcion_incompleta`.
  - ✅ **WhatsApp automático** → `autoWhatsAppOnStatus` en Mi taller + tablero/macros.
  - ✅ **CSAT** → feedback en portal al entregar + recordatorio WA opcional.
- **Criterio de salida**: 20 recepciones cronometradas < 90 s y 0 papeles.

### Fase B — Centro Técnico *(2–3 semanas)*
- **Meta**: el técnico abre ReparaTech y sabe **qué seguir, qué está parado y qué bloquea dinero**.
- Entregables:
  - **Tablero**: vista **Lista** (orden, equipo, estado, **días detenido**, prioridad
    🔴🟠🟢) + vista **Kanban** por estado (drag&drop cambia estado y registra auditoría).
  - **Envejecimiento**: contadores >3 / >7 / >15 días sin movimiento.
  - **Panel de bloqueos**: "Esperando aprobación / repuesto / sin actividad" con
    **capital retenido** ($ sumado por grupo). *(Diferenciador clave del proyecto.)*
  - **Historial clínico** por IMEI/serie (todas las órdenes de ese equipo).
  - **Notas técnicas** internas (no visibles al cliente) + asignación de técnico.
- **Criterio de salida**: el dueño ve en 1 pantalla cuánto $ está atascado y dónde.

### Fase C — Confianza del cliente *(2 semanas)*
- DVI con video corto, **chat** en el portal, recordatorio automático de recogida
  (>15 días) y opción de cobro de bodegaje.

### Fase D — Dinero *(3–4 semanas)*
- **POS/Facturación** (reparación + accesorios, pago total/parcial/saldo), **caja**
  con arqueo y cierre de turno, **margen bruto en vivo** (precio − costo de repuesto)
  al cotizar, **reportes** de rentabilidad por técnico y por tipo de reparación.

### Fase E — Inventario *(3 semanas)*
- Stock de repuestos con **alerta de mínimo**, panel de **repuestos pendientes**
  (por comprar / pedido / recibido), **orden de compra** a proveedor desde el ticket,
  **RMA** de defectuosos y **etiquetas con código de barras** al recibir el equipo.

### Fase F — Inteligencia *(4 semanas)*
- **Dashboard ejecutivo** en vivo (KPIs), eficiencia por técnico, **SLAs** con timers,
  tiempos estándar, **macros** automáticas, y primera **IA** de sugerencia de falla
  (reusa `geminiApi`/patrones históricos por modelo).

### Fase G — Plataforma *(según tracción)*
- **Roles/permisos** (recepcionista no ve finanzas), **multi‑sucursal**, multimoneda,
  B2B, editor de plantillas, **import/export Excel**, app del dueño y, más adelante,
  **offline + sync** (la deuda técnica que se aplaza a propósito hasta tener 3 pilotos).

---

## 3. Orden recomendado (resumen ejecutivo)

```
A (mostrador) → B (técnico/bloqueos) → D (dinero) → E (inventario)
                       ↘ C (confianza cliente) ↗
                                 → F (inteligencia) → G (escala)
```

- **A y B** maximizan **adopción + retención** con el menor esfuerzo.
- **D** es lo que el dueño paga con gusto; entra apenas el técnico vive en la app.
- **F y G** son escala; **no** antes de 3 talleres piloto y ~100 órdenes reales.

> Frase guía: *"Primero que el técnico y el cliente dependan de ReparaTech todos los
> días. Lo enterprise viene cuando ya no puedan trabajar sin él."*
