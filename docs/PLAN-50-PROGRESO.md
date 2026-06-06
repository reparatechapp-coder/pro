# Progreso plan 50 funciones — ReparaTech PRO

Actualizado al cerrar **Fase E** y avanzar **Fase C / F**.

## Completado en producto (MVP)

| Fase | Ítems |
|------|--------|
| A | Mostrador, WA estado, CSAT |
| B | Tablero, Kanban, bloqueos, técnicos, KB interna, historial IMEI, tareas |
| C | Video recepción, chat portal, recogida+bodegaje configurable |
| D | POS, caja, margen, reportes, comisiones |
| E | Inventario, pendientes, OC, RMA, **etiquetas QR** |
| F | Panel, SLA, tiempos estándar, **sugerencias historial**, **macros**, vista **móvil dueño** |

## Pendiente / diferido (Fase G o baja prioridad)

| Cód | Nota |
|-----|------|
| 22 | Garantía por serie — banner en orden (hecho); validación fabricante externa no |
| 27 | Portal B2B ✅ (`docs/PORTAL-B2B.md`) |
| 34 | Activos / ciclo de vida ✅ (`docs/ACTIVOS-CICLO-VIDA.md`) |
| 38 | Contratos mantenimiento ✅ (`docs/CONTRATOS-MANTENIMIENTO.md`) |
| 30–38 | Fase G enterprise cerrada en MVP (roles, sucursales, B2B, activos, contratos) |
| 46 | — Editor por bloques en Mi taller ✅ |
| 35 | — Cola offline + espejo local + badge en cabecera ✅ |
| 8, 20, 26, 31, 42, 23 | Explícitamente «no construir» en plan |
| 29 | — Multimoneda + IVA ref. en Mi taller ✅ |
| 30 | — Menú por rol (owner/reception/tech/viewer) ✅ |
| 49 | APK ensayo + icono `play-assets/` + `npm run android:icons` (ver `docs/ANDROID-APK.md`) |

## Cómo probar lo nuevo

1. **Etiquetas:** Resumen recepción o Inventario → catálogo → «Etiqueta SKU» / «Etiqueta QR».
2. **RMA:** Inventario → pestaña RMA.
3. **Macros / bodegaje / export / compacto:** Mi taller → secciones nuevas.
4. **KB pública:** artículo con visibilidad «Público» → abrir `…/index.html#/kb`.
5. **App móvil dueño:** menú **Móvil**.
6. **IA fallas:** Diagnóstico → sugerencias por historial.
7. **B2B:** Clientes → Empresas B2B → crear cuenta y abrir enlace `#/b2b/...`; vincular clientes y ver portal.
8. **Activos:** menú Activos → buscar por IMEI/serie → editar garantía y ver línea de tiempo.
9. **Contratos:** Mi taller → crear plan → Registrar visita / WA recordatorio; aviso en Tablero si vence en 14 d.

## Plan de trabajo activo

Ver **[PLAN-TRABAJO.md](./PLAN-TRABAJO.md)** (Sprint 1 comercial → Sprint 2 piloto → Sprint 3 escala).

## Siguiente sprint (Sprint 1)

1. Ejecutar **[QA-COMERCIAL.md](./QA-COMERCIAL.md)** en build actual.
2. `npm run android:icons` + `npm run android:apk:ensayo` (icono en `play-assets/`).
3. Piloto según **[VALIDACION-PILOTO.md](./VALIDACION-PILOTO.md)**.
