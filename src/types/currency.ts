/** Monedas soportadas en talleres LATAM (F29). */
export type WorkshopCurrencyCode = 'COP' | 'USD' | 'MXN' | 'PEN' | 'CLP' | 'ARS' | 'BRL';

export interface CurrencyOption {
  code: WorkshopCurrencyCode;
  label: string;
  locale: string;
  fractionDigits: number;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'COP', label: 'Peso colombiano (COP)', locale: 'es-CO', fractionDigits: 0 },
  { code: 'USD', label: 'Dólar estadounidense (USD)', locale: 'en-US', fractionDigits: 2 },
  { code: 'MXN', label: 'Peso mexicano (MXN)', locale: 'es-MX', fractionDigits: 2 },
  { code: 'PEN', label: 'Sol peruano (PEN)', locale: 'es-PE', fractionDigits: 2 },
  { code: 'CLP', label: 'Peso chileno (CLP)', locale: 'es-CL', fractionDigits: 0 },
  { code: 'ARS', label: 'Peso argentino (ARS)', locale: 'es-AR', fractionDigits: 0 },
  { code: 'BRL', label: 'Real brasileño (BRL)', locale: 'pt-BR', fractionDigits: 2 },
];

export function currencyMeta(code: WorkshopCurrencyCode): CurrencyOption {
  return CURRENCY_OPTIONS.find((c) => c.code === code) ?? CURRENCY_OPTIONS[0];
}
