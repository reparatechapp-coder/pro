import { isFirestoreActive } from '../lib/firebase';
import { fbGet, fbUpdate } from '../lib/firestore';
import type { Organization } from '../types/database';
import { DEFAULT_WORKSHOP, type WorkshopSettings } from '../types/workshop';
import type { WorkshopCurrencyCode } from '../types/currency';
import { CURRENCY_OPTIONS } from '../types/currency';

function normalizeCurrency(code?: string): WorkshopCurrencyCode {
  const ok = CURRENCY_OPTIONS.some((c) => c.code === code);
  return ok ? (code as WorkshopCurrencyCode) : 'COP';
}

const key = (orgId: string) => `reparatech-workshop-${orgId}`;

interface OrgSettingsDoc {
  name?: string;
  nit?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  email?: string;
  default_warranty_days?: number;
  pdf_clauses?: string;
  currency_code?: string;
  locale_id?: string;
  default_tax_percent?: number;
}

function mergeSettings(orgName: string, partial: Partial<WorkshopSettings>): WorkshopSettings {
  return { ...DEFAULT_WORKSHOP, name: orgName, ...partial };
}

export async function loadWorkshopSettings(org: Organization | null): Promise<WorkshopSettings> {
  if (!org) return { ...DEFAULT_WORKSHOP };

  let localExtra: Partial<WorkshopSettings> = {};
  try {
    const raw = localStorage.getItem(key(org.id));
    if (raw) localExtra = JSON.parse(raw);
  } catch {
    /* ignore */
  }

  if (isFirestoreActive()) {
    const data = await fbGet<OrgSettingsDoc>('organizations', org.id);
    if (data) {
      return mergeSettings(data.name ?? org.name, {
        ...localExtra,
        name: data.name ?? org.name,
        nit: data.nit ?? '',
        phone: data.phone ?? '',
        whatsapp: data.whatsapp ?? data.phone ?? '',
        email: data.email ?? '',
        address: data.address ?? '',
        defaultWarrantyDays: data.default_warranty_days ?? localExtra.defaultWarrantyDays ?? 30,
        pdfClauses: data.pdf_clauses || localExtra.pdfClauses || DEFAULT_WORKSHOP.pdfClauses,
        currencyCode: normalizeCurrency(localExtra.currencyCode ?? data.currency_code),
        localeId: localExtra.localeId ?? data.locale_id ?? DEFAULT_WORKSHOP.localeId,
        defaultTaxPercent:
          localExtra.defaultTaxPercent ?? data.default_tax_percent ?? DEFAULT_WORKSHOP.defaultTaxPercent,
      });
    }
  }

  return mergeSettings(org.name, localExtra);
}

export async function saveWorkshopSettings(orgId: string, settings: WorkshopSettings): Promise<void> {
  saveWorkshopSettingsLocal(orgId, settings);

  if (!isFirestoreActive()) return;

  await fbUpdate('organizations', orgId, {
    name: settings.name,
    nit: settings.nit,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    address: settings.address,
    email: settings.email,
    default_warranty_days: settings.defaultWarrantyDays,
    pdf_clauses: settings.pdfClauses,
    currency_code: settings.currencyCode ?? 'COP',
    locale_id: settings.localeId ?? '',
    default_tax_percent: settings.defaultTaxPercent ?? 0,
  });
}

export function saveWorkshopSettingsLocal(orgId: string, settings: Partial<WorkshopSettings>): void {
  const prev = localStorage.getItem(key(orgId));
  const base = prev ? JSON.parse(prev) : {};
  localStorage.setItem(key(orgId), JSON.stringify({ ...base, ...settings }));
}
