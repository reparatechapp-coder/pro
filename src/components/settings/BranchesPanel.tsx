import { useEffect, useState } from 'react';
import type { BranchInput, WorkshopBranch } from '../../types/branch';
import { deleteBranch, listBranches, upsertBranch } from '../../services/branches';
import { useBranch } from '../../context/BranchContext';
import { AdminSection } from '../layout/AdminSection';

interface Props {
  orgId: string;
  onToast: (msg: string) => void;
}

const emptyForm: BranchInput = { name: '', code: '', address: '', phone: '' };

export function BranchesPanel({ orgId, onToast }: Props) {
  const { reloadBranches } = useBranch();
  const [rows, setRows] = useState<WorkshopBranch[]>([]);
  const [form, setForm] = useState<BranchInput>(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    void listBranches(orgId).then(setRows);
  };

  useEffect(() => {
    load();
  }, [orgId]);

  async function save() {
    if (!form.name.trim()) {
      onToast('Nombre de sucursal obligatorio');
      return;
    }
    setBusy(true);
    try {
      await upsertBranch(orgId, form, editId ?? undefined);
      setForm(emptyForm);
      setEditId(null);
      load();
      await reloadBranches();
      onToast(editId ? 'Sucursal actualizada' : 'Sucursal creada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function remove(b: WorkshopBranch) {
    if (!confirm(`¿Eliminar sucursal «${b.name}»?`)) return;
    setBusy(true);
    try {
      await deleteBranch(orgId, b.id);
      load();
      await reloadBranches();
      onToast('Sucursal eliminada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminSection title="Sucursales" hint="F10 — sede activa en cabecera" meta={`${rows.length} sedes`}>
      {rows.length > 0 && (
        <div className="adm-list-rows">
          {rows.map((b) => (
            <div key={b.id} className="adm-list-row">
              <div className="adm-list-row__main">
                <span className="adm-list-row__title">{b.name}</span>
                <span className="adm-list-row__sub">
                  <span className="font-mono">{b.code}</span>
                  {b.is_default ? (
                    <span className="adm-badge adm-badge--sky" style={{ marginLeft: 6 }}>
                      Principal
                    </span>
                  ) : null}
                </span>
              </div>
              <span className="flex gap-1">
                <button
                  type="button"
                  className="rt-btn-secondary adm-btn adm-btn--sm"
                  onClick={() => {
                    setEditId(b.id);
                    setForm({
                      name: b.name,
                      code: b.code,
                      address: b.address ?? '',
                      phone: b.phone ?? '',
                    });
                  }}
                >
                  Editar
                </button>
                {!b.is_default && (
                  <button
                    type="button"
                    className="adm-btn adm-btn--sm text-rose-600"
                    style={{ border: 'none', background: 'none', fontWeight: 800 }}
                    disabled={busy}
                    onClick={() => void remove(b)}
                  >
                    Quitar
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="adm-form adm-form--2">
        <label className="adm-form-span block">
          <span className="rt-label">Nombre</span>
          <input
            className="rt-input w-full"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Ej. Sede Medellín"
          />
        </label>
        <label className="block">
          <span className="rt-label">Código</span>
          <input
            className="rt-input w-full font-mono uppercase"
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
            placeholder="MED"
          />
        </label>
        <label className="block">
          <span className="rt-label">Teléfono</span>
          <input
            className="rt-input w-full"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </label>
        <label className="adm-form-span block">
          <span className="rt-label">Dirección</span>
          <input
            className="rt-input w-full"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
        </label>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          className="rt-btn-primary adm-btn"
          disabled={busy}
          onClick={() => void save()}
        >
          {editId ? 'Guardar cambios' : '+ Añadir sucursal'}
        </button>
        {editId && (
          <button
            type="button"
            className="rt-btn-secondary adm-btn"
            onClick={() => {
              setEditId(null);
              setForm(emptyForm);
            }}
          >
            Cancelar
          </button>
        )}
      </div>
    </AdminSection>
  );
}
