import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { loadWorkshopSettings, saveWorkshopSettings } from '../../services/workshopSettings';
import { DEFAULT_WORKSHOP, type WorkshopSettings } from '../../types/workshop';
import { DEFAULT_STATUS_MACROS } from '../../types/macros';
import { exportCustomersCsv, exportInventoryCsv, exportOrdersCsv } from '../../services/dataExport';
import {
  downloadCustomerImportTemplate,
  importCustomersCsv,
} from '../../services/dataImport';
import { PdfClausesEditor } from './PdfClausesEditor';
import { BranchesPanel } from './BranchesPanel';
import { MaintenanceContractsPanel } from '../maintenance/MaintenanceContractsPanel';
import { AdminSection } from '../layout/AdminSection';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { KnowledgeBasePanel } from '../knowledge/KnowledgeBasePanel';
import { SignatureCanvas } from '../reception/SignatureCanvas';
import { useActiveProfile } from '../../profiles';
import { CURRENCY_OPTIONS } from '../../types/currency';
import { setWorkshopMoneyConfig } from '../../lib/currency';
import { canManageTeam, roleLabel, normalizeRole } from '../../lib/permissions';
import { TeamUsersPanel } from './TeamUsersPanel';
import { AccountCompliancePanel } from './AccountCompliancePanel';

interface Props {
  onToast: (msg: string) => void;
}

