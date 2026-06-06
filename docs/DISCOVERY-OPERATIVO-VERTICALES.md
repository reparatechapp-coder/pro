# Discovery operativo — Bicicletas · Automotriz · Electrodomésticos

**Estado:** investigación secundaria · base para diseño de packs verticales  
**Objetivo:** documentar el flujo operativo real de tres talleres para diseñar el **contenido** de cada pack de diagnóstico (no implementación).  
**Última actualización:** 2026-06-06  
**Gate de producto:** este documento **no habilita** `enabled: true` en ningún pack. La validación con talleres reales sigue en `DISCOVERY-*-SINTESIS.md`.

---

## Cómo usar este documento

| Audiencia | Uso |
|-----------|-----|
| Producto | Priorizar verticales, definir modos (rápido vs guiado), campos de recepción |
| Contenido del pack | Árbol síntoma → prueba → hallazgo → trabajo sugerido |
| Core (congelado) | Confirmar qué ya cubre recepción, portal, estados, presupuesto |

**Principio:** Core = orden, estados, portal, tiempos. Vertical = vocabulario, síntomas, pruebas, componentes, plantillas de cotización.

**Mapa en ReparaTech PRO:**

| Vertical | Perfil / variante | Pack diagnóstico | Prefijo IDs sugerido |
|----------|-------------------|------------------|----------------------|
| Bicicletas | `taller-vehiculos` → `bici` | pendiente | `bici_*` |
| Automotriz | `taller-vehiculos` → `carro` | pendiente | `car_*` |
| Electrodomésticos | `electrodomesticos` | placeholder `electro.ts` | `elec_*` |

---

## Comparativa transversal (las tres verticales)

| Dimensión | Bicicletas | Automotriz | Electrodomésticos |
|-----------|------------|------------|-------------------|
| **Unidad de trabajo** | Bici en stand | Vehículo en bahía / lift | Equipo en banco o domicilio |
| **Identidad del activo** | Marca, rodada, tipo freno; serial cuadro opcional | Placa (obligatoria), VIN, km | Marca, modelo, serie, tipo (nevera/lava…) |
| **Diagnóstico típico** | Inspección en stand + test ride corto | DVI + escáner OBD + prueba ruta | Observación + multímetro + esquema eléctrico |
| **Duración diagnóstico** | 15–45 min (ajuste) · 1–3 h (complejo) | 30 min–4 h (según falla) | 20 min–2 h (banco) · visita domicilio + regreso |
| **Cotización** | Paquetes (tune-up) + ítems a la carta | Ítems por sistema + MO + refacción | MO + repuesto + visita si aplica |
| **Aprobación cliente** | Tope autorizado / paquete elegido | Firma o portal por ítem (urgencia) | Presupuesto antes de pedir pieza cara |
| **Repuestos** | Stock tienda (cadena, pastillas) | Proveedor / refaccionaria | Distribuidor marca / genérico |
| **Control calidad** | Test ride + checklist | Prueba de ruta / scanner post-reparación | Ciclo completo del programa |
| **Riesgo legal / disputa** | Daño cuadro preexistente | Kilometraje, autorización escrita | Garantía pieza vs mano de obra |

---

# 1. Taller de bicicletas

## 1.1 Recepción

### Quién y dónde
- **Asesor de servicio** (mostrador) o **mecánico senior** en taller pequeño.
- La bici **sube a un stand** lo antes posible; la recepción en mostrador sin stand es incompleta.

### Datos mínimos a capturar
| Dato | Por qué importa |
|------|-----------------|
| Cliente + contacto | Aprobaciones rápidas por WhatsApp |
| Tipo de bici (MTB, ruta, urbana, e-bike, infantil) | Define componentes y tiempos |
| Marca / modelo (si la sabe) | Compatibilidad de repuestos |
| Rodada / talla cuadro | Llantas, frenos, geometría |
| Tipo de freno (disco hidráulico, disco mecánico, V-brake, contrapedal) | Sangrado vs pastillas vs zapatas |
| Síntoma declarado (voz del cliente) | Prioriza la cola de trabajo |
| Uso (diario, fin de semana, competencia) | Desgaste esperado |
| Accesorios entregados (luces, portabotellas, candado) | Evita reclamos |
| **Tope de autorización** (ej. «no pasar de $X sin llamar») | Crítico en talleres con paquetes |

### Inspección en recepción (walk-through con cliente)
- **Cuadro / horquilla:** rayones, golpes, fisuras sospechosas (anotar **antes** de tocar).
- **Ruedas:** descentrado visible, llanta baja, desgaste.
- **Frenos:** respuesta al apretar; ruido metálico.
- **Transmisión:** salto de cadena, ruido al pedalear.
- **E-bike:** nivel batería, error en display, ¿motor asiste?

