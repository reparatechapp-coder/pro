# Discovery — variante Carro (`taller-vehiculos`)

**Estado:** documento base · **no propone implementación**  
**Objetivo:** entender la variante **carro** del perfil `taller-vehiculos` antes de diseñar un Centro de Diagnóstico Guiado (Sprint 2B).  
**Última actualización:** 2026-06-06

---

## Cómo usar este documento

| Sección | Contenido |
|---------|-----------|
| **§1 Estado actual** | Hecho verificado en código |
| **§2 Hipótesis** | Suposiciones sin validar |
| **§3 Riesgos** | Decisiones de producto que pueden salir mal |
| **§4 Validación** | Preguntas para talleres reales |
| **§5 Criterio de salida** | Cuándo se puede iniciar Sprint 2B |
| **§6 Reutilización electrónicos** | Qué del wizard 2A aplica y qué no |

**Regla:** no iniciar Sprint 2B (código del wizard) hasta completar entrevistas y síntesis en un documento aparte (p. ej. `DISCOVERY-CARROS-SINTESIS.md`).

---

## 1. Estado actual

### 1.1 Contexto en el producto

ReparaTech PRO no tiene «3 temas visuales». Tiene **un core operativo compartido** y **verticales por industria**. Dentro de `taller-vehiculos`, **carro**, **moto** y **bicicleta** son **sub-verticales** (`ProfileVariant`) con catálogos propios.

Este documento cubre **solo la variante `carro`**. Motos y bicicletas quedan fuera de alcance hasta que carros esté validado.

| Atributo | Valor |
|----------|-------|
| Profile ID | `taller-vehiculos` |
| Variante ID | `carro` |
| Label | Carro |
| `catalogMode` | `profile` |
| Asset noun | vehículo / vehículos |
| Términos | orden de servicio · diagnóstico · **cotización** · **mecánico** |

**Fuente:** `src/profiles/tallerVehiculos.ts`, `src/profiles/catalog.ts`

---

### 1.2 Flujo operativo actual (carro)

Mismo motor que electrónicos y electrodomésticos. **No existe wizard guiado** para vehículos.

```
Recepción (intake + recepción blindada opcional)
    → Diagnóstico clásico (grid de componentes + presupuesto)
    → Envío portal / WhatsApp
    → Esperando aprobación
    → Repuestos (refacciones) si aplica
    → En taller (en_reparacion)
    → Prueba de ruta (control_calidad)
    → Listo
    → Entrega (portal QR + cobro)
```

**Estados DB** (IDs iguales en los tres perfiles; **etiquetas** distintas en carro):

| ID estado | Etiqueta taller (carro) | Etiqueta cliente |
|-----------|-------------------------|------------------|
| `recepcion_incompleta` | Recepción incompleta | En recepción |
| `recepcion` | Recepción | Recibido |
| `diagnostico` | Diagnóstico | En diagnóstico |
| `esperando_aprobacion` | Esperando aprobación | Esperando tu aprobación |
| `esperando_repuesto` | Esperando repuesto | Esperando repuesto |
| `en_reparacion` | **En taller** | En taller |
| `control_calidad` | **Prueba de ruta** | Prueba final |
| `listo` | Listo | Listo para entrega |
| `entregado` | Entregado | Entregado |

**Pestaña workspace:** «Refacciones» (no «Repuestos»). Título diagnóstico: «Diagnóstico y presupuesto» (no «Centro de diagnóstico»).

**Fuente:** `OrderWorkspace.tsx`, `tallerVehiculos.ts`, `orderFlow.ts`

---

### 1.3 Recepción — datos específicos carro

#### Campos en ficha estándar → columnas `repair_orders`

| Campo UI | Columna DB | Notas |
|----------|------------|-------|
| `deviceType` | `device_type` | Categoría: Automóvil, Camioneta/SUV, Pickup, Taxi, Van |
| `brand` | `device_brand` | Chips de marcas (Chevrolet, Renault, …) |
| `model` | `device_model` | Texto libre |
| `color` | `device_color` | Perfil base |
| `serial` | `device_serial` | «N.º de serie / chasis» en perfil raíz |

#### Campos extra → `profile_data` (variante carro)

Renderizados en `ProfileExtraFields.tsx`:

| Key | Label | Tipo | Requerido |
|-----|-------|------|-----------|
| `plate` | Placa | text | **sí** |
| `vin` | VIN / chasis | text | no |
| `mileage` | Kilometraje | number | no |
| `transmission` | Transmisión | select: Mecánica, Automática | no |
| `fuelLevel` | Nivel combustible | select: Reserva, 1/4, 1/2, 3/4, Lleno | no |

