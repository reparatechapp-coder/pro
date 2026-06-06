# Portal B2B corporativo (F27)

Cuentas empresariales con enlace público para que el cliente corporativo vea órdenes agregadas de todos sus contactos vinculados.

## Flujo

1. **Clientes → Empresas B2B:** crear cuenta (nombre, NIT, contacto, notas). Se genera `portal_token` automáticamente.
2. Copiar enlace del portal (`#/b2b/<token>`) o vincular clientes existentes desde el panel.
3. Al crear/editar un cliente en **Personas**, opcionalmente asignar **Empresa B2B**.
4. El portal lista órdenes de todos los clientes con `corporate_account_id` igual a esa cuenta (sin filtro de sucursal).

## URL pública

```
https://tu-dominio/index.html#/b2b/<portal_token>
```

Misma convención que `#/kb` y `#/s/<token>`: no requiere login.

## Datos

| Colección / clave | Campos clave |
|-------------------|--------------|
| `corporate_accounts` | Gestión en taller (autenticado) |
| `b2b_portals/{portal_token}` | **Snapshot público** (órdenes agregadas, totales) — igual filosofía que `shares/{token}` |
| `customers` | `corporate_account_id` (opcional) |

Con Firebase, el visitante del portal **no** consulta `customers` ni `repair_orders` directamente: lee `b2b_portals/{token}`. El taller publica el snapshot con `refreshB2bPortalSnapshot`:

| Disparador | Cuándo |
|------------|--------|
| Automático | Crear/editar cuenta B2B, vincular cliente, cambiar estado/diagnóstico/cobro de órdenes de clientes corporativos (~900 ms debounce) |
| Manual | Botón **Actualizar portal** en la tarjeta de cada empresa (Clientes → Empresas B2B) |

Local sin Firebase: `localStorage` `reparatech-corporate-<orgId>` y cálculo en vivo.

## Export

Desde el portal: **Estado de cuenta CSV** (órdenes, montos, estados).

## Código

- `src/services/corporateAccounts.ts` — CRUD, `loadB2bPortalData`, CSV
- `src/components/portal/B2bPortalView.tsx` — vista pública
- `src/components/customers/CorporateAccountsPanel.tsx` — gestión en taller
- `src/App.tsx` — ruta hash `#/b2b/`
