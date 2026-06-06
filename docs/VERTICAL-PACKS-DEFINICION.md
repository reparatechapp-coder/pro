# Definición de packs verticales — ReparaTech PRO

**Estado:** investigación funcional consolidada (jun 2026)  
**Fuentes:** operativa real de talleres + catálogos en perfiles + `DISCOVERY-OPERATIVO-VERTICALES.md`  
**Propósito:** especificación para producto y desarrollo — recepción, diagnóstico, cotización y aprobación **por oficio**, sin inventar flujos.

---

## 1. Conclusión de producto

### Lo que está adaptado hoy

| Capa | Estado |
|------|--------|
| **Core** | Producción, portal, recepción base, finanzas, estados, timestamps |
| **Framework diagnóstico** | `loadDiagnosticPack`, wizard agnóstico, casos similares |
| **Electrónicos** | Pack completo: síntomas, pruebas, hallazgos, flujo guiado (`ele_*`) |

### Lo que no está adaptado en profundidad

Carros, motos, bicicletas y electrodomésticos tienen **perfil de recepción** (campos, fallas rápidas, componentes grid) pero **no** pack de diagnóstico guiado con contenido de oficio.

### Decisión: cinco packs, no tres

| # | Pack | Resolución en producto | Archivo pack | Prefijo IDs |
|---|------|------------------------|--------------|-------------|
| 1 | Electrónicos | `profile.id === 'electronicos'` | `electronicos.ts` ✅ | `ele_*` |
| 2 | Carros | `taller-vehiculos` → variante `carro` | `carro.ts` ⏳ | `car_*` |
| 3 | Motos | `taller-vehiculos` → variante `moto` | `moto.ts` ⏳ | `moto_*` |
| 4 | **Bicicletas** | `taller-vehiculos` → variante `bici` | **`bici.ts` pendiente** | `bici_*` |
| 5 | Electrodomésticos | `profile.id === 'electrodomesticos'` | `electro.ts` ⏳ | `elec_*` |

**Bicicletas ≠ carros** operativamente. A nivel producto debe tratarse como **taller especializado** (como electrodomésticos o electrónicos), aunque internamente siga bajo `taller-vehiculos` hasta que un split de perfil lo justifique.

### Regla transversal

> **Cada oficio tiene un flujo mental distinto.** El pack vertical modela ese flujo; el Core modela la orden.

```
Bicicletas:     Seguridad → Transmisión → Ajuste → Test ride
Carros:         Entrevista → Escáner → Pruebas → Prueba ruta → Cotización
Electrodomésticos: Energía → Código error → Multímetro → Pieza → Viabilidad económica
Electrónicos:   Síntoma → Checks → Hallazgo → Presupuesto (ya implementado)
Motos:          Similar a carros, escala menor, menos sistemas (A/C, caja auto)
```

---

## 2. Modos de diagnóstico por vertical

| Vertical | Modo rápido (plantillas) | Modo diagnóstico guiado (wizard) |
|----------|--------------------------|----------------------------------|
| Electrónicos | Opcional | **Principal** (ya activo) |
| Carros | **Alta prioridad** (aceite, frenos, alineación…) | Fallas complejas, testigo, intermitentes |
| Motos | **Alta prioridad** (aceite, cadena, frenos…) | Eléctrico, carburación, pérdida potencia |
| Bicicletas | **Alta prioridad** (tune-up, despinche, purga…) | Ruido intermitente, e-bike, suspensión |
| Electrodomésticos | Fee visita + plantillas por tipo | **Recomendado** — ramifica por nevera/lava/A/C |

**Mantenimiento ≠ diagnóstico** (especialmente carros y motos). Forzar wizard largo en un cambio de aceite es fricción; omitir wizard en un check engine con intermitente es pérdida de valor.

---

## 3. Pack: Bicicletas (`bici_*`)

### Perfil operativo

Alta rotación, reparaciones rápidas, componentes estandarizados (múltiples gamas), relación cercana con cliente aficionado/deportista.

