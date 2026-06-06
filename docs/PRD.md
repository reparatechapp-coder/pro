# PRD v1.0 — ReparaTech PRO

**Versión:** 1.0  
**Fecha:** 2026-05-28  
**Estado:** Piloto comercial — recepción blindada

---

## Objetivo

Convertir **ReparaTech PRO** en el sistema operativo para talleres de reparación de electrónica en Latinoamérica (celulares, tablets, PCs, consolas, drones, cámaras).

**Mensaje de venta del primer piloto (30 segundos):**

> Sistema de recepción con evidencia fotográfica, firma digital y WhatsApp para evitar reclamos.

No vender todavía “software para talleres” genérico. Vender **protección legal + velocidad en mostrador**.

---

## Problemas que resuelve

| Problema | Cómo lo resuelve |
|----------|------------------|
| Pérdida de información | Base de datos + historial por cliente y equipo |
| Reclamos por daños no registrados | Checklist + fotos obligatorias + PDF acta |
| Falta de seguimiento | Estados + `order_events` (auditoría) |
| Inventario descontrolado | Fase posterior: repuestos ligados a orden |
| Aprobaciones lentas | WhatsApp con plantillas (Fase WhatsApp) |
| Dependencia de Excel / WhatsApp sueltos | Flujo único en una app |

---

## Usuarios

| Rol | Necesidad principal |
|-----|---------------------|
| **owner** | Ver negocio, evitar reclamos, cobrar |
| **reception** | Recepcionar en < 1 minuto, PDF, fotos |
| **tech** | Diagnóstico, repuestos, notas |
| **viewer** | Solo lectura (contador, socio) |

---

## MVP comercial (alcance v1.0)

### Clientes ✅ Semana 1

- [x] Crear / editar cliente
- [x] Buscar por teléfono, documento, nombre
- [x] Historial de órdenes por cliente
- [x] Equipos vinculados (marca, modelo, IMEI)
- [x] Score interno del cliente (no visible al cliente final)

### Órdenes (parcial — UI existente)

- [x] Crear / editar en UI
- [ ] Persistencia en Supabase + vínculo `customer_id` / `device_id`
- [ ] Cerrar / estados completos con auditoría

### Recepción blindada (Semana 2A–2B ✅ · PDF Semana 3)

- [x] Checklist visual (pantalla, marco, tapa, botones, cámaras, mic, altavoz, Face ID, huella)
- [x] Fotos obligatorias: frente, atrás, izquierdo, derecho
- [x] Fotos opcionales: daños, accesorios, IMEI
- [x] Firma digital (canvas → PNG)
- [x] Semáforo de recepción + validación antes de finalizar
- [x] Vista resumen de recepción
- [x] Tabla `reception_checklists` (columnas, no JSON)
- [x] PDF — Acta de recepción automática (Semana 3)

### WhatsApp (Semana 3 ✅ piloto wa.me)

- [x] Plantilla: Equipo recibido
- [x] Plantilla: Diagnóstico / presupuesto
- [x] Plantilla: Equipo listo
- [x] Registro en `order_events` (`WHATSAPP_SENT`)

### Auditoría (Semana 3 ✅)

- [x] ORDER_CREATED, CHECKLIST_COMPLETED, PHOTO_ADDED, SIGNATURE_CAPTURED
- [x] RECEPTION_COMPLETED, PDF_GENERATED, WHATSAPP_SENT

---

## Fuera de alcance v1.0

- IA de diagnóstico / fotos / presupuestos
- Multisucursal (UI; BD preparada con `organization_id`)
- CRM masivo
- Contabilidad avanzada / DIAN
- API oficial WhatsApp (v1 = `wa.me`)

---

## Criterios de éxito del piloto

1. **3 talleres** usando recepción **todos los días** durante 2 semanas.
2. **≥ 80%** de órdenes con acta PDF generada.
3. **≥ 1 caso** donde el PDF evitó o cerró un reclamo.
4. Búsqueda por teléfono trae cliente + historial en **< 3 segundos**.

---

## Principios de producto

1. **Evidencia antes que features** — fotos, firma, PDF.
2. **Velocidad POS** — recepción en menos de 1 minuto.
3. **Multiempresa desde día 1** — `organization_id` en todas las tablas.
4. **Auditoría** — cada cambio de estado deja rastro en `order_events`.
5. **No construir lo que no usan los pilotos** — inventario y dashboard después de recepción diaria.

---

## Referencias

- [ROADMAP.md](./ROADMAP.md) — plan 30 días
- [DATABASE.md](./DATABASE.md) — esquema PostgreSQL
- [PLANS.md](./PLANS.md) — planes SaaS (borrador)
