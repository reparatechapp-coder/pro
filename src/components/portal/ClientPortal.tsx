import { useEffect, useRef, useState } from 'react';
import type { RepairOrder } from '../../types/database';
import { budgetTotals, type BudgetItem } from '../../types/diagnosis';
import { decideApproval, diagnosisFromOrder, getOrderByShareToken, recordPortalView, shortShareId } from '../../services/diagnosis';
import { electroRecommendationLabel } from '../../lib/electroVisits';
import { confirmDelivery, saveDeliveryRating } from '../../services/delivery';
import { clientStatus, getActiveProfile, lookupComponentLabel } from '../../profiles';
import { StatusStepper } from '../common/StatusStepper';
import { ChatThread } from '../chat/ChatThread';
import { ReparaTechAppBrand } from '../brand/ReparaTechAppBrand';
import { formatMoney } from '../../lib/orderMoney';

function deviceTitle(ro: RepairOrder, fallback: string): string {
  const brand = ro.device_brand ? ro.device_brand.charAt(0).toUpperCase() + ro.device_brand.slice(1) : '';
  return [brand, ro.device_model].filter(Boolean).join(' ') || fallback;
}

export function ClientPortal({ token }: { token: string }) {
  const [order, setOrder] = useState<RepairOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [rated, setRated] = useState(false);
  const [hoverStar, setHoverStar] = useState(0);
  const [portalError, setPortalError] = useState('');
  const [justDecided, setJustDecided] = useState<'aprobado' | 'rechazado' | null>(null);
  const decisionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const ro = await getOrderByShareToken(token);
        if (alive) {
          setOrder(ro);
          if (ro) void recordPortalView(token);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  async function decide(decision: 'aprobado' | 'rechazado') {
    if (!order) return;
    setBusy(true);
    setPortalError('');
    setJustDecided(null);
    try {
      const updated = await decideApproval(token, decision, reason);
      if (!updated) {
        setPortalError('No pudimos registrar tu decisión. Intenta de nuevo o escribe al taller por el chat.');
        return;
      }
      setOrder(updated);
      setJustDecided(decision);
      window.setTimeout(() => {
        decisionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    } catch {
      setPortalError('Error de conexión. Revisa tu internet e intenta otra vez.');
    } finally {
      setBusy(false);
      setShowReject(false);
    }
  }

  async function confirmReceipt() {
    if (!order) return;
    setBusy(true);
    try {
      const updated = await confirmDelivery(token, order.delivery_signer ?? '');
      if (updated) setOrder(updated);
    } finally {
      setBusy(false);
    }
  }

  async function rate(stars: number) {
    if (!order || rated) return;
    setRated(true);
    const updated = await saveDeliveryRating(token, stars);
    if (updated) setOrder(updated);
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <p className="text-sm text-slate-500">Cargando seguimiento…</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 px-4">
        <div className="max-w-sm rounded-2xl bg-white p-8 text-center shadow-lg">
          <p className="text-2xl">🔍</p>
          <h1 className="mt-2 text-lg font-bold text-slate-800">Orden no encontrada</h1>
          <p className="mt-1 text-sm text-slate-500">
            El enlace no es válido o ya expiró. Verifica el link enviado por el taller.
          </p>
        </div>
      </div>
    );
  }

  const profile = getActiveProfile();
  const diag = diagnosisFromOrder(order);
  const totals = budgetTotals(diag.budgetItems);
  const status = clientStatus(profile, order.status);
  const decided = diag.approvalStatus === 'aprobado' || diag.approvalStatus === 'rechazado';
  const repuestos = diag.budgetItems.filter((i: BudgetItem) => i.kind === 'repuesto');
  const manoObra = diag.budgetItems.filter((i: BudgetItem) => i.kind === 'mano_obra');

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="bg-slate-900 px-4 py-5 text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <ReparaTechAppBrand layout="portal" />
          <span className="text-xs text-slate-400">Orden {shortShareId(token)}</span>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 py-6">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Seguimiento de reparación</p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">{deviceTitle(order, `Tu ${profile.assetNoun}`)}</h1>
          <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>
            {status.label}
          </span>

          <div className="mt-5">
            <StatusStepper steps={profile.statusFlow} currentId={order.status} variant="client" />
          </div>

          {order.reception_video_url && (
            <a
              href={order.reception_video_url}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200"
            >
              ▶ Ver video de recepción del equipo
            </a>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">Diagnóstico</h2>
          {diag.components.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {diag.components.map((c) => (
                <li key={c} className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="text-rose-500">●</span> {lookupComponentLabel(c)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-400">Sin componentes registrados.</p>
          )}
          {diag.observations && <p className="mt-3 text-sm text-slate-500">{diag.observations}</p>}

          {diag.serviceRecommendation && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Recomendación del técnico
              </p>
              <p className="mt-1 text-sm font-bold text-amber-950">
                {electroRecommendationLabel(diag.serviceRecommendation)}
              </p>
              {diag.serviceRecommendation === 'reemplazar' && (
                <p className="mt-1 text-xs text-amber-900/80">
                  El taller sugiere evaluar la compra de un equipo nuevo en lugar de reparar.
                </p>
              )}
            </div>
          )}

          {diag.media.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Evidencia del taller</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {diag.media.map((src, i) => (
                  <a key={i} href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200">
                    <img src={src} alt={`Evidencia ${i + 1}`} className="aspect-square w-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {diag.videoUrl && (
            <a
              href={diag.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              ▶ Ver video del diagnóstico
            </a>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">Presupuesto</h2>
          <div className="mt-3 space-y-3 text-sm">
            {repuestos.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Repuestos</p>
                {repuestos.map((i) => (
                  <div key={i.id} className="flex justify-between text-slate-600">
                    <span>{i.label || 'Repuesto'}</span>
                    <span className="font-mono">{formatMoney(i.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            {manoObra.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">Mano de obra</p>
                {manoObra.map((i) => (
                  <div key={i.id} className="flex justify-between text-slate-600">
                    <span>{i.label || 'Mano de obra'}</span>
                    <span className="font-mono">{formatMoney(i.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
              <span>Total</span>
              <span className="font-mono">{formatMoney(totals.total)}</span>
            </div>
          </div>
        </section>

        {portalError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-sm font-semibold text-rose-700"
          >
            {portalError}
          </div>
        )}

        {diag.approvalStatus === 'enviado' && !decided && (
          <section className="space-y-3">
            {!showReject ? (
              <>
                <button
                  type="button"
                  onClick={() => decide('aprobado')}
                  disabled={busy}
                  className="w-full rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busy ? 'Registrando tu aprobación…' : `✓ Aprobar reparación · ${formatMoney(totals.total)}`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReject(true)}
                  disabled={busy}
                  className="w-full rounded-xl border border-rose-200 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  Rechazar presupuesto
                </button>
              </>
            ) : (
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold text-slate-700">¿Por qué rechazas el presupuesto?</p>
                <textarea
                  className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Opcional: cuéntale al taller el motivo"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReject(false)}
                    className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    onClick={() => decide('rechazado')}
                    disabled={busy}
                    className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    Confirmar rechazo
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {(diag.approvalStatus === 'aprobado' || justDecided === 'aprobado') && (
          <section
            ref={decisionRef}
            className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-6 text-center shadow-sm"
            aria-live="polite"
          >
            <p className="text-3xl" aria-hidden="true">
              ✓
            </p>
            <h2 className="mt-2 text-lg font-bold text-emerald-900">¡Presupuesto aprobado!</h2>
            <p className="mt-2 text-sm text-emerald-800">
              El taller ya fue notificado. Tu equipo pasará a <strong>reparación</strong> y te avisaremos
              cuando esté listo.
            </p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Estado actual: En reparación
            </p>
          </section>
        )}
        {(diag.approvalStatus === 'rechazado' || justDecided === 'rechazado') && (
          <section
            ref={decisionRef}
            className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-6 text-center shadow-sm"
            aria-live="polite"
          >
            <h2 className="text-lg font-bold text-rose-800">Presupuesto rechazado</h2>
            <p className="mt-2 text-sm text-rose-700">
              Hemos avisado al taller. Pueden contactarte para ajustar el presupuesto o coordinar la
              devolución del equipo.
            </p>
          </section>
        )}

        {/* Confirmación de entrega (QR) */}
        {order.status === 'listo' && !order.delivered_confirmed_at && (
          <section className="rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
              Tu equipo está listo
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-900">Confirmar recepción</h2>
            <p className="mt-1 text-sm text-slate-500">
              Al recibir tu equipo, confirma que lo recibiste <strong>a satisfacción</strong>. Con esto se
              cierra el servicio y recibirás las condiciones de garantía.
            </p>
            <button
              type="button"
              onClick={confirmReceipt}
              disabled={busy}
              className="mt-4 w-full rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              ✓ Confirmo que recibí mi equipo
            </button>
          </section>
        )}

        {order.delivered_confirmed_at && (
          <section className="rounded-2xl bg-emerald-50 p-5 text-center text-sm text-emerald-800">
            <p className="text-2xl">✅</p>
            <p className="mt-1 font-bold">Entrega confirmada</p>
            <p className="mt-1 text-emerald-700">
              Recepción registrada el{' '}
              {new Date(order.delivered_confirmed_at).toLocaleString('es-CO')}. Califica tu experiencia
              abajo (ayuda al taller a mejorar). El taller también puede enviarte las condiciones de
              garantía por WhatsApp.
            </p>
          </section>
        )}

        {/* CSAT — calificación tras la entrega */}
        {order.delivered_confirmed_at && (
          <section className="rounded-2xl bg-white p-5 text-center shadow-sm">
            {order.feedback_rating || rated ? (
              <p className="text-sm font-semibold text-slate-700">
                {'⭐'.repeat(order.feedback_rating ?? 0)} ¡Gracias por tu calificación!
              </p>
            ) : (
              <>
                <p className="text-sm font-bold text-slate-800">¿Cómo fue tu experiencia?</p>
                <p className="mt-1 text-xs text-slate-500">Tu opinión ayuda al taller a mejorar.</p>
                <div className="mt-3 flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => void rate(n)}
                      onMouseEnter={() => setHoverStar(n)}
                      onMouseLeave={() => setHoverStar(0)}
                      className={`text-3xl transition ${
                        n <= hoverStar ? 'scale-110 text-amber-400' : 'text-slate-300'
                      }`}
                      aria-label={`${n} estrellas`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* Chat con el taller */}
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800">💬 Habla con el taller</h2>
            <span className="text-[11px] text-slate-400">Respuesta en horario laboral</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Pregunta lo que necesites sobre tu {profile.assetNoun}. El taller verá tu mensaje.
          </p>
          <div className="mt-3">
            <ChatThread token={token} self="client" placeholder="Escribe al taller…" />
          </div>
        </section>

        <p className="pt-2 text-center text-xs text-slate-400">Powered by ReparaTech PRO</p>
      </main>
    </div>
  );
}
