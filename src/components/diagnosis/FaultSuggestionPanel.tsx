import { useEffect, useState } from 'react';
import { suggestFaultsFromHistory, type FaultSuggestion } from '../../lib/faultSuggestions';
import { listOrgRepairOrders } from '../../services/orders';

interface Props {
  orgId: string;
  brand: string;
  model: string;
  declaredFault: string;
  onPick: (s: FaultSuggestion) => void;
}

export function FaultSuggestionPanel({ orgId, brand, model, declaredFault, onPick }: Props) {
  const [items, setItems] = useState<FaultSuggestion[]>([]);

  useEffect(() => {
    if (!orgId) return;
    let alive = true;
    void listOrgRepairOrders(orgId).then((orders) => {
      if (!alive) return;
      setItems(
        suggestFaultsFromHistory(orders, { brand, model, declaredFault }, 4),
      );
    });
    return () => {
      alive = false;
    };
  }, [orgId, brand, model, declaredFault]);

  if (items.length === 0) return null;

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/60 px-4 py-3">
      <p className="text-xs font-bold text-violet-900">Sugerencias IA (historial del taller)</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((s) => (
          <li key={`${s.orderNumber}-${s.declaredFault}`}>
            <button
              type="button"
              className="w-full rounded-lg bg-white px-3 py-2 text-left text-xs hover:ring-1 hover:ring-violet-300"
              onClick={() => onPick(s)}
            >
              <span className="font-semibold text-ink-800">{s.declaredFault}</span>
              {s.repairWork && <span className="block text-ink-500">{s.repairWork}</span>}
              <span className="text-[10px] text-violet-700">
                {s.count} caso{s.count === 1 ? '' : 's'} · ref. #{s.orderNumber}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