### Evidencia
- Fotos de daños preexistentes en cuadro (opcional pero recomendable en bici cara).
- No suele exigirse 4 lados como un carro; **detalle del daño** + vista general.

### Entregables de recepción
- Orden de servicio con síntoma + tope autorizado.
- Nivel de servicio tentativo: **ajuste puntual** vs **puesta a punto (tune-up)** vs **revisión profunda (overhaul)**.

---

## 1.2 Diagnóstico

### Modelo mental: «de lo seguro a lo específico»
1. **Seguridad primero:** frenos, ruedas, dirección (headset), sujeción de ruedas/ejes.
2. **Transmisión:** cadena, desviador, cambios, cassette/plato.
3. **Rodamiento / holguras:** pedalier, bujes, suspensión.
4. **E-bike:** capa eléctrica después de descartar mecánico obvio.

### Niveles de diagnóstico
| Nivel | Cuándo | Qué incluye |
|-------|--------|-------------|
| **Inspección rápida** | Pinchazo, ajuste frenos | Visual + inflado + prueba en stand |
| **Tune-up diagnóstico** | Mantenimiento general | Checklist estandarizado en stand |
| **Diagnóstico profundo** | Ruido intermitente, e-bike, MTB suspensión | Desmontaje parcial, medición desgaste |

### Separación tune-up vs overhaul (referencia sector)
- **Tune-up:** ajustes, lubricación, tensado, alineación básica; **no** implica desarmar transmisión completa.
- **Overhaul:** desmontaje hasta cuadro, limpieza, rodamientos, reemplazo de desgastados; reservado a bici muy usada, ruido misterioso post tune-up, o inmersión en agua.

---

## 1.3 Síntomas más frecuentes

| Síntoma (cliente) | Subtipo técnico frecuente |
|-------------------|---------------------------|
| «No frena» / «frena mal» | Pastillas gastadas, disco contaminado, cable estirado, aire en hidráulico |
| «No cambia» / «salta la cadena» | Cable/desviador mal ajustado, cassette gastado, cadena estirada |
| «Pinchazo» / «llanta baja» | Cámara, válvula, pinchazo en banda |
| «Rueda golpea» / «tambalea» | Rueda descentrada, buje suelto, eje flojo |
| «Ruido al pedalear» | Pedalier, bielas, cadena seca, plato doblado |
| «Suspensión dura / pierde aceite» | Horquilla sin servicio, retén dañado |
| «La bici eléctrica no asiste» | Batería descargada, sensor de pedal, conector, BMS |
| «Mantenimiento general» | Paquete estacional (no es falla única) |

---

## 1.4 Pruebas realizadas

| Prueba | Herramienta / método | Busca |
|--------|----------------------|-------|
| Inflado y retención | Bomba + espera | Fuga lenta, válvula |
| Spin rueda en stand | Ojo + indicador | Descentrado (true), rodamiento áspero |
| Freno en stand | Palanca + visual | Contacto pastilla, contaminación disco |
| Cambios estáticos | Palanca todas las marchas | Indexación, cable, limit screws |
| Test ride corto | Calle / parking | Cambios bajo carga, frenos, ruidos |
| Medidor cadena | Calibrador desgaste | % estiramiento → cambio cadena/cassette |
| Sangrado frenos | Kit hidráulico | Burbujas, pedal esponjoso |
| Torque / apriete | Llaves dinamométricas | Ejes, potencia, bielas |
| E-bike: voltaje batería | Multímetro / display | Celda dañada, cargador |
| E-bike: asistencia | Pedaleo en stand | Motor, sensor, controlador |

---

## 1.5 Hallazgos frecuentes

| Hallazgo | Consecuencia habitual |
|----------|----------------------|
| Cadena >0.75% desgaste | Cambiar cadena; evaluar cassette |
| Pastillas <1 mm | Cambio pastillas; rectificar disco si vidriado |
| Cable corroído / funda rota | Kit cable completo mejor que parche |
| Buje con juego | Ajuste cono o cambio buje |
| Disco doblado | Enderezar o reemplazar |
| Cassette «ganchado» | Cambio cassette + cadena |
| Horquilla seca | Servicio anual no hecho |
| Cuadro fisurado | **No reparar** — derivar / informar cliente |
| E-bike conector húmedo | Limpiar; a veces tarjeta control |

---

## 1.6 Trabajos rutinarios

