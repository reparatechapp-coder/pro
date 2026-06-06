import type { DiagnosisDraft } from '../../types/diagnosis';
import { suggestElectroReplacement } from '../../lib/electroVisits';
import { budgetTotals } from '../../types/diagnosis';
import { ELECTRO_DIAGNOSTIC_PACK } from '../../data/diagnosticTemplates/electro';

interface Props {
  diag: DiagnosisDraft;
  setDiag: React.Dispatch<React.SetStateAction<DiagnosisDraft>>;
  locked?: boolean;
}

export function ElectroServiceRecommendation({ diag, setDiag, locked }: Props) {
  const { total } = budgetTotals(diag.budgetItems);
  const suggestReplace = suggestElectroReplacement(diag.findingId, total);
  const findingLabel = diag.findingId
    ? ELECTRO_DIAGNOSTIC_PACK.findingLabels[diag.findingId] ?? diag.findingId
    : null;

  function pick(value: 'reparar' | 'reemplazar') {
    if (locked) return;
    setDiag((p) => ({ ...p, serviceRecommendation: value }));
  }

  return (
    <section className="electro-rec rt-card">
      <header className="electro-rec__head">
        <p className="rt-eyebrow electro-rec__eyebrow">Recomendación técnica</p>
        <h3 className="electro-rec__title">¿Reparar o reemplazar?</h3>
      </header>

      {suggestReplace && !diag.serviceRecommendation && (
        <p className="electro-rec__alert">
          {findingLabel === 'Compresor' || diag.findingId === 'elec_compresor'
            ? 'Hallazgo en compresor con costo elevado — valora recomendar reemplazo del equipo.'
            : 'El presupuesto supera el umbral habitual — valora recomendar reemplazo del equipo.'}
        </p>
      )}

      <div className="electro-rec__options" role="radiogroup" aria-label="Recomendación al cliente">
        {(
          [
            { id: 'reparar' as const, label: 'Reparar', hint: 'Proceder con la reparación cotizada.' },
            {
              id: 'reemplazar' as const,
              label: 'Reemplazar equipo',
              hint: 'No conviene reparar — sugerir compra de equipo nuevo.',
            },
          ] as const
        ).map((opt) => {
          const active = diag.serviceRecommendation === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              className={`electro-rec__opt${active ? ' electro-rec__opt--on' : ''}`}
              onClick={() => pick(opt.id)}
            >
              <span className="electro-rec__opt-radio" aria-hidden="true">
                {active ? '●' : '○'}
              </span>
              <span className="electro-rec__opt-body">
                <strong>{opt.label}</strong>
                <span>{opt.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
