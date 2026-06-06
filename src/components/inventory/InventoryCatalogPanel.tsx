import { useMemo, useState } from 'react';
import { formatMoney } from '../../lib/orderMoney';
import type { ProfileInventory } from '../../profiles/types';
import {
  deleteInventoryPart,
  upsertInventoryPart,
} from '../../services/inventoryParts';
import {
  deleteInventorySection,
  upsertInventorySection,
} from '../../services/inventorySections';
import type { InventoryPart, InventorySection } from '../../types/inventory';
import { isLowStock } from '../../types/inventory';
import { BarcodeLabelButton } from '../labels/BarcodeLabelButton';

type SectionFilter = 'all' | 'none' | string;

interface Props {
  orgId: string;
  inv: ProfileInventory;
  parts: InventoryPart[];
  sections: InventorySection[];
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function InventoryCatalogPanel({
  orgId,
  inv,
  parts,
  sections,
  onReload,
  onToast,
}: Props) {
  const [query, setQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');
  const [editing, setEditing] = useState<InventoryPart | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [sectionModal, setSectionModal] = useState<'create' | 'edit' | null>(null);
  const [sectionEdit, setSectionEdit] = useState<InventorySection | null>(null);
  const [sectionName, setSectionName] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    sku: '',
    name: '',
    section_id: '',
    qty_on_hand: '0',
    min_qty: '2',
    unit_cost: '0',
    location: '',
    notes: '',
  });

  const sectionById = useMemo(() => {
    const m = new Map<string, InventorySection>();
    for (const s of sections) m.set(s.id, s);
    return m;
  }, [sections]);

  const counts = useMemo(() => {
    const bySection = new Map<string, number>();
    let none = 0;
    for (const p of parts) {
      if (p.section_id) {
        bySection.set(p.section_id, (bySection.get(p.section_id) ?? 0) + 1);
      } else none++;
    }
    return { total: parts.length, none, bySection };
  }, [parts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parts.filter((p) => {
      if (sectionFilter === 'none' && p.section_id) return false;
      if (sectionFilter !== 'all' && sectionFilter !== 'none' && p.section_id !== sectionFilter) {
        return false;
      }
      if (!q) return true;
      const secName = p.section_id ? sectionById.get(p.section_id)?.name ?? '' : '';
      const blob = [p.sku, p.name, p.location ?? '', secName, p.notes ?? ''].join(' ').toLowerCase();
      return blob.includes(q);
    });
  }, [parts, query, sectionFilter, sectionById]);

  function openNew() {
    setEditing(null);
    setForm({
      sku: '',
      name: '',
      section_id: sectionFilter !== 'all' && sectionFilter !== 'none' ? sectionFilter : '',
      qty_on_hand: '0',
      min_qty: inv.enableStock ? '2' : '0',
      unit_cost: '0',
      location: '',
      notes: '',
    });
    setShowEditor(true);
  }

  function openEdit(p: InventoryPart) {
    setEditing(p);
    setForm({
      sku: p.sku,
      name: p.name,
      section_id: p.section_id ?? '',
      qty_on_hand: String(p.qty_on_hand),
      min_qty: String(p.min_qty),
      unit_cost: String(p.unit_cost),
      location: p.location ?? '',
      notes: p.notes ?? '',
    });
    setShowEditor(true);
  }

