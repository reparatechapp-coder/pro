import { useEffect, useState } from 'react';
import type { CorporateAccount, CorporateAccountInput } from '../../types/corporate';
import {
  b2bPortalUrl,
  deleteCorporateAccount,
  listCorporateAccounts,
  listCustomersForCorporate,
  refreshB2bPortalSnapshot,
  upsertCorporateAccount,
} from '../../services/corporateAccounts';
import { listCustomers, updateCustomer } from '../../services/customers';

interface Props {
  orgId: string;
  onToast: (msg: string) => void;
}

const empty: CorporateAccountInput = {
  name: '',
  nit: '',
  contact_name: '',
  contact_email: '',
  contact_phone: '',
  payment_terms_days: 30,
  notes: '',
};

export function CorporateAccountsPanel({ orgId, onToast }: Props) {
  const [rows, setRows] = useState<CorporateAccount[]>([]);
  const [form, setForm] = useState<CorporateAccountInput>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkCustomerId, setLinkCustomerId] = useState('');
  const [allCustomers, setAllCustomers] = useState<{ id: string; name: string }[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [linked, setLinked] = useState<{ id: string; name: string }[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);

  const load = () => {
    void listCorporateAccounts(orgId).then(setRows);
    void listCustomers(orgId).then((list) =>
      setAllCustomers(list.map((c) => ({ id: c.id, name: c.name }))),
    );
  };

  useEffect(() => {
    load();
  }, [orgId]);

  useEffect(() => {
    if (!expandedId) {
      setLinked([]);
      return;
    }
    const acc = rows.find((a) => a.id === expandedId);
    if (!acc) return;
    void listCustomersForCorporate(acc).then((list) =>
      setLinked(list.map((c) => ({ id: c.id, name: c.name }))),
    );
  }, [expandedId, rows]);

  async function save() {
    if (!form.name.trim()) {
      onToast('Nombre de empresa obligatorio');
      return;
    }
    setBusy(true);
    try {
      await upsertCorporateAccount(orgId, form, editId ?? undefined);
      setForm(empty);
      setEditId(null);
      load();
      onToast(editId ? 'Empresa actualizada' : 'Cuenta corporativa creada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function remove(a: CorporateAccount) {
    if (!confirm(`¿Eliminar cuenta «${a.name}»?`)) return;
    setBusy(true);
    try {
      await deleteCorporateAccount(orgId, a.id);
      load();
      onToast('Cuenta eliminada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function attachCustomer(accountId: string) {
    if (!linkCustomerId) return;
    setBusy(true);
    try {
      await updateCustomer(linkCustomerId, { corporate_account_id: accountId });
      setLinkCustomerId('');
      load();
      const acc = rows.find((a) => a.id === accountId);
      if (acc) {
        await refreshB2bPortalSnapshot(acc);
        if (expandedId === accountId) {
          const list = await listCustomersForCorporate(acc);
          setLinked(list.map((c) => ({ id: c.id, name: c.name })));
        }
      }
      onToast('Cliente vinculado a la empresa');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  function copyPortalLink(a: CorporateAccount) {
    const url = b2bPortalUrl(a.portal_token);
    void navigator.clipboard.writeText(url).then(
      () => onToast('Link del portal B2B copiado'),
      () => onToast(url),
    );
  }

  async function syncPortal(a: CorporateAccount) {
    setSyncingId(a.id);
    try {
      await refreshB2bPortalSnapshot(a);
      onToast(`Portal de «${a.name}» actualizado`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'No se pudo actualizar el portal');
    } finally {
      setSyncingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-500">
        Empresas con convenio: ven todas las órdenes de sus empleados/usuarios en un solo portal. Vincula
        clientes existentes a cada cuenta. Con Firebase, el enlace se actualiza solo al cambiar órdenes de
        esos clientes; usa <strong className="font-semibold text-ink-700">Actualizar portal</strong> en cada
        empresa si necesitas forzar la sincronización.
      </p>

      <ul className="space-y-2">
        {rows.map((a) => (
          <li key={a.id} className="rt-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <strong className="text-ink-900">{a.name}</strong>
                <span className="ml-2 font-mono text-xs text-ink-500">{a.nit}</span>
                <p className="mt-1 text-xs text-ink-500">
                  {a.contact_name} · Plazo {a.payment_terms_days}d
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  className="rt-btn-secondary text-xs"
                  title="Republicar órdenes y totales en el enlace corporativo"
                  disabled={busy || syncingId === a.id}
                  onClick={() => void syncPortal(a)}
                >
                  {syncingId === a.id ? 'Actualizando…' : 'Actualizar portal'}
                </button>
                <button type="button" className="rt-btn-secondary text-xs" onClick={() => copyPortalLink(a)}>
                  Copiar portal B2B
                </button>
                <button
                  type="button"
                  className="rt-btn-secondary text-xs"
                  onClick={() => {
                    setExpandedId(expandedId === a.id ? null : a.id);
                  }}
                >
                  {expandedId === a.id ? 'Ocultar' : 'Vincular clientes'}
                </button>
                <button
                  type="button"
                  className="rt-btn-secondary text-xs"
                  onClick={() => {
                    setEditId(a.id);
                    setForm({
                      name: a.name,
                      nit: a.nit,
                      contact_name: a.contact_name,
                      contact_email: a.contact_email,
                      contact_phone: a.contact_phone,
                      payment_terms_days: a.payment_terms_days,
                      notes: a.notes,
                    });
                  }}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="rt-btn-secondary text-xs text-rose-700"
                  disabled={busy}
                  onClick={() => void remove(a)}
                >
                  Quitar
                </button>
              </div>
            </div>
            {expandedId === a.id && (
              <div className="mt-3 border-t border-ink-100 pt-3">
                <p className="text-xs font-bold text-ink-600">Clientes vinculados</p>
                {linked.length === 0 ? (
                  <p className="mt-1 text-xs text-ink-400">Ninguno — asigna desde el selector.</p>
                ) : (
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {linked.map((c) => (
                      <li
                        key={c.id}
                        className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-700"
                      >
                        {c.name}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2 flex gap-2">
                  <select
                    className="rt-input flex-1 text-sm"
                    value={linkCustomerId}
                    onChange={(e) => setLinkCustomerId(e.target.value)}
                  >
                    <option value="">Elegir cliente…</option>
                    {allCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="rt-btn-primary text-sm"
                    disabled={!linkCustomerId || busy}
                    onClick={() => void attachCustomer(a.id)}
                  >
                    Vincular
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="rt-card space-y-3 p-4">
        <h3 className="text-sm font-bold text-ink-800">{editId ? 'Editar empresa' : 'Nueva cuenta corporativa'}</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="rt-label">Razón social *</span>
            <input
              className="rt-input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="rt-label">NIT</span>
            <input
              className="rt-input"
              value={form.nit}
              onChange={(e) => setForm((f) => ({ ...f, nit: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="rt-label">Plazo pago (días)</span>
            <input
              type="number"
              min={0}
              className="rt-input"
              value={form.payment_terms_days}
              onChange={(e) =>
                setForm((f) => ({ ...f, payment_terms_days: Number(e.target.value) || 0 }))
              }
            />
          </label>
          <label className="block">
            <span className="rt-label">Contacto</span>
            <input
              className="rt-input"
              value={form.contact_name}
              onChange={(e) => setForm((f) => ({ ...f, contact_name: e.target.value }))}
            />
          </label>
          <label className="block">
            <span className="rt-label">Correo contacto</span>
            <input
              className="rt-input"
              value={form.contact_email}
              onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))}
            />
          </label>
        </div>
        <button type="button" className="rt-btn-primary text-sm" disabled={busy} onClick={() => void save()}>
          {editId ? 'Guardar' : 'Crear cuenta B2B'}
        </button>
      </div>
    </div>
  );
}
