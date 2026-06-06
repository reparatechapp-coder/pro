import { useActiveProfile } from '../../profiles';
import { profileExtraFields } from '../../profiles/catalog';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
}

/** Campos ya cubiertos por los widgets estándar de la ficha. */
const HANDLED = new Set([
  'category',
  'brand',
  'model',
  'color',
  'storage',
  'imei',
  'serial',
  'powersOn',
  'pattern',
  'pin',
]);

/**
 * Renderiza los campos propios del perfil que NO cubre la ficha estándar
 * (placa, kilometraje, VIN, combustible, factura, motivo…) y los guarda en
 * `order.profileData`. En electrónica no sobra ningún campo → no muestra nada.
 */
export function ProfileExtraFields({ order, onChange }: Props) {
  const profile = useActiveProfile();
  const data = order.profileData ?? {};
  const set = (key: string, value: string) =>
    onChange({ profileData: { ...data, [key]: value } });

  const fields = profileExtraFields(profile, order.deviceType).filter((f) => {
    if (HANDLED.has(f.key)) return false;
    if (f.showWhen) {
      return (data[f.showWhen.field] ?? '') === f.showWhen.equals;
    }
    return true;
  });
  if (fields.length === 0) return null;

  return (
    <div className="rounded-xl border border-ink-100 bg-ink-50/50 p-4 dark:border-surface-border dark:bg-surface-elevated/40">
      <p className="rt-label mb-3">Datos del {profile.assetNoun}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => {
          const id = `pf-${f.key}`;
          const val = data[f.key] ?? '';

          if (f.type === 'toggle') {
            const yes = val === 'true';
            return (
              <div key={f.key}>
                <label className="rt-label">{f.label}</label>
                <div className="flex gap-2">
                  {[
                    { v: 'true', label: 'Sí' },
                    { v: 'false', label: 'No' },
                  ].map((opt) => {
                    const active = (opt.v === 'true') === yes && val !== '';
                    return (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => set(f.key, opt.v)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-all ${
                          active
                            ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                            : 'border-ink-200 bg-white text-ink-500 hover:border-ink-300 dark:border-surface-border dark:bg-surface-elevated'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          if (f.type === 'select') {
            return (
              <div key={f.key}>
                <label className="rt-label" htmlFor={id}>
                  {f.label}
                  {f.required && <span className="text-rose-500"> *</span>}
                </label>
                <select
                  id={id}
                  className="rt-input"
                  value={val}
                  onChange={(e) => set(f.key, e.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          return (
            <div key={f.key}>
              <label className="rt-label" htmlFor={id}>
                {f.label}
                {f.required && <span className="text-rose-500"> *</span>}
              </label>
              <input
                id={id}
                type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                inputMode={f.type === 'number' ? 'numeric' : undefined}
                className="rt-input"
                placeholder={f.placeholder ?? ''}
                value={val}
                onChange={(e) => set(f.key, e.target.value)}
              />
              {f.hint && <p className="mt-1 text-[11px] text-ink-400">{f.hint}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
