import {
  CURRENCY_OPTIONS,
  currencyMeta,
  type CurrencyOption,
  type WorkshopCurrencyCode,
} from '../types/currency';

export interface WorkshopMoneyConfig {
  currencyCode: WorkshopCurrencyCode;
  localeId?: string;
  /** IVA u otro impuesto % — solo referencia en UI/PDF (MVP). */
  defaultTaxPercent?: number;
}

let active: WorkshopMoneyConfig = { currencyCode: 'COP', defaultTaxPercent: 0 };

export function setWorkshopMoneyConfig(cfg: Partial<WorkshopMoneyConfig>): void {
  active = {
    currencyCode: cfg.currencyCode ?? active.currencyCode,
    localeId: cfg.localeId ?? active.localeId,
    defaultTaxPercent: cfg.defaultTaxPercent ?? active.defaultTaxPercent ?? 0,
  };
}

export function getWorkshopMoneyConfig(): WorkshopMoneyConfig {
  return { ...active };
}

function resolveMeta(code?: WorkshopCurrencyCode): CurrencyOption {
  return currencyMeta(code ?? active.currencyCode);
}

/** Monto con símbolo de moneda del taller (F29). */
export function formatCurrency(
  n: number,
  code: WorkshopCurrencyCode = active.currencyCode,
): string {
  const meta = resolveMeta(code);
  const locale = active.localeId?.trim() || meta.locale;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.fractionDigits,
    maximumFractionDigits: meta.fractionDigits,
  }).format(n || 0);
}

/** Subtotal + impuesto % configurado (referencia, no facturación electrónica). */
export function formatWithTaxHint(subtotal: number): string {
  const tax = active.defaultTaxPercent ?? 0;
  const base = formatCurrency(subtotal);
  if (tax <= 0) return base;
  const total = subtotal * (1 + tax / 100);
  return `${base} (+${tax}% ≈ ${formatCurrency(total)})`;
}

export function currencyCodeLabel(code: WorkshopCurrencyCode = active.currencyCode): string {
  return code;
}

export { CURRENCY_OPTIONS };
