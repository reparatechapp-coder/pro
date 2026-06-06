# Madurez de producto por vertical — ReparaTech PRO

**Estado:** conclusión estratégica post-investigación (jun 2026)  
**Audiencia:** producto, diseño, desarrollo  
**Relacionado:** `VERTICAL-ARCHITECTURE.md`, `VERTICAL-PACKS-DEFINICION.md`

---

## Regla congelada (decisión arquitectónica)

> **Nunca adaptar una vertical copiando Electrónicos.**  
> Solo reutilizar: **Core**, **Framework**, **DiagnosticPack**.  
> Todo lo demás debe salir del **oficio real**.

Electrónicos dejó de ser «un perfil más». Es el **patrón de referencia para medir madurez**: la barra a la que aspiran las otras verticales, **no la forma que deben copiar**.

---

## 0. La pregunta correcta

| Pregunta obsoleta | Pregunta correcta |
|-------------------|-------------------|
| ¿Tenemos soporte para carros? | ¿**Carros está al nivel de Electrónicos?** |
| ¿Existe variante bici en el perfil? | ¿**Bicicletas** tiene flujo completo de su oficio? |
| ¿Hay wizard? | ¿La vertical tiene **diagnóstico especializado** acorde a su oficio? |

**Misma madurez ≠ misma UX.** Cada vertical termina con el **mismo nivel de completitud** que Electrónicos, pero con **flujo propio**.

---

## 0.1 Mapa del repositorio (jun 2026)

```
REPARATECH PRO

CORE                              ✅
├── Producción                    ✅
├── Portal                        ✅
├── Inventario                    ✅
├── Finanzas                      ✅
├── Recepción                     ✅
└── Compliance                    ✅

FRAMEWORK DIAGNÓSTICO             ✅
├── DiagnosticTemplatePack
├── loadDiagnosticPack
└── GuidedDiagnosisWizard (agnóstico)

VERTICALES
├── Electrónicos                  ✅ Producto (~95%)
├── Carros                        ✅ Producto V1 (~65–70%)
├── Motos                         ✅ Producto V1 (~65–70%)
├── Bicicletas                    ✅ Producto V1 (~70%)
└── Electrodomésticos             ✅ Producto en cierre (~80%)
```

**«Descubrir oficio»** = entrevistas + síntesis + contenido pack + UX del oficio. **No** = reabrir Core ni clonar wizard de electrónicos.

---

## 0.2 Madurez estimada (% nivel producto)

Criterio: **Electrónicos ≈ 95%** = recepción especializada + diagnóstico especializado + casos similares + producción + portal + flujo completo.

**Hito jun 2026:** las cinco verticales principales están **≥ 65%** sobre Core común — ya no hay «1 madura + 4 incompletas».

| Vertical | % estimado | Tiene hoy | Falta para ≈95% |
|----------|------------|-----------|-----------------|
| **Electrónicos** | **~95%** | Todo lo anterior | Mantenimiento contenido `ele_*` |
| **Carros** | **~65–70%** | Recepción reforzada, modo rápido + diagnóstico falla, hallazgos `car_*`, prueba ruta QC | Wizard profundo por ítem, aprobación urgencia por repuesto |
| **Motos** | **~65–70%** | Recepción moto, pack `moto_*` dual, prueba manejo QC (`road_test_*`) | Refinar vs carros (menos sistemas) |
| **Bicicletas** | **~70%** | Recepción especializada, pack `bici_*`, checklist seguridad, plantillas rápidas, test ride QC, producción | Reglas finas (e-bike avanzado, integración inventario cadena/cassette) |
| **Electrodomésticos** | **~80%** | Recepción, wizard `elec_*`, domicilio, portal, producción, casos similares, **2ª visita**, **reparar/reemplazar** | Reglas finas del oficio (edad equipo, umbral reemplazo por tipo) |

Los porcentajes son **orientativos** para priorización, no métricas instrumentadas.

---

## 0.3 Flujos objetivo — misma madurez, forma distinta

### Electrónicos (referencia de completitud)

```
Recepción → Wizard → Hallazgo → Presupuesto → Portal → Reparación → Entrega
```

### Bicicletas (válido al 95% **sin** wizard largo)

```
Recepción → Checklist seguridad → Plantilla rápida → Test ride → Entrega
            (+ portal/WhatsApp si hay repuesto extra)
```

### Electrodomésticos

```
Recepción → Visita técnica → Diagnóstico → Aprobación repuesto → Segunda visita → Entrega
```

### Carros (bifurcación)

```
Mantenimiento rápido (plantilla)
        — o —
Recepción → Diagnóstico profundo → Presupuesto por ítem → Portal → Prueba ruta → Entrega
```

---

## 0.4 Ranking: velocidad hacia producto completo sobre Core existente

| Prioridad | Vertical | Por qué sube en el ranking |
|-----------|----------|----------------------------|
| *(cierre)* | **Todas ≥65%** | Refinar oficio por vertical, no abrir verticales nuevas |
| **1** | **Electrodomésticos** | ~80% — reglas finas (edad equipo, umbral reemplazo) |
| **2** | **Carros / Motos** | V2: wizard profundo, aprobación por ítem |
| **3** | **Bicicletas** | e-bike avanzado, inventario cadena/cassette |

