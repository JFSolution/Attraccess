import type { DeviceStateRef } from '@attraccess/plugins-backend-sdk';
import type { DeviceRef } from '../model/node-config';

/** `allowed`: who may use the resource, or does so now. `managers`: who may update resources. */
export const DEVICE_VALUE_AUDIENCES = ['everyone', 'allowed', 'managers'] as const;
export type DeviceValueAudience = (typeof DEVICE_VALUE_AUDIENCES)[number];

export type DeviceValueRef = DeviceRef & DeviceStateRef;
export type ShownDeviceValue = DeviceValueRef & { id: number; audience: DeviceValueAudience };

export interface DeviceValueAudienceStore {
  /** Every value that somebody may see on a resource, oldest first. */
  all(): Promise<ShownDeviceValue[]>;
  /** Null hides the value. Returns who saw it before. */
  save(value: DeviceValueRef, audience: DeviceValueAudience | null): Promise<DeviceValueAudience | null>;
  /** Every choice for a device that was deleted. */
  forget(device: DeviceRef): Promise<void>;
}

export const DEVICE_VALUE_AUDIENCE_STORE = Symbol.for('attraccess.devices.value-audience-store');
