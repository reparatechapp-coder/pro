/** F14 — Referencia de tiempos estándar por tipo de trabajo (orientación al técnico). */

export interface StandardTimeHint {
  category: string;
  hoursTypical: number;
  hoursMax: number;
}

const RULES: { pattern: RegExp; category: string; hoursTypical: number; hoursMax: number }[] = [
  { pattern: /pantalla|display|lcd|oled/i, category: 'Cambio de pantalla', hoursTypical: 24, hoursMax: 48 },
  { pattern: /bater[ií]a|battery/i, category: 'Cambio de batería', hoursTypical: 12, hoursMax: 24 },
  { pattern: /puerto|charging|carga|usb|type-?c/i, category: 'Puerto de carga', hoursTypical: 24, hoursMax: 48 },
  { pattern: /c[aá]mara|camera/i, category: 'Cámara', hoursTypical: 24, hoursMax: 72 },
  { pattern: /micr[oó]fono|altavoz|audio|speaker/i, category: 'Audio', hoursTypical: 24, hoursMax: 48 },
  { pattern: /placa|motherboard|ic\b|reballing|soldadura/i, category: 'Placa / microsoldadura', hoursTypical: 72, hoursMax: 168 },
  { pattern: /software|formateo|flasheo|frp|cuenta/i, category: 'Software / cuenta', hoursTypical: 8, hoursMax: 24 },
  { pattern: /aceite|frenos|pastillas|filtro/i, category: 'Mantenimiento vehículo', hoursTypical: 48, hoursMax: 96 },
  { pattern: /motor|transmisi[oó]n|embrague/i, category: 'Mecánica mayor', hoursTypical: 120, hoursMax: 240 },
  { pattern: /nevera|lavadora|refriger/i, category: 'Electrodoméstico', hoursTypical: 48, hoursMax: 120 },
  { pattern: /garant[ií]a|warranty/i, category: 'Gestión en garantía', hoursTypical: 72, hoursMax: 168 },
];

export function suggestStandardTime(input: {
  declaredFault?: string;
  repairWork?: string;
  deviceType?: string;
}): StandardTimeHint | null {
  const text = `${input.declaredFault ?? ''} ${input.repairWork ?? ''} ${input.deviceType ?? ''}`.toLowerCase();
  if (!text.trim()) return null;
  for (const r of RULES) {
    if (r.pattern.test(text)) {
      return {
        category: r.category,
        hoursTypical: r.hoursTypical,
        hoursMax: r.hoursMax,
      };
    }
  }
  return null;
}

export function formatStandardTimeHint(h: StandardTimeHint): string {
  return `${h.category}: típico ${h.hoursTypical}h · máximo orientativo ${h.hoursMax}h`;
}
