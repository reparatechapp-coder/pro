import { createCustomer, listCustomers, updateCustomer } from './customers';
import type { CustomerInput } from '../types/database';

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function parseCsv(text: string): string[][] {
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter((l) => l.trim());
  return lines.map(parseCsvLine);
}

const CUSTOMER_HEADERS = ['name', 'phone', 'document', 'email', 'address', 'notes'] as const;

function rowToInput(cells: string[]): CustomerInput | null {
  const name = cells[0]?.trim();
  if (!name) return null;
  return {
    name,
    phone: cells[1]?.trim() ?? '',
    document: cells[2]?.trim() ?? '',
    email: cells[3]?.trim() ?? '',
    address: cells[4]?.trim() ?? '',
    notes: cells[5]?.trim() ?? '',
  };
}

export interface CustomerImportResult {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

/** F50 — Importar clientes desde CSV (misma plantilla que exportación). */
export async function importCustomersCsv(orgId: string, file: File): Promise<CustomerImportResult> {
  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) {
    return { created: 0, updated: 0, skipped: 0, errors: ['El archivo está vacío o solo tiene encabezado.'] };
  }

  const header = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const existing = await listCustomers(orgId);
  const byPhone = new Map<string, string>();
  const byDoc = new Map<string, string>();
  for (const c of existing) {
    const ph = c.phone.replace(/\D/g, '');
    if (ph) byPhone.set(ph, c.id);
    const doc = (c.document ?? '').trim().toLowerCase();
    if (doc) byDoc.set(doc, c.id);
  }

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (let r = 1; r < rows.length; r++) {
    const raw = rows[r];
    const cells = CUSTOMER_HEADERS.map((key, i) => {
      const hi = header.indexOf(key);
      return raw[hi >= 0 ? hi : i] ?? '';
    });
    const input = rowToInput(cells);
    if (!input) {
      skipped++;
      continue;
    }

    try {
      const phKey = input.phone.replace(/\D/g, '');
      const docKey = input.document.trim().toLowerCase();
      let id = phKey ? byPhone.get(phKey) : undefined;
      if (!id && docKey) id = byDoc.get(docKey);

      if (id) {
        await updateCustomer(id, input);
        updated++;
      } else {
        const c = await createCustomer(orgId, input);
        created++;
        if (phKey) byPhone.set(phKey, c.id);
        if (docKey) byDoc.set(docKey, c.id);
      }
    } catch (e) {
      errors.push(`Fila ${r + 1}: ${e instanceof Error ? e.message : 'error'}`);
      skipped++;
    }
  }

  return { created, updated, skipped, errors };
}

/** Plantilla vacía para descargar */
export function downloadCustomerImportTemplate(): void {
  const rows = [CUSTOMER_HEADERS.join(','), 'Juan Pérez,3001234567,1234567890,juan@mail.com,Calle 1,'];
  const blob = new Blob(['\ufeff' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'plantilla-clientes-reparatech.csv';
  a.click();
  URL.revokeObjectURL(url);
}
