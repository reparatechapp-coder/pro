# ROADMAP — ReparaTech PRO

**Horizonte inicial:** 30 días hasta piloto en 3 talleres.

---

## Fase 0 — Fundación (hecho / en curso)

| Item | Estado |
|------|--------|
| UI orden de servicio (demo) | ✅ |
| Modo oscuro / claro | ✅ |
| PRD + DATABASE + PLANS | ✅ |
| Supabase + Auth + Clientes | 🔄 Semana 1 |

---

## Semana 1 — Supabase + Clientes + Auth

| Día | Entregable |
|-----|------------|
| 1 | Proyecto Supabase, Auth, Storage bucket `order-photos` |
| 2 | Tablas `organizations`, `profiles`, RLS base, pantalla Login |
| 3 | CRUD `customers` |
| 4 | Búsqueda rápida: teléfono, documento, nombre |
| 5 | Historial: órdenes por cliente |
| 6 | `devices` — un cliente, muchos equipos |
| 7 | Pruebas + modo local sin Supabase (desarrollo) |

---

## Semana 2A — Recepción blindada (UI) ✅

| Entregable | Estado |
|------------|--------|
| Checklist (pantalla, marco, tapa + toggles) | ✅ |
| 4 fotos obligatorias + 3 opcionales | ✅ |
| Canvas firma → PNG (data URL / Storage) | ✅ |
| Semáforo verde / amarillo / rojo | ✅ |

## Semana 2B — Persistencia y validación ✅

| Entregable | Estado |
|------------|--------|
| Tabla `reception_checklists` (columnas) | ✅ SQL |
| Guardado Supabase + modo local | ✅ |
| Validación: no finalizar sin checklist + 4 fotos + firma | ✅ |
| Vista resumen de recepción | ✅ |
| PDF | ❌ Semana 3 |

---

## Semana 3 — PDF + WhatsApp + auditoría ✅

| Entregable | Estado |
|------------|--------|
| Acta PDF legal (jsPDF + tablas + fotos comprimidas + firma + cláusulas) | ✅ |
| WhatsApp piloto (`wa.me`) — recibido, diagnóstico, listo | ✅ |
| Auditoría `order_events` (8 tipos) | ✅ |
| Órdenes históricas desde BD | ✅ |
| Capacitor / API WhatsApp | ❌ Post-piloto |

---

## Semana 4 — Piloto en taller

| Entregable |
|------------|
| Estados completos + `order_events` en cada cambio |
| Botones WhatsApp (`wa.me`) — recibido, presupuesto, listo |
| Piloto en 3 talleres |

---

## Sprint 5–7 — Diagnóstico + Presupuesto + Portal cliente ✅

| Entregable | Estado |
|------------|--------|
| Flujo de estados: Recibido → Diagnóstico → Esperando aprobación → Reparación → Control calidad → Listo → Entregado | ✅ |
| Pestaña Diagnóstico (técnico, componentes afectados, observaciones) | ✅ |
| Presupuesto (repuestos + mano de obra + total) | ✅ |
| Portal público del cliente `#/s/<token>` (ver diagnóstico, Aprobar/Rechazar) | ✅ |
| WhatsApp con link de aprobación | ✅ |
| Migración `006_diagnosis_approval.sql` (token + RLS anon) | ✅ |

## Motor de perfiles de industria ✅ (base)

| Entregable | Estado |
|------------|--------|
| `BusinessProfile` declarativo (fields, statusFlow, photoSet, components, terms) | ✅ |
| Perfiles: celular 🔧, automotriz 🚗, electrodomésticos 🧊, garantías 📦 | ✅ |
| Selector "Tipo de negocio" en Mi taller | ✅ |
| Diagnóstico + portal leen del perfil activo | ✅ |
| **Pendiente:** campos de recepción dinámicos, onboarding al registrarse, `profile_id` en orden (portal cross-device) | 🔄 |

## Login premium ✅

| Entregable | Estado |
|------------|--------|
| Fondo generado multi-sector + rediseño glassmorphism | ✅ |

---

## Fases posteriores (post-piloto)

| Fase | Módulo | Trigger |
|------|--------|---------|
| **8** | **Centro de Trabajo Técnico** (ver abajo) | Pilotos activos; el técnico es el nuevo usuario diario |
| 9 | Inventario ligado a reparación | Dueño pide control de stock |
| 10 | Dashboard dueño | Retención mensual |
| 11 | Garantías automáticas | Reclamos recurrentes |
| 12 | Multisucursal + roles | Cliente enterprise |
| 13+ | IA diagnóstico / fotos | Miles de órdenes propias |

---

## Fase 8 — Centro de Trabajo Técnico 🔧 (hoja de ruta inmediata)

**Tesis:** el cliente usa el portal una vez por reparación; el **técnico** usaría la app todo el día.
Es el usuario que crea dependencia diaria y lock-in. Construirlo cuando el piloto esté activo.

### Vistas

| Vista | Qué muestra |
|-------|-------------|
| **Mis pendientes** | Tabla orden / equipo / estado / tiempo parado |
| **Prioridades** | 🔴 >7 días · 🟠 >3 días · 🟢 <3 días sin movimiento |
| **Kanban** (favorita) | Columnas = `statusFlow` del perfil; arrastrar tarjeta cambia estado, registra auditoría y notifica al cliente |
| **Panel de repuestos** | Repuesto por orden + estado 🟡 por comprar · 🟠 pedido · 🟢 recibido |
| **Envejecimiento** | Conteo de equipos detenidos >3 / >7 / >15 días + alerta "lleva N días sin actualización" |
| **Rendimiento por técnico** | Reparaciones/mes, tiempo promedio, pendientes (vista dueño) |
| **Muro de trabajo** | Por orden: equipo + diagnóstico + repuestos (check) + estado + **notas técnicas con fecha** |

### Qué ya existe vs qué falta (esfuerzo real)

| Componente | Ya existe | Falta |
|---|---|---|
| Kanban | `statusFlow` por perfil + `order_events` | Vista tablero + drag-and-drop |
| Notificar cliente al mover | Portal + WhatsApp | Disparo en cambio de estado |
| Envejecimiento | `created_at` / `updated_at` | Solo cálculo (sin BD nueva) |
| Rendimiento técnico | `diagnosis_technician` | Agrupar/promediar |
| Panel repuestos | `budget_items` tipo repuesto | 1 campo `part_status` por ítem |
| Muro de notas | diagnóstico + componentes | Log `technical_notes` (texto + fecha) |

### Rebanada barata (posible gancho durante el piloto)
**Kanban + Envejecimiento + Rendimiento** no tocan la base de datos (leen lo que ya guardamos).
Se puede entregar antes que el resto para enamorar al técnico desde el día 1.
El **panel de repuestos** y el **muro de notas** sí requieren los 2 añadidos mínimos de esquema de la tabla anterior.

---

## Métricas por fase

| Fase | Métrica norte |
|------|----------------|
| Semana 1 | Clientes creados + búsqueda < 3 s |
| Semana 2 | % órdenes con 4 fotos + checklist |
| Semana 3 | % órdenes con PDF generado |
| Semana 4 | Mensajes WhatsApp enviados / orden |
