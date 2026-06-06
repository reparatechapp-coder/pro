import { listDeviceHistory } from '../services/orders';

export interface WarrantyLookupResult {
  covered: boolean;
  message: string;
  priorOrderNumber?: string;
  priorDeliveredAt?: string;
  daysRemaining?: number;
}

/** F22 — ¿Reparación previa del mismo equipo aún en garantía? */
export async function checkWarrantyByDevice(opts: {
  organizationId: string;
  warrantyDays: number;
  imei?: string;
  serial?: string;
  plate?: string;
  vin?: string;
  excludeOrderId?: string;
}): Promise<WarrantyLookupResult | null> {
  const days = opts.warrantyDays;
  if (days <= 0) return null;

  const history = await listDeviceHistory(opts.organizationId, {
    imei: opts.imei,
    serial: opts.serial,
    plate: opts.plate,
    vin: opts.vin,
    excludeOrderId: opts.excludeOrderId,
  });

  const delivered = history
    .filter((o) => o.status === 'entregado' && o.closed_at)
    .sort((a, b) => (b.closed_at ?? '').localeCompare(a.closed_at ?? ''));

  const last = delivered[0];
  if (!last?.closed_at) {
    return {
      covered: false,
      message: 'Sin entregas previas de este equipo en el taller.',
    };
  }

  const closed = new Date(last.closed_at).getTime();
  const elapsed = Math.floor((Date.now() - closed) / 86_400_000);
  const remaining = days - elapsed;

  if (remaining > 0) {
    return {
      covered: true,
      message: `Posible garantía: orden #${last.order_number} entregada hace ${elapsed}d (${remaining}d restantes de ${days}d).`,
      priorOrderNumber: last.order_number,
      priorDeliveredAt: last.closed_at,
      daysRemaining: remaining,
    };
  }

  return {
    covered: false,
    message: `Última entrega #${last.order_number} hace ${elapsed}d — fuera de garantía (${days}d).`,
    priorOrderNumber: last.order_number,
    priorDeliveredAt: last.closed_at,
  };
}
