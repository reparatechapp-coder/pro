import type { RepairOrder } from '../types/database';
import { orderChargeAmount } from './orderMoney';

function esc(s: string): string {
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Descarga CSV de resumen financiero por orden. */
export function downloadFinanceReportCsv(orders: RepairOrder[], filename = 'reporte-financiero.csv'): void {
  const header = [
    'orden',
    'estado',
    'marca',
    'modelo',
    'total',
    'cobrado',
    'pendiente',
    'tecnico',
    'margen',
  ].join(',');

  const lines = orders.map((o) => {
    const total = orderChargeAmount(o, undefined);
    const cobrado = o.deposit ?? 0;
    const pendiente = Math.max(0, total - cobrado);
    const items = o.diagnosis_budget ?? [];
    const cost = items
      .filter((i) => i.kind === 'repuesto')
      .reduce((s, i) => s + (i.unitCost ?? 0), 0);
    const sale = items.reduce((s, i) => s + (i.amount || 0), 0);
    const margin = sale - cost;
    return [
      o.order_number,
      o.status,
      o.device_brand ?? '',
      o.device_model ?? '',
      String(total),
      String(cobrado),
      String(pendiente),
      o.assigned_technician ?? o.diagnosis_technician ?? '',
      String(margin),
    ]
      .map(esc)
      .join(',');
  });

  const blob = new Blob([`\uFEFF${header}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