### Recepción específica

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| Cliente: nombre, teléfono, correo | Sí | Aprobación frecuente por WhatsApp |
| Marca, modelo | Recomendado | Compatibilidad repuestos |
| Tipo | Sí | MTB · Ruta · Urbana · Eléctrica |
| Rodada / talla cuadro | Sí | Llantas, geometría |
| Tipo freno | Sí | Disco hidráulico · mecánico · V-brake · contrapedal |
| N.º serie cuadro | Opcional | Historial, e-bike |
| Inspección visual con cliente | Sí | Rayones/golpes cuadro **antes** de tocar |
| Motivo | Sí | Preventivo (mantenimiento) vs correctivo |
| **Tope autorizado** | Muy recomendado | «No pasar de $X sin llamar» |

### Síntomas (IDs pack)

| ID | Label cliente |
|----|---------------|
| `bici_frenos` | Frenos largos, esponjosos o sin respuesta |
| `bici_cambios` | Cambios saltan o no entran |
| `bici_ruido_pedalier` | Ruido / crujido al pedalear |
| `bici_rueda_descentrada` | Rueda golpea / descentrada |
| `bici_pinchazo` | Llanta baja / pinchazo |
| `bici_suspension` | Suspensión rígida o con fuga |
| `bici_sin_asistencia` | E-bike: motor no asiste |
| `bici_mantenimiento` | Mantenimiento general / tune-up |

### Pruebas (checks wizard)

- Medición desgaste cadena (calibrador)
- Prueba tensión de radios
- Holguras: pedalier, mazas, dirección
- Recorrido en banco o rodillo
- Test ride corto (post-reparación)

### Hallazgos (IDs pack)

| ID | Label |
|----|-------|
| `bici_cadena_estirada` | Cadena estirada — evaluar cassette |
| `bici_cassette_desgastado` | Cassette/pacha desgastado |
| `bici_pastillas_gastadas` | Pastillas gastadas o cristalizadas |
| `bici_fundas_oxidadas` | Fundas/guayas oxidadas |
| `bici_liquido_freno_degradado` | Líquido de frenos degradado |
| `bici_radio_roto` | Radio roto / tensión incorrecta |
| `bici_rodamiento_danado` | Rodamiento áspero o con juego |
| `bici_falta_lubricacion` | Falta lubricación en transmisión/rodamientos |

### Plantillas rápidas

| Plantilla | Incluye típico |
|-----------|----------------|
| Tune-up básico | Lubricación, ajuste frenos/cambios |
| Tune-up completo | Desarme parcial, limpieza, engrase, ajuste integral |
| Purga frenos hidráulicos | Sangrado + líquido |
| Cambio cadena | Cadena (+ cassette si aplica) |
| Centrado rueda | True + tensión radios |
| Despinche | Cámara/neumático |
| Servicio suspensión básico | Retenes + aceite horquilla |
| Tubelizado | Conversión tubeless |

### Cotizar

- Nivel servicio: Básico vs Full
- Referencia exacta repuesto (ej. cadena Shimano 11v)
- Stock propio vs ETA proveedor
- MO por tarea

### Aprobar

- Total desglosado MO + repuestos
- Tiempo entrega
- Consecuencia de no reparar («cadena daña platos»)
- Consentimiento verbal / WhatsApp / portal

### Componentes (taxonomía)

Transmisión · Frenos · Rodamientos · Ruedas · Suspensión · E-bike (motor/batería) · Cuadro (solo inspección)

### Flujo mental del técnico

```
¿Frenan? ¿Cierres apretados?     → Seguridad
Aislar ruido (pedal / pedalier / sillín)
Cadena desgastada → revisar cassette y platos
Limpiar → engrasar → ajustar
Test ride bajo tensión real
```

---

## 4. Pack: Carros (`car_*`)

### Perfil operativo

Mayor complejidad de facturación y diagnóstico; catálogos externos de piezas; bahías/elevadores; garantías y responsabilidad vial.