| Trabajo | Frecuencia relativa | MO típica |
|---------|---------------------|-----------|
| Despinche / cambio cámara | Muy alta | Baja |
| Ajuste frenos (mecánico) | Alta | Baja |
| Ajuste cambios | Alta | Baja |
| Tune-up completo | Alta | Media |
| Cambio pastillas disco | Alta | Baja–media |
| Sangrado frenos hidráulicos | Media | Media |
| Cambio cadena + cassette | Media | Media |
| Centrado de rueda | Media | Media |
| Servicio suspensión (horquilla) | Media (MTB) | Alta |
| Mantenimiento e-bike (firmware, batería) | Creciente | Alta |

---

## 1.7 Información necesaria para cotizar

**Obligatorio antes de número cerrado:**
- Síntoma + tipo de bici + tipo de freno.
- Nivel deseado (solo eso vs revisión completa).
- **Tope autorizado** del cliente.

**Para cotizar repuestos con precisión:**
- Medición desgaste cadena / estado pastillas.
- Diámetro de rueda y tipo de válvula (Presta/Schrader).
- Marca/grupo transmisión (Shimano/SRAM, niveles).
- E-bike: modelo motor/batería para compatibilidad.

**Plantillas de paquete (patrón sector):**
- Despinche · Ajuste frenos · Ajuste cambios · Tune-up · Cambio transmisión · Suspensión service.

**Líneas de presupuesto típicas:**
- Mano de obra (flat o por nivel).
- Repuestos (cadena, pastillas, cámara, cables).
- Consumibles / fee taller (aceite fork, líquido freno).

---

## 1.8 Información necesaria para aprobar una reparación

El cliente necesita entender:
| Elemento | Formato útil |
|----------|--------------|
| Qué está **mal** (hallazgo) | Foto pastilla gastada, medidor cadena |
| Qué pasa si **no** repara | «No frena en mojado», «cadena rompe plato» |
| **Opciones** | Reparar cable vs kit nuevo; enderezar disco vs cambio |
| **Precio desglosado** | MO + repuesto + IVA |
| **Tiempo** | Hoy / 24 h / espera repuesto |
| **Tope** | Confirmación si se supera monto acordado |

En bici, la aprobación suele ser **rápida y por WhatsApp**; el portal aporta valor cuando hay **varios ítems opcionales** (tune-up + cambio cassette recomendado).

---

## 1.9 Componentes comunes (taxonomía pack)

| ID conceptual | Label | Notas pack |
|---------------|-------|------------|
| frenos | Frenos | Disco / V / hidráulico |
| transmision | Transmisión / cambios | Desviador, shifter |
| cadena | Cadena / cassette / plato | Desgaste acoplado |
| ruedas | Ruedas / bujes | True, rodamientos |
| llantas | Llantas / cámaras | |
| direccion | Dirección / headset | |
| pedalier | Pedalier / bielas | |
| suspension | Suspensión / horquilla | MTB |
| cableado | Cables / fundas | |
| cuadro | Cuadro / horquilla | Solo inspección |
| motor_ebike | Motor (e-bike) | |
| bateria_ebike | Batería / BMS (e-bike) | |

---

## 1.10 Flujo mental del técnico

```
Cliente dice síntoma
    → ¿Es seguridad (freno/rueda/dirección)? → SÍ: prioridad absoluta
    → Subir a stand, inspección visual 360°
    → Reproducir en stand (no solo palabras del cliente)
    → Si no reproduce: test ride corto
    → Clasificar: ajuste | desgaste | rotura | e-bike eléctrico
    → Medir desgaste (cadena, pastillas) cuando aplique
    → Decidir: reparar ajuste vs recomendar repuesto
    → ¿Supera tope autorizado? → parar y consultar
    → Ejecutar → test ride → entregar con recomendación preventiva
```

**Frases internas típicas:**
- «Primero que frene y que la rueda no se salga.»
- «Cadena estirada explica casi todo el salto de marchas.»
- «No cambio solo la cadena si el cassette está muerto.»
- «Si el cuadro tiene fisura, no es mi trabajo soldar en mostrador.»

### Implicaciones para el pack `bici_*`
- **Modo dual recomendado:** entrada rápida por plantilla (tune-up, despinche) + wizard por síntoma para fallas complejas.
- Pasos wizard: síntoma → inspección stand → prueba → hallazgo → líneas presupuesto.
- **Casos similares** muy útiles (misma bici urbana + «no cambia»).
- Fotos: detalle desgaste > 4 lados del vehículo.

---

