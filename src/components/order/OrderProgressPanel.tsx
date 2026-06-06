import type { ServiceOrder } from '../../types/order';
import type { BusinessProfile } from '../../profiles';
import { StatusStepper, flowIdFromStatus } from '../common/StatusStepper';
import { useOrderStatusChange } from '../../hooks/useOrderStatusChange';

interface Props {
  order: ServiceOrder;
  profile: BusinessProfile;
  orgId: string;
  userId: string | null;
  onToast: (msg: string) => void;
  onStatusChange: (patch: Partial<ServiceOrder>) => void;
}

export function OrderProgressPanel({ order, profile, orgId, userId, onToast, onStatusChange }: Props) {
  const currentFlow = flowIdFromStatus(order.status);
  const currentStep = profile.statusFlow.find((s) => s.id === currentFlow);
  const stepIndex = Math.max(0, profile.statusFlow.findIndex((s) => s.id === currentFlow));
  const { notify, setNotify, busy, changeTo } = useOrderStatusChange(
    order,
    orgId,
    userId,
    onToast,
    onStatusChange,
  );

  if (!order.dbOrderId) return null;

  return (
    <div className="rt-card rt-order-flow px-3 py-2.5 md:px-4 md:py-3">
      <div className="rt-order-flow__head">
        <div className="rt-order-flow__head-text">
          <p className="rt-order-flow__label">Estado de la reparación</p>
          <p className="rt-order-flow__summary">
            Paso <strong>{stepIndex + 1}</strong> de {profile.statusFlow.length}
            {currentStep ? (
              <>
                {' '}
                — <span className="rt-order-flow__current">{currentStep.label}</span>
              </>
            ) : null}
          </p>
        </div>
        <label className="rt-order-flow__wa">
          <input
            type="checkbox"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
            className="rt-order-flow__wa-check"
          />
          <span>Avisar por WhatsApp</span>
        </label>
      </div>

      <p className="rt-order-flow__hint">
        Toca una etapa para cambiar el estado · El cliente ve el mismo avance en su portal
      </p>

      <StatusStepper
        steps={profile.statusFlow}
        currentId={currentFlow}
        variant="shop"
        interactive
        busy={busy}
        hideMobileSummary
        onSelectStep={(flowId, label) => void changeTo(flowId, label, currentFlow)}
      />
    </div>
  );
}
