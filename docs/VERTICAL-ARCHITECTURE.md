# Arquitectura Core + Verticales — ReparaTech PRO

**Estado:** decisión de producto (jun 2026).  
**Propósito:** dejar de tratar los tres perfiles como “temas visuales” y separar lo compartido (Core) de lo específico por oficio (Vertical).

---

## 1. Modelo mental

```
ReparaTech Core
├── Producción (mesa, KPIs, capital/tiempo retenido)
├── Recepción + órdenes (repair_orders)
├── Portal cliente + WhatsApp
├── Inventario / repuestos
├── Finanzas (cobro, depósitos, márgenes)
├── Clientes + dispositivos/activos
├── Roles, sucursales, auditoría
└── Instrumentación (timestamps por etapa, SLA, conversión)

Verticales (plug-in de dominio) — **5 packs de diagnóstico**
├── Electrónicos        (profile.id: electronicos)     → ele_*   ✅ pack activo
├── Carros              (variant.id: carro)            → car_*   ⏳
├── Motos               (variant.id: moto)             → moto_*  ⏳
├── Bicicletas          (variant.id: bici)             → bici_*  ⏳ pack propio (≠ carro)
└── Electrodomésticos   (profile.id: electrodomesticos) → elec_*  ⏳
```

Un **taller** elige **un perfil** al registrarse (`organizations.profile_id`). Eso fija catálogo, campos, checklist, plantillas y UX de diagnóstico. El **Core** no cambia entre verticales.

---

## 2. Qué es Core (compartido)

| Capa | Responsabilidad | Ubicación principal |
|------|-----------------|---------------------|
| **Órdenes** | Ciclo de vida, estados, auditoría | `src/services/orders.ts`, `repair_orders` |
| **Estados** | 9 estados canónicos (recepción → entregado) | `RepairOrderStatus` en `types/database.ts` |
| **Producción** | Tablero, capital retenido, tiempo retenido, SLA | `src/lib/productionBoard.ts`, `WorkboardView` |
| **Diagnóstico base** | Técnico, componentes, presupuesto, media, envío al cliente | `src/services/diagnosis.ts`, `DiagnosisPanel` |
| **Portal** | Token, aprobación/rechazo cliente | `shares`, `shareSync`, portal B2B |
| **Recepción** | Fotos, checklist, timing, video | `ReceptionPanel`, perfiles vía `profileCatalog` |
| **Finanzas** | Depósito, cobro, ítems de presupuesto | `profileFinance`, presupuesto en diagnóstico |
| **Inventario** | Piezas genéricas + hooks por perfil | `profileInventory` |
| **Permisos** | owner / admin / worker | `firestore.rules`, `permissions.ts` |
| **Instrumentación** | Primera entrada a etapa (no sobrescribe) | `src/lib/orderStageTimestamps.ts` |

### Estados DB (Core — no duplicar por vertical)

| Estado | Etapa producción | Timestamp instrumentación |
|--------|------------------|---------------------------|
| `recepcion_incompleta` | — | — |
| `recepcion` | Recibidos | — |
| `diagnostico` | Diagnóstico | `entered_diagnosis_at` |
| `esperando_aprobacion` | Aprobación | `entered_approval_at` |
| `esperando_repuesto` | Repuestos | `entered_parts_at` |
| `en_reparacion` / `control_calidad` | Reparación | `entered_repair_at` |
| `listo` | Entrega | `entered_ready_at` |
| `entregado` | — | `closed_at` |

Los timestamps se escriben en **primera transición** al estado, vía `setOrderStatus`, `diagnosis.applyPatch` y `applySharePatch` (portal).

---

## 3. Qué es específico por vertical

Cada vertical aporta **datos de dominio** y **UX de intake/diagnóstico**, no otro motor de órdenes.

| Pieza | Core vs vertical |
|-------|------------------|
| `BusinessProfile` / `ProfileVariant` | **Vertical** — define el taller |
| Categorías, marcas, fallas rápidas | **Vertical** |
| Campos recepción (`profile_data`, IMEI, placa, onSite…) | **Vertical** |
| Checklist de ingreso, set de fotos | **Vertical** |
| Componentes de diagnóstico (grid) | **Vertical** |
| Plantillas de servicio / presupuesto rápido | **Vertical** |
| SLA por perfil | **Vertical** (config en perfil; cálculo en Core) |
| Wizard guiado de diagnóstico | **Vertical opcional** — hoy solo `electronicos` |
| Catálogo rico electrónica | **Vertical** — `data/catalog.ts` + `catalogMode: 'electronics'` |