  async function savePart() {
    if (!form.sku.trim() || !form.name.trim()) {
      onToast(`${inv.skuLabel} y nombre obligatorios`);
      return;
    }
    setBusy(true);
    try {
      await upsertInventoryPart(orgId, {
        id: editing?.id,
        sku: form.sku,
        name: form.name,
        section_id: form.section_id || null,
        qty_on_hand: Number(form.qty_on_hand.replace(/\D/g, '')) || 0,
        min_qty: Number(form.min_qty.replace(/\D/g, '')) || 0,
        unit_cost: Number(form.unit_cost.replace(/\D/g, '')) || 0,
        location: form.location,
        notes: form.notes,
      });
      setShowEditor(false);
      setEditing(null);
      await onReload();
      onToast(editing ? 'Actualizado' : `${inv.partSingular} guardado`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function removePart(id: string) {
    if (!confirm(`¿Eliminar este ${inv.partSingular.toLowerCase()} del catálogo?`)) return;
    await deleteInventoryPart(id);
    await onReload();
    if (editing?.id === id) setShowEditor(false);
    onToast('Eliminado');
  }

  async function saveSection() {
    const name = sectionName.trim();
    if (!name) {
      onToast(`Nombre de ${inv.sectionSingular.toLowerCase()} obligatorio`);
      return;
    }
    setBusy(true);
    try {
      await upsertInventorySection(orgId, {
        id: sectionEdit?.id,
        name,
        sort_order: sectionEdit?.sort_order,
      });
      setSectionModal(null);
      setSectionEdit(null);
      setSectionName('');
      await onReload();
      onToast(sectionEdit ? 'Sección actualizada' : `${inv.sectionSingular} creada`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function removeSection(id: string) {
    if (!confirm(`¿Eliminar ${inv.sectionSingular.toLowerCase()}? Los artículos quedarán sin agrupar.`)) return;
    await deleteInventorySection(orgId, id);
    if (sectionFilter === id) setSectionFilter('all');
    await onReload();
    onToast('Sección eliminada');
  }

  return (
    <div
      className={`inv-layout ${showEditor ? 'inv-layout--catalog-editor' : 'inv-layout--catalog'}`}
    >
      <aside className="rt-card inv-sidebar">
        <div className="inv-section-head">
          <h3 className="inv-section-title">
            <span className="inv-section-bar" aria-hidden="true" />
            {inv.sectionPlural}
          </h3>
          <button
            type="button"
            className="inv-link"
            onClick={() => {
              setSectionEdit(null);
              setSectionName('');
              setSectionModal('create');
            }}
          >
            + Nueva
          </button>
        </div>
        <nav className="inv-sidebar__nav" aria-label={inv.sectionPlural}>
          <SectionChip
            active={sectionFilter === 'all'}
            label="Todos"
            count={counts.total}
            onClick={() => setSectionFilter('all')}
          />
          {sections.map((s) => (
            <SectionChip
              key={s.id}
              active={sectionFilter === s.id}
              label={s.name}
              count={counts.bySection.get(s.id) ?? 0}
              onClick={() => setSectionFilter(s.id)}
              onEdit={() => {
                setSectionEdit(s);
                setSectionName(s.name);
                setSectionModal('edit');
              }}
            />
          ))}
          <SectionChip
            active={sectionFilter === 'none'}
            label={inv.uncategorizedLabel}
            count={counts.none}
            onClick={() => setSectionFilter('none')}
          />
        </nav>
      </aside>

      <section className="rt-card inv-panel min-w-0">
        <header className="inv-head">
          <div className="inv-head-main">
            <span className="inv-bar" aria-hidden="true" />
            <div>
              <h2 className="inv-title">Catálogo de {inv.partPlural.toLowerCase()}</h2>
              <p className="inv-hint">{inv.searchPlaceholder}</p>
            </div>
          </div>
          <button type="button" className="rt-btn-primary inv-btn" onClick={openNew}>
            + {inv.partSingular}
          </button>
        </header>
        <div className="inv-toolbar">
          <div className="inv-search">
            <span className="inv-search-ico" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              className="rt-input w-full"
              placeholder={inv.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar en catálogo"
            />
          </div>
          <p className="inv-toolbar-meta">
            {filtered.length} / {parts.length}
            {query.trim() ? ` · «${query.trim()}»` : ''}
          </p>
        </div>

        <div
          className={`inv-table-head${inv.enableStock ? '' : ' inv-table-head--no-stock'}`}
        >
          <span>{inv.skuLabel}</span>
          <span>Nombre</span>
          <span>{inv.sectionSingular}</span>
          {inv.enableStock && (
            <>
              <span>Stock</span>
              <span>Mín</span>
            </>
          )}
          <span>Costo</span>
          <span>Acciones</span>
        </div>

        {filtered.length === 0 ? (
          <p className="inv-empty">
            {parts.length === 0
              ? `No hay ${inv.partPlural.toLowerCase()} — crea el primero o una ${inv.sectionSingular.toLowerCase()}.`
              : 'Ningún resultado con estos filtros.'}
          </p>
        ) : (
          <div className="inv-rows">
            {filtered.map((p) => (
              <PartRow
                key={p.id}
                part={p}
                sectionName={p.section_id ? sectionById.get(p.section_id)?.name : null}
                inv={inv}
                onEdit={() => openEdit(p)}
                onDelete={() => void removePart(p.id)}
                onToast={onToast}
              />
            ))}
          </div>
        )}
      </section>

      {showEditor && (
        <aside className="rt-card inv-editor">
          <div className="inv-section-head">
            <h3 className="inv-section-title">
              <span className="inv-section-bar" aria-hidden="true" />
              {editing ? 'Editar' : 'Nuevo'} {inv.partSingular.toLowerCase()}
            </h3>
            <button type="button" className="inv-link" onClick={() => setShowEditor(false)}>
              Cerrar
            </button>
          </div>
          <div className="inv-editor__body">
            <label className="block text-xs font-semibold text-ink-500">{inv.skuLabel}</label>
            <input
              className="rt-input w-full"
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
            />
            <label className="block text-xs font-semibold text-ink-500">Nombre</label>
            <input
              className="rt-input w-full"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <label className="block text-xs font-semibold text-ink-500">{inv.sectionSingular}</label>
            <select
              className="rt-input w-full"
              value={form.section_id}
              onChange={(e) => setForm((f) => ({ ...f, section_id: e.target.value }))}
            >
              <option value="">{inv.uncategorizedLabel}</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {inv.enableStock && (
              <>
                <label className="block text-xs font-semibold text-ink-500">Cantidad en bodega</label>
                <input
                  className="rt-input w-full"
                  inputMode="numeric"
                  value={form.qty_on_hand}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, qty_on_hand: e.target.value.replace(/\D/g, '') }))
                  }
                />
                <label className="block text-xs font-semibold text-ink-500">Stock mínimo (alerta)</label>
                <input
                  className="rt-input w-full"
                  inputMode="numeric"
                  value={form.min_qty}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, min_qty: e.target.value.replace(/\D/g, '') }))
                  }
                />
              </>
            )}
            <label className="block text-xs font-semibold text-ink-500">Costo unitario</label>
            <input
              className="rt-input w-full"
              inputMode="numeric"
              value={form.unit_cost}
              onChange={(e) =>
                setForm((f) => ({ ...f, unit_cost: e.target.value.replace(/\D/g, '') }))
              }
            />
            <label className="block text-xs font-semibold text-ink-500">Ubicación / estante</label>
            <input
              className="rt-input w-full"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            />
            <label className="block text-xs font-semibold text-ink-500">Notas</label>
            <textarea
              className="rt-input w-full min-h-[60px]"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <button
              type="button"
              className="rt-btn-primary inv-btn w-full"
              disabled={busy}
              onClick={() => void savePart()}
            >
              Guardar
            </button>
            {editing && (
              <button
                type="button"
                className="w-full text-center text-xs font-semibold text-rose-600"
                onClick={() => void removePart(editing.id)}
              >
                Eliminar del catálogo
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Modal sección */}
      {sectionModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 p-4"
          role="dialog"
          aria-modal
        >
          <div className="rt-card w-full max-w-sm p-5 shadow-xl">
            <h3 className="text-sm font-bold">
              {sectionModal === 'edit' ? 'Editar' : 'Nueva'} {inv.sectionSingular.toLowerCase()}
            </h3>
            <input
              className="rt-input mt-3 w-full"
              placeholder={`Nombre de la ${inv.sectionSingular.toLowerCase()}`}
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
              autoFocus
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="rt-btn-ghost flex-1"
                onClick={() => {
                  setSectionModal(null);
                  setSectionEdit(null);
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="rt-btn-primary flex-1"
                disabled={busy}
                onClick={() => void saveSection()}
              >
                Guardar
              </button>
            </div>
            {sectionModal === 'edit' && sectionEdit && (
              <button
                type="button"
                className="mt-3 w-full text-xs font-semibold text-rose-600"
                onClick={() => void removeSection(sectionEdit.id)}
              >
                Eliminar {inv.sectionSingular.toLowerCase()}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SectionChip({
  active,
  label,
  count,
  onClick,
  onEdit,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
  onEdit?: () => void;
}) {
  if (onEdit) {
    return (
      <div className="inv-chip-row">
        <button
          type="button"
          onClick={onClick}
          className={`inv-chip flex-1${active ? ' inv-chip--on' : ''}`}
        >
          <span className="truncate">{label}</span>
          <span className="inv-chip__count">{count}</span>
        </button>
        <button
          type="button"
          className="inv-chip-edit"
          aria-label="Editar sección"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
        >
          ✎
        </button>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inv-chip${active ? ' inv-chip--on' : ''}`}
    >
      <span className="truncate">{label}</span>
      <span className="inv-chip__count">{count}</span>
    </button>
  );
}

function PartRow({
  part,
  sectionName,
  inv,
  onEdit,
  onDelete,
  onToast,
}: {
  part: InventoryPart;
  sectionName: string | null | undefined;
  inv: ProfileInventory;
  onEdit: () => void;
  onDelete: () => void;
  onToast: (msg: string) => void;
}) {
  const low = inv.enableStock && isLowStock(part);

  return (
    <article className={`inv-row${low ? ' inv-row--low' : ''}${inv.enableStock ? '' : ' inv-row--no-stock'}`}>
      <span className="inv-sku">{part.sku}</span>
      <span className="inv-name" title={part.name}>
        {part.name}
        {part.location ? ` · ${part.location}` : ''}
      </span>
      <span className="inv-sec">{sectionName ?? inv.uncategorizedLabel}</span>
      {inv.enableStock && (
        <>
          <span className="inv-num">{part.qty_on_hand}</span>
          <span className="inv-num">{part.min_qty}</span>
        </>
      )}
      <span className="inv-num">{formatMoney(part.unit_cost)}</span>
      <div className="inv-row-actions">
        <BarcodeLabelButton
          onToast={onToast}
          className="rt-btn-secondary inv-btn inv-btn--sm"
          label="QR"
          payload={{
            title: part.name.slice(0, 40),
            code: part.sku,
            subtitle: sectionName ?? undefined,
          }}
        />
        <button type="button" className="rt-btn-secondary inv-btn inv-btn--sm" onClick={onEdit}>
          Editar
        </button>
        <button type="button" className="inv-link text-rose-600" onClick={onDelete}>
          Quitar
        </button>
      </div>
      <div className="inv-row-actions-mobile md:hidden">
        <button type="button" className="rt-btn-secondary inv-btn inv-btn--sm flex-1" onClick={onEdit}>
          Editar
        </button>
        <BarcodeLabelButton
          onToast={onToast}
          className="rt-btn-secondary inv-btn inv-btn--sm"
          label="QR"
          payload={{
            title: part.name.slice(0, 40),
            code: part.sku,
            subtitle: sectionName ?? undefined,
          }}
        />
      </div>
    </article>
  );
}
