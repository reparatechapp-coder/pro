import { useEffect, useMemo, useState } from 'react';
import type { ServiceOrder } from '../../types/order';
import type { DiagnosisDraft } from '../../types/diagnosis';
import type { DiagnosisConfidence, DiagnosticTemplatePack } from '../../data/diagnosticTemplates/types';
import { templateForSymptom } from '../../data/diagnosticTemplates/types';
import { buildSimilarCases } from '../../lib/similarCases';
import { listOrgRepairOrders } from '../../services/orders';
import { formatMoney } from '../../lib/orderMoney';
import type { RepairOrder } from '../../types/database';

const CONFIDENCE_OPTIONS: DiagnosisConfidence[] = [25, 50, 75, 100];

const STEPS_DEFAULT = [
  { id: 1, label: 'Síntoma' },
  { id: 2, label: 'Pruebas' },
  { id: 3, label: 'Hallazgo' },
  { id: 4, label: 'Similares' },
] as const;

interface Props {
  order: ServiceOrder;
  orgId: string;
  diag: DiagnosisDraft;
  setDiag: React.Dispatch<React.SetStateAction<DiagnosisDraft>>;
  locked: boolean;
  pack: DiagnosticTemplatePack;
}

export function GuidedDiagnosisWizard({ order, orgId, diag, setDiag, locked, pack }: Props) {
  const contextKey = pack.resolveContext(order);
  const onSite = Boolean(pack.supportsOnSite && pack.resolveOnSite?.(order));
  const copy = pack.wizardCopy;
  const steps = copy?.steps ?? STEPS_DEFAULT;
  const [step, setStep] = useState(1);
  const [history, setHistory] = useState<RepairOrder[]>([]);

  useEffect(() => {
    if (!orgId) return;
    let alive = true;
    void listOrgRepairOrders(orgId).then((rows) => {
      if (alive) setHistory(rows);
    });
    return () => {
      alive = false;
    };
  }, [orgId]);

  const template = useMemo(
    () => (diag.symptomId ? templateForSymptom(pack, diag.symptomId, contextKey) : undefined),
    [diag.symptomId, contextKey, pack],
  );

  const activeChecks = useMemo(() => {
    if (!template) return [];
    const base = template.checks;
    if (onSite && template.checksOnSite?.length) {
      return [...base, ...template.checksOnSite];
    }
    return base;
  }, [template, onSite]);

  const similar = useMemo(() => {
    if (!diag.symptomId) {
      return { total: 0, distribution: [], avgMinutes: null, avgCost: null };
    }
    return buildSimilarCases(history, pack, {
      symptomId: diag.symptomId,
      contextKey,
      brand: order.brand,
      model: order.model,
    });
  }, [history, diag.symptomId, contextKey, pack, order.brand, order.model]);

  function pickSymptom(id: string) {
    if (locked) return;
    setDiag((p) => ({
      ...p,
      symptomId: id,
      checksDone: p.symptomId === id ? p.checksDone : [],
      findingId: p.symptomId === id ? p.findingId : null,
      confidence: p.symptomId === id ? p.confidence : null,
    }));
    setStep(2);
  }

  function toggleCheck(label: string) {
    if (locked) return;
    setDiag((p) => ({
      ...p,
      checksDone: p.checksDone.includes(label)
        ? p.checksDone.filter((c) => c !== label)
        : [...p.checksDone, label],
    }));
  }

  function pickFinding(id: string) {
    if (locked) return;
    setDiag((p) => {
      const isOther = id === 'otro' || id === 'elec_otro';
      const components =
        id && !isOther
          ? [...new Set([...p.components.filter((c) => c !== p.findingId), id])]
          : p.components;
      return { ...p, findingId: id, components };
    });
  }

  function pickConfidence(level: DiagnosisConfidence) {
    if (locked) return;
    setDiag((p) => ({ ...p, confidence: level }));
  }

  const canAdvanceFromFinding = Boolean(diag.findingId && diag.confidence);

  return (
    <section className="guided-dx rt-card">
      <header className="guided-dx__head">
        <div>
          <p className="rt-eyebrow guided-dx__eyebrow">{pack.eyebrow}</p>
          <h2 className="guided-dx__title">{pack.title}</h2>
          <p className="guided-dx__sub">
            {pack.contextLabel(contextKey)} · {order.brand} {order.model}
            {pack.supportsOnSite && (
              <span className={`guided-dx__loc${onSite ? ' guided-dx__loc--site' : ''}`}>
                {' '}
                · {onSite ? copy?.onSiteBadge ?? 'Domicilio' : copy?.inShopBadge ?? 'Taller'}
              </span>
            )}
          </p>
        </div>
        <label className="guided-dx__tech">
          <span className="guided-dx__tech-lbl">Técnico</span>
          <input
            className="rt-input guided-dx__tech-in"
            value={diag.technician}
            onChange={(e) => setDiag((p) => ({ ...p, technician: e.target.value }))}
            placeholder="Nombre"
            disabled={locked}
          />
        </label>
      </header>

      <nav className="guided-dx__steps" aria-label="Pasos del diagnóstico">
        {steps.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`guided-dx__step${step === s.id ? ' guided-dx__step--on' : ''}${step > s.id ? ' guided-dx__step--done' : ''}`}
            onClick={() => setStep(s.id)}
          >
            <span className="guided-dx__step-num">{s.id}</span>
            <span className="guided-dx__step-lbl">{s.label}</span>
          </button>
        ))}
      </nav>

      {step === 1 && (
        <div className="guided-dx__panel">
          <h3 className="guided-dx__panel-title">{copy?.symptomTitle ?? '¿Cuál es el síntoma principal?'}</h3>
          <p className="guided-dx__hint">
            {copy?.symptomHint ?? 'Selecciona uno. Puedes cambiarlo antes de enviar el presupuesto.'}
          </p>
          <div className="guided-dx__symptoms">
            {pack.symptomOrder.map((sid) => {
              const meta = pack.templates.find((t) => t.symptom === sid);
              if (!meta || !meta.contextKeys.includes(contextKey)) return null;
              const active = diag.symptomId === sid;
              return (
                <button
                  key={sid}
                  type="button"
                  disabled={locked}
                  className={`guided-dx__symptom${active ? ' guided-dx__symptom--on' : ''}`}
                  onClick={() => pickSymptom(sid)}
                >
                  <span className="guided-dx__symptom-ico" aria-hidden="true">
                    {meta.icon}
                  </span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
          {diag.symptomId && (
            <button type="button" className="guided-dx__next" onClick={() => setStep(2)}>
              Continuar a pruebas →
            </button>
          )}
        </div>
      )}

      {step === 2 && template && (
        <div className="guided-dx__panel">
          <h3 className="guided-dx__panel-title">
            {copy?.checksTitlePrefix ?? 'Pruebas recomendadas'} — {template.label}
          </h3>
          <p className="guided-dx__hint">
            {copy?.checksHint ?? 'Marca las que ya realizaste. No es obligatorio completar todas.'}
          </p>
          <ul className="guided-dx__checks">
            {activeChecks.map((label) => {
              const on = diag.checksDone.includes(label);
              return (
                <li key={label}>
                  <button
                    type="button"
                    disabled={locked}
                    className={`guided-dx__check${on ? ' guided-dx__check--on' : ''}`}
                    onClick={() => toggleCheck(label)}
                  >
                    <span className="guided-dx__check-box" aria-hidden="true">
                      {on ? '✓' : ''}
                    </span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="guided-dx__nav-row">
            <button type="button" className="guided-dx__back" onClick={() => setStep(1)}>
              ← Síntoma
            </button>
            <button type="button" className="guided-dx__next" onClick={() => setStep(3)}>
              Hallazgo →
            </button>
          </div>
        </div>
      )}

      {step === 3 && template && (
        <div className="guided-dx__panel">
          <h3 className="guided-dx__panel-title">{copy?.findingTitle ?? 'Hallazgo principal'}</h3>
          <p className="guided-dx__hint">{copy?.findingHint ?? '¿Qué encontraste tras las pruebas?'}</p>
          <div className="guided-dx__findings">
            {template.findings.map((f) => (
              <label key={f.id} className={`guided-dx__finding${diag.findingId === f.id ? ' guided-dx__finding--on' : ''}`}>
                <input
                  type="radio"
                  name="finding"
                  checked={diag.findingId === f.id}
                  disabled={locked}
                  onChange={() => pickFinding(f.id)}
                />
                <span>{f.label}</span>
              </label>
            ))}
          </div>
          <p className="guided-dx__panel-title guided-dx__panel-title--sub">
            {copy?.confidenceTitle ?? 'Nivel de confianza'}
          </p>
          <div className="guided-dx__confidence">
            {CONFIDENCE_OPTIONS.map((level) => (
              <button
                key={level}
                type="button"
                disabled={locked}
                className={`guided-dx__conf-btn${diag.confidence === level ? ' guided-dx__conf-btn--on' : ''}`}
                onClick={() => pickConfidence(level)}
              >
                {level}%
              </button>
            ))}
          </div>
          <div className="guided-dx__nav-row">
            <button type="button" className="guided-dx__back" onClick={() => setStep(2)}>
              ← Pruebas
            </button>
            <button
              type="button"
              className="guided-dx__next"
              disabled={!canAdvanceFromFinding}
              onClick={() => setStep(4)}
            >
              Casos similares →
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="guided-dx__panel">
          <h3 className="guided-dx__panel-title">{copy?.similarTitle ?? 'Casos similares en tu taller'}</h3>
          <p className="guided-dx__hint">{copy?.similarHint ?? 'Datos históricos — no IA generativa.'}</p>
          {!diag.symptomId ? (
            <p className="guided-dx__empty">Selecciona un síntoma primero.</p>
          ) : similar.total < 3 ? (
            <p className="guided-dx__empty">
              Aún no hay suficientes casos cerrados con este síntoma (mín. 3). Completa hallazgos en
              órdenes entregadas para construir historial.
            </p>
          ) : (
            <>
              <p className="guided-dx__similar-count">
                <strong>{similar.total}</strong> casos similares
              </p>
              <ul className="guided-dx__dist">
                {similar.distribution.map((row) => (
                  <li key={row.findingId} className="guided-dx__dist-row">
                    <span className="guided-dx__dist-pct">{row.pct}%</span>
                    <span className="guided-dx__dist-lbl">{row.label}</span>
                    <span className="guided-dx__dist-bar-wrap">
                      <span className="guided-dx__dist-bar" style={{ width: `${row.pct}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="guided-dx__avg">
                {similar.avgMinutes != null && (
                  <div>
                    <span className="guided-dx__avg-lbl">Tiempo promedio</span>
                    <span className="guided-dx__avg-val">{similar.avgMinutes} min</span>
                  </div>
                )}
                {similar.avgCost != null && (
                  <div>
                    <span className="guided-dx__avg-lbl">Costo promedio</span>
                    <span className="guided-dx__avg-val">{formatMoney(similar.avgCost)}</span>
                  </div>
                )}
              </div>
            </>
          )}
          <div className="guided-dx__nav-row">
            <button type="button" className="guided-dx__back" onClick={() => setStep(3)}>
              ← Hallazgo
            </button>
            <p className="guided-dx__budget-hint">Continúa con el presupuesto abajo ↓</p>
          </div>
        </div>
      )}
    </section>
  );
}
