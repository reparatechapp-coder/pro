import { computeCustomerScore } from '../lib/customerScore';
import { localCustomers, localDevices, localOrders } from '../lib/localDb';
import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbGet, fbListWhere, fbUpdate, sortByDesc } from '../lib/firestore';
import type {
  Customer,
  CustomerInput,
  CustomerWithHistory,
  Device,
  DeviceInput,
  RepairOrder,
} from '../types/database';

const CUSTOMERS = 'customers';
const DEVICES = 'devices';
const ORDERS = 'repair_orders';

export async function listCustomers(organizationId: string): Promise<Customer[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<Customer>(CUSTOMERS, [['organization_id', '==', organizationId]]);
    return sortByDesc(rows, 'updated_at');
  }
  return localCustomers.list(organizationId);
}

export async function searchCustomers(organizationId: string, query: string): Promise<Customer[]> {
  const q = query.trim().toLowerCase();
  if (isFirestoreActive()) {
    const rows = await listCustomers(organizationId);
    if (!q) return rows.slice(0, 20);
    const digits = q.replace(/\D/g, '');
    return rows
      .filter((c) => {
        if (c.name.toLowerCase().includes(q)) return true;
        if ((c.document ?? '').toLowerCase().includes(q)) return true;
        if (digits && (c.phone ?? '').replace(/\D/g, '').includes(digits)) return true;
        return false;
      })
      .slice(0, 20);
  }
  return localCustomers.search(organizationId, query.trim());
}

export async function getCustomerByPhone(
  organizationId: string,
  phone: string,
): Promise<Customer | null> {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (isFirestoreActive()) {
    const rows = await fbListWhere<Customer>(CUSTOMERS, [['organization_id', '==', organizationId]]);
    return rows.find((c) => (c.phone ?? '').replace(/\D/g, '').includes(digits)) ?? null;
  }
  return (
    localCustomers.list(organizationId).find((c) => c.phone.replace(/\D/g, '').includes(digits)) ??
    null
  );
}

export async function createCustomer(
  organizationId: string,
  input: CustomerInput,
): Promise<Customer> {
  if (isFirestoreActive()) {
    return (await fbCreate(CUSTOMERS, {
      organization_id: organizationId,
      ...input,
    })) as unknown as Customer;
  }
  return localCustomers.create(organizationId, input);
}

export async function updateCustomer(id: string, input: Partial<CustomerInput>): Promise<Customer> {
  if (isFirestoreActive()) {
    await fbUpdate(CUSTOMERS, id, { ...input });
    return (await fbGet<Customer>(CUSTOMERS, id)) as Customer;
  }
  return localCustomers.update(id, input);
}

export async function deleteCustomer(id: string): Promise<void> {
  if (isFirestoreActive()) {
    const customer = await fbGet<Customer>(CUSTOMERS, id);
    if (!customer) return;
    const orgId = customer.organization_id;
    const devices = await fbListWhere<Device>(DEVICES, [
      ['organization_id', '==', orgId],
      ['customer_id', '==', id],
    ]);
    const orders = await fbListWhere<RepairOrder>(ORDERS, [
      ['organization_id', '==', orgId],
      ['customer_id', '==', id],
    ]);
    await Promise.all([
      ...devices.map((d) => fbDelete(DEVICES, d.id)),
      ...orders.map((o) => fbDelete(ORDERS, o.id)),
      fbDelete(CUSTOMERS, id),
    ]);
    return;
  }
  localCustomers.remove(id);
}

export async function getCustomer(customerId: string): Promise<Customer | null> {
  if (isFirestoreActive()) {
    return fbGet<Customer>(CUSTOMERS, customerId);
  }
  return localCustomers.get(customerId);
}

export async function getCustomerWithHistory(customerId: string): Promise<CustomerWithHistory | null> {
  if (isFirestoreActive()) {
    const customer = await fbGet<Customer>(CUSTOMERS, customerId);
    if (!customer) return null;
    const orgId = customer.organization_id;
    const devices = sortByDesc(
      await fbListWhere<Device>(DEVICES, [
        ['organization_id', '==', orgId],
        ['customer_id', '==', customerId],
      ]),
      'created_at',
    );
    const orders = sortByDesc(
      await fbListWhere<RepairOrder>(ORDERS, [
        ['organization_id', '==', orgId],
        ['customer_id', '==', customerId],
      ]),
      'created_at',
    );
    return { ...customer, devices, orders, score: computeCustomerScore(orders) };
  }

  const customer = localCustomers.get(customerId);
  if (!customer) return null;
  const devices = localDevices.listByCustomer(customerId);
  const orders = localOrders.listByCustomer(customerId);
  return { ...customer, devices, orders, score: computeCustomerScore(orders) };
}

export async function createDevice(
  organizationId: string,
  customerId: string,
  input: DeviceInput,
): Promise<Device> {
  if (isFirestoreActive()) {
    return (await fbCreate(DEVICES, {
      organization_id: organizationId,
      customer_id: customerId,
      lifecycle_status: input.lifecycle_status ?? 'active',
      asset_tag: input.asset_tag ?? '',
      warranty_until: input.warranty_until ?? null,
      lifecycle_notes: input.lifecycle_notes ?? '',
      ...input,
    })) as unknown as Device;
  }
  return localDevices.create(organizationId, customerId, input);
}

export async function deleteDevice(deviceId: string): Promise<void> {
  if (isFirestoreActive()) {
    await fbDelete(DEVICES, deviceId);
    return;
  }
  localDevices.remove(deviceId);
}

export function storageMode(): 'firebase' | 'local' {
  return isFirestoreActive() ? 'firebase' : 'local';
}
