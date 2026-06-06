import { formatMoney } from '../../lib/orderMoney';
import { formatAvgDaysWaiting, type BudgetConversionSnapshot, type ProductionBoardSnapshot, type ProductionStageId } from '../../lib/productionBoard';

interface Props {
  snapshot: ProductionBoardSnapshot;
  activeStage: ProductionStageId | null;
  onStageClick: (stageId: ProductionStageId) => void;
  onClearStage: () => void;
  onIncompleteClick: () => void;
  onSecondVisitClick?: () => void;
  showSecondVisits?: boolean;
  onTestRideClick?: () => void;
  showTestRides?: boolean;
  onRoadTestClick?: () => void;
  showRoadTests?: boolean;
}

function ConversionBlock({ conversion }: { conversion: BudgetConversionSnapshot }) {
  const { ratePercent, sentCount, approvedCount, rejectedCount } = conversion;
  if (sentCount === 0) {
    return (
      <div className="prod-hero__kpi prod-hero__kpi--conversion">
        <p className="prod-hero__kpi-label">Conversión presupuestos</p>
        <p className="prod-hero__kpi-muted">Sin presupuestos enviados este mes</p>
      </div>
    );
  }
  return (
    <div className="prod-hero__kpi prod-hero__kpi--conversion">
      <p className="prod-hero__kpi-label">Conversión presupuestos (mes)</p>
      <p className="prod-hero__kpi-rate">{ratePercent ?? 0}%</p>
      <p className="prod-hero__kpi-detail">
        <span>{sentCount} enviados</span>
        <span className="prod-hero__kpi-sep">·</span>
        <span>{approvedCount} aprobados</span>
        <span className="prod-hero__kpi-sep">·</span>
        <span>{rejectedCount} rechazados</span>
      </p>
    </div>
  );
}

export function ProductionHero({
  snapshot,
  activeStage,
  onStageClick,
  onClearStage,
  onIncompleteClick,
  onSecondVisitClick,
  showSecondVisits,
  onTestRideClick,
  showTestRides,
  onRoadTestClick,
  showRoadTests,
}: Props) {
  const { incompleteReception, stages, totalRetained, conversion, secondVisits, testRides, roadTests } =
    snapshot;

  return (
    <section className="prod-hero rt-card">
      <header className="prod-hero__head">
        <div>
          <p className="rt-eyebrow prod-hero__eyebrow">Mesa de producción</p>
          <h2 className="prod-hero__title">Producción</h2>
        </div>
        {activeStage && (
          <button type="button" className="prod-hero__clear-filter" onClick={onClearStage}>
            Ver todas las etapas
          </button>
        )}
      </header>

      {incompleteReception.count > 0 && (
        <button type="button" className="prod-hero__alert" onClick={onIncompleteClick}>
          <span className="prod-hero__alert-ico" aria-hidden="true">
            ⚠
          </span>
          <span className="prod-hero__alert-text">
            Recepción incompleta ({incompleteReception.count})
          </span>
          {incompleteReception.value > 0 && (
            <span className="prod-hero__alert-money">{formatMoney(incompleteReception.value)}</span>
          )}
        </button>
      )}

      {showSecondVisits && secondVisits && secondVisits.pendingCount > 0 && onSecondVisitClick && (
        <button type="button" className="prod-hero__alert prod-hero__alert--visit" onClick={onSecondVisitClick}>
          <span className="prod-hero__alert-ico" aria-hidden="true">
            🚚
          </span>
          <span className="prod-hero__alert-text">
            Segunda visita pendiente ({secondVisits.pendingCount})
          </span>
          <span className="prod-hero__alert-sub">
            {secondVisits.scheduledCount} programada{secondVisits.scheduledCount === 1 ? '' : 's'}
          </span>
          {secondVisits.value > 0 && (
            <span className="prod-hero__alert-money">{formatMoney(secondVisits.value)}</span>
          )}
        </button>
      )}

      {showTestRides && testRides && testRides.pendingCount > 0 && onTestRideClick && (
        <button type="button" className="prod-hero__alert prod-hero__alert--testride" onClick={onTestRideClick}>
          <span className="prod-hero__alert-ico" aria-hidden="true">
            🚲
          </span>
          <span className="prod-hero__alert-text">
            Test ride pendiente ({testRides.pendingCount})
          </span>
          {testRides.value > 0 && (
            <span className="prod-hero__alert-money">{formatMoney(testRides.value)}</span>
          )}
        </button>
      )}

      {showRoadTests && roadTests && roadTests.pendingCount > 0 && onRoadTestClick && (
        <button type="button" className="prod-hero__alert prod-hero__alert--roadtest" onClick={onRoadTestClick}>
          <span className="prod-hero__alert-ico" aria-hidden="true">
            🚗
          </span>
          <span className="prod-hero__alert-text">
            Prueba ruta / manejo pendiente ({roadTests.pendingCount})
          </span>
          {roadTests.value > 0 && (
            <span className="prod-hero__alert-money">{formatMoney(roadTests.value)}</span>
          )}
        </button>
      )}

      <div className="prod-hero__stages" role="list">
        {stages.map((stage) => {
          const isActive = activeStage === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              role="listitem"
              className={`prod-hero__stage${isActive ? ' prod-hero__stage--active' : ''}${stage.count > 0 ? ' prod-hero__stage--has' : ''}`}
              onClick={() => onStageClick(stage.id)}
              aria-pressed={isActive}
            >
              <span className="prod-hero__stage-icon" aria-hidden="true">
                {stage.icon}
              </span>
              <span className="prod-hero__stage-label">{stage.label}</span>
              <span className="prod-hero__stage-count">{stage.count} órdenes</span>
              <span className="prod-hero__stage-value">{formatMoney(stage.value)}</span>
              {stage.count > 0 && stage.avgDaysInStage != null && (
                <span className="prod-hero__stage-time">
                  Promedio: {formatAvgDaysWaiting(stage.avgDaysInStage)} esperando
                </span>
              )}
              {stage.slaBreached > 0 && (
                <span className="prod-hero__stage-sla">{stage.slaBreached} vencida{stage.slaBreached === 1 ? '' : 's'}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="prod-hero__foot">
        <div className="prod-hero__kpi prod-hero__kpi--capital">
          <p className="prod-hero__kpi-label">Capital retenido</p>
          <p className="prod-hero__kpi-value">{formatMoney(totalRetained)}</p>
          <ul className="prod-hero__capital-breakdown">
            {stages
              .filter((s) => s.value > 0)
              .map((s) => (
                <li key={s.id}>
                  <span>{s.label}</span>
                  <span>{formatMoney(s.value)}</span>
                </li>
              ))}
          </ul>
        </div>
        <ConversionBlock conversion={conversion} />
      </div>
    </section>
  );
}
