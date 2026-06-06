# Contratos de mantenimiento recurrente (F38)

Planes de servicio periódico vinculados a un **cliente** y opcionalmente a un **equipo** (`device_id`).

## Dónde configurarlo

**Mi taller** (solo rol **dueño**) → sección **Contratos de mantenimiento**.

## Funciones

| Acción | Descripción |
|--------|-------------|
| Crear contrato | Cliente, plan, intervalo, tarifa referencia, próxima visita |
| Registrar visita | Marca visita hoy y calcula la siguiente `next_due_date` |
| WA recordatorio | Abre WhatsApp con mensaje de cita programada |
| Pausar / reanudar | Cambia `status` sin borrar historial |
| Filtros | Todos · Por vencer (14 d) · Vencidos |

## Intervalos

Mensual, bimestral, trimestral, semestral, anual o **personalizado** (N días).

## Estados

- **active** — vigente
- **paused** — pausado manualmente
- **expired** — fin de contrato, visitas agotadas o fecha `end_date` pasada
- **cancelled** — cancelado

«En taller» no aplica aquí; el tablero muestra un aviso si hay contratos por vencer en 14 días.

## Datos

Colección / clave local: `maintenance_contracts` / `reparatech-maintenance-<orgId>`.

## Código

- `src/types/maintenance.ts`
- `src/services/maintenanceContracts.ts`
- `src/lib/maintenanceSchedule.ts`
- `src/components/maintenance/MaintenanceContractsPanel.tsx`