# 2. Taller mecánico automotriz

## 2.1 Recepción

### Quién y dónde
- **Asesor de servicio** en mostrador; en talleres chicos, el mismo dueño.
- Vehículo en **rampa o bahía** para inspección visual inferior si el síntoma lo amerita.

### Datos mínimos a capturar
| Dato | Por qué importa |
|------|-----------------|
| Placa | Identidad legal y historial |
| VIN / chasis | Piezas exactas, recalls |
| Marca, modelo, año, motor | Catálogo refacciones |
| Kilometraje | Mantenimientos, desgaste |
| Transmisión (manual/automática) | Diagnóstico distinto |
| Nivel combustible | Prueba ruta / seguridad |
| Síntoma + **desde cuándo** + **condiciones** (frío, cuesta, freno) | Reproducibilidad |
| Testigos encendidos | Prioriza escáner |
| Objetos de valor / documentos | Acta recepción |
| Llave / control | Checklist entrega |

### Inspección digital de vehículo (DVI)
- Carrocería: rayones, golpes (4 lados + techo si SUV).
- Llantas: desgaste, presión visual.
- Fluidos visibles: aceite, refrigerante, frenos.
- Luces, pito, limpiabrisas (funcionalidad básica).
- **Fotos obligatorias** en disputas de daño preexistente.

### Documentación legal (referencia internacional)
- **Estimado por escrito** antes de reparar (partes + MO).
- **Autorización explícita** (firma, oral registrada, o electrónica) por trabajo.
- Trabajo adicional = **nueva autorización**.
- Orden de trabajo con km al ingreso.

---

## 2.2 Diagnóstico

### Modelo mental: «sistema → código → causa raíz»
1. **Entrevista** al cliente (condiciones de falla).
2. **Inspección visual + escaneo** si hay testigo o síntoma electrónico.
3. **Prueba estática** (batería, presión combustible, compresión si aplica).
4. **Prueba dinámica** (ruta controlada con asesor o técnico).
5. **Desmontaje acotado** solo con autorización si implica MO de diagnóstico.

### Tipos de orden
| Tipo | Flujo |
|------|-------|
| **Mantenimiento programado** | Checklist + cotización casi fija |
| **Falla reportada** | Diagnóstico facturable (escáner, horas MO) |
| **Garantía / recall** | Procedimiento OEM |
| **Post-accidente** | Peritaje aparte; fuera de taller mecánico estándar |

### Herramientas de diagnóstico habituales
- Escáner OBD-II / OEM.
- Multímetro, probador batería/alternador.
- Manómetros (combustible, A/C).
- Endoscopio (cilindros).
- Datos de servicio alimentación (ATSG, OEM).

---

## 2.3 Síntomas más frecuentes

| Síntoma | Sistemas implicados |
|---------|---------------------|
| No arranca | Batería, arranque, combustible, inmovilizador |
| Testigo motor (check engine) | Emisiones, sensores, bujías, inyectores |
| Frenos: pedal esponjoso / ruido | Pastillas, discos, líquido, pinzas |
| Sobrecalentamiento | Termostato, bomba agua, radiador, ventilador |
| Vibración / se desvía | Balanceo, alineación, suspensión, llantas |
| Pérdida de potencia / alto consumo | Filtros, bujías, inyectores, sensor MAF |
| A/C no enfría | Gas, compresor, fuga, condensador |
| Ruido en suspensión | Amortiguadores, bujes, terminales dirección |
| Cambios duros / patina | Embrague, caja, fluido ATF |
| Falla eléctrica intermitente | Alternador, tierra, módulos |

---

## 2.4 Pruebas realizadas

| Prueba | Busca |
|--------|-------|
| Lectura códigos OBD | Pista inicial; no es diagnóstico final |
| Prueba batería / alternador | Voltaje carga, CCA |
| Prueba compresión / fugas | Motor interno |
| Presión combustible | Bomba, regulador |
| Smoke test admisión | Fugas vacío |
| Prueba ruta (ruido, vibración) | Suspensión, dirección |
| Inspección frenos (ruedas off) | Espesor pastilla, disco |
| Prueba A/C (manómetros) | Carga, compresor |
| Osciloscopio / datos en vivo | Sensores, inyectores |
| Endoscopía cilindros | Carbonilla, daño |

---

## 2.5 Hallazgos frecuentes

