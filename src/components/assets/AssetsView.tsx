import { useCallback, useEffect, useState } from 'react';
import { LIFECYCLE_LABELS, type AssetLifecycleStatus } from '../../types/asset';
import { deviceDisplayId } from '../../lib/assetLifecycle';
import {
  getAssetRecord,
  listAssetRecords,
  updateDeviceLifecycle,
  type AssetRecord,
} from '../../services/assets';
import { isReadOnlyRole } from '../../lib/permissions';
import { useAuth } from '../../context/AuthContext';
import { useActiveProfile } from '../../profiles';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';

const STATUS_LABEL: Record<string, string> = {
  recepcion_incompleta: 'Recepción incompleta',
  recepcion: 'Recepción',
  diagnostico: 'Diagnóstico',
  esperando_aprobacion: 'Esperando aprobación',
  esperando_repuesto: 'Esperando repuesto',
  en_reparacion: 'En reparación',
  control_calidad: 'Control calidad',
  listo: 'Listo',
  entregado: 'Entregado',
};

const LIFECYCLE_CLASS: Record<AssetLifecycleStatus, string> = {
  active: 'bg-slate-100 text-slate-700',
  in_service: 'bg-blue-100 text-blue-800',
  warranty: 'bg-amber-100 text-amber-900',
  retired: 'bg-gray-200 text-gray-600',
  disposed: 'bg-red-100 text-red-800',
};

const FILTER_OPTIONS: { id: AssetLifecycleStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'in_service', label: 'En taller' },
  { id: 'active', label: 'En uso' },
  { id: 'warranty', label: 'Garantía' },
  { id: 'retired', label: 'Retirado' },
  { id: 'disposed', label: 'Desechado' },
];

interface Props {
  orgId: string;
  onToast: (msg: string) => void;
  onOpenOrder?: (orderId: string) => void;
}

