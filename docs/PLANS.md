# PLANS — ReparaTech PRO (borrador)

**Nota:** Precios y límites finales se ajustan **después** de 3 talleres en piloto diario. Este documento fija la **arquitectura de planes** para no rehacer la BD.

---

## Piloto (ahora)

| Item | Valor |
|------|-------|
| Precio | Gratis o simbólico |
| Objetivo | Recepción + evidencia + WhatsApp manual |
| Métrica | PDF + fotos en ≥ 80% órdenes |

**Pitch:** recepción con evidencia fotográfica, firma y WhatsApp para evitar reclamos.

---

## Planes previstos (post-piloto)

| Plan | USD/mes (ref.) | Usuarios | Órdenes/mes | Highlights |
|------|----------------|----------|-------------|------------|
| **basic** | ~12 | 1 | 80 | Orden + clientes, PDF simple |
| **pro** | ~28 | 3 | ∞ | Recepción blindada, fotos, firma, WhatsApp, auditoría |
| **workshop** | ~55 | 8 | ∞ | + inventario, QC, garantías, dashboard |
| **network** | ~90/sucursal | ∞ | ∞ | Multisucursal (futuro) |

Campo en BD: `organizations.plan` = `basic` | `pro` | `workshop` | `network`.

---

## Enforcement (futuro)

- Contador `orders_this_month` por `organization_id`
- Feature flags por plan en frontend + RPC Supabase
- No bloquear desarrollo del piloto con límites estrictos

---

## Qué NO negociar en Pro

1. Acta PDF con fotos + firma  
2. Historial por teléfono  
3. Auditoría de estados  
