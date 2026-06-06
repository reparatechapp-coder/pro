import { useActiveProfile } from '../../profiles';
import { profileChecklist } from '../../profiles/catalog';
import type { DeviceType } from '../../types/order';
import {
  CHECK_SLOTS,
  CONDITION_SLOTS,
  type ReceptionChecklistInput,
} from '../../types/reception';

interface Props {
  value: ReceptionChecklistInput;
  deviceType: DeviceType;
  onChange: (v: ReceptionChecklistInput) => void;
}

function RadioGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string | null;
  onChange: (v: string) => void;
}) {
  return (
    <div className="rounded-xl border border-ink-200 p-3 dark:border-surface-border">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-500">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              type="button"
              onClick={() => onChange(o)}
              className={`rounded-lg border px-3 py-1.5 text-[13px] font-semibold transition-all ${
                active
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                  : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300 dark:border-surface-border dark:bg-surface-elevated dark:text-ink-300'
              }`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
        checked
          ? 'border-accent-green/40 bg-accent-green/5 text-ink-800 dark:bg-accent-green/10 dark:text-ink-100'
          : 'border-ink-200 text-ink-600 dark:border-surface-border dark:text-ink-300'
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded accent-accent-green"
      />
      {label}
    </label>
  );
}

export function ReceptionChecklistForm({ value, deviceType, onChange }: Props) {
  const profile = useActiveProfile();
  const checklist = profileChecklist(profile, deviceType);
  const patch = (p: Partial<ReceptionChecklistInput>) => onChange({ ...value, ...p });

  return (
    <section className="rt-card p-4">
      <h3 className="rt-section-title mb-4">
        <span>📋</span> Estado físico — checklist
      </h3>

      <div className="space-y-3">
        {checklist.conditions.slice(0, CONDITION_SLOTS.length).map((cond, i) => {
          const slot = CONDITION_SLOTS[i];
          return (
            <RadioGroup
              key={slot}
              label={cond.label}
              options={cond.options}
              value={value[slot]}
              onChange={(v) => patch({ [slot]: v })}
            />
          );
        })}

        {checklist.checks.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {checklist.checks.slice(0, CHECK_SLOTS.length).map((chk, i) => {
              const slot = CHECK_SLOTS[i];
              return (
                <CheckRow
                  key={slot}
                  label={chk.label}
                  checked={value[slot]}
                  onChange={(v) => patch({ [slot]: v })}
                />
              );
            })}
          </div>
        )}

        <div>
          <label className="rt-label">Notas de recepción</label>
          <textarea
            className="rt-input resize-none"
            rows={2}
            value={value.notes}
            onChange={(e) => patch({ notes: e.target.value })}
            placeholder="Detalles adicionales del estado físico…"
          />
        </div>
      </div>
    </section>
  );
}
