import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { checkWarrantyByDevice, type WarrantyLookupResult } from '../../lib/warrantyLookup';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  orgId: string;
}

export function WarrantyCheckBanner({ order, orgId }: Props) {
  const { organization } = useAuth();
  const [result, setResult] = useState<WarrantyLookupResult | null>(null);

  useEffect(() => {
    if (!orgId) return;
    let alive = true;
    void (async () => {
      const w = await loadWorkshopSettings(organization);
      const r = await checkWarrantyByDevice({
        organizationId: orgId,
        warrantyDays: w.defaultWarrantyDays,
        imei: order.imei,
        serial: order.serial,
        plate: order.profileData?.plate as string | undefined,
        vin: order.profileData?.vin as string | undefined,
        excludeOrderId: order.dbOrderId,
      });
      if (alive) setResult(r);
    })();
    return () => {
      alive = false;
    };
  }, [orgId, organization, order.imei, order.serial, order.dbOrderId, order.profileData]);

  if (!result) return null;

  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm ${
        result.covered
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : 'border-ink-200 bg-ink-50 text-ink-600'
      }`}
    >
      <p className="font-bold">Validación de garantía por equipo</p>
      <p className="mt-0.5 text-xs">{result.message}</p>
    </div>
  );
}
