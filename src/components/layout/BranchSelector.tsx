import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';
import { roleLabel } from '../../lib/permissions';

export function BranchSelector() {
  const { profile } = useAuth();
  const { branches, activeBranchId, filterMode, setActiveBranch, setFilterMode, loading } = useBranch();

  if (loading || branches.length === 0) return null;

  const multi = branches.length > 1;
  const isOwner = profile?.role === 'owner';

  return (
    <div className="rt-header-branch hidden lg:flex">
      {multi && (
        <select
          className="rt-header-select"
          value={activeBranchId ?? ''}
          onChange={(e) => setActiveBranch(e.target.value)}
          aria-label="Sucursal activa"
          title="Sucursal para nuevas órdenes y filtro"
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>
      )}
      {multi && isOwner && (
        <select
          className="rt-header-select rt-header-select--narrow"
          value={filterMode}
          onChange={(e) => setFilterMode(e.target.value as 'all' | 'branch')}
          aria-label="Alcance del listado"
          title="Ver órdenes de una sede o de todas"
        >
          <option value="branch">Esta sede</option>
          <option value="all">Todas</option>
        </select>
      )}
      {!multi && (
        <span className="rt-header-chip" title="Sede activa">
          {branches[0]?.name}
        </span>
      )}
      {profile && !isOwner && (
        <span className="sr-only">{roleLabel(profile.role)}</span>
      )}
    </div>
  );
}
