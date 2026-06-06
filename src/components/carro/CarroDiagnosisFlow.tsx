import { useEffect, useMemo } from 'react';
import type { ServiceOrder } from '../../types/order';
import type { DiagnosisDraft } from '../../types/diagnosis';
import { newBudgetItem } from '../../services/diagnosis';
import { formatMoney } from '../../lib/orderMoney';
import { suggestDualMode, isDualQuickTemplate } from '../../lib/dualDiagnosisMode';
import { templateForSymptom, type DiagnosticTemplatePack } from '../../data/diagnosticTemplates/types';

interface Props {
  order: ServiceOrder;
  diag: DiagnosisDraft;
  setDiag: React.Dispatch<React.SetStateAction<DiagnosisDraft>>;
  locked: boolean;
  pack: DiagnosticTemplatePack;
}

export function CarroDiagnosisFlow({ order, diag, setDiag, locked, pack }: Props) {
  const contextKey = pack.resolveContext(order);
  const mode = diag.carMode ?? suggestDualMode(pack, diag.symptomId, order.declaredFault);

  useEffect(() => {
    if (diag.carMode) return;
    setDiag((p) => ({ ...p, carMode: suggestDualMode(pack, p.symptomId, order.declaredFault) }));
  }, [diag.carMode, diag.symptomId, order.declaredFault, pack, setDiag]);

  const quickTemplates = useMemo(() => {
    const orderIds = pack.quickSymptomOrder ?? [];
    return orderIds
      .map((id) => pack.templates.find((t) => t.symptom === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [pack]);

  const diagSymptoms = useMemo(
    () =>
      pack.symptomOrder
        .map((id) => pack.templates.find((t) => t.symptom === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [pack],
  );

  const template = useMemo(
    () => (diag.symptomId ? templateForSymptom(pack, diag.symptomId, contextKey) : undefined),
    [diag.symptomId, contextKey, pack],
  );

  const findings = template?.findings ?? [];
  const checks = template?.checks ?? [];

  function setMode(next: 'rapido' | 'falla') {
    if (locked) return;
    setDiag((p) => ({
      ...p,
      carMode: next,
      symptomId: null,
      findingId: null,
      checksDone: [],
    }));
  }

      function pickTemplate(symptomId: string, defaultBudget?: number) {
    if (locked) return;
    setDiag((p) => {
      const next: DiagnosisDraft = {
        ...p,
        symptomId,
        carMode: symptomId.includes('_tpl_') ? 'rapido' : 'falla',
        findingId: p.symptomId === symptomId ? p.findingId : null,
        checksDone: p.symptomId === symptomId ? p.checksDone : [],
      };
      if (defaultBudget && defaultBudget > 0 && !p.budgetItems.some((i) => i.kind === 'mano_obra')) {
        next.budgetItems = [
          ...p.budgetItems,
          { ...newBudgetItem('mano_obra'), label: 'Mano de obra', amount: defaultBudget },
        ];
      }
      return next;
    });
  }

  function toggleCheck(label: string) {
    if (locked) return;
    setDiag((p) => {
      const has = p.checksDone.includes(label);
      return {
        ...p,
        checksDone: has ? p.checksDone.filter((x) => x !== label) : [...p.checksDone, label],
      };
    });
  }

  function pickFinding(id: string) {
    if (locked) return;
    setDiag((p) => ({ ...p, findingId: id }));
  }

  return (
    <div className="car-dx space-y-4">
      <div className="car-dx__mode" role="tablist" aria-label="Modo de diagnóstico">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'rapido'}
          disabled={locked}
          className={`car-dx__mode-btn${mode === 'rapido' ? ' car-dx__mode-btn--on' : ''}`}
          onClick={() => setMode('rapido')}
        >
          ⚡ Modo rápido
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'falla'}
          disabled={locked}
          className={`car-dx__mode-btn${mode === 'falla' ? ' car-dx__mode-btn--on' : ''}`}
          onClick={() => setMode('falla')}
        >
          🔍 Diagnóstico de falla
        </button>
      </div>

      {mode === 'rapido' ? (
        <section className="car-dx__block rt-card">
          <header className="car-dx__head">
            <div>
              <p className="rt-eyebrow car-dx__eyebrow">Mantenimiento</p>
              <h3 className="car-dx__title">Plantilla rápida</h3>
            </div>
          </header>
          <p className="car-dx__hint">
            Para servicios conocidos: aceite, frenos, batería, alineación, A/C u OBD. El técnico ya
            sabe qué hacer — sin wizard.
          </p>
          <div className="car-dx__templates">
            {quickTemplates.map((t) => {
              const active = diag.symptomId === t.symptom;
              return (
                <button
                  key={t.symptom}
                  type="button"
                  disabled={locked}
                  className={`car-dx__tpl${active ? ' car-dx__tpl--on' : ''}`}
                  onClick={() => pickTemplate(t.symptom, t.defaultBudget)}
                >
                  <span className="car-dx__tpl-ico" aria-hidden="true">
                    {t.icon}
                  </span>
                  <span className="car-dx__tpl-body">
                    <strong>{t.label}</strong>
                    {t.defaultBudget ? <span>Ref. {formatMoney(t.defaultBudget)}</span> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <>
          <section className="car-dx__block rt-card">
            <header className="car-dx__head">
              <div>
                <p className="rt-eyebrow car-dx__eyebrow">Paso 1</p>
                <h3 className="car-dx__title">Síntoma / falla</h3>
              </div>
            </header>
            <div className="car-dx__symptoms">
              {diagSymptoms.map((t) => {
                const active = diag.symptomId === t.symptom;
                return (
                  <button
                    key={t.symptom}
                    type="button"
                    disabled={locked}
                    className={`car-dx__sym${active ? ' car-dx__sym--on' : ''}`}
                    onClick={() => pickTemplate(t.symptom)}
                  >
                    <span aria-hidden="true">{t.icon}</span>
                    {t.label}
                  </button>
                );
              })}
            </div>
          </section>

          {template && checks.length > 0 && (
            <section className="car-dx__block rt-card">
              <header className="car-dx__head">
                <div>
                  <p className="rt-eyebrow car-dx__eyebrow">Paso 2</p>
                  <h3 className="car-dx__title">Pruebas realizadas</h3>
                </div>
                <span className="car-dx__count">
                  {diag.checksDone.filter((c) => checks.includes(c)).length}/{checks.length}
                </span>
              </header>
              <ul className="car-dx__checks">
                {checks.map((label) => {
                  const done = diag.checksDone.includes(label);
                  return (
                    <li key={label}>
                      <label className="car-dx__check-row">
                        <input
                          type="checkbox"
                          checked={done}
                          disabled={locked}
                          onChange={() => toggleCheck(label)}
                        />
                        <span>{label}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}

      {template && findings.length > 0 && (mode === 'falla' || !isDualQuickTemplate(diag.symptomId)) && (
        <section className="car-dx__block rt-card">
          <header className="car-dx__head">
            <div>
              <p className="rt-eyebrow car-dx__eyebrow">{mode === 'falla' ? 'Paso 3' : 'Opcional'}</p>
              <h3 className="car-dx__title">Hallazgo principal</h3>
            </div>
          </header>
          <div className="car-dx__findings" role="radiogroup" aria-label="Hallazgo">
            {findings.map((f) => {
              const active = diag.findingId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  disabled={locked}
                  className={`car-dx__finding${active ? ' car-dx__finding--on' : ''}`}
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
export function carBlocksSend(
  diag: DiagnosisDraft,
  pack?: DiagnosticTemplatePack,
): string | null {
  const mode = diag.carMode ?? (pack ? suggestDualMode(pack, diag.symptomId) : 'rapido');
  if (!diag.symptomId) {
    return mode === 'falla'
      ? 'Selecciona el síntoma de la falla'
      : 'Selecciona una plantilla rápida';
  }
  if (mode === 'falla') {
    if (diag.checksDone.length === 0) {
      return 'Marca al menos una prueba realizada';
    }
    if (!diag.findingId) {
      return 'Registra el hallazgo principal';
    }
  }
  return null;
}

