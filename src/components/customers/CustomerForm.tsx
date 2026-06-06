import { useState } from 'react';
import type { Customer, CustomerInput } from '../../types/database';

interface Props {
  initial?: Customer | null;
  onSave: (input: CustomerInput) => Promise<void>;
  onCancel: () => void;
  corporateOptions?: { id: string; name: string }[];
}

const empty: CustomerInput = {
  name: '',
  document: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  corporate_account_id: null,
};

export function CustomerForm({ initial, onSave, onCancel, corporateOptions }: Props) {
  const [form, setForm] = useState<CustomerInput>(
    initial
      ? {
          name: initial.name,
          document: initial.document,
          phone: initial.phone,
          email: initial.email,
          address: initial.address,
          notes: initial.notes,
          corporate_account_id: initial.corporate_account_id ?? null,
        }
      : empty,
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    setBusy(true);
    try {
      await onSave(form);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="rt-label">Nombre *</label>
        <input
          className="rt-input"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="rt-label">Teléfono / WhatsApp *</label>
          <input
            className="rt-input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="3001234567"
            required
          />
        </div>
        <div>
          <label className="rt-label">Documento</label>
          <input
            className="rt-input"
            value={form.document}
            onChange={(e) => setForm({ ...form, document: e.target.value })}
          />
        </div>
      </div>
      <div>
        <label className="rt-label">Correo</label>
        <input
          className="rt-input"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
      </div>
      <div>
        <label className="rt-label">Dirección</label>
        <input
          className="rt-input"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
      </div>
      {corporateOptions && corporateOptions.length > 0 && (
        <div>
          <label className="rt-label">Empresa B2B (opcional)</label>
          <select
            className="rt-input"
            value={form.corporate_account_id ?? ''}
            onChange={(e) =>
              setForm({
                ...form,
                corporate_account_id: e.target.value ? e.target.value : null,
              })
            }
          >
            <option value="">— Particular —</option>
            {corporateOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div>
        <label className="rt-label">Notas internas</label>
        <textarea
          className="rt-input resize-none"
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="rt-btn-secondary flex-1">
          Cancelar
        </button>
        <button type="submit" className="rt-btn-primary flex-1" disabled={busy}>
          {busy ? 'Guardando…' : initial ? 'Actualizar' : 'Crear cliente'}
        </button>
      </div>
    </form>
  );
}
