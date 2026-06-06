# Roles (F30) y moneda (F29)

## Moneda (F29)

**Mi taller → Moneda e impuestos**

- Monedas: COP, USD, MXN, PEN, CLP, ARS, BRL.
- El IVA % es solo referencia visual (no facturación electrónica).
- Tras guardar, toda la app usa `Intl` con la moneda elegida (tablero, caja, WA, PDF).

## Roles (F30)

| Rol | Tablero | Panel | Clientes | Dinero | Inventario | Órdenes | Métricas | Móvil | Mi taller |
|-----|---------|-------|----------|--------|------------|---------|----------|-------|-----------|
| owner | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| reception | ✓ | — | ✓ | — | ✓ | ✓ | — | ✓ | — |
| tech | ✓ | — | — | — | ✓ | ✓ | — | — | — |
| viewer | ✓ | ✓ | — | — | — | ✓ | — | — | — |

El rol viene del perfil Firebase (`profiles.role`). Demo local = **owner**.

Para probar otro rol en Firebase, edita el documento `profiles/{uid}` y recarga la app.