### Resolución en código

- Perfiles: `src/profiles/*.ts`
- Resolver catálogo: `src/profiles/catalog.ts` (`activeVariant`, `profileBrands`, …)
- Plantillas guiadas: `src/data/diagnosticTemplates/{vertical}.ts`
- Gate wizard: `loadDiagnosticPack()` → `pack.enabled` en `DiagnosisPanel`

### Framework diagnóstico multivertical (jun 2026)

```
src/data/diagnosticTemplates/
  types.ts       ← contrato DiagnosticTemplatePack
  index.ts       ← loadDiagnosticPack(profile, categoryId?)
  electronicos.ts ✅ enabled (ele_*)
  carro.ts       ⏳ placeholder (car_*)
  moto.ts        ⏳ placeholder (moto_*)
  bici.ts        ⏳ pendiente crear (bici_*) — hoy variante bici → disabled
  electro.ts     ⏳ placeholder (elec_*)

GuidedDiagnosisWizard ← recibe pack (vertical-agnóstico)
```

Conectar una vertical = rellenar su `.ts` con `enabled: true` + plantillas; no tocar el wizard.

**Modos por vertical** (ver `docs/VERTICAL-PACKS-DEFINICION.md`): carros, motos y bicis necesitan **modo rápido** (plantillas) además de wizard para fallas complejas. Electrodomésticos: wizard ramificado por tipo de equipo + fee visita.

---

## 4. Verticales actuales

### Electrónicos (`electronicos`)

- **Catálogo:** modo `electronics` (marcas/modelos/fallas ricas).
- **Campos clave:** IMEI, serial, patrón/PIN, almacenamiento.
- **Diagnóstico:** wizard guiado Sprint 2A (`GuidedDiagnosisWizard`, síntomas → checks → hallazgo).
- **Campos orden:** `diagnosis_symptom_id`, `diagnosis_checks_done`, `diagnosis_finding_id`, `diagnosis_confidence`.

### Taller vehículos (`taller-vehiculos`) — tres variantes

| Variante | ID | Notas |
|----------|-----|--------|
| Carros | `carro` | Placa, VIN, km; plantillas mantenimiento; **2B pendiente discovery** |
| Motos | `moto` | Catálogo propio; discovery pendiente |
| Bicicletas | `bici` | **Pack propio** — operativamente ≠ carro (seguridad → transmisión → test ride) |

- **Diagnóstico hoy:** clásico (grid); variante `bici` **no** resuelve pack en `loadDiagnosticPack` (cae a disabled).
- **Target:** `bici.ts` + modo rápido (tune-up, purga, centrado) + wizard para e-bike/ruido intermitente. Ver `docs/VERTICAL-PACKS-DEFINICION.md`.
- **Carros 2B (post-entrevistas):** modo rápido (aceite, frenos…) vs diagnóstico profundo (check engine). Ver `docs/DISCOVERY-CARROS.md`.

### Electrodomésticos (`electrodomesticos`)

- **Campos:** tipo línea blanca, serial, `onSite` (domicilio).
- **Diagnóstico:** clásico; sin wizard.
- **Discovery:** entrevistas pendientes (nevera, lavadora, A/C).

---

## 5. Qué reutilizar (contrato de extensión)

Al añadir una vertical o variante:

1. **Nuevo archivo de perfil** o variante en `tallerVehiculos.ts` (o perfil separado si el oficio diverge mucho).
2. **Registrar en** `src/profiles/catalog.ts` / lista de perfiles de org.
3. **Plantillas opcionales** en `diagnosticTemplates/` con prefijo estable (ej. `car_`, `moto_`).
4. **No tocar** `setOrderStatus`, estados DB, portal base, producción — salvo KPIs que lean campos nuevos.
5. **Activar wizard** solo con flag explícito en perfil o variante (no wizard global obligatorio).

Helpers compartidos que **sí** deben usarse:

- `orderStageTimestamps` — cualquier cambio de `status`
- `profileCatalog.*` — marcas, fallas, checklist, fotos
- `budgetTotals`, `saveDiagnosis`, `sendDiagnosisToClient`
- `buildProductionBoard` — métricas agnósticas del vertical

