import { useMemo } from 'react';
import type { ServiceOrder } from '../../types/order';
import type { DiagnosisDraft } from '../../types/diagnosis';
import { newBudgetItem } from '../../services/diagnosis';
import { formatMoney } from '../../lib/orderMoney';
import {
  biciSafetyComplete,
  biciSafetyPending,
  BICI_SAFETY_CHECKLIST,
} from '../../data/diagnosticTemplates/bici';
import { templateForSymptom, type DiagnosticTemplatePack } from '../../data/diagnosticTemplates/types';

interface Props {
  order: ServiceOrder;
  diag: DiagnosisDraft;
  setDiag: React.Dispatch<React.SetStateAction<DiagnosisDraft>>;
  locked: boolean;
  pack: DiagnosticTemplatePack;
}

export function BiciWorkshopDiagnosis({ order, diag, setDiag, locked, pack }: Props) {
  const contextKey = pack.resolveContext(order);
  const safetyItems = pack.safetyChecklist ?? BICI_SAFETY_CHECKLIST;
  const safetyOk = biciSafetyComplete(diag.safetyChecksDone);
  const pendingSafety = biciSafetyPending(diag.safetyChecksDone);

  const templates = useMemo(
    () =>
      pack.symptomOrder
        .map((id) => pack.templates.find((t) => t.symptom === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
        .filter((t) => t.contextKeys.includes(contextKey) || t.contextKeys.includes('default')),
    [pack, contextKey],
  );

  const template = useMemo(
    () => (diag.symptomId ? templateForSymptom(pack, diag.symptomId, contextKey) : undefined),
    [diag.symptomId, contextKey, pack],
  );

  const findings = template?.findings ?? [];

  function toggleSafety(id: string) {
    if (locked) return;
    setDiag((p) => {
      const has = p.safetyChecksDone.includes(id);
      return {
        ...p,
        safetyChecksDone: has
          ? p.safetyChecksDone.filter((x) => x !== id)
          : [...p.safetyChecksDone, id],
      };
    });
  }

  function pickTemplate(symptomId: string, defaultBudget?: number) {
    if (locked) return;
    setDiag((p) => {
      const next = {
        ...p,
        symptomId,
        findingId: p.symptomId === symptomId ? p.findingId : null,
      };
      if (defaultBudget && defaultBudget > 0) {
        const hasLabor = p.budgetItems.some((i) => i.kind === 'mano_obra');
        if (!hasLabor) {
          next.budgetItems = [
            ...p.budgetItems,
            { ...newBudgetItem('mano_obra'), label: 'Mano de obra', amount: defaultBudget },
          ];
        }
      }
      return next;
    });
  }

  function pickFinding(id: string) {
    if (locked) return;
    setDiag((p) => ({ ...p, findingId: id }));
  }

  return (
    <div className="bici-dx space-y-4">
      <section className="bici-dx__block rt-card">
        <header className="bici-dx__head">
          <div>
            <p className="rt-eyebrow bici-dx__eyebrow">Paso 1</p>
            <h3 className="bici-dx__title">Checklist de seguridad</h3>
          </div>
          {safetyOk ? (
            <span className="bici-dx__tag bici-dx__tag--ok">Seguro para cotizar</span>
          ) : (
            <span className="bici-dx__tag bici-dx__tag--warn">Pendiente</span>
          )}
        </header>
        <p className="bici-dx__hint">
          Verifica cada punto antes de enviar el presupuesto. Si algo falla, repáralo o documenta el
          riesgo en observaciones.
        </p>
        <ul className="bici-dx__safety">
          {safetyItems.map((item) => {
            const ok = diag.safetyChecksDone.includes(item.id);
            return (
              <li key={item.id}>
                <label className="bici-dx__safety-row">
                  <input
                    type="checkbox"
                    checked={ok}
                    disabled={locked}
                    onChange={() => toggleSafety(item.id)}
                  />
                  <span>{item.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {!safetyOk && diag.safetyChecksDone.length > 0 && (
          <div className="bici-dx__alert" role="alert">
            <strong>Alerta de seguridad</strong>
            <p>
              Faltan verificar: {pendingSafety.join(', ')}. No envíes el presupuesto hasta completar
              el checklist o documentar el riesgo.
            </p>
          </div>
        )}
      </section>

      <section className="bici-dx__block rt-card">
        <header className="bici-dx__head">
          <div>
            <p className="rt-eyebrow bici-dx__eyebrow">Paso 2</p>
            <h3 className="bici-dx__title">Plantilla rápida</h3>
          </div>
          <span className="bici-dx__ctx">{pack.contextLabel(contextKey)}</span>
        </header>
        <div className="bici-dx__templates">
          {templates.map((t) => {
            const active = diag.symptomId === t.symptom;
            return (
              <button
                key={t.symptom}
                type="button"
                disabled={locked}
                className={`bici-dx__tpl${active ? ' bici-dx__tpl--on' : ''}`}
                onClick={() => pickTemplate(t.symptom, t.defaultBudget)}
              >
                <span className="bici-dx__tpl-ico" aria-hidden="true">
                  {t.icon}
                </span>
                <span className="bici-dx__tpl-body">
                  <strong>{t.label}</strong>
                  {t.defaultBudget ? (
                    <span>Ref. {formatMoney(t.defaultBudget)}</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {template && (
        <section className="bici-dx__block rt-card">
          <header className="bici-dx__head">
            <div>
              <p className="rt-eyebrow bici-dx__eyebrow">Paso 3</p>
              <h3 className="bici-dx__title">Hallazgo principal</h3>
            </div>
          </header>
          <div className="bici-dx__findings" role="radiogroup" aria-label="Hallazgo">
            {findings.map((f) => {
              const active = diag.findingId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={locked}
                  className={`bici-dx__finding${active ? ' bici-dx__finding--on' : ''}`}
                  onClick={() => pickFinding(f.id)}
                >
                  <span aria-hidden="true">{active ? '●' : '○'}</span>
                  {f.label}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

/** Bloquea envío si el checklist de seguridad no está completo. */
export function biciBlocksSend(diag: DiagnosisDraft): string | null {
  if (!biciSafetyComplete(diag.safetyChecksDone)) {
    return 'Completa el checklist de seguridad antes de enviar el presupuesto';
  }
  if (!diag.symptomId) {
    return 'Selecciona una plantilla rápida';
  }
  if (!diag.findingId) {
    return 'Registra el hallazgo principal';
  }
  return null;
}
