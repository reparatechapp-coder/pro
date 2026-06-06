import { useState } from 'react';
import type { ServiceOrder } from '../../types/order';
import { useActiveProfile } from '../../profiles';
import { OrderIngresoToggle } from './OrderIngresoToggle';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
  onQuickSave: (notify: boolean) => void | Promise<void>;
  busy: boolean;
  entryMode: 'rapida' | 'completa';
  onEntryModeChange: (mode: 'rapida' | 'completa') => void;
}

export function QuickReceptionForm({
  order,
  onChange,
  onQuickSave,
  busy,
  entryMode,
  onEntryModeChange,
}: Props) {
  const profile = useActiveProfile();
  const [notify, setNotify] = useState(true);

  const missing: string[] = [];
  if (!order.clientName.trim()) missing.push('Cliente');
  if (!order.phone.trim()) missing.push('Teléfono');
  if (!order.brand && !order.model.trim() && !order.deviceType) missing.push('Equipo');
  if (!order.declaredFault.trim()) missing.push('Falla');
  const ready = missing.length === 0;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && ready && !busy) {
      e.preventDefault();
      void onQuickSave(notify);
    }
  }

  return (
    <div className="rt-card p-5" onKeyDown={onKeyDown}>
      <div className="rt-ord-svc-head">
        <div className="rt-ord-svc-head__left">
          <h2 className="text-base font-bold text-ink-900 dark:text-ink-100">Orden de servicio</h2>
          <OrderIngresoToggle mode={entryMode} onChange={onEntryModeChange} />
        </div>
      </div>
      <p className="-mt-2 mb-4 text-xs text-ink-500">
        Solo lo esencial. Se guarda como <strong>Recepción incompleta</strong>; el técnico completa
        fotos, firma y checklist después.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="rt-label">Cliente *</span>
          <input
            className="rt-input"
            value={order.clientName}
            onChange={(e) => onChange({ clientName: e.target.value })}
            placeholder="Nombre del cliente"
            autoFocus
          />
        </label>
        <label className="block">
          <span className="rt-label">Teléfono / WhatsApp *</span>
          <input
            className="rt-input"
            inputMode="tel"
            value={order.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="300 000 0000"
          />
        </label>
        <label className="block">
          <span className="rt-label">Equipo *</span>
          <select
            className="rt-input"
            value={order.deviceType}
            onChange={(e) => onChange({ deviceType: e.target.value })}
          >
            {(profile.categories ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rt-label">Marca / Modelo</span>
          <input
            className="rt-input"
            value={order.model}
            onChange={(e) => onChange({ model: e.target.value })}
            placeholder="Ej. Samsung A54 / iPhone 13"
          />
        </label>
      </div>

      <label className="mt-4 block">
        <span className="rt-label">Falla declarada *</span>
        <textarea
          className="rt-input min-h-[70px]"
          value={order.declaredFault}
          onChange={(e) => onChange({ declaredFault: e.target.value })}
          placeholder="Lo que reporta el cliente. Ej. No carga / pantalla rota / no enciende"
        />
      </label>

      <label className="mt-4 flex items-center gap-2 text-sm font-semibold text-ink-600">
        <input
          type="checkbox"
          checked={notify}
          onChange={(e) => setNotify(e.target.checked)}
          className="h-4 w-4 rounded border-ink-300 text-brand-600"
        />
        Avisar al cliente por WhatsApp que su equipo fue recibido
      </label>

      <button
        type="button"
        className="rt-btn-primary mt-4 w-full"
        onClick={() => void onQuickSave(notify)}
        disabled={busy || !ready}
      >
        ⚡ Guardar recepción rápida
      </button>
      {!ready && (
        <p className="mt-2 text-center text-xs text-ink-400">Falta: {missing.join(', ')}</p>
      )}
      <p className="mt-1 text-center text-[11px] text-ink-400">Atajo: Ctrl + Enter para guardar</p>
    </div>
  );
}
