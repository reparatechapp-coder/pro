import { useMemo, useState } from 'react';
import { ACCESSORY_PRESETS } from '../../data/catalog';
import { useActiveProfile } from '../../profiles';
import {
  isElectronicsCatalog,
  profileBrands,
  profileCategories,
  profileServiceTemplates,
} from '../../profiles/catalog';
import { AdminSection } from '../layout/AdminSection';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import type { RepairTemplate, AccessoryPreset, BrandOption } from '../../types/order';

interface Props {
  onApplyTemplate: (t: RepairTemplate) => void;
  onApplyAccessory: (a: AccessoryPreset) => void;
  onApplyBrand: (b: BrandOption) => void;
}

function PickerColumn<T extends { id: string; label: string; icon?: string; emoji?: string }>({
  title,
  hint,
  barTone,
  items,
  selectedId,
  onSelect,
  footer,
  searchPlaceholder,
}: {
  title: string;
  hint: string;
  barTone: 'indigo' | 'green' | 'violet';
  items: T[];
  selectedId: string;
  onSelect: (item: T) => void;
  footer: string;
  searchPlaceholder: string;
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase())),
    [items, query],
  );

  return (
    <AdminSection title={title} hint={hint} barTone={barTone} bodyClassName="adm-body adm-body--flush">
      <div className="adm-col">
        <div className="adm-col__toolbar">
          <input
            type="search"
            className="rt-input"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={searchPlaceholder}
          />
        </div>
        <div className="adm-col__items" role="listbox" aria-label={title}>
          {filtered.length === 0 ? (
            <p className="adm-empty">Sin coincidencias</p>
          ) : (
            filtered.map((item) => {
              const active = item.id === selectedId;
              const icon = 'icon' in item ? item.icon : 'emoji' in item ? item.emoji : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`adm-col-item${active ? ' adm-col-item--on' : ''}`}
                  onClick={() => onSelect(item)}
                >
                  <span className="adm-col-item__ico" aria-hidden="true">
                    {icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })
          )}
        </div>
        <p className="adm-col__foot">{footer}</p>
      </div>
    </AdminSection>
  );
}

export function TemplatePicker({ onApplyTemplate, onApplyAccessory, onApplyBrand }: Props) {
  const profile = useActiveProfile();
  const defaultCategory = profileCategories(profile)[0] ?? '';
  const templates = profileServiceTemplates(profile, defaultCategory);
  const brands = profileBrands(profile, defaultCategory);
  const showAccessories = isElectronicsCatalog(profile);

  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '');
  const [accessoryId, setAccessoryId] = useState('cargador');
  const [brandId, setBrandId] = useState(brands[0]?.id ?? '');

  const colCount = (templates.length > 0 ? 1 : 0) + (showAccessories ? 1 : 0) + (brands.length > 0 ? 1 : 0);
  const gridClass =
    colCount >= 3 ? 'adm-columns adm-columns--3' : colCount === 2 ? 'adm-columns adm-columns--2' : 'adm-columns';

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="recepcion"
          compact
          showDescOnMd
          eyebrow="Recepción rápida"
          profile={{ name: profile.name, icon: profile.icon }}
          title="Plantillas y atajos"
          description="Servicios, accesorios y marcas predefinidos — un clic llena la orden."
        />
      }
    >
      <div className="adm-stack">
        <AdminSection
          title="Selección rápida"
          hint={`Aplica al instante en la orden de ${profile.assetNoun}`}
          meta={`${colCount} columnas`}
        >
          <p className="adm-note" style={{ margin: 0 }}>
            Ideal para mostrador: elige una fila y la app vuelve a <strong>Nueva orden</strong> con los datos
            cargados.
          </p>
        </AdminSection>

        <div className={gridClass}>
          {templates.length > 0 && (
            <PickerColumn
              title="Servicio / plantilla"
              hint={`Servicios de ${profile.name.toLowerCase()}`}
              barTone="indigo"
              items={templates.map((t) => ({ ...t, icon: t.icon }))}
              selectedId={templateId}
              onSelect={(t) => {
                setTemplateId(t.id);
                onApplyTemplate(t as RepairTemplate);
              }}
              footer="Clic = aplicar plantilla y abrir orden"
              searchPlaceholder="Buscar plantilla…"
            />
          )}
          {showAccessories && (
            <PickerColumn
              title="Accesorios"
              hint="Combinaciones de ingreso"
              barTone="green"
              items={ACCESSORY_PRESETS.map((a) => ({ ...a, icon: a.icon }))}
              selectedId={accessoryId}
              onSelect={(a) => {
                setAccessoryId(a.id);
                onApplyAccessory(a as AccessoryPreset);
              }}
              footer="Cargador, funda, sin accesorios…"
              searchPlaceholder="Buscar accesorio…"
            />
          )}
          {brands.length > 0 && (
            <PickerColumn
              title="Marca"
              hint={`Marca del ${profile.assetNoun}`}
              barTone="violet"
              items={brands.map((b) => ({ ...b, emoji: b.emoji }))}
              selectedId={brandId}
              onSelect={(b) => {
                setBrandId(b.id);
                onApplyBrand(b as BrandOption);
              }}
              footer="Compatibilidad con el equipo"
              searchPlaceholder="Buscar marca…"
            />
          )}
        </div>
      </div>
    </SectionShell>
  );
}
