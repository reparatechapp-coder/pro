import { useActiveProfile } from '../../profiles';
import { profileFaults } from '../../profiles/catalog';
import type { DeviceType, ServiceOrder } from '../../types/order';

interface Props {
  deviceType: DeviceType;
  onApply: (patch: Pick<ServiceOrder, 'declaredFault' | 'repairWork'>) => void;
}

export function FaultQuickPick({ deviceType, onApply }: Props) {
  const profile = useActiveProfile();
  const faults = profileFaults(profile, deviceType);
  if (faults.length === 0) return null;
  return (
    <div className="mb-3">
      <p className="rt-label mb-2">Fallas frecuentes — un clic</p>
      <div className="ord-fault-row">
        {faults.map((f) => (
          <button
            key={f.id}
            type="button"
            className="rt-fault-chip"
            onClick={() =>
              onApply({ declaredFault: f.declaredFault, repairWork: f.repairWork })
            }
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
