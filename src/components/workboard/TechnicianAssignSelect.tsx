import { technicianOf } from '../../lib/technicians';
import type { RepairOrder } from '../../types/database';

interface Props {
  order: RepairOrder;
  roster: string[];
  disabled?: boolean;
  compact?: boolean;
  onAssign: (orderId: string, technician: string) => void;
}

export function TechnicianAssignSelect({
  order,
  roster,
  disabled,
  compact,
  onAssign,
}: Props) {
  const current = technicianOf(order);

  return (
    <select
      className={
        compact
          ? 'wb-orders__tech-select'
          : 'max-w-[160px] rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-xs font-semibold text-ink-700 dark:bg-surface-card'
      }
      value={current}
      disabled={disabled}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onChange={(e) => {
        e.stopPropagation();
        onAssign(order.id, e.target.value);
      }}
      aria-label={`Asignar técnico orden ${order.order_number}`}
    >
      <option value="">Sin asignar</option>
      {current && !roster.includes(current) && (
        <option value={current}>{current}</option>
      )}
      {roster.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}