| Hallazgo | Nota operativa |
|----------|----------------|
| Batería al límite | Cambio antes de perseguir «falla fantasma» |
| Pastillas/discos al mínimo | Siempre cotizar par; cliente a veces solo quiere pastillas |
| Fugas aceite válvula / tapa | Común en km alto |
| Termostato pegado | Explica sobrecalentamiento intermitente |
| Bujías / bobinas | Misfire; código P030x |
| Sensor O2 / catalizador | Testigo emisiones |
| Amortiguadores con fuga | Cambio en eje |
| Correa distribución vencida | Venta por km/tiempo, no síntoma |
| Fuga gas A/C | Reparar fuga antes de recargar |
| Alternador débil | Luces tenues + batería repetida |

---

## 2.6 Trabajos rutinarios

| Trabajo | Notas |
|---------|-------|
| Cambio aceite + filtros | Alto volumen, margen bajo |
| Frenos pastillas/discos | Alto volumen |
| Afinación / bujías | Motores nafteros viejos |
| Alineación + balanceo | Post golpe bache |
| Escáner + borrado códigos | A menudo puerta a trabajo mayor |
| Recarga A/C | Estacional |
| Cambio batería | Rápido |
| Embrague | MO alta |
| Suspensión (amortiguadores) | Par por eje |
| Distribución | Por km; crítico |

---

## 2.7 Información necesaria para cotizar

**Estimado preliminar (sin desmontar):**
- Síntoma + testigos + km + modelo/año.
- Horas MO diagnóstico (escáner, desmontaje).
- Rango de refacción si se conoce código.

**Estimado firme (post diagnóstico):**
- Lista ítems: **requerido** vs **recomendado** (seguridad vs desgaste).
- Refacciones: OEM vs alternativo (precio distinto).
- MO por ítem o flat rate.
- Tiempo entrega + **disponibilidad repuesto**.
- Impuestos, desechos, fluidos.

**Campos que el pack debe forzar:**
- Placa, km, transmisión, combustible.
- Códigos DTC si hubo escáner.
- Componente/sistema afectado.

---

## 2.8 Información necesaria para aprobar una reparación

El cliente debe poder **aprobar o rechazar por línea** (urgencia distinta):

| Urgencia | Ejemplo |
|----------|---------|
| **Seguridad — hacer ya** | Frenos, dirección, sobrecalentamiento |
| **Recomendado — pronto** | Correa distribución, amortiguadores |
| **Opcional — puede esperar** | A/C débil, ruido menor |

**Contenido mínimo del portal / estimado:**
- Descripción en lenguaje claro + foto (pastilla, fuga).
- Precio MO + refacción + total.
- Garantía MO / pieza.
- «Si declina X, riesgo Y» (sin chantaje, factual).

**Autorización adicional:** cualquier hallazgo en desmontaje (ej. «al sacar pastillas, disco bajo mínimo»).

---

## 2.9 Componentes comunes (taxonomía pack)

| Sistema | Subcomponentes frecuentes en cotización |
|---------|----------------------------------------|
| Motor | Bujías, bobinas, correa, sensores |
| Refrigeración | Termostato, bomba, radiador, mangueras |
| Frenos | Pastillas, discos, líquido, pinzas |
| Suspensión / dirección | Amortiguadores, bujes, terminales, cremallera |
| Transmisión / embrague | Embrague, ATF, caja |
| Inyección / combustible | Inyectores, bomba, filtro |
| Eléctrico | Batería, alternador, arranque |
| A/C | Compresor, condensador, gas |
| Escape / emisiones | Catalizador, sonda O2 |
| Llantas | Montaje, balanceo |

*(Alineado con catálogo actual `carro.components` en perfil.)*

---

## 2.10 Flujo mental del técnico

```
Cliente + síntoma + ¿testigo?
    → Escaneo si aplica (guardar freeze frame)
    → ¿Mantenimiento obvio por km? (aceite, distribución)
    → Inspección visual relacionada al síntoma (no todo el carro gratis)
    → Hipótesis ordenada por probabilidad + costo de verificación
    → Prueba barata primero (batería antes de alternador)
    → Confirmar causa raíz (no cambiar piezas por código solo)
    → Cotizar: requerido vs recomendado
    → Esperar autorización
    → Reparar → borrar códigos → prueba ruta → entregar
```

**Frases internas:**
- «El código te dice el circuito, no la pieza.»
- «Sin autorización no desarmo.»
- «Foto al ingreso y al hallazgo.»
- «Prueba de ruta confirma lo que el escáner sospecha.»

### Implicaciones para el pack `car_*`
- **Modo dual fuerte:** mantenimiento / plantillas (aceite, frenos) **sin wizard largo**; wizard para testigo + síntoma intermitente.
- Wizard por **sistema** (frenos, motor, A/C) más que por pieza suelta.
- Paso **códigos OBD** opcional pero valioso.
- Portal: **aprobación línea a línea** con etiqueta urgencia.
- Estado `control_calidad` = **prueba de ruta** (ya en perfil).

