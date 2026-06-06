# Multi-sucursal (F10)

## Uso

1. **Mi taller → Sucursales** (solo dueño): crea sedes con nombre y código.
2. **Cabecera**: selector de sucursal activa (nuevas órdenes se guardan con esa `branch_id`).
3. **Dueño**: segundo selector «Esta sede» / «Todas» para filtrar tablero, panel y listados que usan `listOrgRepairOrders`.

## Datos

- Colección Firestore: `workshop_branches`
- Campo en orden: `repair_orders.branch_id`
- Demo local: `localStorage` `reparatech-branches-{orgId}`

## Migración

Órdenes sin `branch_id` aparecen en cualquier filtro de sede hasta que se reasignen al guardar.
