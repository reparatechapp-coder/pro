import { useState } from 'react';
import {
  ALL_MODELS_FLAT,
  BRAND_OPTIONS,
  COLOR_OPTIONS,
  STORAGE_OPTIONS,
  brandOfModel,
} from '../../data/catalog';
import {
  categoryKind,
  deviceImeiIsPrimary,
  deviceShowsImeiField,
  loadCategories,
} from '../../services/deviceTypes';
import { useActiveProfile } from '../../profiles';
import { isElectronicsCatalog, profileBrands, profileModels } from '../../profiles/catalog';
import type { ServiceOrder } from '../../types/order';
import { BrandLogo } from './BrandLogo';
import { ModelCombobox } from './ModelCombobox';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
}

const brandLabelById = (id: string) => BRAND_OPTIONS.find((b) => b.id === id)?.label ?? id;

export function BrandModelFields({ order, onChange }: Props) {
  const profile = useActiveProfile();
  const electronics = isElectronicsCatalog(profile);
  const [imeiTouched, setImeiTouched] = useState(false);

  // ¿El perfil declara este campo en su ficha? (electrónica los declara todos)
  const hasField = (key: string) => profile.fields.some((f) => f.key === key);
  const fieldLabel = (key: string, fallback: string) =>
    profile.fields.find((f) => f.key === key)?.label ?? fallback;

  const kind = categoryKind(order.deviceType);
  const categoryLabel = electronics
    ? (loadCategories().find((c) => c.id === order.deviceType)?.label ?? order.deviceType)
    : order.deviceType || profile.assetNoun;

  const showImei = hasField('imei') && (!electronics || deviceShowsImeiField(order.deviceType));
  const imeiRecommended = electronics && deviceImeiIsPrimary(order.deviceType);
  const imeiOptionalTablet = electronics && order.deviceType === 'tablet';
  const imeiWarn = imeiRecommended && imeiTouched && !order.imei.trim();
  const serialPrimary = electronics && !deviceShowsImeiField(order.deviceType);

  const brands = profileBrands(profile, order.deviceType);
  const showBrandChips = brands.length > 0;

  // Modelos: en electrónica hay catálogo + búsqueda global; en otros perfiles, los del perfil.
  const electronicsBrandModels = electronics && order.brand ? profileModels(profile, order.brand) : [];
  const models = electronics
    ? order.brand
      ? electronicsBrandModels
      : ALL_MODELS_FLAT.map((m) => m.model)
    : profileModels(profile, order.brand);

  const modelCount = electronics ? electronicsBrandModels.length : models.length;

  function handleModelChange(model: string) {
    if (electronics) {
      const guessed = brandOfModel(model);
      if (guessed && guessed !== order.brand) {
        onChange({ model, brand: guessed });
        return;
      }
    }
    onChange({ model });
  }

  return (
    <div className="space-y-4">
      {/* Marca: chips del sector (electrónica con logo; resto con icono) */}
      {showBrandChips ? (
        <div>
          <label className="rt-label">Marca · {categoryLabel}</label>
          <div className="ord-brand-grid">
            {brands.map((b) => {
              const active = order.brand === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onChange({ brand: b.id, model: '' })}
                  className={`ord-brand-grid__btn${active ? ' ord-brand-grid__btn--on' : ''}`}
                >
                  <BrandLogo brandId={b.id} label={b.label} size={16} />
                  <span className="truncate">{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="sm:max-w-xs">
          <label className="rt-label" htmlFor="brand-free">
            {fieldLabel('brand', 'Marca')}
          </label>
          <input
            id="brand-free"
            className="rt-input"
            placeholder="Escribe la marca…"
            value={order.brand}
            onChange={(e) => onChange({ brand: e.target.value })}
          />
        </div>
      )}

      <div className="ord-field-grid grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="rt-label mb-0" htmlFor="model-cb">
              {fieldLabel('model', 'Modelo')}
            </label>
            <span className="text-[10px] font-semibold text-ink-400">
              {order.brand ? (modelCount ? `${modelCount} modelos` : 'escríbelo') : 'busca y elige'}
            </span>
          </div>
          <ModelCombobox
            id="model-cb"
            models={models}
            value={order.model}
            placeholder={order.brand ? 'Buscar o escribir…' : 'Escribe el modelo…'}
            onChange={handleModelChange}
            getBadge={
              electronics && !order.brand
                ? (m) => brandLabelById(brandOfModel(m) ?? '')
                : undefined
            }
          />
        </div>

        {hasField('color') && (
          <div>
            <label className="rt-label" htmlFor="color">
              Color
            </label>
            <input
              id="color"
              className="rt-input"
              list="rt-color-list"
              placeholder="Negro, Azul…"
              value={order.color}
              onChange={(e) => onChange({ color: e.target.value })}
            />
            <datalist id="rt-color-list">
              {COLOR_OPTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        )}

        {hasField('storage') && (
          <div>
            <label className="rt-label" htmlFor="storage">
              Capacidad
            </label>
            <input
              id="storage"
              className="rt-input"
              list="rt-storage-list"
              placeholder="128 GB…"
              value={order.storage}
              onChange={(e) => onChange({ storage: e.target.value })}
            />
            <datalist id="rt-storage-list">
              {STORAGE_OPTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
        )}

        {hasField('serial') && (
          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <label className="rt-label mb-0" htmlFor="serial">
                {fieldLabel('serial', 'N.º de serie')}
              </label>
              {serialPrimary && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  Recomendado
                </span>
              )}
            </div>
            <input
              id="serial"
              className="rt-input font-mono text-xs"
              placeholder={
                electronics
                  ? kind === 'pc'
                    ? 'Service tag / serie del fabricante'
                    : order.deviceType === 'tablet'
                      ? 'Serie en etiqueta o caja'
                      : 'RZ8N20ABCXY'
                  : 'Serie / chasis…'
              }
              value={order.serial}
              onChange={(e) => onChange({ serial: e.target.value })}
            />
            {serialPrimary && (
              <p className="mt-1 text-[11px] text-ink-400">
                En {categoryLabel.toLowerCase()} no hay IMEI — usa el número de serie del equipo.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="ord-field-grid grid gap-3 sm:grid-cols-2">
        {showImei && (
          <div>
            <div className="mb-1.5 flex items-center gap-1.5">
              <label className="rt-label mb-0" htmlFor="imei">
                {imeiOptionalTablet ? 'IMEI (si aplica)' : fieldLabel('imei', 'IMEI')}
              </label>
              {imeiRecommended && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                  Recomendado
                </span>
              )}
              {imeiOptionalTablet && (
                <span className="rounded-full bg-ink-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ink-500 dark:bg-surface-elevated">
                  Opcional
                </span>
              )}
              <span
                className="cursor-help text-ink-400"
                title="Identidad única del equipo celular. Marca *#06# en el teclado del teléfono para verlo."
              >
                ⓘ
              </span>
            </div>
            <input
              id="imei"
              className={`rt-input font-mono text-xs ${imeiWarn ? '!border-amber-400 focus:!border-amber-500 bg-amber-50/50 dark:bg-amber-500/5' : ''}`}
              placeholder={
                imeiOptionalTablet
                  ? 'Solo si la tablet lo muestra (*#06#)'
                  : 'Marca *#06# para obtenerlo'
              }
              value={order.imei}
              onChange={(e) => onChange({ imei: e.target.value })}
              onBlur={() => setImeiTouched(true)}
            />
            {imeiWarn ? (
              <p className="mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                ⚠ No se registró IMEI — puedes continuar, pero marca <code className="font-mono">*#06#</code> si el equipo enciende.
              </p>
            ) : imeiOptionalTablet ? (
              <p className="mt-1 text-[11px] text-ink-400">
                Muchas tablets no tienen IMEI. Prioriza el <strong>número de serie</strong> si no aparece.
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-ink-400">
                Marca <code className="font-mono text-ink-500">*#06#</code> en el celular para verlo.
              </p>
            )}
          </div>
        )}

        {hasField('powersOn') && (
          <div>
            <label className="rt-label">¿Enciende al recibirlo?</label>
            <div className="flex gap-2">
              {[
                { v: true, label: 'Sí enciende', tone: 'green' },
                { v: false, label: 'No enciende', tone: 'red' },
              ].map((opt) => {
                const active = order.powersOn === opt.v;
                return (
                  <button
                    key={String(opt.v)}
                    type="button"
                    onClick={() => onChange({ powersOn: opt.v })}
                    className={`flex-1 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-all ${
                      active && opt.tone === 'green'
                        ? 'border-accent-green bg-accent-green/10 text-accent-green'
                        : active
                          ? 'border-accent-red bg-accent-red/10 text-accent-red'
                          : 'border-ink-200 bg-white text-ink-500 hover:border-ink-300 dark:border-surface-border dark:bg-surface-elevated'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