### Recepción específica

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| Placa | **Sí** | Identidad legal |
| VIN / chasis | Recomendado | Piezas exactas, recalls |
| Marca, modelo, año, cilindraje | Sí | Catálogo refacción |
| Kilometraje | Sí | Mantenimiento, desgaste |
| Nivel combustible | Sí | Seguridad, prueba ruta |
| Testigos tablero | Sí | Prioriza escáner |
| Transmisión (M/A) | Recomendado | Diagnóstico distinto |
| Inventario ingreso | Sí | Pintura, objetos valor, luces |
| Cliente / flota | Sí | Empresa si aplica |

### Síntomas (IDs pack)

| ID | Label |
|----|-------|
| `car_no_arranca` | No arranca |
| `car_check_engine` | Testigo check engine |
| `car_sobrecalienta` | Recalentamiento |
| `car_vibracion` | Vibración en volante / desvío |
| `car_frenos` | Ruido o falla de frenos |
| `car_ac` | A/C no enfría |
| `car_ruido_motor` | Ruido anormal motor |
| `car_perdida_potencia` | Pierde fuerza / alto consumo |
| `car_electrico` | Falla eléctrica / luces |
| `car_mantenimiento` | Mantenimiento por km |

### Pruebas (checks wizard)

- Escaneo OBD2 (DTC + freeze frame)
- Prueba ruta (reproducir síntoma a velocidad/condición reportada)
- Presión sistema refrigeración
- Compresión motor (si indica)
- Inspección en elevador (suspensión, correas)
- Multímetro / osciloscopio sensores
- Batería / alternador

### Hallazgos (IDs pack)

| ID | Label |
|----|-------|
| `car_bateria` | Batería al límite |
| `car_alternador` | Alternador débil |
| `car_sensor_o2` | Sensor oxígeno |
| `car_bujias` | Bujías desgastadas |
| `car_pastillas` | Pastillas/discos al mínimo |
| `car_fuga_refrigerante` | Fuga refrigerante / termostato |
| `car_fuga_aceite` | Fuga empaque tapa válvulas |
| `car_bomba_combustible` | Bomba combustible |
| `car_bujes_suspension` | Buhes / terminales desgastados |

### Plantillas rápidas

Cambio aceite y filtros · Kit distribución · Frenos · Alineación y balanceo · Afinación/sincronización · Embrague · Escáner + diagnóstico · Recarga A/C

### Cotizar

- Repuestos: OEM / alternativo calidad / económico (2–3 líneas)
- MO estándar (flat rate o manual)
- Insumos (limpiador frenos, disposición aceite)
- Tercerizados (rectificado discos)

### Aprobar

- Cotización formal con **Urgente/Seguridad** vs **Recomendado**
- Garantía pieza vs MO
- Términos (perno oxidado, etc.)
- Firma digital obligatoria (montos altos)
- **Aprobación por ítem** en portal

### Componentes

Motor · Refrigeración · Frenos · Suspensión/dirección · Transmisión/embrague · Inyección · Eléctrico · A/C · Escape · Llantas

### Flujo mental del técnico

```
Confirmar síntoma (velocidad/condición del cliente)
Escáner → códigos históricos + actuales
TSB / manual servicio
Simple → complejo (batería antes que alternador)
Daños colaterales (recalentamiento → culata?)
Informe para asesor → cotización
Prueba ruta post-reparación
```

---

## 5. Pack: Motos (`moto_*`)

### Perfil operativo

Intermedio entre bici y carro: menor ticket, menos sistemas (sin A/C auto, caja automática compleja), alto volumen mantenimiento.

### Recepción específica

Placa · N.º motor · Kilometraje · Nivel combustible · Carenaje · Documentos

### Síntomas (IDs pack — borrador)

`moto_no_arranca` · `moto_frenos` · `moto_cadena` · `moto_mantenimiento` · `moto_carburador` · `moto_electrico` · `moto_suspension` · `moto_embrague` · `moto_potencia` · `moto_llanta`

### Pruebas

Compresión · Carburación / sincronización · Cadena (tensión/desgaste) · Frenos · Eléctrico básico · Prueba ruta corta

### Hallazgos

Kit arrastre desgastado · Bujía · Batería · Pastillas/bandas · Carburador sucio · Embrague patinando

