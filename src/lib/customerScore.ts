import type { CustomerScore, RepairOrder } from '../types/database';

/** Score interno — no visible al cliente final del taller. */
export function computeCustomerScore(orders: RepairOrder[]): CustomerScore {
  const ordersCount = orders.length;
  const deliveredCount = orders.filter((o) => o.status === 'entregado').length;
  const notPickedUp = orders.filter((o) => o.status === 'listo').length;
  const warrantyClaims = 0; // campo futuro en order_events

  let grade: CustomerScore['grade'] = 'A';
  if (ordersCount >= 10 && notPickedUp === 0 && warrantyClaims === 0) grade = 'A+';
  else if (notPickedUp >= 2) grade = 'C';
  else if (notPickedUp >= 1 || warrantyClaims >= 2) grade = 'B';
  else if (ordersCount <= 2) grade = 'A';

  const labels: Record<CustomerScore['grade'], string> = {
    'A+': 'Cliente confiable',
    A: 'Cliente regular',
    B: 'Revisar historial',
    C: 'Cliente problemático',
    D: 'Alto riesgo',
  };

  if (notPickedUp >= 3 && deliveredCount < ordersCount / 2) grade = 'D';

  return {
    grade,
    ordersCount,
    deliveredCount,
    notPickedUp,
    warrantyClaims,
    label: labels[grade],
  };
}