---

## 6. Qué NO compartir (límites)

| No mezclar | Por qué |
|------------|---------|
| Catálogos de marcas/fallas entre carro y moto | Lenguaje del taller y piezas distintas |
| Wizard de electrónicos copiado a carros | Flujo cognitivo distinto (mantenimiento vs falla) |
| Campos obligatorios de recepción entre verticales | IMEI ≠ placa ≠ domicilio |
| Plantillas de presupuesto sin prefijo de vertical | Colisiones de IDs y precios incoherentes |
| Reglas Firestore por vertical | RBAC es org-wide; solo datos en `profile_data` |
| Estados DB por vertical | Un solo tablero de producción y portal |

`profile_data: Record<string, unknown>` es el **único** blob flexible por vertical en la orden; el Core lee campos conocidos vía specs del perfil (`ReceptionSpec`).

---

## 7. Roadmap alineado a esta arquitectura

| Prioridad | Item | Tipo |
|-----------|------|------|
| P0 | B1/B2 reglas Firestore | Core |
| P0 | B3 tokens portal seguros | Core |
| P0 | B4 privacidad + eliminación cuenta | Core ✅ |
| **Hecho** | Timestamps por etapa + tiempo retenido en Producción | Core |
| Gate | Discovery carros/motos/electro (entrevistas) | Vertical |
| Doc | `DISCOVERY-CARROS.md` + síntesis | Vertical |
| Post-discovery | Carros 2B (modo rápido / diagnóstico) | Vertical |
| Futuro | Wizard motos / electro solo si discovery lo pide | Vertical |

**Regla de oro:** no implementar 2B carros hasta cerrar discovery (`docs/DISCOVERY-CARROS.md` — criterio de salida).

---

## 8. Métricas que alimenta el Core (con instrumentación)

Con un mes de datos reales por taller:

- Tiempo promedio en diagnóstico, aprobación, repuestos, reparación, listo
- Capital retenido por etapa (ya en UI)
- **Tiempo retenido** por etapa (promedio días esperando — Producción)
- Conversión de presupuestos (mes)
- SLA vencidos por perfil

Estas métricas son **Core**; los benchmarks futuros comparan verticales sin reescribir el tablero.

---

## 9. Referencias de código

| Tema | Archivo |
|------|---------|
| Tipos orden | `src/types/database.ts` |
| Timestamps | `src/lib/orderStageTimestamps.ts` |
| Cambio de estado | `src/services/orders.ts` → `setOrderStatus` |
| Diagnóstico | `src/services/diagnosis.ts` |
| Portal patch | `src/lib/shareSync.ts` |
| Producción | `src/lib/productionBoard.ts`, `ProductionHero.tsx` |
| Perfiles | `src/profiles/electronicos.ts`, `tallerVehiculos.ts`, `electrodomesticos.ts` |
| Wizard | `src/components/diagnosis/GuidedDiagnosisWizard.tsx` |
| Discovery carros | `docs/DISCOVERY-CARROS.md` |
| Definición 5 packs | `docs/VERTICAL-PACKS-DEFINICION.md` |
| Operativa talleres | `docs/DISCOVERY-OPERATIVO-VERTICALES.md` |
| Seguridad | `docs/SECURITY-B1-B2.md` |

---

## 10. Madurez y regla congelada

**Electrónicos ≈ 95%** es el benchmark de madurez, no el molde de UX.

| Vertical | % orientativo | Estado |
|----------|---------------|--------|
| Electrónicos | ~95% | ✅ Producto |
| Electrodomésticos | ~25% | ⏳ Descubrir oficio — **prioridad 1** |
| Carros | ~25% | ⏳ Descubrir oficio |
| Bicicletas | ~20% | ⏳ Descubrir oficio |
| Motos | ~20% | ⏳ Descubrir oficio |

> **Regla congelada:** nunca adaptar una vertical copiando Electrónicos. Solo reutilizar Core, Framework, DiagnosticPack.

Detalle: `docs/VERTICAL-PRODUCT-MATURITY.md`.

## 11. Frase para el equipo

> **Core = una sola fábrica de órdenes y producción. Vertical = vocabulario y flujo del oficio. No duplicar estados ni tableros; no forzar wizard universal — cada oficio elige su personalidad UX dentro del mismo framework.**
