import type {
  Customer,
  CustomerInput,
  Device,
  DeviceInput,
  Organization,
  Profile,
  RepairOrder,
} from '../types/database';

const DB_KEY = 'reparatech-local-db';
const SESSION_KEY = 'reparatech-session';
const AUTH_MODE_KEY = 'reparatech-auth-mode';

export type AuthMode = 'demo' | 'cloud';

export function getAuthMode(): AuthMode | null {
  const v = localStorage.getItem(AUTH_MODE_KEY);
  return v === 'demo' || v === 'cloud' ? v : null;
}

export function setAuthMode(mode: AuthMode | null): void {
  if (mode) localStorage.setItem(AUTH_MODE_KEY, mode);
  else localStorage.removeItem(AUTH_MODE_KEY);
}

/** true cuando el usuario eligió «Entrar al demo» (nunca escribir en Firestore). */
export function isDemoSession(): boolean {
  return getAuthMode() === 'demo';
}

interface LocalDb {
  organizations: Organization[];
  profiles: Profile[];
  customers: Customer[];
  devices: Device[];
  repair_orders: RepairOrder[];
}

function uuid(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

function loadDb(): LocalDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as LocalDb;
  } catch {
    /* ignore */
  }
  return { organizations: [], profiles: [], customers: [], devices: [], repair_orders: [] };
}

function saveDb(db: LocalDb): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function getLocalSession(): { userId: string; email: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as { userId: string; email: string }) : null;
  } catch {
    return null;
  }
}

export function setLocalSession(userId: string, email: string): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, email }));
}

export function clearLocalSession(): void {
  localStorage.removeItem(SESSION_KEY);
  setAuthMode(null);
}

export function ensureDemoWorkspace(sector = 'electronicos'): { org: Organization; profile: Profile } {
  const db = loadDb();
  let org = db.organizations[0];
  if (!org) {
    org = { id: uuid(), name: 'Taller Demo', plan: 'pro', sector, created_at: now() };
    db.organizations.push(org);
  } else if (org.sector !== sector) {
    // En demo permitimos previsualizar cada sector al re-entrar.
    org.sector = sector;
  }
  let profile = db.profiles.find((p) => p.organization_id === org!.id);
  if (!profile) {
    profile = {
      id: uuid(),
      organization_id: org.id,
      name: 'Administrador',
      email: 'demo@reparatech.local',
      role: 'owner',
      created_at: now(),
    };
    db.profiles.push(profile);
    setLocalSession(profile.id, profile.email);
  }
  saveDb(db);
  return { org, profile };
}

export function getLocalProfile(userId: string): Profile | null {
  return loadDb().profiles.find((p) => p.id === userId) ?? null;
}

export function getLocalOrganization(orgId: string): Organization | null {
  return loadDb().organizations.find((o) => o.id === orgId) ?? null;
}

export function setLocalOrgSector(orgId: string, sector: string): void {
  const db = loadDb();
  const idx = db.organizations.findIndex((o) => o.id === orgId);
  if (idx >= 0) {
    db.organizations[idx] = { ...db.organizations[idx], sector };
    saveDb(db);
  }
}