**Identidad historial clínico:** placa + VIN + serial (`deviceIdentity.ts`). No IMEI.

#### Categorías (subtipo de vehículo)

Automóvil · Camioneta / SUV · Pickup · Taxi · Van

#### Marcas predefinidas

Chevrolet · Renault · Mazda · Toyota · Kia · Nissan · Hyundai · Ford · Volkswagen · Mercedes-Benz · BMW · Otra marca

#### Checklist recepción blindada (`intakeChecklist` carro)

**Condiciones (3 slots):**

| Slot | Label | Opciones |
|------|-------|----------|
| 1 | Carrocería | Buena · Rayones · Golpes / abolladuras |
| 2 | Llantas | Buenas · Desgaste · Cambiar |
| 3 | Tablero / testigos | Sin testigos · Con testigos encendidos |

**Chequeos sí/no (6 slots):**

Luces OK · Pito OK · Limpiabrisas OK · Niveles de fluidos OK · Documentos al día · Llave / control entregado

**Fotos obligatorias:** frente, atrás, lateral izq., **lateral der.**  
**Opcionales:** tablero/serie/odómetro (`damage`), rayones/detalles (`accessory`).  
**No** hay foto IMEI.

**Placeholders intake** (`INTAKE_HINTS.carro`): accesorios «Llaves, documentos, tapetes, herramienta…»; falla «No arranca, ruido al frenar, testigo encendido…»

---

### 1.4 Diagnóstico actual (sin wizard)

**UI:** `DiagnosisPanel.tsx` con `guidedMode = false` (solo `electronicos` activa wizard).

**Flujo:**

1. Técnico / mecánico asignado
2. Grid multi-select de **componentes** (`profileComponents` → variante carro)
3. Observaciones + evidencia (fotos, video)
4. Editor presupuesto (`repuesto` / `mano_obra`)
5. Guardar → `saveDiagnosis`
6. Enviar al cliente → requiere **≥1 componente** marcado + presupuesto > 0

**Validación envío (carro hoy):** componentes obligatorios, no síntoma/hallazgo/confianza.

**Campos guiados en schema** (`diagnosis_symptom_id`, `diagnosis_checks_done`, `diagnosis_finding_id`, `diagnosis_confidence`): existen en `repair_orders` pero **no se usan en UI** para vehículos.

---

### 1.5 Componentes de diagnóstico actuales (variante carro)

| ID | Label |
|----|-------|
| `motor` | Motor |
| `transmision` | Caja / transmisión |
| `embrague` | Embrague |
| `frenos` | Frenos |
| `suspension` | Suspensión |
| `direccion` | Dirección |
| `refrigeracion` | Refrigeración |
| `inyeccion` | Inyección / combustible |
| `escape` | Escape |
| `electrico` | Sistema eléctrico |
| `bateria` | Batería |
| `aire` | Aire acondicionado |
| `carroceria` | Carrocería / pintura |
| `llantas` | Llantas / rines |

**Fuente:** `tallerVehiculos.ts` → `carro.components`

---

### 1.6 Fallas rápidas actuales (variante carro)

Chips en intake (`FaultQuickPick` → `profileFaults`). Cada una prellena `declaredFault` y `repairWork`:

| ID | Label chip | Falla declarada | Trabajo sugerido |
|----|------------|-----------------|------------------|
| `no-arranca` | No arranca | No enciende / no arranca | Diagnóstico de batería, arranque y encendido |
| `frenos` | Frenos | Frenos gastados o sin respuesta | Revisión y cambio de pastillas / discos / líquido |
| `aceite` | Mantenimiento / aceite | Mantenimiento preventivo | Cambio de aceite, filtros y revisión general |
| `ruido-motor` | Ruido en motor | Ruido anormal en el motor | Diagnóstico de motor |
| `sobrecalienta` | Sobrecalienta | Sube la temperatura / se recalienta | Revisión del sistema de refrigeración |
| `electrico` | Falla eléctrica | Falla eléctrica / luces / testigos | Diagnóstico eléctrico y escáner |
| `suspension` | Suspensión | Suspensión dura o con ruido | Revisión y cambio de amortiguadores |
| `caja` | Caja / transmisión | Cambios duros o ruido en la caja | Diagnóstico de transmisión |
| `ac` | Aire acondicionado | No enfría el aire | Recarga y revisión de A/C |
| `direccion` | Dirección | Dirección dura o desalineada | Revisión de dirección y alineación |
| `potencia` | Pérdida de potencia | Pierde fuerza / consume mucho | Diagnóstico de inyección |

