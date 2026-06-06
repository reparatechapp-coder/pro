import type { ServiceOrder } from '../../types/order';
import { OrderStatusTracker } from '../sidebar/OrderStatusTracker';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
  bare?: boolean;
}

/** Estado de la orden (última pestaña en móvil). */
export function OrderToolsStatusPanel({ order, onChange, bare }: Props) {
  return (
    <div className={bare ? 'ord-tools-inline' : 'ord-tools__sections'}>
      {!bare ? (
        <header className="ord-tools__head">
          <p className="ord-tools__head-title">Estado de la orden</p>
          <p className="ord-tools__head-hint">Flujo operativo del taller</p>
        </header>
      ) : null}
      <div className="ord-tools__section">
        <OrderStatusTracker
          embedded
          compact
          status={order.status}
          onChange={(status) => onChange({ status })}
        />
      </div>
    </div>
  );
}
