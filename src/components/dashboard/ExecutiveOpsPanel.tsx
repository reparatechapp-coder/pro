import { statusLabel } from '../../profiles';
import type { BusinessProfile } from '../../profiles/types';
import type { SlaViolationRow, TechEfficiencyRow } from '../../lib/executiveMetrics';

interface Props {
  slaTitle: string;
  techTitle: string;
  violations: SlaViolationRow[];
  techRows: TechEfficiencyRow[];
  profile: BusinessProfile;
  onOpenOrderId?: (orderId: string) => void;
}

export function ExecutiveOpsPanel({
  slaTitle,
  techTitle,
  violations,
  techRows,
  profile,
  onOpenOrderId,
}: Props) {
  return (
    <section className="rt-card exec-ops">
      <div className="exec-ops__group exec-ops__group--sep">
        <header className="exec-ops__head">
          <div className="exec-ops__head-main">
            <span className="exec-ops__head-bar exec-ops__head-bar--sla" aria-hidden="true" />
            <h2 className="exec-ops__title">{slaTitle}</h2>
          </div>
          <span
            className={`exec-ops__meta${violations.length === 0 ? ' exec-ops__meta--ok' : ' exec-ops__meta--warn'}`}
          >
            {violations.length === 0
              ? 'Todo en plazo'
              : `${violations.length} fuera de SLA`}
          </span>
        </header>

        {violations.length === 0 ? (
          <p className="exec-ops__sla-ok" role="status">
            <span className="exec-ops__sla-ok-ico" aria-hidden="true">
              ✓
            </span>
            Todas las órdenes activas dentro del plazo.
          </p>
        ) : (
          <div className="exec-ops__sla-list">
            {violations.map((v) => (
              <div key={v.orderId} className="exec-ops__sla-row">
                {onOpenOrderId ? (
                  <button
                    type="button"
                    className="exec-ops__sla-order"
                    onClick={() => onOpenOrderId(v.orderId)}
                  >
                    #{v.orderNumber}
                  </button>
                ) : (
                  <span className="exec-ops__sla-order exec-ops__sla-order--static">
                    #{v.orderNumber}
                  </span>
                )}
                <span className="exec-ops__sla-detail">
                  {statusLabel(profile, v.status)} · {v.technician}
                </span>
                <span className="exec-ops__sla-badge">
                  {Math.round(v.hoursInStatus)}h / máx {v.limitHours}h
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="exec-ops__group">
        <header className="exec-ops__head">
          <div className="exec-ops__head-main">
            <span className="exec-ops__head-bar exec-ops__head-bar--tech" aria-hidden="true" />
            <h2 className="exec-ops__title">{techTitle}</h2>
          </div>
          <span className="exec-ops__meta">
            {techRows.length} {techRows.length === 1 ? 'técnico' : 'técnicos'}
          </span>
        </header>

        <div className="exec-ops__table-wrap">
          {techRows.length === 0 ? (
            <p className="exec-ops__empty">
              Asigna técnicos en diagnóstico o muro técnico para ver rendimiento.
            </p>
          ) : (
            <table className="exec-ops__table">
              <thead>
                <tr>
                  <th>Técnico</th>
                  <th>Activas</th>
                  <th>Entreg. 30d</th>
                  <th>Días cierre</th>
                  <th>SLA fuera</th>
                </tr>
              </thead>
              <tbody>
                {techRows.map((t) => (
                  <tr key={t.name}>
                    <td className="exec-ops__tech-name">{t.name}</td>
                    <td>{t.activeOrders}</td>
                    <td>{t.delivered30d}</td>
                    <td>{t.avgDaysToClose != null ? `${t.avgDaysToClose} d` : '—'}</td>
                    <td>
                      <span
                        className={
                          t.slaBreaches > 0 ? 'exec-ops__sla-out--bad' : 'exec-ops__sla-out--ok'
                        }
                      >
                        {t.slaBreaches}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
