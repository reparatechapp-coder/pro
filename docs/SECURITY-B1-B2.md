# Seguridad Firestore — B1 + B2 (2026-06-06)

## B1 — Perfiles anti-escalación

| Antes | Ahora |
|-------|-------|
| Usuario podía `update` su propio `profiles/{uid}` sin límite (incl. `role: owner`) | Solo puede cambiar `name`, `email` |
| Cualquiera podía borrar su perfil | `delete` denegado |
| Creación sin validar rol | `owner` solo si creó la org; `admin`/`worker` solo con email = auth token |
| Dueño no podía gestionar roles del equipo | Dueño puede cambiar `name`/`role` de otros miembros (no a `owner`) |

**Limitación conocida:** unirse como `admin`/`worker` valida email del token, no verifica documento `team_invites` en reglas (requeriría `invite_id` en el perfil o Cloud Function).

## B2 — RBAC en colecciones

| Rol | Leer datos org | Crear / editar | Borrar |
|-----|----------------|----------------|--------|
| `worker` | Sí | Sí | **No** |
| `admin` | Sí | Sí | Sí |
| `owner` | Sí | Sí | Sí |

**Organizaciones:** solo `admin`/`owner` pueden `update`.

**Portal cliente** (`repair_orders`, `shares` sin login): sin cambio — parches acotados de aprobación/entrega/CSAT.

## Despliegue

```bash
cd reparatech-pro
firebase deploy --only firestore:rules
```

Probar tras deploy: bootstrap nuevo usuario, aceptar invitación, worker intentando borrar orden (debe fallar).