export const localCustomers = {
  list(orgId: string): Customer[] {
    return loadDb()
      .customers.filter((c) => c.organization_id === orgId)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },

  get(id: string): Customer | null {
    return loadDb().customers.find((c) => c.id === id) ?? null;
  },

  create(orgId: string, input: CustomerInput): Customer {
    const db = loadDb();
    const t = now();
    const customer: Customer = {
      id: uuid(),
      organization_id: orgId,
      ...input,
      created_at: t,
      updated_at: t,
    };
    db.customers.push(customer);
    saveDb(db);
    return customer;
  },

  update(id: string, input: Partial<CustomerInput>): Customer {
    const db = loadDb();
    const idx = db.customers.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error('Cliente no encontrado');
    db.customers[idx] = { ...db.customers[idx], ...input, updated_at: now() };
    saveDb(db);
    return db.customers[idx];
  },

  remove(id: string): void {
    const db = loadDb();
    db.customers = db.customers.filter((c) => c.id !== id);
    db.devices = db.devices.filter((d) => d.customer_id !== id);
    db.repair_orders = db.repair_orders.filter((o) => o.customer_id !== id);
    saveDb(db);
  },

  search(orgId: string, query: string): Customer[] {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return localCustomers.list(orgId).filter((c) => {
      if (!q) return true;
      if (c.name.toLowerCase().includes(q)) return true;
      if (c.document.toLowerCase().includes(q)) return true;
      if (digits && c.phone.replace(/\D/g, '').includes(digits)) return true;
      return false;
    });
  },
};