---

## 1. El producto tiene cinco verticales, no tres perfiles

En registro de organización el taller elige un **perfil** (`electronicos`, `taller-vehiculos`, `electrodomesticos`). En **realidad operativa** el producto debe pensarse como **cinco oficios**:

| # | Vertical | Resolución hoy | Nivel producto |
|---|----------|----------------|----------------|
| 1 | Electrónicos | `profile.id: electronicos` | **Producto (~95%)** |
| 2 | Carros | `taller-vehiculos` → `carro` | **Producto V1 (~65–70%)** |
| 3 | Motos | `taller-vehiculos` → `moto` | **Producto V1 (~65–70%)** |
| 4 | Bicicletas | `taller-vehiculos` → `bici` | **Producto V1 (~70%)** |
| 5 | Electrodomésticos | `profile.id: electrodomesticos` | **Producto en cierre (~80%)** |

Cada uno difiere en:

- Recepción
- Diagnóstico
- Flujo mental del técnico
- Forma de cotizar
- Forma de aprobar

**No son variaciones cosméticas del mismo flujo.**

---

## 2. Matriz de madurez (si revisaras ReparaTech hoy)

### Electrónicos — cerca de producto terminado

| Capacidad | Estado |
|-----------|--------|
| Recepción especializada (IMEI, catálogo rico) | ✅ |
| Diagnóstico guiado (wizard `ele_*`) | ✅ |
| Casos similares | ✅ |
| Producción + timestamps | ✅ |
| Portal cliente + aprobación | ✅ |

**Referencia de madurez (~95%)** al que deben aspirar las otras verticales — **no referencia de forma** (no clonar wizard everywhere).

---

### Carros — vertical V1 (jun 2026)

| Capacidad | Estado |
|-----------|--------|
| Recepción (placa, km, combustible obligatorios + testigos) | ✅ CARROS 1.0 |
| Modo rápido (8 plantillas mantenimiento) | ✅ |
| Diagnóstico de falla (síntoma → pruebas → hallazgo) | ✅ |
| Hallazgos `car_*` | ✅ |
| Prueba de ruta QC (`road_test_*`, alerta Producción) | ✅ |
| Wizard profundo por ítem / urgencia portal | ⏳ V2 |

**Madurez ~65–70%.**

---

### Motos — vertical V1 (jun 2026)

| Capacidad | Estado |
|-----------|--------|
| Recepción (placa, km, cilindraje, combustible, transmisión, motor) | ✅ MOTO 1.0 |
| Modo rápido (8 plantillas) | ✅ recorte Carros |
| Diagnóstico falla (6 síntomas + 7 pruebas) | ✅ |
| Hallazgos `moto_*` | ✅ |
| Prueba manejo QC (`road_test_*` compartido) | ✅ |

**Madurez ~65–70%.** Hereda arquitectura dual de Carros; pack independiente largo **no aplica**.

---

### Bicicletas — vertical V1 (jun 2026)

| Capacidad | Estado |
|-----------|--------|
| Recepción (`bikeType`, rodada, freno, serie) | ✅ BICI 1.0 |
| Diagnóstico taller (checklist + plantillas, sin wizard largo) | ✅ |
| Hallazgos `bici_*` | ✅ |
| Test ride QC (`test_ride_*`, alerta Producción) | ✅ |
| Portal / estados Core | ✅ reutilizado |

**Madurez ~70%.** Patrón: velocidad operativa, no wizard tipo electrónicos.

---

### Electrodomésticos — vertical casi completa (jun 2026)

| Capacidad | Estado |
|-----------|--------|
| Recepción (`attentionMode`, domicilio/taller, serie, tipo) | ✅ |
| Diagnóstico wizard `elec_*` + casos similares | ✅ |
| Portal + aprobación remota | ✅ |
| Producción + SLA + capital retenido | ✅ |
| **Segunda visita** (`visit_*`, `second_visit_*`, alerta en Producción) | ✅ ELECTRO 2.1 |
| **Reparar vs reemplazar** (diagnóstico + portal) | ✅ ELECTRO 2.2 |
| Reglas finas (edad equipo, umbral por tipo de electro) | ⏳ |

**Madurez ~80%.** Lo que falta ya no es infraestructura — son comportamientos propios del oficio.

---

## 3. Patrones UX por vertical (no wizard universal)

La investigación confirma que **un wizard obligatorio para todos habría fallado**. La arquitectura Core + `DiagnosticTemplatePack` permite personalidad por oficio.

| Vertical | Patrón principal | Secundario | Evitar |
|----------|------------------|------------|--------|
| **Electrónicos** | Wizard guiado obligatorio | Casos similares | Forzar solo grid |
| **Carros** | **Modo rápido** (mantenimiento) | Wizard profundo (check engine, intermitente) | Wizard en cambio de aceite |
| **Motos** | Modo rápido | Wizard en eléctrico / carburación | Copiar carro sin recortar |
| **Bicicletas** | **Plantillas rápidas** + checklist seguridad | Wizard corto solo e-bike / ruido raro | Wizard largo tipo electrónicos |
| **Electrodomésticos** | Wizard ramificado por tipo | **Visita técnica** + aprobación repuesto | Ignorar `onSite` y segunda visita |

