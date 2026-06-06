import { useMemo } from 'react';
import { useActiveProfile } from '../../profiles';
import { profileFinance } from '../../profiles/finance';
import { downloadFinanceReportCsv } from '../../lib/financeExport';
import { orderChargeAmount, formatMoney, marginFromBudget } from '../../lib/orderMoney';
import type { RepairOrder } from '../../types/database';

interface Props {
  orders: RepairOrder[];
}

export function FinanceReports({ orders }: Props) {
  const profile = useActiveProfile();
  const fin = profileFinance(profile);
  const commissionPct = fin.defaultCommissionPercent;

  const report = useMemo(() => {
    let totalDue = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let marginSum = 0;
    let marginBase = 0;
    const byTech: Record<string, { orders: number; labor: number; commission: number }> = {};

    for (const o of orders) {
      const due = orderChargeAmount(o, undefined);
      const collected = o.deposit ?? 0;
      const pending = Math.max(0, due - collected);
      totalDue += due;
      totalCollected += collected;
      totalPending += pending;

      const items = o.diagnosis_budget ?? [];
      if (items.length > 0 && fin.showLiveMargin) {
        const m = marginFromBudget(items);
        marginSum += m.margin;
        marginBase += m.total;
      }

      const tech = o.assigned_technician || o.diagnosis_technician || 'Sin asignar';
      const labor = items
        .filter((i) => i.kind === 'mano_obra')
        .reduce((s, i) => s + (i.amount || 0), 0);
      if (!byTech[tech]) byTech[tech] = { orders: 0, labor: 0, commission: 0 };
      byTech[tech].orders += 1;
      byTech[tech].labor += labor;
      if (commissionPct > 0 && o.status === 'entregado') {
        byTech[tech].commission += Math.round(labor * (commissionPct / 100));
      }
    }

    const marginPercent = marginBase > 0 ? Math.round((marginSum / marginBase) * 100) : 0;

    const pendingRows = orders
      .map((o) => ({
        o,
        pending: Math.max(0, orderChargeAmount(o, undefined) - (o.deposit ?? 0)),
      }))
      .filter((x) => x.pending > 0)
      .slice(0, 30);

    return { totalDue, totalCollected, totalPending, marginSum, marginPercent, byTech, pendingRows };
  }, [orders, fin.showLiveMargin, commissionPct]);

  const techRows = Object.entries(report.byTech).sort((a, b) => b[1].commission - a[1].commission);
  const kpiCount = fin.showLiveMargin ? 4 : 3;

  return (
    <section className="rt-card fin-report">
      <header className="fin-report__head">
        <div className="fin-report__head-main">
          <span className="fin-report__bar" aria-hidden="true" />
          <div>
            <h2 className="fin-report__title">Resumen financiero</h2>
            <p className="fin-report__hint">Cobros, pendientes y comisiones del taller</p>
          </div>
        </div>
        <button
          type="button"
          className="rt-btn-secondary fin-report__export"
          onClick={() => downloadFinanceReportCsv(orders)}
        >
          Exportar CSV
        </button>
      </header>

      <div
        className={`fin-report__kpis${kpiCount === 3 ? ' fin-report__kpis--3' : ''}`}
      >
        <div className="fin-report__kpi">
          <span className="fin-report__kpi-lbl">Por cobrar (total)</span>
          <span className="fin-report__kpi-val">{formatMoney(report.totalDue)}</span>
        </div>
        <div className="fin-report__kpi">
          <span className="fin-report__kpi-lbl">Cobrado</span>
          <span className="fin-report__kpi-val fin-report__kpi-val--ok">
            {formatMoney(report.totalCollected)}
          </span>
        </div>
        <div className="fin-report__kpi">
          <span className="fin-report__kpi-lbl">Pendiente</span>
          <span className="fin-report__kpi-val fin-report__kpi-val--warn">
            {formatMoney(report.totalPending)}
          </span>
        </div>
        {fin.showLiveMargin && (
          <div className="fin-report__kpi">
            <span className="fin-report__kpi-lbl">
              Margen bruto ({profile.terms.budget})
            </span>
            <span className="fin-report__kpi-val fin-report__kpi-val--brand">
              {formatMoney(report.marginSum)}{' '}
              <span className="fin-report__kpi-sub">({report.marginPercent}%)</span>
            </span>
          </div>
        )}
      </div>

      {commissionPct > 0 && (
        <>
          <div className="fin-report__section-head">
            <div className="fin-report__section-head-inner">
              <span className="fin-report__section-bar fin-report__section-bar--green" aria-hidden="true" />
              <h3 className="fin-report__section-title">
                Comisiones · {commissionPct}% {fin.laborLabel.toLowerCase()} (entregados)
              </h3>
            </div>
            <span className="fin-report__section-meta">{techRows.length} técnicos</span>
          </div>
          {techRows.length === 0 ? (
            <p className="fin-report__empty">Sin datos de comisión aún.</p>
          ) : (
            <div className="fin-report__table-wrap">
              <table className="fin-report__table">
                <thead>
                  <tr>
                    <th>{profile.terms.technician}</th>
                    <th>Órdenes</th>
                    <th>{fin.laborLabel}</th>
                    <th>Comisión est.</th>
                  </tr>
                </thead>
                <tbody>
                  {techRows.map(([name, row]) => (
                    <tr key={name}>
                      <td className="fin-report__tech">{name}</td>
                      <td>{row.orders}</td>
                      <td>{formatMoney(row.labor)}</td>
                      <td className="fin-report__commission">{formatMoney(row.commission)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <div className="fin-report__section-head">
        <div className="fin-report__section-head-inner">
          <span className="fin-report__section-bar fin-report__section-bar--amber" aria-hidden="true" />
          <h3 className="fin-report__section-title">Saldos pendientes por orden</h3>
        </div>
        <span className="fin-report__section-meta">{report.pendingRows.length} órdenes</span>
      </div>
      <div className="fin-report__rows">
        {report.pendingRows.map(({ o, pending }) => (
          <div key={o.id} className="fin-report__row">
            <span className="fin-report__row-label">
              #{o.order_number} · {o.device_brand} {o.device_model}
            </span>
            <span className="fin-report__row-val">{formatMoney(pending)}</span>
          </div>
        ))}
        {report.pendingRows.length === 0 && (
          <p className="fin-report__empty">No hay saldos pendientes.</p>
        )}
      </div>
    </section>
  );
}
