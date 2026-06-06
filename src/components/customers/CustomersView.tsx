import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  createCustomer,
  createDevice,
  deleteCustomer,
  deleteDevice,
  getCustomerByPhone,
  getCustomerWithHistory,
  searchCustomers,
  storageMode,
  updateCustomer,
} from '../../services/customers';
import { listCorporateAccounts } from '../../services/corporateAccounts';
import type { Customer, CustomerInput, CustomerWithHistory, DeviceInput } from '../../types/database';
import { formatFirestoreError } from '../../lib/authErrors';
import { deviceShowsImeiField, loadCategories } from '../../services/deviceTypes';
import { useActiveProfile } from '../../profiles';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { CustomerForm } from './CustomerForm';
import { CorporateAccountsPanel } from './CorporateAccountsPanel';

interface Props {
  onSelectForOrder?: (customer: Customer) => void;
  onToast: (msg: string) => void;
}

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

const GRADE_COLOR: Record<string, string> = {
  'A+': 'text-accent-green',
  A: 'text-accent-blue',
  B: 'text-yellow-500',
  C: 'text-accent-orange',
  D: 'text-red-500',
};

export function CustomersView({ onSelectForOrder, onToast }: Props) {
  const { organizationId: orgId } = useAuth();
  const profile = useActiveProfile();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Customer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CustomerWithHistory | null>(null);
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [loading, setLoading] = useState(false);
  const [section, setSection] = useState<'people' | 'b2b'>('people');
  const [corporateOptions, setCorporateOptions] = useState<{ id: string; name: string }[]>([]);
  const [deviceForm, setDeviceForm] = useState(false);
  const [newDevice, setNewDevice] = useState<DeviceInput>({
    brand: '',
    model: '',
    imei: '',
    serial: '',
    device_type: 'celular',
  });

  useEffect(() => {
    if (!orgId) return;
    void listCorporateAccounts(orgId)
      .then((rows) => setCorporateOptions(rows.map((r) => ({ id: r.id, name: r.name }))))
      .catch(() => setCorporateOptions([]));
  }, [orgId]);

  const refreshList = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const list = await searchCustomers(orgId, query);
      setResults(list);
    } catch (e) {
      onToast(formatFirestoreError(e));
    } finally {
      setLoading(false);
    }
  }, [orgId, query, onToast]);

  const loadDetail = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        const data = await getCustomerWithHistory(id);
        setDetail(data);
        setSelectedId(id);
        setMode('list');
      } catch (e) {
        onToast(formatFirestoreError(e));
      } finally {
        setLoading(false);
      }
    },
    [onToast],
  );

  useEffect(() => {
    const t = setTimeout(refreshList, 200);
    return () => clearTimeout(t);
  }, [refreshList]);

  async function quickPhoneLookup() {
    const digits = query.replace(/\D/g, '');
    if (digits.length < 6 || !orgId) return;
    const found = await getCustomerByPhone(orgId, query);
    if (found) {
      await loadDetail(found.id);
      onToast(`Cliente encontrado: ${found.name}`);
    }
  }

  async function handleSaveCustomer(input: CustomerInput) {
    if (!orgId) return;
    try {
      if (mode === 'edit' && detail) {
        await updateCustomer(detail.id, input);
        onToast('Cliente actualizado');
        await loadDetail(detail.id);
      } else {
        const c = await createCustomer(orgId, input);
        onToast('Cliente creado');
        await loadDetail(c.id);
      }
    } catch (e) {
      onToast(formatFirestoreError(e));
    }
  }

  async function handleAddDevice() {
    if (!detail || !orgId || !newDevice.brand.trim()) return;
    try {
      await createDevice(orgId, detail.id, newDevice);
      onToast('Equipo registrado');
      setDeviceForm(false);
      setNewDevice({ brand: '', model: '', imei: '', serial: '', device_type: 'celular' });
      await loadDetail(detail.id);
    } catch (e) {
      onToast(formatFirestoreError(e));
    }
  }

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="clientes"
          compact
          showDescOnMd
          eyebrow="CRM del taller"
          profile={{ name: profile.name, icon: profile.icon }}
          title="Clientes 360°"
          description={
            <>
              Busca por teléfono, documento o nombre · almacenamiento{' '}
              <strong>{storageMode() === 'firebase' ? 'nube' : 'local'}</strong>
            </>
          }
        />
      }
      nav={{
        variant: 'pills',
        ariaLabel: 'Clientes',
        activeId: section,
        onSelect: (id) => setSection(id as 'people' | 'b2b'),
        items: [
          { id: 'people', label: 'Personas' },
          { id: 'b2b', label: 'Empresas B2B' },
        ],
      }}
    >
      {section === 'b2b' ? (
        <CorporateAccountsPanel orgId={orgId} onToast={onToast} />
      ) : (
      <div className="crm-layout">
        <aside className="crm-sidebar">
          <header className="crm-sidebar__head">
            <span className="crm-sidebar__head-ico" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" width="18" height="18">
                <path
                  d="M10 10.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M4.5 16.5c.9-2.4 3-4 5.5-4s4.6 1.6 5.5 4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <div className="crm-sidebar__head-copy">
              <h2 className="crm-sidebar__title">Directorio</h2>
              <p className="crm-sidebar__subtitle">Teléfono, nombre o documento</p>
            </div>
          </header>

          <div className="crm-sidebar__tools">
            <label className="crm-search" htmlFor="crm-directory-query">
              <svg className="crm-search__ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.25" stroke="currentColor" strokeWidth="1.5" />
                <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                id="crm-directory-query"
                className="crm-search__input"
                placeholder="3001234567 o nombre…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && quickPhoneLookup()}
              />
              {query.trim() ? (
                <button
                  type="button"
                  className="crm-search__clear"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setQuery('')}
                >
                  ×
                </button>
              ) : null}
            </label>

            <div className="crm-sidebar__actions">
              <button
                type="button"
                onClick={quickPhoneLookup}
                className="crm-btn crm-btn--ghost"
                disabled={query.replace(/\D/g, '').length < 6}
              >
                <svg className="crm-btn__ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M4 10h12M12 6l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Buscar
              </button>
              <button
                type="button"
                className="crm-btn crm-btn--primary"
                onClick={() => {
                  setMode('create');
                  setSelectedId(null);
                  setDetail(null);
                }}
              >
                <span className="crm-btn__ico-wrap" aria-hidden="true">
                  <svg className="crm-btn__ico" viewBox="0 0 20 20" fill="none">
                    <path d="M10 5.5v9M5.5 10h9" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
                  </svg>
                </span>
                Nuevo cliente
              </button>
            </div>
          </div>

          <div className="crm-sidebar__list" role="list">
            {loading && results.length === 0 && (
              <p className="crm-sidebar__empty">
                <span className="crm-sidebar__empty-pulse" aria-hidden="true" />
                Buscando…
              </p>
            )}
            {!loading && results.length === 0 && (
              <p className="crm-sidebar__empty">Sin resultados para esta búsqueda</p>
            )}
            {results.map((c) => {
              const initial = (c.name.trim()[0] ?? '?').toUpperCase();
              return (
                <button
                  key={c.id}
                  type="button"
                  role="listitem"
                  onClick={() => loadDetail(c.id)}
                  className={`crm-list-item${selectedId === c.id ? ' crm-list-item--on' : ''}`}
                >
                  <span className="crm-list-item__avatar" aria-hidden="true">
                    {initial}
                  </span>
                  <span className="crm-list-item__body">
                    <span className="crm-list-item__name">{c.name}</span>
                    <span className="crm-list-item__phone">{c.phone}</span>
                  </span>
                  <span className="crm-list-item__chev" aria-hidden="true">
                    ›
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <main className="crm-detail">
          {mode === 'create' && (
            <div className="crm-detail__form">
              <h3 className="crm-detail__form-title">Nuevo cliente</h3>
              <CustomerForm
                corporateOptions={corporateOptions}
                onSave={handleSaveCustomer}
                onCancel={() => setMode('list')}
              />
            </div>
          )}

          {mode === 'edit' && detail && (
            <div className="crm-detail__form">
              <h3 className="crm-detail__form-title">Editar cliente</h3>
              <CustomerForm
                initial={detail}
                corporateOptions={corporateOptions}
                onSave={handleSaveCustomer}
                onCancel={() => setMode('list')}
              />
            </div>
          )}

          {mode === 'list' && !detail && (
            <div className="crm-detail__empty">
              <div className="crm-detail__empty-visual" aria-hidden="true">
                <span className="crm-detail__empty-ring" />
                <span className="crm-detail__empty-ico">
                  <svg viewBox="0 0 24 24" fill="none" width="28" height="28">
                    <path
                      d="M12 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M5.5 19.5c1.1-2.9 3.6-4.5 6.5-4.5s5.4 1.6 6.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </div>
              <p className="crm-detail__empty-kicker">Vista de cliente</p>
              <p className="crm-detail__empty-title">Selecciona un cliente o busca por teléfono</p>
              <p className="crm-detail__empty-hint">
                Ejemplo: <strong>3001234567</strong> → Juan Pérez + historial de órdenes
              </p>
              <button
                type="button"
                className="crm-btn crm-btn--soft"
                onClick={() => {
                  setMode('create');
                  setSelectedId(null);
                  setDetail(null);
                }}
              >
                <span className="crm-btn__ico-wrap" aria-hidden="true">
                  <svg className="crm-btn__ico" viewBox="0 0 20 20" fill="none">
                    <path d="M10 5.5v9M5.5 10h9" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
                  </svg>
                </span>
                Crear primer cliente
              </button>
            </div>
          )}

          {mode === 'list' && detail && (
            <div className="crm-detail__body">
              <header className="crm-detail__hero">
                <div>
                  <h3 className="crm-detail__name">{detail.name}</h3>
                  <p className="crm-detail__meta">
                    {detail.phone} · {detail.email || 'Sin correo'}
                  </p>
                  {detail.document && <p className="crm-detail__doc">Doc: {detail.document}</p>}
                </div>
                <div className="crm-detail__score">
                  <div className={`crm-detail__score-grade ${GRADE_COLOR[detail.score.grade]}`}>
                    {detail.score.grade}
                  </div>
                  <div className="crm-detail__score-lbl">Score interno</div>
                  <div className="crm-detail__score-sub">{detail.score.label}</div>
                </div>
              </header>

              <div className="crm-detail__kpis">
                <div className="crm-detail__kpi">
                  <span className="crm-detail__kpi-lbl">Órdenes</span>
                  <span className="crm-detail__kpi-val">{detail.score.ordersCount}</span>
                </div>
                <div className="crm-detail__kpi">
                  <span className="crm-detail__kpi-lbl">Entregadas</span>
                  <span className="crm-detail__kpi-val">{detail.score.deliveredCount}</span>
                </div>
                <div className="crm-detail__kpi">
                  <span className="crm-detail__kpi-lbl">Sin recoger</span>
                  <span className="crm-detail__kpi-val crm-detail__kpi-val--warn">
                    {detail.score.notPickedUp}
                  </span>
                </div>
                <div className="crm-detail__kpi">
                  <span className="crm-detail__kpi-lbl">Garantías</span>
                  <span className="crm-detail__kpi-val">{detail.score.warrantyClaims}</span>
                </div>
              </div>

              <div className="crm-detail__actions">
                <button type="button" className="crm-btn crm-btn--ghost" onClick={() => setMode('edit')}>
                  Editar
                </button>
                {onSelectForOrder && (
                  <button
                    type="button"
                    className="crm-btn crm-btn--primary"
                    onClick={() => onSelectForOrder(detail)}
                  >
                    Usar en orden
                  </button>
                )}
                <button
                  type="button"
                  className="crm-btn crm-btn--danger"
                  onClick={async () => {
                    if (!confirm('¿Eliminar cliente y su historial local?')) return;
                    await deleteCustomer(detail.id);
                    setDetail(null);
                    setSelectedId(null);
                    onToast('Cliente eliminado');
                    refreshList();
                  }}
                >
                  Eliminar
                </button>
              </div>

              <section className="crm-detail__section">
                <div className="crm-detail__section-head">
                  <h4 className="crm-detail__section-title">
                    <span className="crm-detail__section-bar" aria-hidden="true" />
                    Equipos registrados
                  </h4>
                  <button
                    type="button"
                    className="crm-btn crm-btn--chip"
                    onClick={() => setDeviceForm(!deviceForm)}
                  >
                    + Equipo
                  </button>
                </div>
                {deviceForm && (
                  <div className="crm-detail__device-form">
                    <select
                      className="rt-input"
                      value={newDevice.device_type}
                      onChange={(e) => {
                        const device_type = e.target.value as DeviceInput['device_type'];
                        setNewDevice({
                          ...newDevice,
                          device_type,
                          imei: deviceShowsImeiField(device_type) ? newDevice.imei : '',
                        });
                      }}
                    >
                      {loadCategories().map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      className="rt-input"
                      placeholder="Marca"
                      value={newDevice.brand}
                      onChange={(e) => setNewDevice({ ...newDevice, brand: e.target.value })}
                    />
                    <input
                      className="rt-input"
                      placeholder="Modelo"
                      value={newDevice.model}
                      onChange={(e) => setNewDevice({ ...newDevice, model: e.target.value })}
                    />
                    <input
                      className="rt-input"
                      placeholder={
                        newDevice.device_type === 'pc'
                          ? 'N.º de serie / service tag'
                          : 'N.º de serie'
                      }
                      value={newDevice.serial}
                      onChange={(e) => setNewDevice({ ...newDevice, serial: e.target.value })}
                    />
                    {deviceShowsImeiField(newDevice.device_type) ? (
                      <input
                        className="rt-input"
                        placeholder={
                          newDevice.device_type === 'tablet'
                            ? 'IMEI (si aplica)'
                            : 'IMEI (*#06#)'
                        }
                        value={newDevice.imei}
                        onChange={(e) => setNewDevice({ ...newDevice, imei: e.target.value })}
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={handleAddDevice}
                      className="crm-btn crm-btn--primary crm-detail__device-save"
                    >
                      Guardar equipo
                    </button>
                  </div>
                )}
                <div className="crm-detail__rows">
                  {detail.devices.map((d) => (
                    <div key={d.id} className="crm-detail__row">
                      <div className="crm-detail__row-main">
                        <div className="crm-detail__row-title">
                          {d.brand} {d.model}
                        </div>
                        <div className="crm-detail__row-sub">{d.device_type}</div>
                      </div>
                      <button
                        type="button"
                        className="crm-detail__row-del"
                        onClick={async () => {
                          await deleteDevice(d.id);
                          await loadDetail(detail.id);
                        }}
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                  {detail.devices.length === 0 && (
                    <p className="crm-detail__row-empty">Sin equipos — agrega el primero</p>
                  )}
                </div>
              </section>

              <section className="crm-detail__section">
                <div className="crm-detail__section-head">
                  <h4 className="crm-detail__section-title">
                    <span className="crm-detail__section-bar" aria-hidden="true" />
                    Historial de reparaciones
                  </h4>
                </div>
                <div className="crm-detail__rows">
                  {detail.orders.map((o) => {
                    const dev = detail.devices.find((d) => d.id === o.device_id);
                    const label = dev ? `${dev.brand} ${dev.model}` : 'Equipo';
                    const year = o.created_at.slice(0, 4);
                    return (
                      <div key={o.id} className="crm-detail__row">
                        <div className="crm-detail__row-main">
                          <div className="crm-detail__row-title">
                            {label} <span className="text-ink-400">({year})</span>
                          </div>
                          <div className="crm-detail__row-sub">
                            Orden #{o.order_number} · {STATUS_LABEL[o.status] ?? o.status}
                          </div>
                        </div>
                        <span className="crm-detail__row-tag">#{o.order_number}</span>
                      </div>
                    );
                  })}
                  {detail.orders.length === 0 && (
                    <p className="crm-detail__row-empty">Sin órdenes en base de datos aún</p>
                  )}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
      )}
    </SectionShell>
  );
}