export function WorkshopSettingsPage({ onToast }: Props) {
  const { organization, profile: authProfile } = useAuth();
  const activeProfile = useActiveProfile();
  const [settings, setSettings] = useState<WorkshopSettings>(DEFAULT_WORKSHOP);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadWorkshopSettings(organization).then(setSettings);
  }, [organization]);

  async function handleSave() {
    if (!organization) return;
    setBusy(true);
    try {
      await saveWorkshopSettings(organization.id, settings);
      setWorkshopMoneyConfig({
        currencyCode: settings.currencyCode,
        localeId: settings.localeId,
        defaultTaxPercent: settings.defaultTaxPercent,
      });
      onToast('Datos del taller guardados — el PDF usará esta información');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setBusy(false);
    }
  }

  function patch(p: Partial<WorkshopSettings>) {
    setSettings((s) => {
      const next = { ...s, ...p };
      if (
        p.currencyCode !== undefined ||
        p.localeId !== undefined ||
        p.defaultTaxPercent !== undefined
      ) {
        setWorkshopMoneyConfig({
          currencyCode: next.currencyCode,
          localeId: next.localeId,
          defaultTaxPercent: next.defaultTaxPercent,
        });
      }
      return next;
    });
  }

  function onLogoFile(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => patch({ logoDataUrl: reader.result as string });
    reader.readAsDataURL(file);
  }

  function addTechnician(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const list = settings.technicians ?? [];
    if (!list.includes(trimmed)) {
      patch({ technicians: [...list, trimmed].sort((a, b) => a.localeCompare(b, 'es')) });
    }
  }

  return (
    <SectionShell
      className="adm-stack--narrow"
      banner={
        <SectionBanner
          variant="taller"
          compact
          showDescOnMd
          eyebrow="Configuración"
          profile={{ name: activeProfile.name, icon: activeProfile.icon }}
          title="Taller"
          description="Acta PDF, datos legales, garantía y firma del taller."
        />
      }
    >
      <div className="adm-stack">
        <TeamUsersPanel onToast={onToast} />

        <AdminSection title="Sector del taller" hint="Perfil fijo de la cuenta" barTone="violet">
          <div className="adm-callout">
            <span className="adm-callout__ico" aria-hidden="true">
              {activeProfile.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="adm-callout__name">{activeProfile.name}</span>
              <span className="adm-callout__tag">{activeProfile.tagline}</span>
            </span>
            <span className="adm-badge adm-badge--ink">🔒 Fijo</span>
          </div>
          <p className="adm-note">
            Cada cuenta opera en <strong>un solo sector</strong>. Para otro sector necesitas otra cuenta.
          </p>
        </AdminSection>

        <AdminSection title="Identidad" hint="Membrete del PDF y contacto">
          <div className="adm-logo-row">
            <div className="adm-logo-preview">
              {settings.logoDataUrl ? (
                <img src={settings.logoDataUrl} alt="Logo del taller" />
              ) : (
                <span style={{ fontSize: 28 }} aria-hidden="true">
                  🔧
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <label className="rt-label">Logo (PNG/JPG)</label>
              <input
                type="file"
                accept="image/*"
                className="text-xs"
                onChange={(e) => onLogoFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          <div className="adm-form adm-form--2">
            <label className="adm-form-span block">
              <span className="rt-label">Nombre del taller</span>
              <input
                className="rt-input w-full"
                value={settings.name}
                onChange={(e) => patch({ name: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="rt-label">NIT</span>
              <input
                className="rt-input w-full"
                value={settings.nit}
                onChange={(e) => patch({ nit: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="rt-label">Garantía predeterminada (días)</span>
              <input
                type="number"
                min={0}
                className="rt-input w-full"
                value={settings.defaultWarrantyDays}
                onChange={(e) => patch({ defaultWarrantyDays: Number(e.target.value) || 30 })}
              />
            </label>
            <label className="adm-form-span block">
              <span className="rt-label">Dirección</span>
              <input
                className="rt-input w-full"
                value={settings.address}
                onChange={(e) => patch({ address: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="rt-label">Teléfono</span>
              <input
                className="rt-input w-full"
                value={settings.phone}
                onChange={(e) => patch({ phone: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="rt-label">WhatsApp</span>
              <input
                className="rt-input w-full"
                value={settings.whatsapp}
                onChange={(e) => patch({ whatsapp: e.target.value })}
              />
            </label>
            <label className="adm-form-span block">
              <span className="rt-label">Correo</span>
              <input
                type="email"
                className="rt-input w-full"
                value={settings.email}
                onChange={(e) => patch({ email: e.target.value })}
              />
            </label>
          </div>
        </AdminSection>

        <AdminSection title="Cláusulas del PDF" hint="F46 — acta de recepción" barTone="amber">
          <PdfClausesEditor
            value={settings.pdfClauses}
            onChange={(pdfClauses) => patch({ pdfClauses })}
          />
        </AdminSection>

        {organization && (
          <AdminSection
            title="Base de conocimiento"
            hint={`Artículos internos · ${activeProfile.name}`}
            barTone="sky"
          >
            <KnowledgeBasePanel
              orgId={organization.id}
              profileId={activeProfile.id}
              author={authProfile?.name ?? 'Administrador'}
              onToast={onToast}
            />
          </AdminSection>
        )}

        <AdminSection title="Equipo técnico" hint="Asignación en Tablero y Kanban">
          <div className="flex flex-wrap gap-2">
            <input
              className="rt-input min-w-[140px] flex-1"
              id="new-tech-name"
              placeholder="Ej. Carlos"
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                addTechnician(e.currentTarget.value);
                e.currentTarget.value = '';
              }}
            />
            <button
              type="button"
              className="rt-btn-secondary adm-btn"
              onClick={() => {
                const input = document.getElementById('new-tech-name') as HTMLInputElement | null;
                if (!input) return;
                addTechnician(input.value);
                input.value = '';
              }}
            >
              + Agregar
            </button>
          </div>
          {(settings.technicians?.length ?? 0) > 0 ? (
            <ul className="adm-chips">
              {settings.technicians!.map((name) => (
                <li key={name} className="adm-chip">
                  {name}
                  <button
                    type="button"
                    aria-label={`Quitar ${name}`}
                    onClick={() =>
                      patch({ technicians: settings.technicians!.filter((t) => t !== name) })
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-note">Sin técnicos — podrás escribir nombres al asignar en el tablero.</p>
          )}
        </AdminSection>

        {organization && authProfile?.role === 'owner' && (
          <BranchesPanel orgId={organization.id} onToast={onToast} />
        )}

        {organization && authProfile?.role === 'owner' && (
          <MaintenanceContractsPanel
            orgId={organization.id}
            workshopName={settings.name || organization.name || 'Taller'}
            onToast={onToast}
          />
        )}

        <AdminSection
          title="Moneda e impuestos"
          hint={`F29 · rol: ${authProfile ? roleLabel(normalizeRole(authProfile.role)) : '—'}${authProfile && canManageTeam(authProfile.role) ? ' · gestión de equipo' : ''}`}
          barTone="green"
        >
          <div className="adm-form adm-form--2">
            <label className="block">
              <span className="rt-label">Moneda</span>
              <select
                className="rt-input w-full"
                value={settings.currencyCode ?? 'COP'}
                onChange={(e) => {
                  const code = e.target.value as WorkshopSettings['currencyCode'];
                  const meta = CURRENCY_OPTIONS.find((c) => c.code === code);
                  patch({ currencyCode: code, localeId: meta?.locale });
                }}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="rt-label">IVA / impuesto % (referencia)</span>
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                className="rt-input w-full"
                value={settings.defaultTaxPercent ?? 0}
                onChange={(e) => patch({ defaultTaxPercent: Math.max(0, Number(e.target.value) || 0) })}
              />
            </label>
          </div>
        </AdminSection>

        <AdminSection title="Recogida y bodegaje" hint="F47 — recordatorios WhatsApp">
          <div className="adm-form adm-form--2">
            <label className="block">
              <span className="rt-label">Días listo antes de recordatorio</span>
              <input
                type="number"
                min={1}
                className="rt-input w-full"
                value={settings.pickupReminderDays ?? 15}
                onChange={(e) => patch({ pickupReminderDays: Number(e.target.value) || 15 })}
              />
            </label>
            <label className="block">
              <span className="rt-label">
                Bodegaje ({settings.currencyCode ?? 'COP'} / día extra)
              </span>
              <input
                type="number"
                min={0}
                className="rt-input w-full"
                value={settings.storageFeePerDayCop ?? 0}
                onChange={(e) => patch({ storageFeePerDayCop: Math.max(0, Number(e.target.value) || 0) })}
              />
            </label>
          </div>
        </AdminSection>

        <AdminSection title="Macros de estado" hint="F21 — notas y WhatsApp automático">
          <button
            type="button"
            className="rt-btn-secondary adm-btn"
            onClick={() => patch({ statusMacros: DEFAULT_STATUS_MACROS })}
          >
            Restaurar macros recomendadas
          </button>
          <div className="adm-list-rows">
            {(settings.statusMacros ?? []).map((m) => (
              <div key={m.id} className="adm-list-row">
                <div className="adm-list-row__main">
                  <span className="adm-list-row__title">{m.onStatus}</span>
                  <span className="adm-list-row__sub">
                    {m.sendWhatsApp ? 'WhatsApp' : 'Sin WhatsApp'}
                    {m.internalNote ? ` · ${m.internalNote}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </AdminSection>

        <AdminSection title="Comunicación con el cliente" hint="CSAT y avisos por estado">
          <div className="adm-toggles">
            <label className="adm-toggle">
              <input
                type="checkbox"
                checked={settings.autoCsatWhatsApp !== false}
                onChange={(e) => patch({ autoCsatWhatsApp: e.target.checked })}
              />
              <span>
                <span className="adm-toggle__title">Encuesta CSAT al entregar</span>
                <span className="adm-toggle__hint">
                  Al marcar «Entregado», abre wa.me con el link del portal para calificar.
                </span>
              </span>
            </label>
            <label className="adm-toggle">
              <input
                type="checkbox"
                checked={settings.autoWhatsAppOnStatus !== false}
                onChange={(e) => patch({ autoWhatsAppOnStatus: e.target.checked })}
              />
              <span>
                <span className="adm-toggle__title">WhatsApp al cambiar estado</span>
                <span className="adm-toggle__hint">
                  Tablero Kanban y «Cambiar estado» en la orden.
                </span>
              </span>
            </label>
          </div>
        </AdminSection>

        <AdminSection title="Datos y pantalla" hint="Exportación CSV e importación">
          <div className="adm-toggles">
            <label className="adm-toggle">
              <input
                type="checkbox"
                checked={Boolean(settings.compactUi)}
                onChange={(e) => patch({ compactUi: e.target.checked })}
              />
              <span>
                <span className="adm-toggle__title">Vista compacta (F25)</span>
                <span className="adm-toggle__hint">Más filas visibles en monitor grande.</span>
              </span>
            </label>
          </div>
          {organization && (
            <div className="adm-actions">
              <button
                type="button"
                className="rt-btn-secondary adm-btn adm-btn--sm"
                disabled={busy}
                onClick={() => {
                  void exportOrdersCsv(organization.id).then((n) => onToast(`${n} órdenes exportadas`));
                }}
              >
                Exportar órdenes
              </button>
              <button
                type="button"
                className="rt-btn-secondary adm-btn adm-btn--sm"
                disabled={busy}
                onClick={() => {
                  void exportCustomersCsv(organization.id).then((n) => onToast(`${n} clientes exportados`));
                }}
              >
                Exportar clientes
              </button>
              <button
                type="button"
                className="rt-btn-secondary adm-btn adm-btn--sm"
                onClick={() => downloadCustomerImportTemplate()}
              >
                Plantilla import.
              </button>
              <label className="rt-btn-secondary adm-btn adm-btn--sm cursor-pointer">
                Importar clientes
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    void importCustomersCsv(organization.id, file).then((r) => {
                      const err = r.errors.length ? ` · ${r.errors[0]}` : '';
                      onToast(
                        `Clientes: ${r.created} nuevos, ${r.updated} actualizados, ${r.skipped} omitidos${err}`,
                      );
                    });
                  }}
                />
              </label>
              <button
                type="button"
                className="rt-btn-secondary adm-btn adm-btn--sm"
                disabled={busy}
                onClick={() => {
                  void exportInventoryCsv(organization.id).then((n) =>
                    onToast(`${n} repuestos exportados`),
                  );
                }}
              >
                Exportar inventario
              </button>
            </div>
          )}
          <p className="adm-note">
            Centro de ayuda:{' '}
            <code className="rounded bg-slate-100 px-1 text-[10px]">
              {typeof window !== 'undefined'
                ? `${window.location.origin}${window.location.pathname}#/kb`
                : '#/kb'}
            </code>
          </p>
        </AdminSection>

        <AdminSection title="Firma del taller" hint="Aparece en el PDF del acta">
          <SignatureCanvas
            value={settings.workshopSignatureDataUrl ?? ''}
            signerName="Representante del taller"
            onSignerNameChange={() => {}}
            onChange={(workshopSignatureDataUrl) =>
              patch({ workshopSignatureDataUrl: workshopSignatureDataUrl || undefined })
            }
          />
        </AdminSection>

        <AccountCompliancePanel onToast={onToast} />

        <div className="adm-save-bar">
          <button
            type="button"
            className="rt-btn-primary adm-btn w-full sm:w-auto"
            disabled={busy}
            onClick={handleSave}
          >
            {busy ? 'Guardando…' : 'Guardar configuración del taller'}
          </button>
        </div>
      </div>
    </SectionShell>
  );
}
