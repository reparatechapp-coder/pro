import type { ServiceOrder } from '../../types/order';
import { formatCurrency, calcFinancials } from '../../data/catalog';

interface Props {
  orders: ServiceOrder[];
}

export function AccountingView({ orders }: Props) {
  const totals = orders.reduce(
    (acc, o) => {
      const { total, pending } = calcFinancials(o);
      acc.budget += o.budget;
      acc.collected += o.deposit;
      acc.pending += pending;
      acc.total += total;
      if (o.status === 'entregado') acc.delivered += 1;
      return acc;
    },
    { budget: 0, collected: 0, pending: 0, total: 0, delivered: 0 },
  );

  const cards = [
    { label: 'Presupuestos', value: formatCurrency(totals.budget), icon: '📋', color: 'text-accent-blue' },
    { label: 'Cobrado / señas', value: formatCurrency(totals.collected), icon: '💵', color: 'text-accent-green' },
    { label: 'Saldo pendiente', value: formatCurrency(totals.pending), icon: '⏳', color: 'text-accent-orange' },
    { label: 'Total a cobrar', value: formatCurrency(totals.total), icon: '💰', color: 'text-accent-green' },
    { label: 'Entregados', value: String(totals.delivered), icon: '✅', color: 'text-accent-purple' },
    { label: 'Órdenes activas', value: String(orders.filter((o) => o.status !== 'entregado').length), icon: '🔧', color: 'text-accent-blue' },
  ];

  return (
    <div className="space-y-4">
      <div className="rt-card p-4">
        <h2 className="rt-section-title text-base">
          <span>📊</span> Contabilidad — resumen del día
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Vista ejecutiva de caja, anticipos y saldos. En el MVP los datos vienen de órdenes guardadas localmente.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rt-card p-5">
            <div className="flex items-center gap-2 text-2xl">{c.icon}</div>
            <div className="mt-2 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              {c.label}
            </div>
            <div className={`mt-1 text-2xl font-black ${c.color}`}>{c.value}</div>
          </div>
        ))}
      </div>

      <div className="rt-card p-4">
        <h3 className="mb-3 text-sm font-bold uppercase">Próximamente en Pro</h3>
        <ul className="grid gap-2 text-sm text-gray-600 dark:text-slate-300 sm:grid-cols-2">
          <li>• Caja diaria con cierre</li>
          <li>• Costos de repuestos vs ganancia</li>
          <li>• Facturación DIAN</li>
          <li>• Múltiples métodos de pago por orden</li>
          <li>• Exportación Excel / PDF</li>
          <li>• Multi-sucursal</li>
        </ul>
      </div>
    </div>
  );
}
