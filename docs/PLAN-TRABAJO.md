# Plan de trabajo — ReparaTech PRO (post plan 50)

**Estado:** Fases A–G del [plan 50 funciones](./PLAN-50-FUNCIONES.md) cerradas en **MVP producto**.  
**Progreso detallado:** [PLAN-50-PROGRESO.md](./PLAN-50-PROGRESO.md).

---

## Norte (sin cambiar)

1. Recepción útil en **&lt; 90 s**.
2. Cliente con **seguimiento sin llamar** (WhatsApp + portal).
3. Técnico con **tablero y bloqueos** sin depender del dueño.

---

## Qué sigue (orden obligatorio)

```
Sprint 1 — Comercial listo     → QA + APK + Firebase piloto
Sprint 2 — 3 talleres reales   → observación + fricción
Sprint 3 — Escala              → solo con datos de piloto
```

**No abrir** ítems del plan marcados «no construir»: 8, 20, 23, 26, 31, 42.

---

## Sprint 1 — Cierre comercial (1–2 semanas)

| # | Entregable | Doc / comando | Hecho |
|---|------------|---------------|-------|
| 1.0 | UI móvil/Android (stepper, pestañas, botones estado) | `index.css` @media max-width 767px | ✅ |
| 1.1 | Checklist QA end-to-end | [QA-COMERCIAL.md](./QA-COMERCIAL.md) | ⬜ |
| 1.2 | `.env` Firebase en build APK | [ANDROID-APK.md](./ANDROID-APK.md), `npm run check:firebase:strict` | ⬜ |
| 1.3 | Icono launcher Android | `play-assets/reparatech-icon-1024.png`, `npm run android:icons` | ✅ |
| 1.4 | APK ensayo en dispositivo | `npm run android:apk:ensayo` → `dist-apk/` | ⬜ |
| 1.5 | Guion demo 15 min para dueño | [VALIDACION-PILOTO.md](./VALIDACION-PILOTO.md) | ⬜ |

**Criterio de salida Sprint 1:** checklist QA ≥ 90 % ítems críticos en verde + APK instalada en al menos 1 teléfono con datos reales (o modo local documentado).

---

## Sprint 2 — Piloto en 3 talleres (2–4 semanas)

| # | Actividad | Métrica |
|---|-----------|---------|
| 2.1 | 20 recepciones cronometradas (tú) | Promedio &lt; 90 s |
| 2.2 | 1 taller amigo — solo observar | Lista de fricción |
| 2.3 | Activar WA automático + CSAT en Mi taller | ≥ 5 entregas con feedback |
| 2.4 | Probar B2B o contrato mantenimiento si aplica | 1 caso real o N/A documentado |

**Docs:** [PILOTO-PRUEBAS.md](./PILOTO-PRUEBAS.md) (flujos base), [QA-COMERCIAL.md](./QA-COMERCIAL.md) (regresión completa).

**Criterio de salida Sprint 2:** 3 talleres con ≥ 10 órdenes cada uno **o** decisión explícita de pausar una vertical.

---

## Sprint 3 — Post-piloto (solo con tracción)

| Tema | Condición para priorizar |
|------|---------------------------|
| API fabricante garantía (F22 completo) | Talleres con volumen garantía |
| Video obligatorio recepción | Quejas por “no vi el daño” |
| Play Store release | Piloto estable + keystore |
| Logística / telefonía / API pública | Plan 50 — explícitamente diferido |

---

## Referencia rápida por módulo (ya en producto)

| Módulo | Dónde probar |
|--------|----------------|
| Mostrador / recepción rápida | Orden → Recepción rápida → incompleta |
| Tablero / Kanban | Tablero |
| Dinero | Dinero |
| Inventario / RMA / QR | Inventario |
| Panel / SLA | Panel |
| Móvil dueño | Móvil |
| B2B | Clientes → Empresas B2B · `#/b2b/...` |
| Activos | Activos |
| Contratos | Mi taller → Contratos |
| Offline | Sin red → badge sync |
| Roles | Usuario recepción / técnico |

---

## Comandos del día a día

```powershell
cd c:\Users\Admin\Desktop\reparatech-pro
npm run dev
npm run build
npm run check:firebase:strict   # antes de APK con nube
npm run android:icons           # tras colocar PNG en play-assets/
npm run android:apk:ensayo
```

---

## Frase guía

*Primero que el taller no pueda volver al cuaderno. Lo enterprise ya está en el código; ahora vende el piloto.*
