# QA comercial — ReparaTech PRO (checklist piloto)

Usar **antes** de sentarse con un dueño de taller o instalar la APK en producción.  
Marcar ✅ / ❌ y anotar observaciones en la columna «Notas».

**Build bajo prueba:** `npm run build` · fecha: ___________

---

## A. Acceso y configuración

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| A1 | Login / registro (Firebase o local) | | |
| A2 | Mi taller: nombre, NIT, teléfono guardan y aparecen en PDF | | |
| A3 | Logo y cláusulas PDF | | |
| A4 | Moneda + IVA ref. en cotizaciones | | |
| A5 | Técnicos listados → asignación en tablero | | |
| A6 | WA automático al cambiar estado (toggle Mi taller) | | |
| A7 | Macros de estado (opcional) | | |

---

## B. Mostrador (&lt; 90 s objetivo)

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| B1 | Cliente por teléfono → usar en orden | | |
| B2 | **Recepción rápida** → estado incompleta | | |
| B3 | Completar checklist + 4 fotos + firma | | |
| B4 | PDF descarga legible (fotos + firma + cláusulas) | | |
| B5 | Cronómetro / duración recepción registrada | | |
| B6 | Tiempo total anotado: _____ s | | |

---

## C. Técnico y tablero

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| C1 | Tablero lista: días detenido, prioridad | | |
| C2 | Vista Kanban + cambio de estado | | |
| C3 | Bloqueos / capital retenido visible | | |
| C4 | Historial por IMEI en diagnóstico | | |
| C5 | Sugerencias de falla por historial | | |
| C6 | Diagnóstico + presupuesto + WA diagnóstico | | |

---

## D. Cliente (portal + WhatsApp)

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| D1 | Portal `#/s/<token>`: estado y chat | | |
| D2 | Aprobar / rechazar presupuesto | | |
| D3 | CSAT al entregar (portal ⭐) | | |
| D4 | QR entrega + confirmación | | |
| D5 | Recordatorio recogida (tablero +15 d) | | |

---

## E. Dinero e inventario

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| E1 | POS en orden: cobro parcial / total | | |
| E2 | Caja: apertura y cierre turno | | |
| E3 | Reporte margen / finanzas básico | | |
| E4 | Inventario: SKU, mínimo, etiqueta QR | | |
| E5 | OC + RMA | | |

---

## F. Plataforma (Fase G)

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| F1 | Rol recepción: no ve Dinero | | |
| F2 | Multi-sucursal: selector + filtro órdenes | | |
| F3 | B2B: cuenta + portal `#/b2b/` | | |
| F4 | Activos: ciclo de vida + timeline | | |
| F5 | Contrato mantenimiento + registrar visita | | |
| F6 | Aviso contratos en Tablero (14 d) | | |
| F7 | Export / import clientes CSV | | |
| F8 | Vista Móvil dueño | | |
| F9 | Offline: cola + badge sync | | |
| F10 | KB pública `#/kb` | | |

---

## G. APK Android (F49)

| # | Prueba | ✅ | Notas |
|---|--------|---|-------|
| G1 | `npm run check:firebase:strict` OK (si usa nube) | | |
| G2 | `npm run android:apk:ensayo` sin error | | |
| G3 | Instala en teléfono | | |
| G4 | Icono launcher correcto (no genérico Capacitor) | | |
| G5 | Login + tablero + una recepción en móvil | | |

---

## H. Regresión crítica (bloqueantes)

Si alguno falla, **no piloto**:

- [ ] Crear orden y guardar sin perder datos al recargar
- [ ] PDF con datos del taller correctos
- [ ] Cambio de estado persiste en tablero
- [ ] Portal cliente abre sin login del taller

---

## Resumen

| Área | Ítems OK | Total |
|------|----------|-------|
| A | | 7 |
| B | | 6 |
| C | | 6 |
| D | | 5 |
| E | | 5 |
| F | | 10 |
| G | | 5 |

**Decisión:** ☐ Listo piloto · ☐ Corregir bloqueantes · ☐ Solo demo local

Firma QA: ________________  Fecha: __________
