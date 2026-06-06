import type { ServiceOrder } from '../../types/order';
import { calcFinancials, formatCurrency } from '../../data/catalog';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
  embedded?: boolean;
}

export function FinancialSummary({ order, onChange, embedded = false }: Props) {
  const { surcharge, total, pending } = calcFinancials(order);

  const head = (
    <h3 className={`rt-section-title${embedded ? ' mb-3' : ' mb-4'}`}>
      <span>💰</span> Cobros y presupuesto
    </h3>
  );

  const grid = (

      <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4${embedded ? ' ord-field-grid ord-field-grid--finance' : ''}`}>
        <div>
          <label className="rt-label" htmlFor="entry-date">Fecha entrada</label>
          <input
            id="entry-date"
            type="date"
            className="rt-input"
            value={order.entryDate}
            onChange={(e) => onChange({ entryDate: e.target.value })}
          />
        </div>
        <div>
          <label className="rt-label" htmlFor="delivery-date">Fecha entrega</label>
          <input
            id="delivery-date"
            type="date"
            className="rt-input"
            value={order.deliveryDate}
            onChange={(e) => onChange({ deliveryDate: e.target.value })}
          />
        </div>
        <div>
          <label className="rt-label" htmlFor="budget">Presupuesto $</label>
          <input
            id="budget"
            type="number"
            min={0}
            className="rt-input"
            value={order.budget || ''}
            onChange={(e) => onChange({ budget: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="rt-label" htmlFor="deposit">Cobrado / seña $</label>
          <input
            id="deposit"
            type="number"
            min={0}
            className="rt-input"
            value={order.deposit || ''}
            onChange={(e) => onChange({ deposit: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="rt-label" htmlFor="surcharge-pct">Recargo %</label>
          <input
            id="surcharge-pct"
            type="number"
            min={0}
            max={100}
            className="rt-input"
            value={order.surchargePercent}
            onChange={(e) => onChange({ surchargePercent: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="rt-label">Recargo $</label>
          <input type="text" className="rt-input bg-gray-50 dark:bg-slate-900/50" readOnly value={formatCurrency(surcharge)} />
        </div>
        <div>
          <label className="rt-label">Saldo pendiente</label>
          <div className="rt-input flex items-center font-bold text-accent-orange">
            {formatCurrency(pending)}
          </div>
        </div>
        <div>
          <label className="rt-label">Total a cobrar</label>
          <div className="flex h-[42px] items-center justify-center rounded-lg bg-accent-green px-3 text-lg font-black text-white shadow-glow-green">
            {formatCurrency(total)}
          </div>
        </div>
      </div>
  );

  if (embedded) {
    return (
      <div className="ord-intake__financial">
        {head}
        {grid}
      </div>
    );
  }

  return (
    <section className="rt-card p-4">
      {head}
      {grid}
    </section>
  );
}
