import { useEffect, useState } from 'react';
import type { DeviceType } from '../../types/order';
import {
  addCategory,
  loadCategories,
  removeCategory,
  type DeviceCategory,
} from '../../services/deviceTypes';
import { useActiveProfile } from '../../profiles';
import { activeVariant, hasVariants, isElectronicsCatalog } from '../../profiles/catalog';

interface Props {
  value: DeviceType;
  onChange: (type: DeviceType) => void;
}

const ICON_CHOICES = ['🔧', '📺', '📷', '🎮', '⌚', '🖨️', '🔊', '🎧', '🖥️', '🛰️', '🚁', '🔋'];

/** Emoji para las categorías de perfiles no electrónicos (por palabra clave). */
function categoryEmoji(label: string, fallback: string): string {
  const l = label.toLowerCase();
  if (/camioneta|suv/.test(l)) return '🚙';
  if (/pickup/.test(l)) return '🛻';
  if (/taxi/.test(l)) return '🚕';
  if (/van/.test(l)) return '🚐';
  if (/autom|carro|auto/.test(l)) return '🚗';
  if (/scooter/.test(l)) return '🛵';
  if (/enduro|cross/.test(l)) return '🏁';
  if (/moto/.test(l)) return '🏍️';
  if (/mtb|ruta|urbana|infantil|bici/.test(l)) return '🚲';
  if (/nevera|refri/.test(l)) return '🧊';
  if (/lavad/.test(l)) return '🌀';
  if (/secad/.test(l)) return '💨';
  if (/microond/.test(l)) return '📡';
  if (/aire|clima/.test(l)) return '❄️';
  if (/estufa|horno|cocina/.test(l)) return '🍳';
  return fallback;
}

export function DeviceTypeSelector({ value, onChange }: Props) {
  const profile = useActiveProfile();
  const electronics = isElectronicsCatalog(profile);

  if (!electronics) {
    return <ProfileCategorySelector profile={profile} value={value} onChange={onChange} />;
  }

  return <ElectronicsCategorySelector value={value} onChange={onChange} />;
}

/** Selector para perfiles no electrónicos: categorías fijas del perfil. */
function ProfileCategorySelector({
  profile,
  value,
  onChange,
}: {
  profile: ReturnType<typeof useActiveProfile>;
  value: DeviceType;
  onChange: (type: DeviceType) => void;
}) {
  const variants = hasVariants(profile);
  const flatCategories = profile.categories ?? [];
  const variantCats = variants ? (activeVariant(profile, value)?.categories ?? []) : flatCategories;
  const allCats = variants
    ? profile.variants!.flatMap((v) => v.categories)
    : flatCategories;

  // Si la categoría actual no pertenece al perfil (p.ej. venía de electrónica), elige la primera.
  useEffect(() => {
    if (allCats.length > 0 && !allCats.includes(value)) {
      onChange(allCats[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.id]);

  function chip(label: string, icon: string, active: boolean, onClick: () => void) {
    return (
      <button
        key={label}
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold transition-all duration-150 ${
          active
            ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-card dark:bg-brand-500/15 dark:text-brand-200'
            : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50 dark:border-surface-border dark:bg-surface-elevated dark:text-ink-300 dark:hover:border-slate-600'
        }`}
      >
        <span className="text-xl">{icon}</span>
        {label}
      </button>
    );
  }

  // Perfil con variantes (ej. vehículos): clase + subtipo.
  if (variants) {
    const current = activeVariant(profile, value);
    return (
      <div className="space-y-3">
        <div>
          <p className="rt-label mb-1.5">Tipo de vehículo</p>
          <div className="flex flex-wrap gap-2">
            {profile.variants!.map((v) =>
              chip(v.label, v.icon ?? profile.icon, current?.id === v.id, () =>
                onChange(v.categories[0]),
              ),
            )}
          </div>
        </div>
        {variantCats.length > 0 && (
          <div>
            <p className="rt-label mb-1.5">Subtipo</p>
            <div className="flex flex-wrap gap-2">
              {variantCats.map((label) =>
                chip(label, categoryEmoji(label, current?.icon ?? profile.icon), value === label, () =>
                  onChange(label),
                ),
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (flatCategories.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {flatCategories.map((label) =>
        chip(label, categoryEmoji(label, profile.icon), value === label, () => onChange(label)),
      )}
    </div>
  );
}

/** Selector clásico de electrónica: categorías base + personalizadas. */
function ElectronicsCategorySelector({ value, onChange }: Props) {
  const [categories, setCategories] = useState<DeviceCategory[]>(() => loadCategories());
  const [adding, setAdding] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftIcon, setDraftIcon] = useState('📺');

  function confirmAdd() {
    const name = draftName.trim();
    if (!name) return;
    const cat = addCategory(name, draftIcon);
    setCategories(loadCategories());
    onChange(cat.id);
    setAdding(false);
    setDraftName('');
    setDraftIcon('📺');
  }

  function handleRemove(cat: DeviceCategory) {
    removeCategory(cat.id);
    const next = loadCategories();
    setCategories(next);
    if (value === cat.id) onChange('celular');
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {categories.map((d) => {
          const active = value === d.id;
          return (
            <div key={d.id} className="group relative">
              <button
                type="button"
                onClick={() => onChange(d.id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold transition-all duration-150 ${
                  active
                    ? 'border-brand-500 bg-brand-50 text-brand-700 shadow-card dark:bg-brand-500/15 dark:text-brand-200'
                    : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300 hover:bg-ink-50 dark:border-surface-border dark:bg-surface-elevated dark:text-ink-300 dark:hover:border-slate-600'
                }`}
              >
                <span className="text-xl">{d.icon}</span>
                {d.label}
              </button>
              {!d.builtin && (
                <button
                  type="button"
                  onClick={() => handleRemove(d)}
                  title="Eliminar categoría"
                  className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[11px] font-bold text-white group-hover:flex"
                >
                  ×
                </button>
              )}
            </div>
          );
        })}

        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center gap-1.5 rounded-xl border border-dashed border-ink-300 px-3.5 py-3 text-sm font-semibold text-ink-500 transition-colors hover:border-brand-400 hover:text-brand-600 dark:border-surface-border"
          >
            <span className="text-lg leading-none">＋</span> Nueva categoría
          </button>
        )}
      </div>

      {adding && (
        <div className="mt-3 animate-fade-up rounded-xl border border-ink-200 bg-ink-50 p-3 dark:border-surface-border dark:bg-surface-elevated">
          <p className="rt-label">Nueva categoría de equipo</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              autoFocus
              className="rt-input max-w-[220px]"
              placeholder="Ej: Televisores, Cámaras, Consolas…"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmAdd();
                if (e.key === 'Escape') setAdding(false);
              }}
            />
            <div className="flex flex-wrap gap-1">
              {ICON_CHOICES.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setDraftIcon(ic)}
                  className={`h-9 w-9 rounded-lg border text-lg transition-colors ${
                    draftIcon === ic
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/15'
                      : 'border-ink-200 bg-white dark:border-surface-border dark:bg-surface-card'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
            <button type="button" className="rt-btn-primary text-xs" onClick={confirmAdd}>
              Crear
            </button>
            <button type="button" className="rt-btn-ghost text-xs" onClick={() => setAdding(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