export function AssetsView({ orgId, onToast, onOpenOrder }: Props) {
  const { profile } = useAuth();
  const activeProfile = useActiveProfile();
  const readOnly = isReadOnlyRole(profile?.role);

  const [query, setQuery] = useState('');
  const [lifecycleFilter, setLifecycleFilter] = useState<AssetLifecycleStatus | 'all'>('all');
  const [rows, setRows] = useState<AssetRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AssetRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [lifecycleForm, setLifecycleForm] = useState({
    lifecycle_status: 'active' as AssetLifecycleStatus,
    asset_tag: '',
    warranty_until: '',
    lifecycle_notes: '',
  });

  const refresh = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const list = await listAssetRecords(orgId, {
        query,
        lifecycle: lifecycleFilter,
      });
      setRows(list);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al cargar activos');
    } finally {
      setLoading(false);
    }
  }, [orgId, query, lifecycleFilter, onToast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const loadDetail = useCallback(
    async (deviceId: string) => {
      setSelectedId(deviceId);
      setLoading(true);
      try {
        const rec = await getAssetRecord(orgId, deviceId);
        setDetail(rec);
        if (rec) {
          setLifecycleForm({
            lifecycle_status: rec.device.lifecycle_status ?? 'active',
            asset_tag: rec.device.asset_tag ?? '',
            warranty_until: rec.device.warranty_until?.slice(0, 10) ?? '',
            lifecycle_notes: rec.device.lifecycle_notes ?? '',
          });
        }
      } catch (e) {
        onToast(e instanceof Error ? e.message : 'Error al abrir activo');
      } finally {
        setLoading(false);
      }
    },
    [orgId, onToast],
  );

  async function saveLifecycle() {
    if (!detail || readOnly) return;
    try {
      await updateDeviceLifecycle(detail.device.id, {
        lifecycle_status: lifecycleForm.lifecycle_status,
        asset_tag: lifecycleForm.asset_tag.trim(),
        warranty_until: lifecycleForm.warranty_until || null,
        lifecycle_notes: lifecycleForm.lifecycle_notes.trim(),
      });
      onToast('Ciclo de vida actualizado');
      await loadDetail(detail.device.id);
      await refresh();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  }

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="activos"
          compact
          showDescOnMd
          eyebrow="Activos"
          profile={{ name: activeProfile.name, icon: activeProfile.icon }}
          title={`Registro de ${activeProfile.assetNounPlural}`}
          description="IMEI, serie, etiqueta interna, garantía e historial de servicio por activo."
        />
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="rt-input min-w-[220px] flex-1"
          placeholder="Buscar marca, IMEI, serie, etiqueta o cliente…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="rt-input w-auto"
          value={lifecycleFilter}
          onChange={(e) => setLifecycleFilter(e.target.value as AssetLifecycleStatus | 'all')}
        >
          {FILTER_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {loading && <span className="text-sm text-slate-500">Cargando…</span>}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(280px,360px)_1fr]">
        <div className="rt-card max-h-[70vh] overflow-y-auto p-3">
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">
            {rows.length} activos
          </p>
          {rows.length === 0 && (
            <p className="px-2 py-6 text-sm text-slate-500">
              Registra equipos en Clientes → ficha del cliente → Equipos.
            </p>
          )}
          {rows.map((r) => (
            <button
              key={r.device.id}
              type="button"
              onClick={() => void loadDetail(r.device.id)}
              className={`mb-1 w-full rounded-lg border p-3 text-left transition-colors ${
                selectedId === r.device.id
                  ? 'border-accent-blue bg-accent-blue/10'
                  : 'border-transparent hover:bg-slate-50 dark:hover:bg-surface-elevated'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold">
                  {r.device.brand} {r.device.model}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${LIFECYCLE_CLASS[r.lifecycle]}`}
                >
                  {LIFECYCLE_LABELS[r.lifecycle]}
                </span>
              </div>
              <div className="text-xs text-slate-500">{deviceDisplayId(r.device)}</div>
              <div className="text-xs text-slate-500">{r.customer?.name ?? '—'}</div>
              <div className="mt-1 text-[11px] text-slate-400">
                {r.orderCount} servicios
                {r.lastServiceAt ? ` · último ${r.lastServiceAt.slice(0, 10)}` : ''}
              </div>
            </button>
          ))}
        </div>

        <div className="rt-card min-h-[400px] p-5">
          {!detail && (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-slate-500">
              <span className="mb-2 text-4xl" aria-hidden="true">
                📦
              </span>
              <p>Selecciona un activo para ver ciclo de vida e historial</p>
            </div>
          )}

          {detail && (
            <div className="space-y-5">
              <div>
                <h3 className="text-lg font-bold">
                  {detail.device.brand} {detail.device.model}
                </h3>
                <p className="text-sm text-slate-600">
                  Cliente: <strong>{detail.customer?.name ?? '—'}</strong>
                  {detail.customer?.phone ? ` · ${detail.customer.phone}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  IMEI: {detail.device.imei || '—'} · Serie: {detail.device.serial || '—'}
                </p>
                <span
                  className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${LIFECYCLE_CLASS[detail.lifecycle]}`}
                >
                  {LIFECYCLE_LABELS[detail.lifecycle]}
                </span>
                {detail.openOrderId && onOpenOrder && (
                  <button
                    type="button"
                    className="ml-3 text-sm font-bold text-accent-blue"
                    onClick={() => onOpenOrder(detail.openOrderId!)}
                  >
                    Ver orden abierta →
                  </button>
                )}
              </div>

              {!readOnly && (
                <section className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                  <h4 className="mb-3 text-sm font-bold text-slate-800">Ciclo de vida</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="rt-label">Estado registrado</label>
                      <select
                        className="rt-input"
                        value={lifecycleForm.lifecycle_status}
                        onChange={(e) =>
                          setLifecycleForm({
                            ...lifecycleForm,
                            lifecycle_status: e.target.value as AssetLifecycleStatus,
                          })
                        }
                      >
                        {(Object.keys(LIFECYCLE_LABELS) as AssetLifecycleStatus[])
                          .filter((s) => s !== 'in_service')
                          .map((s) => (
                            <option key={s} value={s}>
                              {LIFECYCLE_LABELS[s]}
                            </option>
                          ))}
                      </select>
                      <p className="mt-1 text-[11px] text-slate-500">
                        «En taller» se calcula si hay una orden abierta.
                      </p>
                    </div>
                    <div>
                      <label className="rt-label">Etiqueta interna</label>
                      <input
                        className="rt-input"
                        value={lifecycleForm.asset_tag}
                        onChange={(e) =>
                          setLifecycleForm({ ...lifecycleForm, asset_tag: e.target.value })
                        }
                        placeholder="ACT-001"
                      />
                    </div>
                    <div>
                      <label className="rt-label">Garantía hasta</label>
                      <input
                        type="date"
                        className="rt-input"
                        value={lifecycleForm.warranty_until}
                        onChange={(e) =>
                          setLifecycleForm({ ...lifecycleForm, warranty_until: e.target.value })
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="rt-label">Notas de activo</label>
                      <textarea
                        className="rt-input min-h-[72px]"
                        rows={2}
                        value={lifecycleForm.lifecycle_notes}
                        onChange={(e) =>
                          setLifecycleForm({ ...lifecycleForm, lifecycle_notes: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <button type="button" className="rt-btn-primary mt-3" onClick={() => void saveLifecycle()}>
                    Guardar ciclo de vida
                  </button>
                </section>
              )}

              <section>
                <h4 className="rt-section-title mb-2 text-sm">Línea de tiempo de servicio</h4>
                {detail.orders.length === 0 ? (
                  <p className="text-sm text-slate-500">Sin órdenes vinculadas a este equipo.</p>
                ) : (
                  <ul className="space-y-2">
                    {detail.orders.map((o) => (
                      <li
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-3 dark:border-surface-border"
                      >
                        <div>
                          <div className="font-semibold">
                            Orden #{o.order_number}{' '}
                            <span className="font-normal text-slate-500">
                              {o.created_at.slice(0, 10)}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500">
                            {STATUS_LABEL[o.status] ?? o.status}
                            {o.failure_reported ? ` · ${o.failure_reported.slice(0, 60)}` : ''}
                          </div>
                        </div>
                        {onOpenOrder && (
                          <button
                            type="button"
                            className="text-sm font-bold text-accent-blue"
                            onClick={() => onOpenOrder(o.id)}
                          >
                            Abrir
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </SectionShell>
  );
}