---

# 3. Taller de electrodomésticos

## 3.1 Recepción

### Quién y dónde
- **Mostrador** (equipo ingresa al taller) o **coordinador de rutas** (domicilio).
- Dos modelos de negocio con flujos distintos:

| Modelo | Recepción | Diagnóstico inicial |
|--------|-----------|---------------------|
| **Taller físico** | Cliente trae equipo | Banco de pruebas en tienda |
| **Servicio a domicilio** | Visita técnico | Diagnóstico in situ; puede requerir **retiro a taller** |

### Datos mínimos a capturar
| Dato | Por qué importa |
|------|-----------------|
| Tipo (nevera, lavadora, secadora, microondas, A/C split, estufa) | Árbol diagnóstico distinto |
| Marca, modelo, **serie** | Esquema eléctrico, garantía |
| ¿Enciende? | Rama eléctrica vs mecánica |
| Síntoma + **programa/ciclo** cuando falla | Lavadora: centrifuga vs llena |
| ¿Servicio a domicilio? | Visita, traslado, segunda visita |
| Accesorios (mangueras, control remoto A/C) | |
| Edad aproximada del equipo | Decisión reparar vs reemplazar |
| **Garantía vigente** | Derivar a marca |

### Inspección en recepción
- Carcasa: golpes, óxido, filtraciones previas.
- Enchufe / cable alimentación.
- Olor a quemado (seguridad — no energizar a ciegas).
- Nevera: escarcha excesiva, ruido compresor, ventilador.
- Lavadora: fuga visible, tambor bloqueado manualmente.

### Evidencia
- Foto placa datos (modelo/serie) — **obligatoria**.
- Foto daño externo + síntoma (hielo, fuga).

---

## 3.2 Diagnóstico

### Modelo mental: «Ten-Step Tango» (sector línea blanca)
Metodología sistemática usada por técnicos formados; aplicable a electrodomésticos con tarjeta o mecánicos:

1. **Enunciado claro del problema** — qué hace que no debe / qué no hace que debe.
2. **Revisar esquema** (pre-diagnóstico) antes de desarmar.
3. **Identificar carga de interés (LOI)** — el «load» que no cumple (motor bomba, compresor, resistencia).
4. **Hipótesis** sobre circuito (alimentación vs interruptor vs carga).
5. **Puntos de prueba** con mínimo desarme.
6. **Medición** (voltaje, continuidad) vs especificación del fabricante.
7. **Confirmar falla** → cotizar repuesto.
8. **Reparar** → **ciclo de prueba completo** antes de cerrar.

### Ramas por tipo de equipo

| Tipo | LOI frecuentes | Complejidad |
|------|----------------|-------------|
| Nevera | Compresor, ventilador evaporador, termostato, fuga gas, tarjeta | Alta |
| Lavadora | Motor, banda, bomba, clutch, tarjeta, amortiguadores | Media–alta |
| Secadora | Resistencia, termostato, fusible térmico, sensor humedad | Media |
| Microondas | Magnetrón, fusible, puerta/interlock, tarjeta | Media (riesgo HV) |
| A/C split | Compresor, fuga gas, tarjeta indoor/outdoor, drenaje | Alta + domicilio |
| Estufa | Resistencia/quemador, termostato, ignición | Baja–media |

---

## 3.3 Síntomas más frecuentes

| Síntoma | Tipos donde domina |
|---------|-------------------|
| No enfría / poca frío | Nevera, A/C |
| No enciende | Todos |
| No lava / no centrifuga | Lavadora |
| Fuga de agua | Lavadora, A/C (drenaje), nevera (descongelamiento) |
| Ruido fuerte | Lavadora (rodamientos), nevera (ventilador), secadora |
| No calienta | Secadora, microondas, estufa |
| No drena | Lavadora |
| Escarcha / hielo excesivo | Nevera no-frost |
| Plato no gira / no calienta | Microondas |
| Tarjeta / panel no responde | Todos (modernos) |

---

## 3.4 Pruebas realizadas