export const localDevices = {
  listByOrg(orgId: string): Device[] {
    return loadDb()
      .devices.filter((d) => d.organization_id === orgId)
      .sort((a, b) => (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at));
  },

  listByCustomer(customerId: string): Device[] {
    return loadDb()
      .devices.filter((d) => d.customer_id === customerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  get(id: string): Device | null {
    return loadDb().devices.find((d) => d.id === id) ?? null;
  },

  create(orgId: string, customerId: string, input: DeviceInput): Device {
    const db = loadDb();
    const t = now();
    const device: Device = {
      id: uuid(),
      organization_id: orgId,
      customer_id: customerId,
      lifecycle_status: input.lifecycle_status ?? 'active',
      asset_tag: input.asset_tag ?? '',
      warranty_until: input.warranty_until ?? null,
      lifecycle_notes: input.lifecycle_notes ?? '',
      ...input,
      created_at: t,
      updated_at: t,
    };
    db.devices.push(device);
    saveDb(db);
    return device;
  },

  update(id: string, patch: Partial<Device>): Device {
    const db = loadDb();
    const idx = db.devices.findIndex((d) => d.id === id);
    if (idx < 0) throw new Error('Equipo no encontrado');
    db.devices[idx] = { ...db.devices[idx], ...patch, updated_at: now() };
    saveDb(db);
    return db.devices[idx];
  },

  remove(id: string): void {
    const db = loadDb();
    db.devices = db.devices.filter((d) => d.id !== id);
    saveDb(db);
  },
};

export const localOrders = {
  listByCustomer(customerId: string): RepairOrder[] {
    return loadDb()
      .repair_orders.filter((o) => o.customer_id === customerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  get(id: string): RepairOrder | null {
    return loadDb().repair_orders.find((o) => o.id === id) ?? null;
  },

  upsert(
    orgId: string,
    customerId: string,
    row: {
      id?: string;
      branch_id?: string | null;
      device_id?: string | null;
      order_number: string;
      failure_reported: string;
      repair_description: string;
      physical_state: string;
      observations: string;
      estimated_cost: number;
      deposit: number;
      payment_method: string;
      accessories?: string;
      device_type?: string;
      device_brand?: string;
      device_model?: string;
      device_imei?: string;
      device_serial?: string;
      device_color?: string;
      device_storage?: string;
      device_powers_on?: boolean | null;
      profile_data?: Record<string, string> | null;
      pattern_code?: string;
      pin_code?: string;
    },
  ): RepairOrder {
    const db = loadDb();
    const t = now();
    if (row.id) {
      const idx = db.repair_orders.findIndex((o) => o.id === row.id);
      if (idx >= 0) {
        db.repair_orders[idx] = {
          ...db.repair_orders[idx],
          ...row,
          customer_id: customerId,
          organization_id: orgId,
          updated_at: t,
        };
        saveDb(db);
        return db.repair_orders[idx];
      }
    }
    const created: RepairOrder = {
      id: uuid(),
      organization_id: orgId,
      branch_id: row.branch_id ?? null,
      customer_id: customerId,
      device_id: row.device_id ?? null,
      order_number: row.order_number,
      status: 'recepcion',
      failure_reported: row.failure_reported,
      repair_description: row.repair_description,
      physical_state: row.physical_state,
      observations: row.observations,
      estimated_cost: row.estimated_cost,
      deposit: row.deposit,
      payment_method: row.payment_method,
      accessories: row.accessories,
      device_type: row.device_type,
      device_brand: row.device_brand,
      device_model: row.device_model,
      device_imei: row.device_imei,
      device_serial: row.device_serial,
      device_color: row.device_color,
      device_storage: row.device_storage,
      device_powers_on: row.device_powers_on,
      profile_data: row.profile_data ?? {},
      pattern_code: row.pattern_code,
      pin_code: row.pin_code,
      reception_completed_at: null,
      created_at: t,
      updated_at: t,
      closed_at: null,
    };
    db.repair_orders.unshift(created);
    saveDb(db);
    return created;
  },
};

/** Datos demo para primer arranque */
export function seedLocalDemoIfEmpty(orgId: string): void {
  const db = loadDb();
  if (db.customers.some((c) => c.organization_id === orgId)) return;

  const t = now();
  const juan: Customer = {
    id: uuid(),
    organization_id: orgId,
    name: 'Juan Pérez',
    document: '1234567890',
    phone: '3001234567',
    email: 'juan@email.com',
    address: 'Medellín',
    notes: '',
    created_at: t,
    updated_at: t,
  };
  db.customers.push(juan);

  const devices: Device[] = [
    { id: uuid(), organization_id: orgId, customer_id: juan.id, brand: 'Samsung', model: 'Galaxy S23', imei: '', serial: '', device_type: 'celular', created_at: '2026-01-15T00:00:00Z' },
    { id: uuid(), organization_id: orgId, customer_id: juan.id, brand: 'Apple', model: 'iPhone 14', imei: '', serial: '', device_type: 'celular', created_at: '2025-06-10T00:00:00Z' },
    { id: uuid(), organization_id: orgId, customer_id: juan.id, brand: 'Lenovo', model: 'ThinkPad T14', imei: '', serial: '', device_type: 'pc', created_at: '2024-03-20T00:00:00Z' },
  ];
  db.devices.push(...devices);

  db.repair_orders.push(
    {
      id: uuid(),
      organization_id: orgId,
      customer_id: juan.id,
      device_id: devices[0].id,
      order_number: '00042',
      status: 'recepcion',
      failure_reported: 'No carga',
      repair_description: 'Diagnóstico puerto',
      physical_state: '',
      observations: '',
      estimated_cost: 180000,
      deposit: 20000,
      payment_method: 'efectivo',
      created_at: t,
      updated_at: t,
      closed_at: null,
    },
    {
      id: uuid(),
      organization_id: orgId,
      customer_id: juan.id,
      device_id: devices[1].id,
      order_number: '00015',
      status: 'entregado',
      failure_reported: 'Pantalla rota',
      repair_description: 'Cambio display',
      physical_state: '',
      observations: '',
      estimated_cost: 320000,
      deposit: 320000,
      payment_method: 'efectivo',
      created_at: '2025-06-12T00:00:00Z',
      updated_at: '2025-06-14T00:00:00Z',
      closed_at: '2025-06-14T00:00:00Z',
    },
    {
      id: uuid(),
      organization_id: orgId,
      customer_id: juan.id,
      device_id: devices[2].id,
      order_number: '00009',
      status: 'entregado',
      failure_reported: 'No enciende',
      repair_description: 'Reparación placa',
      physical_state: '',
      observations: '',
      estimated_cost: 450000,
      deposit: 450000,
      payment_method: 'transferencia',
      created_at: '2024-03-22T00:00:00Z',
      updated_at: '2024-03-28T00:00:00Z',
      closed_at: '2024-03-28T00:00:00Z',
    },
  );

  saveDb(db);
}
