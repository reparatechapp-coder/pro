# Gestión de activos / ciclo de vida (F34)

Registro unificado de **equipos de clientes** (colección `devices`) con estado de ciclo de vida, garantía y línea de tiempo de órdenes.

## Menú

**Activos** en la barra principal (dueño, recepción, técnico y solo lectura).

## Estados

| Estado | Significado |
|--------|-------------|
| En uso | Equipo activo del cliente (por defecto) |
| En taller | Calculado: hay orden abierta vinculada al `device_id` |
| En garantía | Registrado manualmente o `warranty_until` vigente |
| Retirado / Desechado | Baja manual del activo |

«En taller» no se guarda en base de datos; se deriva de órdenes no entregadas.

## Campos por equipo

- `asset_tag` — etiqueta interna del taller (ej. ACT-001)
- `lifecycle_status` — estado persistido (excepto `in_service`)
- `warranty_until` — fecha ISO de fin de garantía
- `lifecycle_notes` — notas del activo

Los equipos se crean en **Clientes → ficha → Equipos**; en **Activos** se consultan y actualizan todos a la vez.

## Historial

Por `device_id` más coincidencia de **IMEI/serie** en órdenes (`listDeviceHistory`), igual que el historial clínico del diagnóstico.

## Código

- `src/types/asset.ts`
- `src/services/assets.ts`
- `src/components/assets/AssetsView.tsx`
- `src/lib/assetLifecycle.ts`
