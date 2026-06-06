import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useActiveProfile } from '../../profiles';
import { profileFinance } from '../../profiles/finance';
import { listOrgRepairOrders } from '../../services/orders';
import type { RepairOrder } from '../../types/database';
import { CashSessionPanel } from './CashSessionPanel';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { FinanceReports } from './FinanceReports';

interface Props {
  onToast: (msg: string) => void;
}

type HubTab = 'resumen' | 'caja';

export function MoneyHubView({ onToast }: Props) {
  const { organization, profile } = useAuth();
  const activeProfile = useActiveProfile();
  const fin = profileFinance(activeProfile);
  const [tab, setTab] = useState<HubTab>('resumen');
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!organization) return;
      setLoading(true);
      try {
        const rows = await listOrgRepairOrders(organization.id);
        if (alive) setOrders(rows);
      } catch (e) {
        onToast(e instanceof Error ? e.message : 'Error al cargar datos');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [organization, onToast]);

  const hubTitle =
    activeProfile.id === 'garantias' ? 'Resoluciones y movimientos' : 'Dinero del taller';

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="dinero"
          compact
          showDescOnMd
          eyebrow="Finanzas del taller"
          profile={{ name: activeProfile.name, icon: activeProfile.icon }}
          title={hubTitle}
          description={`${fin.posTitle}, caja con arqueo y reportes del sector.`}
        />
      }
      nav={{
        variant: 'pills',
        ariaLabel: 'Finanzas',
        activeId: tab,
        onSelect: (id) => setTab(id as HubTab),
        items: [
          { id: 'resumen', label: 'Reportes' },
          { id: 'caja', label: 'Caja y arqueo' },
        ],
      }}
    >
      {loading ? (
        <div className="rt-card p-6 text-sm text-ink-500">Cargando…</div>
      ) : tab === 'resumen' ? (
        <FinanceReports orders={orders} />
      ) : (
        <CashSessionPanel orgId={organization?.id ?? ''} userId={profile?.id ?? null} onToast={onToast} />
      )}
    </SectionShell>
  );
}