---

### 1.7 Plantillas de servicio actuales (variante carro)

Atajos en `QuickTemplate` / `TemplatePicker` (`serviceTemplates`):

| ID | Label | Icon | Falla declarada | Trabajo | Presupuesto sugerido (COP) |
|----|-------|------|-----------------|---------|----------------------------|
| `aceite` | Cambio de aceite y filtros | 🛢️ | Mantenimiento preventivo | Cambio de aceite, filtro de aceite y de aire | 180 000 |
| `frenos` | Frenos (pastillas) | 🛑 | Frenos gastados | Cambio de pastillas y revisión de discos | 220 000 |
| `bateria` | Cambio de batería | 🔋 | No arranca / batería descargada | Prueba y cambio de batería | 280 000 |
| `afinacion` | Afinación / sincronización | ⚙️ | Pierde fuerza / consume mucho | Afinación, bujías y limpieza de inyectores | 250 000 |
| `alineacion` | Alineación y balanceo | 🎯 | Se desvía / vibra | Alineación y balanceo de 4 ruedas | 120 000 |
| `escaner` | Diagnóstico con escáner | 🖥️ | Testigo encendido en el tablero | Lectura de códigos con escáner y diagnóstico | 80 000 |
| `ac` | Recarga de aire | ❄️ | No enfría el aire | Recarga de gas y revisión de A/C | 150 000 |
| `llantas` | Cambio de llantas | 🛞 | Llantas lisas | Montaje y balanceo de llantas | 100 000 |

**Observación (código, no validado en taller):** 8 de 8 plantillas son **servicios rutinarios o semi-rutinarios** con cotización directa. Solo `escaner` apunta explícitamente a un flujo de diagnóstico formal.

---

### 1.8 Finanzas e inventario (vocabulario carro)

| Concepto | Valor perfil vehículos |
|----------|------------------------|
| Piezas en POS | Refacción / repuesto |
| Mano de obra | Mano de obra |
| Comisión default | 12% |
| Módulo inventario | Inventario de **refacciones** |
| Secciones seed | Frenos · Filtros y fluidos · Motor · Suspensión |

---

### 1.9 SLA (horas máx. por estado — `taller-vehiculos`)

| Estado | Horas |
|--------|-------|
| recepcion_incompleta | 48 |
| recepcion | 24 |
| diagnostico | 72 |
| esperando_aprobacion | 96 |
| esperando_repuesto | **168** |
| en_reparacion | 120 |
| control_calidad | 48 |
| listo | 120 |

---

## 2. Hipótesis (sin validar)

| ID | Hipótesis | Evidencia hoy |
|----|-----------|---------------|
| **A** | La mayoría de órdenes **requieren** diagnóstico guiado | ❌ No validada |
| **B** | Más del 50% de órdenes son **mantenimiento rutinario** (aceite, frenos, alineación, batería) sin diagnóstico formal | ⚠️ Indicio débil: 8 plantillas carro son rutinarias; falla `aceite` = «Mantenimiento preventivo» |
| **C** | El cliente necesita **evidencia técnica** (OBD, fotos, mediciones) antes de aprobar | ❌ No validada |
| **D** | El wizard debe activarse solo en **fallas complejas**, no en todo ingreso | ❌ No validada — derivada de B |
| **E** | El diagnóstico de carros se parece más a **inspección + evidencia** que al wizard síntoma→prueba de electrónicos | ❌ No validada |

---

## 3. Riesgos de producto

| Riesgo | Descripción |
|--------|-------------|
| **Wizard obligatorio** | Forzar 4 pasos en cambio de aceite o pastillas frustra al mecánico y ralentiza recepción |
| **Copiar electrónicos** | Síntomas tipo «no_carga» no mapean al lenguaje del taller mecánico |
| **Diseño desde oficina** | Pruebas como «compresión» o «presión combustible» pueden ser irrelevantes para el 80% de talleres |
| **Mezclar variantes** | Activar wizard para `taller-vehiculos` entero mezclaría OBD con cadena de moto |
| **Datos basura** | Rellenar `diagnosis_symptom_id` / `finding_id` sin disciplina de uso contamina casos similares futuros |
| **Ignorar plantillas existentes** | Las 8 plantillas ya cubren el flujo rápido; el wizard debe **complementar**, no reemplazar |

