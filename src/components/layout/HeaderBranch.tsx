import { useAuth } from '../../context/AuthContext';
import { useBranch } from '../../context/BranchContext';

/** Selector de sede — misma piel que el chip «Online» (.cc-status). */
export function HeaderBranch() {
  const { profile } = useAuth();
  const { branches, activeBranchId, filterMode, setActiveBranch, setFilterMode, loading } = useBranch();

  if (loading || branches.length === 0) return null;

  const multi = branches.length > 1;
  const isOwner = profile?.role === 'owner';

  return (
    <div className="cc-branch hidden lg:flex">
      {multi && (
        <select
          className="cc-status cc-status--branch cc-branch__select"
          value={activeBranchId ?? ''}
          onChange={(e) => setActiveBranch(e.target.value)}
          aria-label="Sede activa"
          title="Sede para nuevas órdenes y filtro"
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
          className="cc-status cc-status--branch cc-branch__select cc-branch__select--narrow"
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
        <span className="cc-status cc-status--branch" title="Sede activa">
          <span className="cc-status__dot" aria-hidden="true" />
          <span className="cc-status__lbl">{branches[0]?.name}</span>
        </span>
      )}
    </div>
  );
}