| Prueba | Equipo / uso |
|--------|--------------|
| Verificar alimentación 120/240 V | Multímetro en enchufe / terminal |
| Continuidad resistencia / motor | Ohm vs spec |
| Voltaje en carga bajo demanda | ¿Llega corriente al motor cuando debe arrancar? |
| Amperaje compresor | Nevera/A/C — arranque |
| Presión gas refrigerante | Nevera, A/C (licencia/certificación según país) |
| Inspección banda / polea | Lavadora |
| Prueba bomba / drenaje | Lavadora |
| Modo diagnóstico en tarjeta | Algunas marcas (combinación botones) |
| Ciclo completo simulado | Post-reparación obligatorio |
| Detección fuga UV / nitrógeno | A/C, nevera |

---

## 3.5 Hallazgos frecuentes

| Hallazgo | Decisión típica |
|----------|-----------------|
| Compresor no arranca + sin continuidad | Cambio compresor + evaluar gas (caro) |
| Tarjeta quemada (olor/visual) | Reparar tarjeta vs cambio |
| Banda rota lavadora | Cambio banda + revisar polea |
| Bomba obstruida / coágulo | Limpieza vs cambio bomba |
| Resistencia abierta secadora | Cambio resistencia |
| Termostato bi-metal abierto | Cambio |
| Fuga gas A/C/nevera | Localizar fuga antes de recargar |
| Rodamiento tambor dañado | MO alta; cliente compara vs equipo nuevo |
| Magnetrón microondas | A veces no rentable vs equipo nuevo |
| Sensor puerta microondas | Seguridad; barato |

**Regla económica del técnico:** si repuesto + MO > ~40–50% precio equipo nuevo entry-level, **recomendar reemplazo** (umbral varía por taller).

---

## 3.6 Trabajos rutinarios

| Trabajo | Contexto |
|---------|----------|
| Cambio resistencia secadora/estufa | Alto volumen |
| Cambio banda lavadora | Alto volumen |
| Limpieza bomba / filtro drenaje | Preventivo |
| Recarga gas A/C domicilio | Estacional |
| Mantenimiento A/C (limpieza filtros, drenaje) | Preventivo |
| Reparación tarjeta | Especialización |
| Cambio termostato nevera | Medio |
| Servicio no-frost (descongelación sistema) | Medio |
| Visita diagnóstico domicilio | Fee fijo |
| Instalación A/C split | Instalador aparte a veces |

---

## 3.7 Información necesaria para cotizar

**Visita / recepción sin abrir:**
- Tipo + marca + síntoma + ¿enciende?
- Fee diagnóstico / visita (domicilio).
- Rango si es «clásico» (banda, resistencia).

**Post diagnóstico:**
- Pieza exacta (PN del repuesto).
- MO (horas o flat).
- **Segunda visita** si retiraron equipo.
- Traslado si aplica.
- Plazo importación repuesto.

**Información técnica crítica:**
- Modelo y serie → esquema.
- LOI confirmado con medición (no «parece la tarjeta»).

---

## 3.8 Información necesaria para aprobar una reparación

| Cliente necesita | Detalle |
|------------------|---------|
| Diagnóstico en lenguaje simple | «Falló la resistencia del secado» |
| Costo repuesto + MO + visita | Desglosado |
| Tiempo + disponibilidad pieza | «3 días proveedor» |
| Alternativa reemplazar equipo | Honesta en equipos viejos |
| Garantía | 30/90 días MO; pieza según proveedor |
| Qué pasa si no aprueba | Fee diagnóstico + devolución equipo |

En domicilio, la aprobación **por teléfono/WhatsApp/portal** antes de pedir pieza evita segunda visita perdida.

---

## 3.9 Componentes comunes (taxonomía pack)

| ID conceptual | Aplica a |
|---------------|----------|
| motor / compresor | Lavadora, nevera, A/C |
| tarjeta | Todos los electrónicos |
| resistencia | Secadora, estufa, microondas |
| termostato | Nevera, secadora, estufa |
| gas refrigerante | Nevera, A/C |
| bomba / drenaje | Lavadora, A/C |
| banda / correa | Lavadora |
| sensor | Humedad, temperatura, puerta |
| cableado | Todos |
| magnetrón | Microondas |
| ventilador | Nevera, A/C |
| tambor / rodamientos | Lavadora |

*(Sub-taxonomía por `category` en perfil: nevera vs lava vs A/C.)*

---

## 3.10 Flujo mental del técnico

```
Leer placa → enunciado claro del problema
    → ¿Hay alimentación eléctrica segura?
    → Abrir esquema → identificar LOI
    → Observar: ¿arranca compresor? ¿gira tambor? ¿calienta?
    → Medir en puntos accesibles (mínimo desarme)
    → Confirmar pieza muerta vs circuito de control
    → Cotizar; si caro, mencionar reemplazo equipo
    → Pedir pieza tras aprobación
    → Instalar → CICLO COMPLETO de prueba
    → Entregar / cerrar visita con recomendación uso
```

