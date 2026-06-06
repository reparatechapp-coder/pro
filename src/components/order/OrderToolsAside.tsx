import type { RepairTemplate, ServiceOrder } from '../../types/order';
import { OrderToolsContent } from './OrderToolsContent';

interface Props {
  order: ServiceOrder;
  templateId: string;
  onChange: (patch: Partial<ServiceOrder>) => void;
  onTemplateSelect: (t: RepairTemplate) => void;
  onGoReception: () => void;
  busy: boolean;
}

export function OrderToolsAside({
  order,
  templateId,
  onChange,
  onTemplateSelect,
  onGoReception,
  busy,
}: Props) {
  return (
    <aside className="ord-tools hidden lg:block lg:sticky lg:top-24 lg:self-start">
      <div className="ord-tools__shell rt-card">
        <OrderToolsContent
          order={order}
          templateId={templateId}
          onChange={onChange}
          onTemplateSelect={onTemplateSelect}
        />

        <footer className="ord-tools__foot">
          <button type="button" onClick={onGoReception} className="rt-btn-primary w-full" disabled={busy}>
            Continuar a recepción blindada →
          </button>
        </footer>
      </div>
    </aside>
  );
}
