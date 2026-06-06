import type { BudgetItem } from '../../types/diagnosis';
import type { ProfileFinance } from '../../profiles/types';
import { formatMoney } from '../../lib/orderMoney';

interface Totals {
  repuestos: number;
  manoObra: number;
  total: number;
  cost: number;
  margin: number;
}

interface Props {
  title: string;
  items: BudgetItem[];
  totals: Totals;
  fin: ProfileFinance;
  locked: boolean;
  onAdd: (kind: BudgetItem['kind']) => void;
  onPatch: (id: string, patch: Partial<BudgetItem>) => void;
  onRemove: (id: string) => void;
  onOrderPart?: (item: BudgetItem) => void;
}

export function BudgetEditor({
  title,
  items,
  totals,
  fin,
  locked,
  onAdd,
  onPatch,
  onRemove,
  onOrderPart,
}: Props) {
  const withCost = fin.showLiveMargin;
  const gridClass = withCost ? 'budget-editor__grid--with-cost' : 'budget-editor__grid--no-cost';

  return (
    <div className="budget-editor">
      <div className="budget-editor__toolbar">
        <h3 className="rt-section-title capitalize m-0">{title}</h3>
        {!locked && (
          <div className="budget-editor__actions">
            <button
              type="button"
              className="rt-btn-secondary budget-editor__add-btn"
              onClick={() => onAdd('repuesto')}
            >
              + {fin.partsLabel}
            </button>
            <button
              type="button"
              className="rt-btn-secondary budget-editor__add-btn"
              onClick={() => onAdd('mano_obra')}
            >
              + {fin.laborLabel}
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <p className="budget-editor__empty">
          Sin líneas todavía. Usa <strong>+ {fin.partsLabel}</strong> o <strong>+ {fin.laborLabel}</strong>{' '}
          para armar el presupuesto.
        </p>
      ) : (
        <div className="budget-editor__table-wrap">
          <div className={`budget-editor__grid ${gridClass}`}>
            <span className="budget-editor__head">Tipo</span>
            <span className="budget-editor__head">Descripción</span>
            {withCost && <span className="budget-editor__head budget-editor__head--right">Costo</span>}
            <span className="budget-editor__head budget-editor__head--right">Venta</span>
            <span className="budget-editor__head budget-editor__head--center">Acción</span>

            {items.map((it) => (
              <div key={it.id} className="budget-editor__row">
                <span
                  className={`budget-editor__type ${
                    it.kind === 'repuesto' ? 'budget-editor__type--part' : 'budget-editor__type--labor'
                  }`}
                >
                  {it.kind === 'repuesto' ? fin.partsLabel : fin.laborLabel}
                </span>

                <input
                  className="rt-input budget-editor__input"
                  value={it.label}
                  onChange={(e) => onPatch(it.id, { label: e.target.value })}
                  placeholder={it.kind === 'repuesto' ? `Nombre del ${fin.partsLabel.toLowerCase()}` : fin.laborLabel}
                  disabled={locked}
                />

                {withCost &&
                  (it.kind === 'repuesto' ? (
                    <div className="budget-editor__input-wrap budget-editor__input-wrap--cost">
                      <span className="budget-editor__input-prefix">$</span>
                      <input
                        className="rt-input budget-editor__input budget-editor__input--money"
                        inputMode="numeric"
                        value={it.unitCost ? formatMoney(it.unitCost) : ''}
                        onChange={(e) =>
                          onPatch(it.id, { unitCost: Number(e.target.value.replace(/\D/g, '')) || 0 })
                        }
                        placeholder="0"
                        disabled={locked}
                        aria-label="Costo del repuesto"
                      />
                    </div>
                  ) : (
                    <div className="budget-editor__cell-dash" aria-hidden="true">
                      —
                    </div>
                  ))}

                <div className="budget-editor__input-wrap budget-editor__input-wrap--sale">
                  <span className="budget-editor__input-prefix">$</span>
                  <input
                    className="rt-input budget-editor__input budget-editor__input--money"
                    inputMode="numeric"
                    value={it.amount ? formatMoney(it.amount) : ''}
                    onChange={(e) =>
                      onPatch(it.id, { amount: Number(e.target.value.replace(/\D/g, '')) || 0 })
                    }
                    placeholder="0"
                    disabled={locked}
                    aria-label="Precio de venta"
                  />
                </div>

                <div className="budget-editor__row-actions">
                  {!locked && it.kind === 'repuesto' && onOrderPart && (
                    <button
                      type="button"
                      className="budget-editor__btn-order"
                      onClick={() => onOrderPart(it)}
                      title="Enviar a repuestos pendientes"
                    >
                      A pedir
                    </button>
                  )}
                  {!locked && (
                    <button
                      type="button"
                      className="budget-editor__btn-remove"
                      onClick={() => onRemove(it.id)}
                      aria-label="Quitar línea"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="budget-editor__totals">
        <div className="budget-editor__totals-row">
          <span>{fin.partsLabel}</span>
          <strong>{formatMoney(totals.repuestos)}</strong>
        </div>
        <div className="budget-editor__totals-row">
          <span>{fin.laborLabel}</span>
          <strong>{formatMoney(totals.manoObra)}</strong>
        </div>
        {withCost && totals.cost > 0 && (
          <>
            <div className="budget-editor__totals-row">
              <span>Costo repuestos</span>
              <strong>{formatMoney(totals.cost)}</strong>
            </div>
            <div className="budget-editor__totals-row budget-editor__totals-row--margin">
              <span>Margen bruto</span>
              <strong>
                {formatMoney(totals.margin)}
                {totals.total > 0 && (
                  <span className="ml-1 text-xs font-normal text-ink-500">
                    ({Math.round((totals.margin / totals.total) * 100)}%)
                  </span>
                )}
              </strong>
            </div>
          </>
        )}
        <div className="budget-editor__totals-row budget-editor__totals-row--total">
          <span>Total</span>
          <strong>{formatMoney(totals.total)}</strong>
        </div>
      </div>
    </div>
  );
}