### Plantillas rápidas

Aceite · Kit arrastre · Frenos · Batería · Sincronización · Llanta · Mantenimiento general

### Flujo mental

Similar a carros pero **sin escáner obligatorio** en flota entry-level; más peso en cadena, frenos y carburación.

**Gate:** `DISCOVERY-MOTOS-SINTESIS.md` antes de contenido en `moto.ts`.

---

## 6. Pack: Electrodomésticos (`elec_*`)

### Perfil operativo

Fuerte **servicio a domicilio**; repuestos por PN/marca; obsolescencia; regla económica reparar vs reemplazar.

### Recepción específica

| Campo | Obligatorio | Notas |
|-------|-------------|-------|
| Tipo equipo | Sí | Nevera, lava, secadora, micro, A/C, estufa |
| Marca, modelo, **serie** | Serie crítica | Diagrama despiece |
| Modalidad | Sí | Taller vs **domicilio** (`onSite`) |
| Dirección + franja visita | Si domicilio | |
| ¿Enciende? | Sí | Rama eléctrica |
| Garantía fabricante | Sí | Derivar si aplica |
| Fecha compra aprox. | Recomendado | Viabilidad |

### Síntomas (IDs pack) — ramificar por `category`

| ID | Contexto |
|----|----------|
| `elec_no_enfria` | Nevera, A/C |
| `elec_no_calienta` | Secadora, estufa, micro |
| `elec_no_centrifuga` | Lavadora |
| `elec_no_lava` | Lavadora |
| `elec_fuga_agua` | Lavadora, nevera deshielo |
| `elec_ruido` | Todos |
| `elec_no_enciende` | Todos |
| `elec_escarcha` | Nevera no-frost |
| `elec_codigo_error` | Panel parpadea / display |
| `elec_tarjeta` | No responde / olor quemado |

### Pruebas

Voltaje tomacorriente · Modo diagnóstico fabricante · Continuidad (fusible, resistencia, motor) · Pinza amperimétrica compresor · Presión gas (nevera/A/C) · Ciclo completo post-reparación

### Hallazgos

| ID | Label |
|----|-------|
| `elec_compresor` | Compresor no arranca / falla |
| `elec_tarjeta` | Tarjeta en corto |
| `elec_bomba` | Bomba drenaje atascada |
| `elec_resistencia` | Resistencia abierta |
| `elec_sensor` | Sensor descongelamiento / puerta |
| `elec_fusible_termico` | Fusible térmico fundido |
| `elec_empaque` | Sello puerta deteriorado |
| `elec_fuga_gas` | Fuga refrigerante |

### Plantillas rápidas

Visita diagnóstico domicilio · Cambio banda · Cambio resistencia · Limpieza bomba · Recarga gas · Mantenimiento A/C · Reparación tarjeta

### Cotizar

- Tarifa visita (descontable si aprueba)
- PN repuesto desde despiece
- MO + viáticos zona rural
- **Regla 50%:** reparación vs equipo nuevo

### Aprobar

- Total vs valor equipo nuevo
- ETA repuesto (importación)
- Garantía repuesto
- Aprobación explícita en visita (firma/mensaje)

### Flujo mental

```
¿Hay energía? ¿Cable íntegro?
¿Código error en panel?
¿Mecánico / fluido / electrónico?
Modo diagnóstico → forzar componente
Buscar PN → ¿obsoleto? avisar ya
Ciclo prueba completo
Educar usuario al cierre
```

**Wizard:** ramificar por `device_type` / categoría en `resolveContext`.

---

## 7. Pack: Electrónicos (`ele_*`) — referencia

Ya implementado. Sirve de **patrón de contrato**, no de **patrón de flujo** para otros oficios.

| Aspecto | Electrónicos | Otros |
|---------|--------------|-------|
| Identidad | IMEI, patrón | Placa, serie, rodada |
| Diagnóstico | Wizard central | Dual o ramificado |
| Aprobación | Portal + presupuesto | WhatsApp + portal; auto por ítem |
| QC | Prueba funcional | Test ride / prueba ruta / ciclo |

