# DATABASE — ReparaTech PRO

PostgreSQL vía **Supabase**. Multiempresa desde día 1: todas las tablas de negocio llevan `organization_id` (directo o vía join).

---

## Diagrama lógico

```
organizations
    ├── profiles (auth.users)
    ├── customers
    │       └── devices
    ├── repair_orders ──┬── reception_checklists (columnas, no JSON)
    │                   ├── order_events
    │                   ├── order_photos
    │                   └── signatures
    └── (futuro) inventory_items, order_parts
```

---

## Tablas

### `organizations`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | `gen_random_uuid()` |
| name | text | Nombre del taller |
| plan | text | `basic` \| `pro` \| `workshop` \| `network` |
| created_at | timestamptz | |

### `profiles`

Vincula `auth.users` al taller.

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | = `auth.users.id` |
| organization_id | uuid FK | |
| name | text | |
| email | text | |
| role | text | `owner` \| `reception` \| `tech` \| `viewer` |
| created_at | timestamptz | |

### `customers`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| name | text | |
| document | text | CC / NIT |
| phone | text | Normalizar dígitos para búsqueda |
| email | text | |
| address | text | |
| notes | text | Interno |
| created_at | timestamptz | |
| updated_at | timestamptz | |

Índices: `(organization_id, phone)`, `(organization_id, document)`, búsqueda `name` con `ilike`.

### `devices`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| customer_id | uuid FK | |
| brand | text | |
| model | text | |
| imei | text | |
| serial | text | |
| device_type | text | `celular` \| `tablet` \| `pc` \| `otros` |
| created_at | timestamptz | |

### `repair_orders`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| customer_id | uuid FK | |
| device_id | uuid FK | nullable |
| order_number | text | Ej. `00042` único por org |
| status | text | Ver estados abajo |
| failure_reported | text | |
| repair_description | text | |
| physical_state | text | |
| observations | text | |
| estimated_cost | numeric | |
| deposit | numeric | |
| payment_method | text | |
| reception_checklist | jsonb | Checklist Semana 2 |
| created_at | timestamptz | |
| updated_at | timestamptz | |
| closed_at | timestamptz | nullable |

**Estados (`status`):**

```
recepcion
diagnostico
esperando_aprobacion
esperando_repuesto
en_reparacion
control_calidad
listo
entregado
```

### `reception_checklists` (Semana 2)

Una fila por orden. Columnas explícitas para estadísticas (ej. pantallas rotas).

| Columna | Tipo | Valores |
|---------|------|---------|
| screen_condition | text | `perfecta` \| `rayada` \| `rota` |
| frame_condition | text | `perfecto` \| `golpeado` \| `roto` |
| back_condition | text | `perfecta` \| `rayada` \| `rota` |
| buttons_ok … fingerprint_ok | boolean | Funciones OK |
| notes | text | |

Migración: `002_reception_checklists.sql`

`repair_orders.reception_completed_at` — timestamp al finalizar recepción.

### `order_events` (auditoría)

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| order_id | uuid FK | |
| user_id | uuid FK | nullable (sistema) |
| event_type | text | Ver tipos abajo |
| description | text | |
| metadata | jsonb | Payload extra |
| created_at | timestamptz | |

**`event_type`:**

| Tipo | Uso |
|------|-----|
| `ORDER_CREATED` | Alta de orden |
| `STATUS_CHANGED` | `{ from, to }` en metadata |
| `PHOTO_ADDED` | `{ photo_type }` |
| `PDF_GENERATED` | URL o path |
| `WHATSAPP_SENT` | `{ template }` |
| `SIGNATURE_CAPTURED` | |
| `CUSTOMER_LINKED` | |

### `order_photos`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| order_id | uuid FK | |
| photo_type | text | Ver tipos |
| storage_path | text | Bucket Supabase |
| created_at | timestamptz | |

**`photo_type`:** `front` \| `back` \| `left` \| `right` \| `damage` \| `accessory` \| `imei`

### `signatures`

| Columna | Tipo | Notas |
|---------|------|-------|
| id | uuid PK | |
| organization_id | uuid FK | |
| order_id | uuid FK | |
| storage_path | text | PNG |
| signed_at | timestamptz | |
| signer_name | text | |
| metadata | jsonb | IP, user-agent (GPS opcional después) |

---

## Score del cliente (interno)

No visible al cliente final. Calculado al leer o cacheado en vista.

| Señal | Efecto |
|-------|--------|
| Órdenes completadas | + |
| Garantías reclamadas | − |
| Equipos no recogidos | −− |
| Cancelaciones | − |

Grados: `A+`, `A`, `B`, `C`, `D` (ver `src/lib/customerScore.ts`).

---

## Row Level Security (RLS)

Regla base: el usuario solo ve filas donde `organization_id` = perfil del usuario autenticado.

```sql
-- Ejemplo customers
organization_id IN (
  SELECT organization_id FROM profiles WHERE id = auth.uid()
)
```

Storage: paths `{organization_id}/{order_id}/{filename}`.

---

## Migración

SQL inicial: [`../supabase/migrations/001_initial_schema.sql`](../supabase/migrations/001_initial_schema.sql)

Setup: [`../supabase/README.md`](../supabase/README.md)
