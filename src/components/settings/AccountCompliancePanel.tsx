import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { deleteMemberAccount, deleteOwnerAccount } from '../../services/accountDeletion';
import { DELETE_ACCOUNT_URL, PRIVACY_POLICY_URL } from '../../lib/legalUrls';
import { AdminSection } from '../layout/AdminSection';

interface Props {
  onToast: (msg: string) => void;
}

export function AccountCompliancePanel({ onToast }: Props) {
  const { profile, organization, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmOrg, setConfirmOrg] = useState('');
  const [busy, setBusy] = useState(false);

  const isOwner = profile?.role === 'owner';
  const orgName = organization?.name ?? '';

  async function handleDelete() {
    if (!profile || !organization) return;
    if (!password.trim()) {
      onToast('Ingresa tu contraseña para confirmar');
      return;
    }
    if (isOwner && confirmOrg.trim() !== orgName.trim()) {
      onToast('Escribe el nombre exacto del taller para confirmar');
      return;
    }
    const ok = window.confirm(
      isOwner
        ? 'Se eliminarán permanentemente los datos del taller y tu cuenta. ¿Continuar?'
        : 'Se eliminará tu acceso y cuenta. Los datos del taller se conservan. ¿Continuar?',
    );
    if (!ok) return;

    setBusy(true);
    try {
      if (isOwner) {
        const r = await deleteOwnerAccount({
          uid: profile.id,
          orgId: organization.id,
          password,
        });
        onToast(`Cuenta eliminada (${r.deletedDocs} registros del taller)`);
      } else {
        await deleteMemberAccount({ uid: profile.id, password });
        onToast('Tu cuenta fue eliminada');
      }
      await signOut();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'No se pudo eliminar la cuenta');
    } finally {
      setBusy(false);
      setPassword('');
      setConfirmOrg('');
    }
  }

  return (
    <AdminSection title="Legal y cuenta" hint="Privacidad, Play Store y eliminación de datos">
      <div className="adm-actions flex flex-wrap gap-2">
        <a className="rt-btn-secondary adm-btn adm-btn--sm" href={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">
          Política de privacidad
        </a>
        <a className="rt-btn-secondary adm-btn adm-btn--sm" href={DELETE_ACCOUNT_URL} target="_blank" rel="noreferrer">
          Eliminar cuenta (web)
        </a>
      </div>

      <div className="mt-4 space-y-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4">
        <p className="text-sm font-bold text-rose-900">Zona de peligro — eliminar cuenta</p>
        <p className="text-xs text-rose-800">
          {isOwner
            ? 'Como dueño, se borran los datos del taller (clientes, órdenes, inventario) y tu acceso. Exporta CSV antes si necesitas respaldo.'
            : 'Se elimina solo tu perfil y acceso. El taller y sus datos permanecen.'}
        </p>
        {isOwner && (
          <label className="block text-xs font-semibold text-slate-700">
            Escribe el nombre del taller: <strong>{orgName}</strong>
            <input
              className="rt-input mt-1 w-full"
              value={confirmOrg}
              onChange={(e) => setConfirmOrg(e.target.value)}
              placeholder={orgName}
              autoComplete="off"
            />
          </label>
        )}
        <label className="block text-xs font-semibold text-slate-700">
          Contraseña actual
          <input
            className="rt-input mt-1 w-full"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>
        <button
          type="button"
          className="rt-btn-danger adm-btn w-full sm:w-auto"
          disabled={busy}
          onClick={() => void handleDelete()}
        >
          {busy ? 'Eliminando…' : isOwner ? 'Eliminar taller y cuenta' : 'Eliminar mi cuenta'}
        </button>
      </div>
    </AdminSection>
  );
}