### Diagrama de flujo mental (resumen)

```
Electrónicos:     Síntoma → Checks → Hallazgo → Presupuesto → Portal

Carros:           [Rápido: plantilla]  OR  Entrevista → OBD → Prueba ruta → Ítems urgencia → Portal

Bicicletas:       Seguridad checklist → Plantilla / ajuste → Test ride → WhatsApp/portal si extra

Electrodomésticos: Visita/taller → Energía/código → LOI → Cotizar pieza → Portal → 2ª visita → Ciclo prueba
```

---

## 4. Qué aprovecha cada vertical del Core (sin tocarlo)

| Pieza Core | Electrónicos | Carros | Motos | Bici | Electro |
|------------|--------------|--------|-------|------|---------|
| Portal aprobación | Alta | **Muy alta** (por ítem) | Alta | Media (WhatsApp) | **Máxima** |
| Producción / SLA | Alta | Alta | Media | Baja (turnover rápido) | **Muy alta** |
| Esperando repuesto | Media | Alta | Media | Baja | **Máxima** |
| Timestamps / capital retenido | Alta | Alta | Media | Baja | **Máxima** |
| Casos similares | Alta | Media | Media | Media | Alta |
| Wizard framework | **Eje** | Opcional profundo | Opcional | **No eje** | **Eje ramificado** |

---

## 5. Riesgo actual (no técnico)

| Riesgo | Mitigación |
|--------|------------|
| Tratar 4 verticales como «Electrónicos con otros nombres» | Este doc + gates discovery |
| Implementar wizard universal antes de entrevistas | `enabled: false` hasta síntesis |
| Subestimar electrodomésticos comercialmente | Priorizar contenido + flujo domicilio post-discovery |
| Sobre-ingenieriar bici con wizard largo | Plantillas + checklist + test ride primero |
| Confundir «3 perfiles» con «3 productos» | Comunicación interna: **5 verticales** |

---

## 6. Orden sugerido de llevar a «nivel producto»

Basado en encaje con Core ya construido + dolor de mercado:

| Prioridad | Vertical | Por qué |
|-----------|----------|---------|
| **1** | Bicicletas | Plantillas + checklist + test ride (entrega rápida ~70%) |
| **2** | Carros | Ticket alto, aprobación por ítem, modo dual claro |
| **3** | Motos | Reutilizar estructura carros con recorte |
| *(mant.)* | Electrodomésticos | Pulir reglas del oficio; no reabrir Core |

Electrónicos **no requiere** reabrir Core; solo mantenimiento de contenido `ele_*`.

---

## 7. Definición de «nivel producto» por vertical

Una vertical está en **nivel producto** cuando:

- [ ] Recepción: campos + checklist validados con talleres reales
- [ ] Diagnóstico: patrón UX correcto implementado (wizard **o** rápido **o** híbrido)
- [ ] Contenido: síntomas, pruebas, hallazgos con IDs estables
- [ ] Cotización: plantillas + reglas de desglose del oficio
- [ ] Aprobación: portal/WhatsApp con lo que el cliente necesita ver
- [ ] QC: etapa final del oficio (test ride / prueba ruta / ciclo completo)
- [ ] 2 entrevistas documentadas en `DISCOVERY-*-SINTESIS.md`

Solo **Electrónicos** cumple la lista completa hacia ~95%. **Las cinco verticales** ya cumplen recepción + diagnóstico + QC del oficio sobre Core común (≥65%).

---

## 8. Conclusión

La arquitectura Core + packs fue correcta **porque no obliga uniformidad**.

**Decisión más importante del proceso:** nunca copiar Electrónicos; reutilizar solo Core + Framework + DiagnosticPack; el resto sale del oficio.

**Hito jun 2026 (MOTO 1.0):** ReparaTech deja de ser «1 vertical madura + 4 incompletas» y pasa a **5 verticales funcionales ≥65%** sobre el mismo Core. El trabajo siguiente es **refinar cada oficio**, no abrir verticales nuevas.

Las verticales no deben **parecerse** a Electrónicos. Deben **alcanzar su mismo nivel de madurez** con flujo propio:

- Electrónicos → wizard
- Carros → rápido + profundo
- Bicicletas → velocidad + checklist + test ride
- Electrodomésticos → wizard + visita + aprobación remota de piezas

**Ya no estamos adivinando.** Existe contenido V1 en las cinco verticales; falta **refinar reglas y UX por oficio**, no reescribir Core.

---

## Referencias

- `docs/VERTICAL-PACKS-DEFINICION.md` — IDs, recepción, hallazgos
- `docs/DISCOVERY-OPERATIVO-VERTICALES.md` — operativa detallada
- `docs/VERTICAL-ARCHITECTURE.md` — Core vs vertical en código
