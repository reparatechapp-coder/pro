import { listCustomers } from './customers';
import { listOrgRepairOrders } from './orders';
import { listInventoryParts } from './inventoryParts';

function downloadCsv(filename: string, rows: string[][]): void {
  const esc = (c: string) => `"${c.replace(/"/g, '""')}"`;
  const body = rows.map((r) => r.map((c) => esc(String(c ?? ''))).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** F50 — Exportación CSV en un clic */
export async function exportOrdersCsv(orgId: string): Promise<number> {
  const orders = await listOrgRepairOrders(orgId);
  const rows: string[][] = [
    [
      'order_number',
      'status',
      'customer_id',
      'device_brand',
      'device_model',
      'failure',
      'estimated_cost',
      'created_at',
      'closed_at',
    ],
  ];
  for (const o of orders) {
    rows.push([
      o.order_number,
      o.status,
      o.customer_id,
      o.device_brand ?? '',
      o.device_model ?? '',
      o.failure_reported,
      String(o.estimated_cost ?? 0),
      o.created_at,
      o.closed_at ?? '',
    ]);
  }
  downloadCsv(`reparatech-ordenes-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  return orders.length;
}

export async function exportCustomersCsv(orgId: string): Promise<number> {
  const list = await listCustomers(orgId);
  const rows: string[][] = [['name', 'phone', 'document', 'email', 'address', 'notes']];
  for (const c of list) {
    rows.push([c.name, c.phone, c.document, c.email, c.address, c.notes]);
  }
  downloadCsv(`reparatech-clientes-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  return list.length;
}

export async function exportInventoryCsv(orgId: string): Promise<number> {
  const parts = await listInventoryParts(orgId);
  const rows: string[][] = [['sku', 'name', 'qty_on_hand', 'min_qty', 'unit_cost', 'location']];
  for (const p of parts) {
    rows.push([
      p.sku,
      p.name,
      String(p.qty_on_hand),
      String(p.min_qty),
      String(p.unit_cost),
      p.location ?? '',
    ]);
  }
  downloadCsv(`reparatech-inventario-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  return parts.length;
}
