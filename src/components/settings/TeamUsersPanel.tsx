import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Profile, TeamInvite } from '../../types/database';
import { AdminSection } from '../layout/AdminSection';
import {
  ROLE_LIMITS,
  canManageTeam,
  inviteableRoles,
  roleLabel,
} from '../../lib/permissions';
import {
  countRoles,
  createTeamInvite,
  listOrgInvites,
  listOrgMembers,
  revokeTeamInvite,
} from '../../services/teamUsers';

interface Props {
  onToast: (msg: string) => void;
}

export function TeamUsersPanel({ onToast }: Props) {
  const { organization, profile, authUser } = useAuth();
  const [members, setMembers] = useState<Profile[]>([]);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'worker'>('worker');

  const reload = useCallback(async () => {
    if (!organization) return;
    const [m, i] = await Promise.all([listOrgMembers(organization.id), listOrgInvites(organization.id)]);
    setMembers(m);
    setInvites(i);
  }, [organization]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!organization || !profile || !canManageTeam(profile.role)) return null;

  const counts = countRoles(members, invites);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!organization || !authUser) return;
    setBusy(true);
    try {
      const inv = await createTeamInvite({
        orgId: organization.id,
        ownerUid: authUser.uid,
        email,
        name,
        role,
      });
      onToast(`Invitación creada — código ${inv.invite_code}`);
      setName('');
      setEmail('');
      await reload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo invitar');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string) {
    setBusy(true);
    try {
      await revokeTeamInvite(id);
      onToast('Invitación cancelada');
      await reload();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error al cancelar');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminSection
      title="Equipo y permisos"
      hint="Solo el dueño crea usuarios · máx. 1 dueño, 1 admin y 3 trabajadores"
      barTone="violet"
    >
      <div className="team-users__quota">
        <span className="team-users__quota-item">
          Dueño <strong>{counts.owner}/{ROLE_LIMITS.owner}</strong>
        </span>
        <span className="team-users__quota-item">
          Admin <strong>{counts.admin}/{ROLE_LIMITS.admin}</strong>
        </span>
        <span className="team-users__quota-item">
          Trabajadores <strong>{counts.worker}/{ROLE_LIMITS.worker}</strong>
        </span>
      </div>

      <form className="team-users__form" onSubmit={handleInvite}>
        <label className="login-field">
          <span className="login-field__lbl">Nombre del usuario</span>
          <input
            className="rt-input login-field__input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ej. María López"
          />
        </label>
        <label className="login-field">
          <span className="login-field__lbl">Correo (debe confirmarlo para entrar)</span>
          <input
            className="rt-input login-field__input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="usuario@correo.com"
          />
        </label>
        <label className="login-field">
          <span className="login-field__lbl">Rol</span>
          <select
            className="rt-input login-field__input"
            value={role}
            onChange={(e) => setRole(e.target.value as 'admin' | 'worker')}
          >
            {inviteableRoles().map((r) => (
              <option key={r} value={r} disabled={counts[r] >= ROLE_LIMITS[r]}>
                {roleLabel(r)}
                {counts[r] >= ROLE_LIMITS[r] ? ' (cupo lleno)' : ''}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rt-btn-primary" disabled={busy}>
          {busy ? 'Creando…' : 'Invitar usuario'}
        </button>
      </form>

      <p className="team-users__hint">
        El invitado debe registrarse con <strong>el mismo correo</strong> y el código que recibirás al
        invitar. Después confirma el email para acceder.
      </p>

      {members.length > 0 ? (
        <div className="team-users__list">
          <p className="team-users__list-title">Usuarios activos</p>
          {members.map((m) => (
            <div key={m.id} className="team-users__row">
              <div className="team-users__row-main">
                <span className="team-users__row-name">{m.name}</span>
                <span className="team-users__row-email">{m.email}</span>
              </div>
              <span className={`team-users__role team-users__role--${normalizeRoleClass(m.role)}`}>
                {roleLabel(m.role)}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {invites.length > 0 ? (
        <div className="team-users__list">
          <p className="team-users__list-title">Invitaciones pendientes</p>
          {invites.map((inv) => (
            <div key={inv.id} className="team-users__row team-users__row--pending">
              <div className="team-users__row-main">
                <span className="team-users__row-name">{inv.name}</span>
                <span className="team-users__row-email">{inv.email}</span>
                <span className="team-users__code">Código: {inv.invite_code}</span>
              </div>
              <div className="team-users__row-actions">
                <span className={`team-users__role team-users__role--${inv.role}`}>{roleLabel(inv.role)}</span>
                <button
                  type="button"
                  className="team-users__revoke"
                  disabled={busy}
                  onClick={() => void handleRevoke(inv.id)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </AdminSection>
  );
}

function normalizeRoleClass(role: string): string {
  if (role === 'owner' || role === 'admin' || role === 'worker') return role;
  return 'worker';
}
