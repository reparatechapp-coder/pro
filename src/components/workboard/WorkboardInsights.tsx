import { formatMoney } from '../../lib/orderMoney';
import type { AgingBucket, BlockerGroup, Workboard } from '../../lib/workboard';
import type { BusinessProfile } from '../../profiles/types';

interface Props {
  board: Workboard;
  profile: Pick<BusinessProfile, 'assetNoun' | 'assetNounPlural'>;
  csatPending: number;
  maintenanceDue: number;
}

function blockerToneClass(tone: string): string {
  if (tone === 'amber' || tone === 'orange' || tone === 'rose' || tone === 'emerald' || tone === 'sky') {
    return `wb-insights__blocker--${tone}`;
  }
  return '';
}

function agingToneClass(tone: string): string {
  if (tone === 'amber' || tone === 'rose' || tone === 'emerald') {
    return `wb-insights__aging--${tone}`;
  }
  return '';
}

function BlockerCell({
  b,
  assetNoun,
  assetNounPlural,
}: {
  b: BlockerGroup;
  assetNoun: string;
  assetNounPlural: string;
}) {
  const unit = b.count === 1 ? assetNoun : assetNounPlural;
  return (
    <article
      className={`wb-insights__blocker ${blockerToneClass(b.tone)}${b.count > 0 ? ' wb-insights__blocker--has' : ''}`}
      title={b.hint}
    >
      <p className="wb-insights__blocker-label">{b.label}</p>
      <div className="wb-insights__blocker-row">
        <span className="wb-insights__blocker-num">{b.count}</span>
        <span className="wb-insights__blocker-unit">{unit}</span>
        <span className="wb-insights__blocker-dot" aria-hidden="true">
          ·
        </span>
        <span className="wb-insights__blocker-money">{formatMoney(b.value)}</span>
      </div>
    </article>
  );
}

function AgingCell({ a }: { a: AgingBucket }) {
  return (
    <div className={`wb-insights__aging ${agingToneClass(a.tone)}`}>
      <span className="wb-insights__aging-lbl">{a.label}</span>
      <span className="wb-insights__aging-num">{a.count}</span>
      <span className="wb-insights__aging-val">{formatMoney(a.value)}</span>
    </div>
  );
}

export function WorkboardInsights({ board, profile, csatPending, maintenanceDue }: Props) {
  const agingTotal = board.aging.reduce((s, a) => s + a.count, 0);
  const hasAlerts = csatPending > 0 || maintenanceDue > 0;

  return (
    <section className="rt-card wb-insights">
      <header className="wb-insights__head">
        <div className="wb-insights__head-main">
          <span className="wb-insights__head-bar" aria-hidden="true" />
          <div>
            <p className="rt-eyebrow wb-insights__eyebrow">Bloqueos</p>
            <h2 className="wb-insights__title">Capital retenido por causa</h2>
          </div>
        </div>
        <div className="wb-insights__head-kpis">
          <div className="wb-insights__kpi">
            <span className="wb-insights__kpi-val">{formatMoney(board.totalRetained)}</span>
            <span className="wb-insights__kpi-lbl">Retenido</span>
          </div>
          <div className="wb-insights__kpi">
            <span className="wb-insights__kpi-val">{board.activeCount}</span>
            <span className="wb-insights__kpi-lbl">Activos</span>
          </div>
        </div>
      </header>

      <div className="wb-insights__blockers">
        {board.blockers.map((b) => (
          <BlockerCell
            key={b.id}
            b={b}
            assetNoun={profile.assetNoun}
            assetNounPlural={profile.assetNounPlural}
          />
        ))}
      </div>

      {hasAlerts && (
        <div className="wb-insights__alerts">
          {csatPending > 0 && (
            <p className="wb-insights__alert wb-insights__alert--csat" role="status">
              <span className="wb-insights__alert-ico" aria-hidden="true">
                ★
              </span>
              <span>
                <strong>
                  {csatPending} CSAT sin calificar
                </strong>
                {' — '}
                Abre la orden y envía encuesta por WhatsApp.
              </span>
            </p>
          )}
          {maintenanceDue > 0 && (
            <p className="wb-insights__alert wb-insights__alert--maint" role="status">
              <span className="wb-insights__alert-ico" aria-hidden="true">
                ◷
              </span>
              <span>
                <strong>
                  {maintenanceDue} contrato{maintenanceDue === 1 ? '' : 's'} por vencer
                </strong>
                {' — '}
                Mi taller → Contratos de mantenimiento.
              </span>
            </p>
          )}
        </div>
      )}

      <footer className="wb-insights__foot">
        <div className="wb-insights__foot-label">
          <span className="wb-insights__foot-title">Envejecimiento</span>
          <span className="wb-insights__foot-meta">
            {agingTotal} {agingTotal === 1 ? 'orden' : 'órdenes'} detenidas
          </span>
        </div>
        <div className="wb-insights__aging-track">
          {board.aging.map((a) => (
            <AgingCell key={a.id} a={a} />
          ))}
        </div>
      </footer>
    </section>
  );
}
