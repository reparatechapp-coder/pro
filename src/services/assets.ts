import { effectiveLifecycleStatus } from '../lib/assetLifecycle';
import { localDevices } from '../lib/localDb';
import { isFirestoreActive } from '../lib/firebase';
import { fbGet, fbListWhere, fbUpdate, nowIso } from '../lib/firestore';
import { listDeviceHistory, listOrgRepairOrders } from './orders';
import { getCustomer, listCustomers } from './customers';
import type { AssetLifecycleStatus, DeviceLifecycleInput } from '../types/asset';
import type { Customer, Device, RepairOrder } from '../types/database';

const DEVICES = 'devices';

export interface AssetRecord {
  device: Device;
  customer: Customer | null;
  orders: RepairOrder[];
  lifecycle: AssetLifecycleStatus;
  orderCount: number;
  lastServiceAt: string | null;
  openOrderId: string | null;
}

export interface AssetListFilters {
  query?: string;
  lifecycle?: AssetLifecycleStatus | 'all';
}

function norm(s: string | undefined | null): string {
  return (s ?? '').trim().toLowerCase();
}

function matchesQuery(device: Device, customer: Customer | null, q: string): boolean {
  if (!q) return true;
  const parts = [
    device.brand,
    device.model,
    device.imei,
    device.serial,
    device.asset_tag,
    customer?.name,
    customer?.phone,
  ]
    .map(norm)
    .filter(Boolean);
  return parts.some((p) => p.includes(q));
}

async function ordersForDevice(
  orgId: string,
  device: Device,
  allOrdersCache?: RepairOrder[],
): Promise<RepairOrder[]> {
  const pool = allOrdersCache ?? (await listOrgRepairOrders(orgId, { skipBranchFilter: true }));
  const direct = pool.filter((o) => o.device_id === device.id);

  const history = await listDeviceHistory(orgId, {
    imei: device.imei,
    serial: device.serial,
  });
  const seen = new Set<string>();
  const merged: RepairOrder[] = [];
  for (const o of [...direct, ...history]) {
    if (seen.has(o.id)) continue;
    seen.add(o.id);
    merged.push(o);
  }
  merged.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return merged;
}

export async function listOrgDevices(orgId: string): Promise<Device[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<Device>(DEVICES, [['organization_id', '==', orgId]]);
    return rows.sort((a, b) =>
      (b.updated_at ?? b.created_at).localeCompare(a.updated_at ?? a.created_at),
    );
  }
  return localDevices.listByOrg(orgId);
}

export async function listAssetRecords(
  orgId: string,
  filters: AssetListFilters = {},
): Promise<AssetRecord[]> {
  const q = norm(filters.query);
  const devices = await listOrgDevices(orgId);
  const customers = await listCustomers(orgId);
  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const allOrders = await listOrgRepairOrders(orgId, { skipBranchFilter: true });

  const records: AssetRecord[] = [];
  for (const device of devices) {
    const customer = customerMap.get(device.customer_id) ?? null;
    if (q && !matchesQuery(device, customer, q)) continue;

    const orders = await ordersForDevice(orgId, device, allOrders);
    const lifecycle = effectiveLifecycleStatus(device, orders);
    if (filters.lifecycle && filters.lifecycle !== 'all' && lifecycle !== filters.lifecycle) {
      continue;
    }

    const open = orders.find((o) => o.device_id === device.id && o.status !== 'entregado');
    records.push({
      device,
      customer,
      orders,
      lifecycle,
      orderCount: orders.length,
      lastServiceAt: orders[0]?.created_at ?? null,
      openOrderId: open?.id ?? null,
    });
  }

  records.sort((a, b) => {
    const ta = a.lastServiceAt ?? a.device.created_at;
    const tb = b.lastServiceAt ?? b.device.created_at;
    return tb.localeCompare(ta);
  });
  return records;
}

export async function getAssetRecord(orgId: string, deviceId: string): Promise<AssetRecord | null> {
  let device: Device | null = null;
  if (isFirestoreActive()) {
    device = await fbGet<Device>(DEVICES, deviceId);
  } else {
    device = localDevices.get(deviceId);
  }
  if (!device || device.organization_id !== orgId) return null;

  const customer = await getCustomer(device.customer_id);
  const orders = await ordersForDevice(orgId, device);
  const lifecycle = effectiveLifecycleStatus(device, orders);
  const open = orders.find((o) => o.device_id === device!.id && o.status !== 'entregado');

  return {
    device,
    customer,
    orders,
    lifecycle,
    orderCount: orders.length,
    lastServiceAt: orders[0]?.created_at ?? null,
    openOrderId: open?.id ?? null,
  };
}

export async function updateDeviceLifecycle(
  deviceId: string,
  input: DeviceLifecycleInput,
): Promise<Device> {
  const patch = {
    ...input,
    updated_at: nowIso(),
  };
  if (isFirestoreActive()) {
    await fbUpdate(DEVICES, deviceId, patch);
    return (await fbGet<Device>(DEVICES, deviceId)) as Device;
  }
  return localDevices.update(deviceId, patch);
}