**Frases internas:**
- «Sin problema bien dicho no hay diagnóstico.»
- «No cambio piezas por adivinanza.»
- «Recargo gas solo si encontré y sellé la fuga.»
- «Microondas y compresor: hacer cuenta si vale la pena.»

### Implicaciones para el pack `elec_*`
- Wizard **por tipo de equipo** (branch en recepción: nevera/lava/A/C).
- Pasos: síntoma → LOI → prueba sugerida → medición esperada → hallazgo.
- Campo **`onSite`** bifurca flujo (visita vs banco).
- Plantillas: «no centrifuga», «no enfría», «fuga agua».
- Portal: crítico cuando repuesto > umbral; incluir **reparar vs reemplazar equipo**.

---

# 4. Diseño de packs — síntesis para producto

## 4.1 Qué comparte Core (no duplicar en vertical)

- Orden → estados → timestamps por etapa.
- Recepción blindada (fotos, checklist, cliente).
- Presupuesto MO + repuestos + margen.
- Portal aprobación / rechazo + telemetría.
- Esperando repuesto → en reparación → control calidad → listo.

## 4.2 Qué va en cada pack vertical

| Elemento pack | Bici | Auto | Electro |
|---------------|------|------|---------|
| Síntomas raíz (`*_symptom`) | 8–12 | 10–15 | 12–20 (por categoría) |
| Pruebas sugeridas | Stand, medidor | Escáner, multímetro | Multímetro, presión |
| Hallazgos | Desgaste medible | Códigos + visual | LOI + spec |
| Trabajos ligados | Tune-up tiers | Líneas urgencia | Visit + pieza |
| Componentes | 12 | 14 | 10 + ramas por tipo |
| Plantillas servicio | Alta prioridad | Alta prioridad | Alta + domicilio |
| Modo rápido | **Sí** (paquetes) | **Sí** (mantenimiento) | **Sí** (fee visita) |
| Modo wizard guiado | Opcional complejo | Opcional testigo/falla | **Recomendado** |

## 4.3 Orden sugerido de validación (entrevistas)

1. **Electrodomésticos** — ya hay perfil maduro; validar domicilio vs taller.
2. **Automotriz** — mayor ticket; validar aprobación por ítem.
3. **Bicicletas** — menor ticket, alto volumen; validar paquetes vs ítems.

## 4.4 Preguntas abiertas para entrevistas (comunes)

| # | Pregunta |
|---|----------|
| 1 | ¿Cuánto tiempo máximo diagnóstico sin cobrar? |
| 2 | ¿Qué % de órdenes se aprueban por WhatsApp vs presencial? |
| 3 | ¿Qué foto/video convence al cliente de aprobar? |
| 4 | ¿Trabajan con tope autorizado escrito? |
| 5 | ¿Qué síntoma genera más idas y vueltas con el cliente? |
| 6 | ¿Repuesto propio o solo MO + cliente compra pieza? |
| 7 | ¿Control calidad formal o «probado y listo»? |

---

## 5. Criterio de salida hacia implementación de contenido

| Vertical | Documento gate | Condición |
|----------|----------------|-----------|
| Bici | `DISCOVERY-BICI-SINTESIS.md` (crear) | 2 entrevistas + decisión modo dual |
| Auto | `DISCOVERY-CARROS-SINTESIS.md` | 2 entrevistas + aprobación por ítem |
| Electro | `DISCOVERY-ELECTRO-SINTESIS.md` | 2 entrevistas + flujo domicilio |

**Este documento operativo** alimenta el borrador de síntomas/pruebas/hallazgos; **no sustituye** entrevistas.

---

## 6. Referencias

- Perfiles actuales: `src/profiles/tallerVehiculos.ts` (variantes `carro`, `bici`), `src/profiles/electrodomesticos.ts`
- Discovery carros: `docs/DISCOVERY-CARROS.md`
- Arquitectura: `docs/VERTICAL-ARCHITECTURE.md`
- Framework pack: `src/data/diagnosticTemplates/types.ts`
- Práctica sector bici: inspección en stand, tune-up vs overhaul, tope autorizado
- Práctica sector auto: estimado + autorización por ítem, DVI, prueba ruta
- Práctica sector electro: LOI, esquema eléctrico, medición vs spec, ciclo prueba post-reparación

---

*Documento generado por investigación secundaria + alineación con catálogos existentes en ReparaTech PRO. Validar con talleres reales antes de habilitar packs.*
