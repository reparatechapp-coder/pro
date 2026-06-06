import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatReceptionDuration, receptionKpiLabel } from '../../lib/receptionTimer';
import { listOrgRepairOrders } from '../../services/orders';
import { useActiveProfile } from '../../profiles';
import { AdminSection } from '../layout/AdminSection';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import type { RepairOrder } from '../../types/database';

interface Props {
  onToast: (msg: string) => void;
}

function kpiBadge(tone: 'great' | 'ok' | 'bad'): string {
  if (tone === 'great') return 'adm-badge adm-badge--ok';
  if (tone === 'bad') return 'adm-badge adm-badge--bad';
  return 'adm-badge adm-badge--sky';
}

export function PilotMetricsView({ onToast }: Props) {
  const { organization } = useAuth();
  const profile = useActiveProfile();
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organization) return;
    setLoading(true);
    listOrgRepairOrders(organization.id)
      .then(setOrders)
      .catch(() => onToast('No se pudieron cargar métricas'))
      .finally(() => setLoading(false));
  }, [organization, onToast]);

  const stats = useMemo(() => {
    const withTime = orders.filter((o) => (o.reception_duration_seconds ?? 0) > 0);
    const durations = withTime.map((o) => o.reception_duration_seconds!);
    const avg =
      durations.length > 0
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : null;
    const under90 = durations.filter((s) => s < 90).length;
    const completed = orders.filter((o) => o.reception_completed_at).length;
    const withFeedback = orders.filter((o) => o.feedback_rating).length;
    const avgStars =
      withFeedback > 0
        ? (orders.reduce((sum, o) => sum + (o.feedback_rating ?? 0), 0) / withFeedback).toFixed(1)
        : '—';
    const pctUnder90 =
      durations.length > 0 ? Math.round((under90 / durations.length) * 100) : null;
    return {
      withTime: withTime.length,
      avg,
      under90,
      pctUnder90,
      completed,
      withFeedback,
      avgStars,
      avgKpi: avg != null ? receptionKpiLabel(avg) : null,
    };
  }, [orders]);

  const timedOrders = useMemo(
    () =>
      orders
        .filter((o) => o.reception_duration_seconds)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 20),
    [orders],
  );

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="metricas"
          compact
          showDescOnMd
          eyebrow="Validación de mercado"
          profile={{ name: profile.name, icon: profile.icon }}
          title="Métricas piloto"
          description="KPI norte: recepción en menos de 90 segundos."
        />
      }
    >
      <div className="adm-stack">
        {loading ? (
          <div className="rt-card adm-panel">
            <p className="adm-empty">Cargando métricas…</p>
          </div>
        ) : (
          <>
            <section className="rt-card adm-panel">
              <header className="adm-head">
                <div className="adm-head-main">
                  <span className="adm-bar adm-bar--green" aria-hidden="true" />
                  <div>
                    <h2 className="adm-title">Recepción cronometrada</h2>
                    <p className="adm-hint">Meta piloto: &lt; 90 s por recepción en mostrador</p>
                  </div>
                </div>
                {stats.avgKpi && (
                  <span className={kpiBadge(stats.avgKpi.tone === 'great' ? 'great' : stats.avgKpi.tone === 'bad' ? 'bad' : 'ok')}>
                    {stats.avgKpi.label}
                  </span>
                )}
              </header>

              <div className="adm-kpis adm-kpis--4">
                <div className="adm-kpi adm-kpi--center">
                  <span className="adm-kpi__val">{stats.completed}</span>
                  <span className="adm-kpi__lbl">Recepciones OK</span>
                </div>
                <div className="adm-kpi adm-kpi--center">
                  <span
                    className={`adm-kpi__val${
                      stats.avg != null && stats.avg < 90 ? ' adm-kpi__val--ok' : stats.avg != null && stats.avg > 120 ? ' adm-kpi__val--warn' : ''
                    }`}
                  >
                    {stats.avg != null ? `${stats.avg}s` : '—'}
                  </span>
                  <span className="adm-kpi__lbl">Promedio</span>
                </div>
                <div className="adm-kpi adm-kpi--center">
                  <span className="adm-kpi__val adm-kpi__val--ok">{stats.under90}</span>
                  <span className="adm-kpi__lbl">&lt; 90 s</span>
                  <span className="adm-kpi__sub">
                    {stats.pctUnder90 != null ? `${stats.pctUnder90}%` : '—'} de {stats.withTime}
                  </span>
                </div>
                <div className="adm-kpi adm-kpi--center">
                  <span className="adm-kpi__val">{stats.avgStars}</span>
                  <span className="adm-kpi__lbl">CSAT ⭐</span>
                  <span className="adm-kpi__sub">{stats.withFeedback} respuestas</span>
                </div>
              </div>
            </section>

            <AdminSection
              title="Últimas recepciones cronometradas"
              hint="Ordenadas por actividad reciente"
              barTone="sky"
              meta={`${timedOrders.length} registros`}
              bodyClassName="adm-body adm-body--flush"
            >
              {stats.withTime === 0 ? (
                <p className="adm-empty">
                  Finaliza recepciones con el cronómetro activo para ver datos aquí.
                </p>
              ) : (
                <div className="adm-list-rows">
                  {timedOrders.map((o) => {
                    const sec = o.reception_duration_seconds!;
                    const kpi = receptionKpiLabel(sec);
                    const badge = kpiBadge(
                      kpi.tone === 'great' ? 'great' : kpi.tone === 'bad' ? 'bad' : 'ok',
                    );
                    return (
                      <div key={o.id} className="adm-list-row">
                        <div className="adm-list-row__main">
                          <span className="adm-list-row__title">#{o.order_number}</span>
                          {o.feedback_rating ? (
                            <span className="adm-list-row__sub">
                              {'⭐'.repeat(o.feedback_rating)} · {o.feedback_rating}/5
                            </span>
                          ) : (
                            <span className="adm-list-row__sub">Sin feedback aún</span>
                          )}
                        </div>
                        <span className="adm-kpi__val" style={{ fontSize: 14 }}>
                          {formatReceptionDuration(sec)}
                        </span>
                        <span className={badge}>{kpi.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </AdminSection>

            <p className="adm-footnote">
              Próximo paso: 20 recepciones cronometradas en persona, luego 1 taller amigo sin ayudar.
            </p>
          </>
        )}
      </div>
    </SectionShell>
  );
}