---

## 8. Matriz Core vs vertical (implementación)

| Capacidad | Core | Vertical (pack + perfil) |
|-----------|------|---------------------------|
| Estados orden | ✅ | Labels (`Prueba ruta` vs `Probado`) |
| Timestamps etapa | ✅ | — |
| Portal aprobación | ✅ | Textos + urgencia por ítem |
| Fotos recepción | ✅ Motor | Set por oficio |
| `profile_data` | ✅ blob | Campos spec |
| Grid componentes | ✅ UI | Lista por variante |
| Wizard guiado | ✅ motor | `enabled` + templates |
| Plantillas rápidas | ✅ UI | `serviceTemplates` |
| Casos similares | ✅ | Filtrar por prefijo síntoma |
| Inventario / PN | ✅ base | Catálogo futuro por vertical |

---

## 9. Brechas técnicas conocidas (post-investigación)

| Brecha | Acción cuando gate discovery cierre |
|--------|--------------------------------------|
| No existe `bici.ts` en `diagnosticTemplates/` | Crear pack + registrar en `loadDiagnosticPack` |
| `loadDiagnosticPack` cae a `disabled` para variante `bici` | Switch `case 'bici'` |
| Carros/motos/electro placeholders `enabled: false` | Contenido + `enabled: true` |
| Modo rápido vs wizard no formalizado en UI | Flag o entrada dual en `DiagnosisPanel` |
| Bici como «vehículo» en copy | Ajustar `assetNoun` por variante activa (futuro) |

**No implementar contenido hasta** síntesis post-entrevista por vertical.

---

## 10. Gates y documentos

| Vertical | Investigación | Entrevistas | Síntesis | Pack |
|----------|---------------|-------------|----------|------|
| Electrónicos | — | — | — | ✅ |
| Bicicletas | ✅ este doc | 2 talleres | `DISCOVERY-BICI-SINTESIS.md` (crear) | ⏳ |
| Carros | ✅ + DISCOVERY-CARROS | 2 talleres | `DISCOVERY-CARROS-SINTESIS.md` | ⏳ |
| Motos | Parcial | 2 talleres | `DISCOVERY-MOTOS-SINTESIS.md` | ⏳ |
| Electrodomésticos | ✅ este doc | 2 talleres | `DISCOVERY-ELECTRO-SINTESIS.md` | ⏳ |

---

## 11. Orden recomendado de contenido

1. **Electrodomésticos** — perfil maduro, dolor domicilio/aprobación claro  
2. **Carros** — ticket alto, portal por ítem  
3. **Bicicletas** — volumen, plantillas rápidas (pack propio, no reutilizar carro)  
4. **Motos** — reutilizar estructura carros con síntomas reducidos  

---

## 12. Patrones UX — no wizard universal

| Vertical | Patrón | Notas |
|----------|--------|-------|
| Electrónicos | Wizard obligatorio | Referencia de **madurez**, no de **forma** |
| Carros | Modo rápido + wizard profundo | Mantenimiento ≠ diagnóstico |
| Motos | Modo rápido + wizard acotado | Subconjunto de carros |
| Bicicletas | Plantillas + checklist seguridad + test ride | Wizard largo probablemente **no** prioritario |
| Electrodomésticos | Wizard + visita + aprobación repuesto | **Mayor encaje comercial** con portal/producción ya construidos |

Ver matriz de madurez: `docs/VERTICAL-PRODUCT-MATURITY.md`.

## 13. Frase para el equipo

> **La infraestructura ya está. Falta el conocimiento del oficio en cada pack. Bicicleta no es un carro pequeño: es otro flujo mental, otro catálogo de síntomas y otro modo rápido. Cinco packs, un Core — y cinco personalidades UX.**

---

## Referencias

- `docs/VERTICAL-ARCHITECTURE.md`
- `docs/DISCOVERY-OPERATIVO-VERTICALES.md`
- `docs/DISCOVERY-CARROS.md`
- `src/profiles/tallerVehiculos.ts` (variantes)
- `src/data/diagnosticTemplates/`
