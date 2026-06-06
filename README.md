# ReparaTech PRO

Sistema de gestión para talleres de reparación de electrónicos (celulares, cámaras, tablets, laptops y más).

Interfaz premium con **modo oscuro/claro**, recepción rápida de equipos, plantillas, control financiero y flujo de estados — inspirada en el diseño objetivo del producto.

## MVP incluido

- Orden de servicio completa (cliente, equipo, IMEI, fallas, finanzas)
- Selector de tipo de equipo (celular, tablet, PC, otros)
- Plantillas de reparación, accesorios y marcas (vista 3 columnas)
- Tracker de estados (recibido → entregado)
- Patrón deslizable + teclado PIN
- Órdenes guardadas (localStorage)
- Panel de contabilidad básico
- Modo oscuro premium + modo claro

## Próximas fases

| Fase | Módulo |
|------|--------|
| 2 | Fotos del equipo + firma + PDF |
| 3 | WhatsApp automático (Meta API / Whapi) |
| 4 | Firebase / Supabase + multi-taller |
| 5 | Inventario de repuestos |
| 6 | IA diagnósticos por modelo |

## Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 3

## Documentación de producto

| Archivo | Contenido |
|---------|-----------|
| [docs/PRD.md](docs/PRD.md) | Objetivo, MVP, criterios de piloto |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Plan 30 días por semanas |
| [docs/DATABASE.md](docs/DATABASE.md) | Esquema PostgreSQL multiempresa |
| [docs/PLANS.md](docs/PLANS.md) | Planes SaaS (borrador) |
| [supabase/README.md](supabase/README.md) | Configurar Supabase |

## Semana 3 (implementado)

- **PDF acta de recepción** (documento legal: taller, cliente, equipo, tabla estado físico, 4 fotos, firma, cláusulas)
- **WhatsApp** vía `wa.me` — Recibido / Diagnóstico / Listo
- **Auditoría** — timeline de eventos por orden
- **Órdenes guardadas** — historial desde base de datos (fotos + firma persisten)

### Pruebas de piloto (antes de Android)

1. Orden completa → **Descargar PDF** → revisar texto, fotos y firma  
2. **WhatsApp** → comprobar mensaje y número  
3. **Órdenes guardadas** → reabrir → resumen + auditoría  
4. Crear 20 órdenes seguidas → medir tiempo (meta: **&lt; 90 s** por recepción)

## Semana 2A–2B (implementado)

- Flujo en 3 pestañas: **Datos orden** → **Recepción blindada** → **Resumen**
- Checklist con columnas (`reception_checklists` en Supabase)
- 4 fotos obligatorias (cámara tablet/móvil con `capture=environment`)
- Firma en canvas (PNG)
- **Semáforo** de recepción (verde / amarillo / rojo)
- **No finalizar** sin cliente, falla, checklist, 4 fotos y firma
- Sin PDF todavía (Semana 3)

## Semana 1 (implementado)

- Login (Supabase o **modo demo local** sin `.env`)
- **Clientes 360°**: CRUD, búsqueda teléfono/documento/nombre
- Historial de órdenes + equipos por cliente
- **Score interno** del cliente (A+ … D)
- Vincular cliente a orden («Usar en orden»)

## Desarrollo

```bash
cd reparatech-pro
npm install
cp .env.example .env   # opcional: Supabase URL + anon key
npm run dev
```

Abre [http://localhost:5174](http://localhost:5174)

**Sin `.env`:** botón «Entrar en modo demo» — datos en localStorage (incluye Juan Pérez demo).

**Con Supabase:** ejecutar `supabase/migrations/001_initial_schema.sql` en el SQL Editor.

## Modelo de negocio sugerido

| Plan | Precio | Incluye |
|------|--------|---------|
| Básico | $10/mes | 1 técnico, 100 órdenes/mes |
| Pro | $25/mes | WhatsApp, PDF, fotos, 3 usuarios |
| Enterprise | $80/mes | Multi-sucursal, DIAN, API |

## Licencia

Privado — proyecto demo ReparaTech PRO.
