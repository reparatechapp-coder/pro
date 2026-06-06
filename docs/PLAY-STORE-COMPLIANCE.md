# B4 — Compliance Play Store

**Estado:** implementado (jun 2026)

---

## URLs públicas (Hosting)

| Recurso | URL |
|---------|-----|
| Política de privacidad | `https://<host>/politica-privacidad.html` |
| Eliminar cuenta | `https://<host>/eliminar-cuenta.html` |

Archivos: `public/politica-privacidad.html`, `public/eliminar-cuenta.html`

---

## In-app

| Ubicación | Qué |
|-----------|-----|
| Login / Registro | Enlace política de privacidad |
| Ajustes → Legal y cuenta | Política, eliminar cuenta, zona de peligro |
| `AccountCompliancePanel.tsx` | UI eliminación con re-auth |

---

## Eliminación de datos

| Rol | Comportamiento |
|-----|----------------|
| **Owner** | Borra org + datos operativos + perfiles + cuenta Auth |
| **Admin/worker** | Borra solo su perfil + cuenta Auth |

Servicio: `src/services/accountDeletion.ts`  
Reglas: `firestore.rules` — delete en `profiles`, `organizations`, `team_invites`

**Antes de eliminar:** exportar CSV desde Ajustes (órdenes, clientes, inventario).

---

## Play Console — checklist

- [ ] Política de privacidad URL en ficha
- [ ] Eliminar cuenta: URL + flujo in-app
- [ ] Permisos declarados (cámara, almacenamiento si aplica)
- [ ] Clasificación de contenido
- [ ] Correo de soporte visible

---

## Deploy

```powershell
cd C:\Users\Admin\Desktop\reparatech-pro
firebase deploy --only hosting,firestore:rules
```

---

## Referencias

- `docs/SECURITY-B4-COMPLIANCE.md` — detalle técnico
- `docs/SECURITY-B3-PORTAL.md` — tokens portal
