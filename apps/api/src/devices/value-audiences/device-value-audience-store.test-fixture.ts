import type { DeviceRef } from '../model/node-config';
import type {
  DeviceValueAudience,
  DeviceValueAudienceStore,
  DeviceValueRef,
  ShownDeviceValue,
} from './device-value-audience-store.port';

const keyOf = ({ provider, deviceId, part, state }: DeviceValueRef) =>
  JSON.stringify([provider, deviceId, part, state]);

export class InMemoryDeviceValueAudienceStore implements DeviceValueAudienceStore {
  rows: ShownDeviceValue[] = [];
  private lastId = 0;

  async all(): Promise<ShownDeviceValue[]> {
    return [...this.rows];
  }

  async save(value: DeviceValueRef, audience: DeviceValueAudience | null): Promise<DeviceValueAudience | null> {
    const known = this.rows.find((row) => keyOf(row) === keyOf(value));
    this.rows = this.rows.filter((row) => row !== known);
    if (audience) this.rows.push({ id: known?.id ?? (this.lastId += 1), ...value, audience });
    return known?.audience ?? null;
  }

  async forget({ provider, deviceId }: DeviceRef): Promise<void> {
    this.rows = this.rows.filter((row) => row.provider !== provider || row.deviceId !== deviceId);
  }
}
