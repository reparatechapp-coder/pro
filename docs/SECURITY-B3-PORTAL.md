# B3 — Seguridad del Portal Cliente

**Estado:** implementado (jun 2026).  
**Alcance:** tokens de `shares/{token}`, URL pública, aprobaciones, telemetría.

---

## B3.1 — Auditoría del flujo

### Flujo end-to-end

```
Taller                          Firestore                    Cliente
──────                          ─────────                    ───────
sendDiagnosisToClient()  ──►  repair_orders.share_token
                         ──►  shares/{token}  (snapshot)  ──►  #/s/{token}
                                                         ──►  ClientPortal
decideApproval()         ◄──  applySharePatch()  ◄──      Aprobar / Rechazar
recordPortalView()       ◄──  portal_opened_at   ◄──      Primera visita
rotateShareToken()       ──►  revoca shares/{old} + nuevo token
```

### `makeShareToken()` — antes vs ahora

| Pregunta | Antes (pre-B3) | Ahora (B3) |
|----------|----------------|------------|
| ¿Cómo se genera? | `Math.random().toString(36).slice(2,6)` | `crypto.getRandomValues(16 bytes)` → base64url |
| ¿Entropía? | ~21 bits (4 chars base36) | **128 bits** en el sufijo |
| ¿Adivinable? | Sí, brute-force factible | No con uso razonable |
| ¿Formato? | `RTP12345-ABCD` | `RTP00012345-{22+ chars}` |
| Legacy | — | Tokens viejos siguen válidos hasta rotación |

**Código:** `src/lib/shareToken.ts`

### `portalUrl(token)`

- Construye: `{origin}{pathname}#/s/{token}`
- No expone secretos adicionales; el token **es** el secreto.
- El hash `#/s/` evita enviar el token al servidor de hosting (solo cliente).

**Código:** `src/services/whatsapp.ts`

### `applySharePatch(token, patch)`

- Lee `shares/{token}` → valida que no esté `share_revoked`.
- Escribe en `shares/{token}` y, si hay sesión staff, en `repair_orders`.
- Cliente anónimo: solo campos allowlist en reglas Firestore.
- Fusiona timestamps de etapa si cambia `status`.

**Código:** `src/lib/shareSync.ts`

### Preguntas de seguridad

| Pregunta | Respuesta |
|----------|-----------|
| ¿Expira? | **No automáticamente.** Rotación manual invalida el anterior. |
| ¿Se reutiliza? | **Sí** entre envíos hasta «Regenerar enlace». |
| ¿Se invalida al cerrar orden? | **No.** Tras `entregado` el portal sigue para CSAT y confirmación de entrega; aprobación ya no aplica (UI + estado). |
| ¿Rotación? | **Sí** — botón «Regenerar» en Diagnóstico; marca `share_revoked` en doc viejo. |
| ¿Validación de formato? | `isValidShareTokenFormat()` rechita tokens malformados antes de leer Firestore. |

---

## B3.2 — Token seguro

```typescript
// src/lib/shareToken.ts
crypto.getRandomValues(new Uint8Array(16)); // 128 bits
```

- **Prohibido** en código nuevo: `Math.random()` para tokens.
- `crypto.randomUUID()` es alternativa válida; elegimos base64url compacto en sufijo.

---

## B3.3 — Rotación

**Función:** `rotateShareToken(order, orgId, userId)` en `src/services/portalShare.ts`

1. Genera token B3 nuevo.
2. Marca `shares/{oldToken}` con `share_revoked: true`.
3. Actualiza `repair_orders.share_token` + `share_token_rotated_at`.
4. Publica snapshot en `shares/{newToken}`.
5. Registra evento de auditoría.

**UI:** Diagnóstico → Portal del cliente → **Regenerar**

**Reenviar WhatsApp** sin regenerar mantiene el mismo enlace (comportamiento esperado).

---

## B3.4 — Telemetría portal

Campos en `repair_orders` / `shares/{token}`:

| Campo | Cuándo |
|-------|--------|
| `portal_opened_at` | Primera carga exitosa del portal |
| `portal_last_opened_at` | Cada visita |
| `portal_approved_at` | Cliente aprueba desde portal |
| `portal_rejected_at` | Cliente rechaza desde portal |
| `share_token_created_at` | Primer token emitido |
| `share_token_rotated_at` | Última rotación |

**Métricas futuras (Producción / benchmarks):**

- Tiempo diagnóstico → apertura portal: `portal_opened_at - diagnosis_sent_at`
- Tiempo apertura → aprobación: `portal_approved_at - portal_opened_at`
- Tasa de apertura: órdenes con `portal_opened_at` / presupuestos enviados

---

## Reglas Firestore (`shares/{token}`)

**Cliente anónimo** puede actualizar solo:

- Aprobación / rechazo / entrega / CSAT
- Telemetría portal (`portal_opened_at`, `portal_last_opened_at`, …)
- Timestamps de etapa (sync desde portal)

**Staff** puede crear, leer y rotar (revocar) documentos.

---

## Deploy

Tras cambios en reglas:

```powershell
cd C:\Users\Admin\Desktop\reparatech-pro
firebase deploy --only firestore:rules
```

---

## Migración de tokens legacy

Órdenes con `RTP12345-ABCD` (4 chars) siguen funcionando.

**Recomendación:** usar «Regenerar enlace» en órdenes activas sensibles o tras filtración.

---

## Referencias

| Archivo | Rol |
|---------|-----|
| `src/lib/shareToken.ts` | Generación + validación |
| `src/services/portalShare.ts` | CRUD portal, rotación, telemetría |
| `src/lib/shareSync.ts` | Patch bidireccional shares ↔ orders |
| `src/services/diagnosis.ts` | Envío presupuesto, decideApproval |
| `src/components/portal/ClientPortal.tsx` | UI pública + recordPortalView |
| `firestore.rules` | Allowlist campos anónimos |

---

## Pendiente (fuera B3)

- **B4** — Privacidad + eliminación de cuenta (Play Store)
- UI Producción con KPIs de portal (apertura / tiempo hasta aprobar)
- Expiración automática opcional por política (ej. 90 días post-entrega)
