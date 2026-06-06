# DISCOVERY-CARROS — Síntesis

**Estado:** plantilla · rellenar post-entrevistas  
**Entrada:** `docs/DISCOVERY-CARROS.md`  
**Gate Sprint 2B:** este documento debe estar **completo** antes de implementar `carro.ts` con contenido.

---

## 1. Resumen ejecutivo

| Campo | Valor |
|-------|-------|
| Entrevistas realizadas | 0 / 3 |
| Fecha síntesis | _pendiente_ |
| Decisión | _pendiente: 2B / posponer / modo rápido only_ |

_Párrafo: qué aprendimos en una frase._

---

## 2. Registro de entrevistas

| # | Taller | Ciudad | Tipo | Fecha | Entrevistador | Notas |
|---|--------|--------|------|-------|---------------|-------|
| 1 | | | carro | | | |
| 2 | | | carro | | | |
| 3 | | | carro | | | |

---

## 3. Hallazgos validados

### H-A — % mantenimiento vs diagnóstico formal

| Hipótesis | Evidencia | Validada |
|-----------|-----------|----------|
| >50% son aceite/frenos/batería sin wizard | | ☐ Sí ☐ No |

### H-B — Modo rápido vs modo diagnóstico

| Pregunta | Respuesta |
|----------|-----------|
| ¿Wizard obligatorio frustraría? | |
| ¿Modo rápido (plantillas) es suficiente? | |
| ¿Cuándo sí necesitan flujo guiado? | |

### H-C — Campos y portal

| Tema | Hallazgo |
|------|----------|
| Placa / km / VIN | |
| Aprobación presupuesto | |
| Tiempo en aprobación | |

---

## 4. Métricas cualitativas

| Métrica | Dato |
|---------|------|
| % trabajos mantenimiento rutinario | |
| % falla compleja | |
| Tiempo promedio diagnóstico (percepción) | |
| Dolor #1 operativo | |

---

## 5. Decisión de producto

| Opción | ¿Elegida? | Notas |
|--------|-----------|-------|
| Sprint 2B — wizard carros | ☐ | |
| Solo modo rápido (plantillas servicio) | ☐ | |
| Posponer carros | ☐ | |
| Priorizar otra vertical | ☐ | |

**Próximo sprint recomendado:** _rellenar_

---

## 6. Implicaciones técnicas (para Cursor)

| Item | Acción |
|------|--------|
| `carro.ts` | `enabled: true` + síntomas |
| Prefijos IDs | `car_*` |
| `loadDiagnosticPack` | sin cambios de contrato |
| Producción | revisar KPI aprobación carros |

---

## 7. Criterio de salida (checklist)

- [ ] 3 entrevistas documentadas
- [ ] Hipótesis A–E de DISCOVERY-CARROS.md marcadas validadas/rechazadas
- [ ] Decisión explícita en §5
- [ ] PO aprueba inicio Sprint 2B
