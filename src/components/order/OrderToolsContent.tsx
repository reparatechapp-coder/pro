import type { RepairTemplate, ServiceOrder } from '../../types/order';
import { OrderToolsQuickPanel } from './OrderToolsQuickPanel';
import { OrderToolsStatusPanel } from './OrderToolsStatusPanel';
import { PatternPinPanel } from '../sidebar/PatternPinPanel';
import { isElectronicsCatalog } from '../../profiles/catalog';
import { useActiveProfile } from '../../profiles';

interface Props {
  order: ServiceOrder;
  templateId: string;
  onChange: (patch: Partial<ServiceOrder>) => void;
  onTemplateSelect: (t: RepairTemplate) => void;
}

/** Barra lateral escritorio — todas las herramientas. */
export function OrderToolsContent({ order, templateId, onChange, onTemplateSelect }: Props) {
  const profile = useActiveProfile();
  const electronics = isElectronicsCatalog(profile);

  return (
    <div className="ord-tools__sections">
      <header className="ord-tools__head">
        <p className="ord-tools__head-title">Herramientas de recepción</p>
        <p className="ord-tools__head-hint">Atajos, consultas y desbloqueo — sin mezclar con la ficha del equipo</p>
      </header>

      <OrderToolsQuickPanel order={order} templateId={templateId} onTemplateSelect={onTemplateSelect} />

      {electronics ? (
        <div className="ord-tools__section ord-pattern-wrap">
          <PatternPinPanel
            embedded
            compact
            pattern={order.pattern}
            pin={order.pin}
            onPatternChange={(pattern) => onChange({ pattern })}
            onPinChange={(pin) => onChange({ pin })}
          />
        </div>
      ) : null}

      <OrderToolsStatusPanel order={order} onChange={onChange} />
    </div>
  );
}
