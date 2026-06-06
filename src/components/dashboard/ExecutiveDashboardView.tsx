import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useActiveProfile } from '../../profiles';
import { profileExecutive } from '../../profiles/executive';
import { buildExecutiveSnapshot } from '../../lib/executiveMetrics';
import { formatMoney } from '../../lib/orderMoney';
import { formatReceptionDuration, receptionKpiLabel } from '../../lib/receptionTimer';
import { listOrgRepairOrders } from '../../services/orders';
import { listOrderPayments } from '../../services/finance';
import type { OrderPayment } from '../../types/finance';
import type { RepairOrder } from '../../types/database';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { ExecutiveKpiBoard } from './ExecutiveKpiBoard';
import { WorkboardInsights } from '../workboard/WorkboardInsights';
import { ExecutiveOpsPanel } from './ExecutiveOpsPanel';

interface Props {
  onToast: (msg: string) => void;
  onOpenOrderId?: (orderId: string) => void;
}

export function ExecutiveDashboardView({ onToast, onOpenOrderId }: Props) {
  const { organization } = useAuth();
  const profile = useActiveProfile();
  const exec = profileExecutive(profile);
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [payments, setPayments] = useState<OrderPayment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!organization) return;
    let alive = true;
    setLoading(true);
    Promise.all([
      listOrgRepairOrders(organization.id),
      listOrderPayments(organization.id),
    ])
      .then(([o, p]) => {
        if (!alive) return;
        setOrders(o);
        setPayments(p);
      })
      .catch(() => onToast('No se pudo cargar el panel'))
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [organization, onToast]);

  const data = useMemo(
    () => (organization ? buildExecutiveSnapshot(orders, payments, profile.id) : null),
    [orders, payments, organization, profile.id],
  );

  if (loading || !data) {
    return <div className="rt-card p-6 text-sm text-ink-500">Cargando panel…</div>;
  }

  const { workboard } = data;
  const receptionKpi =
    data.avgReceptionSec != null ? receptionKpiLabel(data.avgReceptionSec) : null;

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="panel"
          compact
          showDescOnMd
          eyebrow="Panel ejecutivo"
          profile={{ name: profile.name, icon: profile.icon }}
          title={exec.dashboardTitle}
          description="Últimos 30 días y estado en vivo del taller."
        />
      }
    >
      <ExecutiveKpiBoard
        groups={[
          {
            title: 'Operación en vivo',
            metrics: [
              { id: 'open', label: 'Órdenes abiertas', value: String(data.openOrders) },
              {
                id: 'capital',
                label: exec.retainedCapitalLabel,
                value: formatMoney(workboard.totalRetained),
                hint: `${workboard.activeCount} en proceso`,
              },
              {
                id: 'pending',
                label: 'Por cobrar (abiertas)',
                value: formatMoney(data.pendingCollect),
                tone: 'amber',
              },
              {
                id: 'sla',
                label: 'SLA incumplidos',
                value: String(data.slaBreaches),
                tone: data.slaBreaches > 0 ? 'rose' : 'emerald',
                hint: 'Fuera de plazo',
              },
            ],
          },
          {
            title: 'Últimos 30 días',
            metrics: [
              { id: 'delivered', label: 'Entregadas', value: String(data.delivered30d) },
              { id: 'collected', label: 'Cobrado', value: formatMoney(data.collected30d) },
              { id: 'created', label: 'Nuevas órdenes', value: String(data.created30d) },
              {
                id: 'reception',
                label: 'Recepción prom.',
                value:
                  data.avgReceptionSec != null ? formatReceptionDuration(data.avgReceptionSec) : '—',
                hint: receptionKpi
                  ? receptionKpi.label
                  : data.receptionUnder90Pct != null
                    ? `${data.receptionUnder90Pct}% <90 s`
                    : undefined,
              },
              {
                id: 'csat',
                label: 'CSAT prom.',
                value: data.avgCsat != null ? `${data.avgCsat} ★` : '—',
                hint: `${data.csatCount} resp.`,
              },
            ],
          },
        ]}
      />

      <WorkboardInsights
        board={workboard}
        profile={profile}
        csatPending={0}
        maintenanceDue={0}
      />

      <ExecutiveOpsPanel
        slaTitle={exec.slaTitle}
        techTitle={exec.techEfficiencyTitle}
        violations={data.slaViolations}
        techRows={data.techRows}
        profile={profile}
        onOpenOrderId={onOpenOrderId}
      />
    </SectionShell>
  );
}
