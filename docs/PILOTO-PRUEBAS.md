# Pruebas de piloto — ReparaTech PRO (web)

**Meta:** recepcionista recibe un equipo en **menos de 90 segundos** y genera acta profesional.

## Prueba 1 — Orden completa + PDF

1. Clientes → `3001234567` → Usar en orden  
2. Datos → falla → Continuar a recepción  
3. Checklist + 4 fotos + firma → Finalizar recepción  
4. Resumen → **Descargar PDF**

Verificar en el PDF:

- [ ] Datos del taller (NIT, teléfono)  
- [ ] Cliente y equipo  
- [ ] Tabla estado físico  
- [ ] 4 fotos legibles (no cortadas)  
- [ ] Firma del cliente  
- [ ] Cláusulas al final  

## Prueba 2 — WhatsApp

- [ ] Botón «Equipo recibido» abre WhatsApp con mensaje correcto  
- [ ] Número en formato Colombia (57…)  
- [ ] Evento `WHATSAPP_SENT` en auditoría  

## Prueba 3 — Orden histórica

- [ ] Órdenes guardadas → abrir orden  
- [ ] Fotos y firma siguen visibles  
- [ ] Timeline con eventos  

## Prueba 4 — Estrés (20 órdenes)

- [ ] 20 recepciones seguidas sin bloqueo  
- [ ] Tiempo promedio por recepción anotado  
- [ ] Tamaño PDF razonable (fotos comprimidas)  

## Ampliado (regresión completa)

Usar **[QA-COMERCIAL.md](./QA-COMERCIAL.md)** para piloto con todas las fases A–G.

## APK (F49)

Ver **[ANDROID-APK.md](./ANDROID-APK.md)** y **[PLAN-TRABAJO.md](./PLAN-TRABAJO.md)** Sprint 1.

## No hacer aún

- API oficial WhatsApp (Cloud API)  
- Play Store release sin keystore  