---

## 4. Información a validar con talleres (3–5 entrevistas)

### 4.1 Mix de trabajo

- ¿Qué % es mantenimiento rutinario vs falla / diagnóstico profundo?
- ¿Cuándo usan cotización fija vs diagnóstico previo?

### 4.2 Síntomas / motivos de ingreso

- Top 5 motivos reales (comparar con fallas rápidas §1.6)
- ¿«No arranca» es un bucket único o se subdivide?

### 4.3 Pruebas

- Para «no arranca»: orden real de pruebas (batería, OBD, arranque, combustible…)
- ¿Escáner OBD en qué % de casos?
- Duración típica del diagnóstico

### 4.4 Hallazgos y cotización

- Hallazgos más frecuentes (comparar con componentes §1.5)
- ¿Qué incluye la cotización antes de WhatsApp/portal?
- ¿Evidencia obligatoria? (foto, código DTC, video)

### 4.5 Cuellos de botella

Ordenar: historial · aprobación · repuestos · diagnosticar · entregar

### 4.6 Datos en recepción

- ¿Coincide placa + km + testigos con lo que registran hoy?
- ¿Qué nunca puede faltar en la orden?

### 4.7 Activación del wizard (si aplica)

- ¿En qué casos querrían guía paso a paso?
- ¿Preferirían botón «Diagnóstico profundo» vs flujo default?

---

## 5. Criterio de salida (gate Sprint 2B)

**No iniciar código del wizard carros hasta:**

1. ✅ Mínimo **3 entrevistas** completadas con talleres de **automóvil** (no moto/bici)
2. ✅ Documento de síntesis con:
   - Top síntomas (≥3 repetidos en ≥2 talleres)
   - Top pruebas (orden acordado para al menos 1 síntoma)
   - Top hallazgos
   - Tipo de aprobación / evidencia
   - **% mantenimiento vs diagnóstico**
   - Decisión: wizard **obligatorio** | **opcional** | **solo falla compleja**
3. ✅ Spec funcional 2B carros (1 página, sin código)

---

## 6. Reutilización del wizard electrónicos (2A)

### Reutilizable (patrón técnico)

| Pieza | Ubicación |
|-------|-----------|
| Campos DB guiados | `diagnosis_symptom_id`, `diagnosis_checks_done`, `diagnosis_finding_id`, `diagnosis_confidence` |
| Persistencia | `diagnosis.ts` → `diagnosisPatch()` |
| Casos similares | `similarCases.ts` (filtrar por sector/variante) |
| Validación envío | Patrón en `DiagnosisPanel.handleSend()` |
| Shell 4 pasos | Concepto de `GuidedDiagnosisWizard.tsx` |

### No reutilizable sin discovery

| Pieza | Motivo |
|-------|--------|
| Síntomas electrónicos | Dominio distinto |
| Pruebas (flex, VBUS, cámara térmica móvil) | Oficio distinto |
| Gate `profile.id === 'electronicos'` | Debe ser `taller-vehiculos` + variante `carro` + modo opcional |
| UX default en pestaña Diagnóstico | Mantenimiento puede no necesitar wizard |
| IDs hallazgo sin prefijo | Riesgo colisión semántica con electrónicos en reportes |

### Convención sugerida (pendiente decisión post-discovery)

- Plantillas: `src/data/diagnosticTemplates/carro.ts`
- IDs: prefijo `car_` (electrónicos mantiene IDs actuales por retrocompatibilidad)
- Activación: `activeVariant(profile, category)?.id === 'carro'` **y** flag/modo «diagnóstico profundo»

---

## 7. Registro de entrevistas

| # | Taller | Fecha | Contacto | % mantenimiento | Top síntomas | Notas |
|---|--------|-------|----------|-----------------|--------------|-------|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |

*(Completar durante discovery.)*

---

## Referencias de código

| Tema | Archivo |
|------|---------|
| Variante carro | `src/profiles/tallerVehiculos.ts` |
| Resolver catálogo | `src/profiles/catalog.ts` |
| Diagnóstico UI | `src/components/diagnosis/DiagnosisPanel.tsx` |
| Wizard referencia (solo electrónicos) | `src/components/diagnosis/GuidedDiagnosisWizard.tsx` |
| Plantillas guiadas electrónicos | `src/data/diagnosticTemplates/electronicos.ts` |
| Identidad placa/VIN | `src/lib/deviceIdentity.ts` |
| Workspace tabs | `src/components/order/OrderWorkspace.tsx` |
