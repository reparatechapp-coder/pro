# Supabase — ReparaTech PRO

## 1. Crear proyecto

1. [supabase.com](https://supabase.com) → New project  
2. Guarda **Project URL** y **anon public key**

## 2. Ejecutar migración

SQL Editor → pegar y ejecutar:

`migrations/001_initial_schema.sql`

## 3. Auth

Authentication → Providers → Email habilitado.

Opcional: desactivar “Confirm email” en desarrollo.

## 4. Storage

Storage → New bucket:

- **Name:** `order-photos`
- **Public:** false (signed URLs después)

Políticas de storage (ejemplo path: `{org_id}/{order_id}/file.jpg`) — configurar en Semana 2.

## 5. Variables en la app

Copia `.env.example` → `.env`:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbG...
```

```bash
npm run dev
```

## 6. Sin Supabase (desarrollo local)

Si no hay `.env`, la app usa **modo local** (localStorage) con la misma UI de clientes y login demo.

## 7. Primer usuario

1. Registrarse en la app (pantalla login)  
2. El trigger `handle_new_user` crea organización + perfil `owner`  
3. Ir a **Clientes** y crear el primero
