/** Estado del repuesto en el flujo de la orden. */
export type OrderPartStatus = 'por_comprar' | 'pedido' | 'recibido' | 'instalado';

export const ORDER_PART_STATUS_LABELS: Record<OrderPartStatus, string> = {
  por_comprar: 'Por comprar',
  pedido: 'Pedido',
  recibido: 'Recibido',
  instalado: 'Instalado',
};

/** Sección / categoría del catálogo (creada por el usuario). */
export interface InventorySection {
  id: string;
  organization_id: string;
  name: string;
  /** Perfil de negocio dueño de la sección (electronicos, taller-vehiculos, …). */
  profile_id?: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** Pieza en catálogo del taller. */
export interface InventoryPart {
  id: string;
  organization_id: string;
  /** Perfil de negocio (si no hay, se infiere por sección). */
  profile_id?: string | null;
  sku: string;
  name: string;
  /** @deprecated usar section_id; se mantiene por datos viejos */
  category: string | null;
  section_id: string | null;
  qty_on_hand: number;
  min_qty: number;
  unit_cost: number;
  location: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

/** Línea de repuesto pendiente ligada a una orden. */
export interface OrderPartRequest {
  id: string;
  organization_id: string;
  order_id: string;
  order_number: string;
  label: string;
  qty: number;
  status: OrderPartStatus;
  inventory_part_id: string | null;
  supplier: string | null;
  unit_cost: number | null;
  notes: string | null;
  purchase_order_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Estado de orden de compra a proveedor (F7). */
export type PurchaseOrderStatus = 'borrador' | 'enviada' | 'recibida' | 'cancelada';

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  borrador: 'Borrador',
  enviada: 'Enviada al proveedor',
  recibida: 'Recibida',
  cancelada: 'Cancelada',
};

export interface PurchaseOrderLine {
  id: string;
  organization_id: string;
  purchase_order_id: string;
  order_part_request_id: string | null;
  order_id: string | null;
  order_number: string | null;
  label: string;
  qty: number;
  unit_cost: number;
}

export interface PurchaseOrder {
  id: string;
  organization_id: string;
  po_number: string;
  supplier: string;
  status: PurchaseOrderStatus;
  notes: string | null;
  total_estimated: number;
  sent_at: string | null;
  received_at: string | null;
  created_at: string;
  updated_at: string;
}

export function isLowStock(part: Pick<InventoryPart, 'qty_on_hand' | 'min_qty'>): boolean {
  return part.min_qty > 0 && part.qty_on_hand <= part.min_qty;
}

/** Devolución RMA de repuesto defectuoso al proveedor (F24). */
export type PartRmaStatus = 'borrador' | 'enviado' | 'resuelto' | 'rechazado';

export const PART_RMA_STATUS_LABELS: Record<PartRmaStatus, string> = {
  borrador: 'Borrador',
  enviado: 'Enviado al proveedor',
  resuelto: 'Crédito / reemplazo',
  rechazado: 'Rechazado',
};

export interface PartRma {
  id: string;
  organization_id: string;
  rma_number: string;
  supplier: string;
  part_label: string;
  order_id: string | null;
  order_number: string | null;
  order_part_request_id: string | null;
  qty: number;
  reason: string;
  status: PartRmaStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
